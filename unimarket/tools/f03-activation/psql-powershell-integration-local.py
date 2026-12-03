"""Windows PowerShell 7 -> shared transport -> WSL/Docker -> real psql.

Only synthetic SQL is submitted. Repository candidate is hashed, never executed.
"""
import argparse
import base64
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import time
import sys

BASE = Path(__file__).with_name('psql-integration-local.py')
spec = importlib.util.spec_from_file_location('psql_local_base', BASE)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
need = module.need


class WindowsLab(module.Lab):
    def execute_synthetic(self, sql, *, host='localhost', ca='ca.pem', bad_password=False):
        source = self.root / 'synthetic-transaction.sql'
        source.write_bytes(sql.encode('utf8'))
        raw = source.read_bytes()
        need(raw.startswith(b'-- SYNTHETIC_POWERSHELL_PSQL_LAB_ONLY'), 'synthetic_file_required')
        need(hashlib.sha256(raw).hexdigest() != module.HASH, 'real_candidate_rejected')
        # Same connection and psql options; explicitly discard the real SQL bytes.
        shared = self.plan(host, ca)
        plan = {key: shared[key] for key in ['program', 'args', 'env']}
        packet = {'container': self.name, 'config': str(self.config), 'plan': plan,
                  'expectedHash': hashlib.sha256(raw).hexdigest(), 'sqlBase64': base64.b64encode(raw).decode()}
        packet['badPassword'] = bad_password
        # The Windows parent remains the actual adapter process. No attempt to
        # execute protected WindowsApps binaries from Linux, no secret in protocol.
        print(json.dumps({'operation': 'invoke_powershell_transport', 'packet': packet}), flush=True)
        try:
            result = json.loads(sys.stdin.readline())
        except ValueError:
            raise module.Stopped('powershell_result_invalid') from None
        need(result.get('status') != 'stopped', result.get('category', 'powershell_adapter_failed'))
        need(all(result.get(key) is True for key in ['stdinHashMatches', 'onePsqlProcess', 'parentOverridesRejected',
             'secretAbsentFromArgumentsAndOutput', 'powerShell7Used', 'productionPowerShellTransportUsed']), 'end_to_end_guard_failed')
        need(result.get('fallbackAttempted') is False, 'fallback_detected')
        self.report['cases'].append(result)
        return result

    def absent(self):
        return self.sql("select (to_regclass('psql_adapter_lab.probe') is null)::text;") == 'true'

    def integration(self):
        self.start()
        self.sql("CREATE SCHEMA psql_adapter_lab AUTHORIZATION postgres;")
        baseline = self.snapshot()
        common = ('-- SYNTHETIC_POWERSHELL_PSQL_LAB_ONLY\r\n'
                  'BEGIN;\r\nSET LOCAL statement_timeout=\'10s\';\r\n'
                  'CREATE TABLE psql_adapter_lab.probe (id integer PRIMARY KEY, label text, xid text);\r\n'
                  "INSERT INTO psql_adapter_lab.probe VALUES (1,'sintético 🧪',pg_current_xact_id()::text);\r\n"
                  "INSERT INTO psql_adapter_lab.probe VALUES (2,'solo laboratorio',pg_current_xact_id()::text);\r\n")
        success = common + 'COMMIT;\r\n'
        failure = common + "DO $$ BEGIN RAISE EXCEPTION 'synthetic failure' USING ERRCODE='42501'; END $$;\r\nCOMMIT;\r\n"
        self.stage = 'powershell_rollback'
        r = self.execute_synthetic(failure)
        need(r['exitCode'] == 3 and r['sqlstate'] == '42501' and self.absent() and baseline == self.snapshot(), 'rollback_not_verified')
        r.update(case='rollback_after_ddl_and_inserts', rollbackVerified=True, tableAbsent=True)
        for name, host, ca, bad in [('wrong_ca', 'localhost', 'other-ca.pem', False),
                                    ('wrong_hostname', '127.0.0.1', 'ca.pem', False),
                                    ('wrong_password', 'localhost', 'ca.pem', True)]:
            self.stage = 'powershell_' + name
            r = self.execute_synthetic(success, host=host, ca=ca, bad_password=bad)
            need(r['exitCode'] == 2 and self.absent() and baseline == self.snapshot(), 'rejection_not_verified')
            if bad:
                need(r['category'] == 'password_rejected', 'password_environment_not_verified')
            r.update(case=name, noDatabaseChanges=True)
        self.stage = 'powershell_expired_certificate'
        expired_check = self.run(['openssl','x509','-in',str(self.root / 'expired.pem'),'-noout','-checkend','0'], strict=False)
        need(expired_check.returncode == 1, 'synthetic_expiry_not_confirmed')
        # Replace only the synthetic server certificate inside this disposable server.
        original = (self.root / 'valid.pem').read_bytes()
        (self.root / 'valid.pem').write_bytes((self.root / 'expired.pem').read_bytes())
        self.docker('exec', self.name, 'sh', '-c', 'cp /seed/valid.pem /tls/server.pem && kill -HUP 1')
        time.sleep(.5)
        r = self.execute_synthetic(success)
        need(r['exitCode'] == 2 and r['category'] in ['certificate_expired','certificate_verification_failed'] and self.absent(), 'expired_rejection_not_verified')
        r.update(case='expired_certificate', syntheticExpiryConfirmed=True, noDatabaseChanges=True)
        (self.root / 'valid.pem').write_bytes(original)
        self.docker('exec', self.name, 'sh', '-c', 'cp /seed/valid.pem /tls/server.pem && kill -HUP 1')
        time.sleep(.5)
        self.stage = 'powershell_commit'
        r = self.execute_synthetic(success)
        need(r['exitCode'] == 0 and not self.absent(), 'commit_not_verified')
        observed = json.loads(self.sql("""select json_build_object(
 'rowsExpected',(select count(*)=2 from psql_adapter_lab.probe),
 'oneTransaction',(select count(distinct xid)=1 from psql_adapter_lab.probe),
 'unicodePreserved',(select label='sintético 🧪' from psql_adapter_lab.probe where id=1),
 'noGuardInstalled',to_regnamespace('unimarket_http_guard') is null,
 'hookUnconfigured',not exists(select 1 from pg_db_role_setting s,unnest(s.setconfig) v where v like 'pgrst.db_pre_request=%'),
 'postgresVersion',current_setting('server_version'));"""))
        need(all(observed[key] for key in ['rowsExpected', 'oneTransaction', 'unicodePreserved', 'noGuardInstalled', 'hookUnconfigured']) and
             baseline == self.snapshot() and observed['postgresVersion'].startswith('17.12'), 'commit_metadata_invalid')
        r.update(case='complete_transaction', singleTransactionObserved=True, unicodeAndCrlfStdinPreserved=True)
        # No password in persisted synthetic materials; no raw outputs saved.
        for file in self.root.rglob('*'):
            if file.is_file():
                need(self.password.encode() not in file.read_bytes(), 'secret_in_local_file')
        self.report.update(status='passed_local', postgresVersion='17.12', windowsPowerShellTransportValidated=True,
                           nativeWindowsPsqlValidated=False, productionActivationPathExecuted=False,
                           realCandidateExecuted=False, rollbackVerified=True, tlsWithoutFallbackVerified=True,
                           secretAbsentFromArgumentsOutputAndFiles=True, hookConfigured=False)


