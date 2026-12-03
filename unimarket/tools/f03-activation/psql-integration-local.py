"""Opt-in real psql test. Cached image only; no external network or real credentials."""
import argparse
import base64
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import tempfile
import time

IMAGE = 'postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9'
HASH = '85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd'
ROOT = Path(__file__).resolve().parents[2]
CANDIDATE = ROOT / 'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'


class Stopped(Exception):
    pass


def need(value, category):
    if not value:
        raise Stopped(category)


class Lab:
    def __init__(self, root, options, report):
        self.root, self.options, self.report = root, options, report
        self.name = 'um-psql-transaction-' + secrets.token_hex(6)
        self.password = 'synthetic-' + secrets.token_hex(24)
        self.env = {'PATH': os.defpath, 'LANG': 'C.UTF-8'}
        self.config = root / 'docker-config'
        self.config.mkdir()
        self.prefix = ['docker', '--host=unix:///var/run/docker.sock', '--config', str(self.config)]
        self.created = False
        self.stage = 'preflight'

    def run(self, args, *, data=None, environment=None, strict=True, category='local_command_failed', timeout=50):
        need(self.password not in '\n'.join(args), 'secret_in_arguments')
        try:
            r = subprocess.run(args, input=data, capture_output=True, text=True,
                               env=environment or self.env, timeout=timeout)
        except (OSError, subprocess.TimeoutExpired):
            raise Stopped(category) from None
        need(self.password not in r.stdout + r.stderr, 'secret_in_output')
        if strict:
            need(r.returncode == 0, category)
        return r

    def docker(self, *args, **kwargs):
        return self.run([*self.prefix, *args], **kwargs)

    def check(self):
        need(hashlib.sha256(CANDIDATE.read_bytes()).hexdigest() == HASH, 'candidate_hash_mismatch')
        self.docker('image', 'inspect', IMAGE, category='cached_image_unavailable')
        r = self.docker('run', '--rm', '--pull=never', '--network=none', '--read-only',
                        '--log-driver=none', '--entrypoint', 'psql', IMAGE, '--version')
        need(re.search(r'\b17\.12\b', r.stdout), 'psql_version_mismatch')
        self.report.update(psqlVersion='17.12', candidateHashMatchesBefore=True, imageAlreadyCached=True)

    def sql(self, sql):
        env = {**self.env, 'PGPASSWORD': self.password}
        r = self.docker('exec', '-i', '--env', 'PGPASSWORD', self.name, 'psql', '-X', '-w', '-q', '-A', '-t',
                        '-v', 'ON_ERROR_STOP=1', '-h', '/var/run/postgresql', '-U', 'lab_admin', '-d', 'postgres',
                        data=sql, environment=env, category='local_setup_or_observation_failed')
        env.clear()
        return r.stdout.strip()

    def start(self):
        self.stage = 'synthetic_certificates'
        spec = importlib.util.spec_from_file_location('synthetic_certificates', ROOT / 'tools/explicit-db-channel/integration_local.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        module.generate_certificates(self.root, self.run)
        (self.root / 'hba').write_text('local all all trust\nhostssl all postgres 127.0.0.1/32 scram-sha-256\n'
                                     'hostssl all postgres ::1/128 scram-sha-256\nhost all all 0.0.0.0/0 reject\nhost all all ::/0 reject\n')
        self.stage = 'isolated_postgresql'
        bootstrap = ('cp /seed/server-key.pem /tls/key.pem && cp /seed/valid.pem /tls/server.pem && cp /seed/hba /tls/hba && '
                     'chown -R postgres:postgres /tls && chmod 600 /tls/key.pem && '
                     'exec /usr/local/bin/docker-entrypoint.sh postgres -c ssl=on -c listen_addresses=localhost '
                     '-c ssl_cert_file=/tls/server.pem -c ssl_key_file=/tls/key.pem -c hba_file=/tls/hba '
                     '-c log_statement=none -c log_min_error_statement=panic')
        mounts = []
        for name in ['server-key.pem', 'valid.pem', 'hba']:
            mounts.extend(['--mount', f'type=bind,source={self.root / name},target=/seed/{name},readonly'])
        for name in ['ca.pem', 'other-ca.pem']:
            mounts.extend(['--mount', f'type=bind,source={self.root / name},target=/lab/{name},readonly'])
        # Mark attempted creation so even a client failure causes scoped cleanup.
        self.created = True
        self.docker('run', '-d', '--pull=never', '--name', self.name, '--label', 'unimarket.psql-transaction=true',
                    '--network=none', '--log-driver=none', '--tmpfs', '/var/lib/postgresql/data', '--tmpfs', '/tls',
                    '--tmpfs', '/lab/work', *mounts, '-e', 'POSTGRES_USER=lab_admin', '-e', 'POSTGRES_DB=postgres',
                    '-e', 'POSTGRES_HOST_AUTH_METHOD=trust', '--entrypoint', '/bin/sh', IMAGE, '-c', bootstrap)
        inspected = json.loads(self.docker('inspect', self.name).stdout)[0]
        need(inspected['HostConfig']['NetworkMode'] == 'none' and not inspected['HostConfig']['PortBindings'], 'isolation_invalid')
        for _ in range(60):
            r = self.docker('exec', self.name, 'pg_isready', '-h', '/var/run/postgresql', '-U', 'lab_admin', strict=False)
            if r.returncode == 0:
                break
            time.sleep(.25)
        else:
            raise Stopped('postgres_not_ready')
        self.stage = 'synthetic_baseline'
        self.sql(r"""
\getenv lab_password PGPASSWORD
CREATE ROLE postgres LOGIN NOSUPERUSER CREATEROLE PASSWORD :'lab_password';
GRANT CREATE ON DATABASE postgres TO postgres;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE ROLE unimarket_public_reader NOLOGIN NOBYPASSRLS;
CREATE TABLE public.lab_members (id integer PRIMARY KEY, enabled boolean NOT NULL);
CREATE TABLE public.lab_products (id integer PRIMARY KEY, owner_id integer REFERENCES public.lab_members, title text, available boolean);
INSERT INTO public.lab_members VALUES (1,true),(2,false);
INSERT INTO public.lab_products VALUES (1,1,'synthetic',true),(2,2,'synthetic-hidden',true);
ALTER TABLE public.lab_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY reader_members ON public.lab_members FOR SELECT TO unimarket_public_reader USING (true);
CREATE POLICY reader_products ON public.lab_products FOR SELECT TO unimarket_public_reader USING (true);
GRANT SELECT ON public.lab_members,public.lab_products TO unimarket_public_reader;
CREATE VIEW public.unimarket_public_products WITH(security_barrier=true,security_invoker=false) AS
 SELECT p.id,p.title FROM public.lab_products p JOIN public.lab_members m ON m.id=p.owner_id WHERE p.available AND m.enabled;
ALTER VIEW public.unimarket_public_products OWNER TO unimarket_public_reader;
GRANT SELECT ON public.unimarket_public_products TO anon;
CREATE SCHEMA lab_observer;
CREATE TABLE lab_observer.control (fail boolean);
INSERT INTO lab_observer.control VALUES(true);
CREATE TABLE lab_observer.events (xid text, tag text);
CREATE FUNCTION lab_observer.observe() RETURNS event_trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c record;
BEGIN
 FOR c IN SELECT * FROM pg_catalog.pg_event_trigger_ddl_commands() LOOP
  IF c.schema_name='unimarket_http_guard' OR c.object_identity='unimarket_http_guard' THEN
   INSERT INTO lab_observer.events VALUES(pg_catalog.pg_current_xact_id()::text,tg_tag);
   IF tg_tag='CREATE FUNCTION' AND (SELECT fail FROM lab_observer.control) THEN
    RAISE EXCEPTION 'synthetic failure' USING ERRCODE='42501';
   END IF;
  END IF;
 END LOOP;
END;$$;
CREATE EVENT TRIGGER lab_observe ON ddl_command_end EXECUTE FUNCTION lab_observer.observe();
""")
        self.client_hash = self.docker('exec', self.name, 'sha256sum', '/usr/lib/postgresql/17/bin/psql').stdout.split()[0]

    def snapshot(self):
        return self.sql("""SELECT md5(json_build_object(
 'products',(select json_agg(p order by id) from public.lab_products p),
 'members',(select json_agg(m order by id) from public.lab_members m),
 'metadata',(select json_agg(row(c.relname,c.relowner,c.relacl,c.reloptions,c.relrowsecurity,c.relforcerowsecurity) order by c.relname)
   from pg_class c where c.oid in ('public.lab_members'::regclass,'public.lab_products'::regclass,'public.unimarket_public_products'::regclass)),
 'view',pg_get_viewdef('public.unimarket_public_products'::regclass,true))::text);""")

    def plan(self, host='localhost', ca='ca.pem'):
        env = {**self.env}
        if os.environ.get('WSL_INTEROP'):
            env['WSL_INTEROP'] = os.environ['WSL_INTEROP']
        payload = {'caHash': hashlib.sha256((self.root / ca).read_bytes()).hexdigest(),
                   'clientHash': self.client_hash, 'host': host, 'caFile': ca}
        r = self.run([self.options.node, self.options.exporter], data=json.dumps(payload), environment=env,
                     category='shared_plan_export_failed')
        p = json.loads(r.stdout)
        need(p.get('inputSha256') == HASH and p.get('transactionCount') == 1, 'shared_plan_invalid')
        need('--file=-' in p['args'] and '--set=ON_ERROR_STOP=1' in p['args'] and
             '--single-transaction' not in p['args'] and p['env']['PGSSLMODE'] == 'verify-full', 'shared_plan_invalid')
        need(hashlib.sha256(base64.b64decode(p['inputBase64'])).hexdigest() == HASH, 'stdin_hash_mismatch')
        return p

    def install(self, host='localhost', ca='ca.pem'):
        p = self.plan(host, ca)
        env = {**self.env, **p['env'], 'PGPASSWORD': self.password}
        args = ['exec', '-i', '--workdir', '/lab/work']
        for name in [*p['env'], 'PGPASSWORD']:
            args.extend(['--env', name])
        r = self.docker(*args, self.name, p['program'], *p['args'],
                        data=base64.b64decode(p['inputBase64']).decode(), environment=env, strict=False)
        env.clear()
        state = re.search(r'\b(?:ERROR|FATAL):\s*([A-Z0-9]{5})(?:\s|$)', r.stderr)
        return r.returncode, state.group(1) if state else None

    def candidate_absent(self):
        return self.sql("select (to_regnamespace('unimarket_http_guard') is null)::text;") == 'true'

    def integration(self):
        self.start()
        baseline = self.snapshot()
        self.stage = 'rollback_after_partial_ddl'
        code, state = self.install()
        absent = self.candidate_absent()
        unchanged = baseline == self.snapshot()
        need(code == 3 and state == '42501' and absent and unchanged, 'rollback_not_verified')
        need(self.sql('select count(*) from lab_observer.events;') == '0', 'rollback_observer_not_empty')
        self.report['cases'].append({'case': 'rollback_after_function_error', 'exitCode': code, 'sqlstate': state,
                                     'candidateObjectsAbsent': absent, 'baselineUnchanged': unchanged})
        self.sql('update lab_observer.control set fail=false;')
        for name, host, ca in [('wrong_ca', 'localhost', 'other-ca.pem'), ('wrong_hostname', '127.0.0.1', 'ca.pem')]:
            self.stage = name
            code, state = self.install(host, ca)
            need(code != 0 and self.candidate_absent() and baseline == self.snapshot(), 'tls_rejection_failed')
            self.report['cases'].append({'case': name, 'exitCode': code, 'connectionRejected': True, 'fallbackAttempted': False})
        self.stage = 'complete_transaction'
        code, state = self.install()
        need(code == 0 and not self.candidate_absent() and baseline == self.snapshot(), 'installation_not_verified')
        observations = json.loads(self.sql("""select json_build_object(
 'oneTransaction',(select count(distinct xid)=1 and count(*)>0 from lab_observer.events),
 'functionInstalled',to_regprocedure('unimarket_http_guard.require_anonymous_read_only()') is not null,
 'hookUnconfigured',not exists(select 1 from pg_db_role_setting s,unnest(s.setconfig) v where v like 'pgrst.db_pre_request=%'),
 'version',current_setting('server_version'));"""))
        need(observations['oneTransaction'] and observations['functionInstalled'] and observations['hookUnconfigured'] and
             observations['version'].startswith('17.12'), 'transaction_metadata_invalid')
        self.report['cases'].append({'case': 'exact_file_complete_transaction', 'exitCode': code,
                                     'singleTransactionObserved': True, 'baselineUnchanged': True, 'hookConfigured': False})
        self.report.update(status='passed_local', postgresVersion='17.12', rollbackVerified=True,
                           sharedPlanReused=True, secretAbsentFromArgumentsAndOutput=True)

    def cleanup(self):
        if self.created:
            r = self.docker('inspect', self.name, strict=False)
            if r.returncode == 0:
                obj = json.loads(r.stdout)[0]
                need(obj['Config']['Labels'].get('unimarket.psql-transaction') == 'true', 'cleanup_scope_invalid')
                self.docker('rm', '-f', self.name, category='local_cleanup_failed')
            need(self.docker('inspect', self.name, strict=False).returncode != 0, 'local_cleanup_unconfirmed')
        self.report['labResourcesRemoved'] = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--run', action='store_true')
    parser.add_argument('--node', required=True)
    parser.add_argument('--exporter', required=True)
    options = parser.parse_args()
    report = dict(status='stopped', cases=[], supabaseContacted=False, downloaded=False,
                  nativeWindowsClientAvailable=False, nativeWindowsAdapterValidated=False, F03Executed=False)
    with tempfile.TemporaryDirectory(prefix='um-psql-transaction-') as folder:
        lab = Lab(Path(folder), options, report)
        try:
            lab.check()
            if options.run:
                lab.integration()
            else:
                report['status'] = 'client_available'
        except Stopped as e:
            report.update(status='stopped', category=str(e), stage=lab.stage)
        except Exception:
            report.update(status='stopped', category='local_validation_failed', stage=lab.stage)
        finally:
            try:
                lab.cleanup()
            except Exception:
                report.update(status='stopped', category='local_cleanup_unconfirmed', labResourcesRemoved=False)
            report['candidateHashMatchesAfter'] = hashlib.sha256(CANDIDATE.read_bytes()).hexdigest() == HASH
    report['temporaryMaterialRemoved'] = not Path(folder).exists()
    print(json.dumps(report, separators=(',', ':')))
    return 0 if report['status'] in ('passed_local', 'client_available') else 1


if __name__ == '__main__':
    raise SystemExit(main())