def main():
    parser = argparse.ArgumentParser()
    for key in ['node', 'exporter']:
        parser.add_argument('--' + key, required=True)
    options = parser.parse_args()
    report = dict(status='stopped', cases=[], supabaseContacted=False, downloaded=False, F03Executed=False)
    with tempfile.TemporaryDirectory(prefix='um-psql-powershell-') as folder:
        lab = WindowsLab(Path(folder), options, report)
        try:
            password = os.environ.pop('PSQL_LAB_PASSWORD', '')
            need(__import__('re').fullmatch(r'synthetic-[a-f0-9]{48}', password), 'synthetic_password_required')
            lab.password = password
            lab.check()
            lab.integration()
        except module.Stopped as e:
            report.update(status='stopped', category=str(e), stage=lab.stage)
        except Exception:
            report.update(status='stopped', category='local_validation_failed', stage=lab.stage)
        finally:
            try:
                lab.cleanup()
            except Exception:
                report.update(status='stopped', category='local_cleanup_unconfirmed', labResourcesRemoved=False)
            report['candidateHashMatchesAfter'] = hashlib.sha256(module.CANDIDATE.read_bytes()).hexdigest() == module.HASH
    report['temporaryMaterialRemoved'] = not Path(folder).exists()
    print(json.dumps({'operation': 'result', 'report': report}, separators=(',', ':')), flush=True)
    return 0 if report['status'] == 'passed_local' else 1


if __name__ == '__main__':
    raise SystemExit(main())
