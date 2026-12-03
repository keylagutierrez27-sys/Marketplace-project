"""Local-only grant/install/revoke experiment; no Supabase or remote SQL."""
import hashlib
import json
import sys
import tempfile
import time
import lab
from validate_candidate import CANDIDATE, EXPECTED_HASH, METADATA_SQL, OBJECTS_SQL

STATE_SQL = """select jsonb_build_object('currentUser',current_user,'sessionUser',session_user,
 'superuser',r.rolsuper,'createRole',r.rolcreaterole,
 'member',pg_has_role(current_user,'unimarket_public_reader','MEMBER'),
 'usage',pg_has_role(current_user,'unimarket_public_reader','USAGE'),
 'set',pg_has_role(current_user,'unimarket_public_reader','SET'),
 'trigger',has_table_privilege(current_user,'public.unimarket_public_products','TRIGGER'),
 'privateCreate',has_schema_privilege(current_user,'unimarket_private','CREATE'),
 'privateUsage',has_schema_privilege(current_user,'unimarket_private','USAGE'))
 from pg_roles r where r.rolname=current_user"""
MEMBERS_SQL = """select jsonb_build_object(
 'roles',(select jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,
   'createrole',rolcreaterole,'inherit',rolinherit,'bypass',rolbypassrls) order by rolname)
   from pg_roles where rolname in('postgres','unimarket_public_reader')),
 'members',(select jsonb_agg(to_jsonb(m) order by m.roleid,m.member,m.grantor) from pg_auth_members m
   where m.roleid in(select oid from pg_roles where rolname in('postgres','unimarket_public_reader'))
   or m.member in(select oid from pg_roles where rolname in('postgres','unimarket_public_reader'))))"""
VIEW_ACL_SQL = """select jsonb_agg(jsonb_build_object(
 'grantee',case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
 'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
 order by a.grantee,a.grantor,a.privilege_type,a.is_grantable)
 from pg_class c cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
 where c.oid='public.unimarket_public_products'::regclass"""


class CycleLab(lab.Experiment):
    admin = 'f03_lab_admin'

    def psql_as(self, text, actor, strict=True, operation='sql_statement'):
        return self.docker.call('exec', '-i', '-e', 'PGCONNECT_TIMEOUT=5', self.pg,
            'psql', '-X', '-q', '-t', '-A', '-w', '-h', '/var/run/postgresql', '-p', '5432',
            '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=sqlstate', '-U', actor, '-d', 'f03_lab',
            input=text, strict=strict, operation=operation)

    def psql(self, text, strict=True, operation='sql_statement'):
        return self.psql_as(text, self.admin, strict, operation)

    def state(self):
        return json.loads(self.psql_as(STATE_SQL + ';', 'postgres').stdout)

    def read(self, sql):
        return self.json_sql(sql, 'sql_snapshot')

    def database_only(self):
        self.step('version_postgres')
        self.docker.version(self.lock['postgres']['digest'], 'postgres')
        self.report['verifiedVersions']['postgres'] = '17.12'
        self.step('network_create')
        self.docker.call('network', 'create', '--driver', 'bridge', '--internal',
            '--label', 'unimarket.f03=' + self.run, self.net)
        self.network = True
        self.started.append(self.pg)
        self.step('postgres_start')
        self.docker.call('run', '-d', '--pull=never', '--name', self.pg, '--network', self.net,
            '--label', 'unimarket.f03=' + self.run, '--tmpfs', '/var/lib/postgresql/data',
            '-e', 'POSTGRES_DB=f03_lab', '-e', 'POSTGRES_USER=f03_lab_admin',
            '-e', 'POSTGRES_PASSWORD=f03-lab-only-synthetic',
            self.lock['postgres']['digest'])
        self.step('postgres_ready')
        for _ in range(40):
            p = self.docker.call('exec', self.pg, 'pg_isready', '-h', '127.0.0.1',
                '-p', '5432', '-U', self.admin, '-d', 'f03_lab', strict=False)
            if p.returncode == 0:
                break
            time.sleep(.5)
        else:
            raise lab.LabError('postgres_not_ready')
        self.step('schema_setup')
        self.psql((lab.ROOT / 'schema.sql').read_text(encoding='utf8'), operation='sql_schema')
        self.psql("""create role postgres login nosuperuser createrole inherit nobypassrls;
 create role authenticated nologin nosuperuser nobypassrls;
 create role service_role nologin nosuperuser bypassrls;
 create schema unimarket_private authorization postgres;
 revoke all on schema unimarket_private from public,anon,authenticated,service_role,unimarket_public_reader;
 grant unimarket_public_reader to postgres with admin false, inherit false, set false;"""
        )


def canonical(rows):
    return {json.dumps(row, sort_keys=True) for row in rows}


def validate(experiment, raw, report):
    experiment.database_only()
    initial = experiment.state()
    report['initialState'] = initial
    lab.require(initial == {'currentUser': 'postgres', 'sessionUser': 'postgres',
        'superuser': False, 'createRole': True, 'member': True, 'usage': False,
        'set': False, 'trigger': False, 'privateCreate': True, 'privateUsage': True}, 'initial_state_mismatch')
    original_metadata = experiment.read(METADATA_SQL)
    original_members = experiment.read(MEMBERS_SQL)
    original_acl = experiment.read(VIEW_ACL_SQL)
    original_data = experiment.snapshot()

    def attempt(label, expected):
        report['phase'] = label
        before = experiment.read(OBJECTS_SQL), experiment.read(METADATA_SQL), experiment.snapshot()
        # Actual connection as postgres: current_user=session_user=postgres, no SET ROLE.
        p = experiment.psql_as(raw.decode('utf8'), 'postgres', strict=False, operation='sql_schema')
        diagnostic = lab.sanitized_failure('schema_setup', 'sql_schema', p.returncode, p.stdout, p.stderr)
        after = experiment.read(OBJECTS_SQL), experiment.read(METADATA_SQL), experiment.snapshot()
        row = {'case': label, 'exitCode': p.returncode,
            'sqlstate': diagnostic['sqlstate'] if p.returncode else '00000',
            'objectsUnchanged': before[0] == after[0], 'existingMetadataUnchanged': before[1] == after[1],
            'dataUnchanged': before[2] == after[2]}
        report['attempts'].append(row)
        lab.require(row['sqlstate'] == expected and (p.returncode == 0) == (expected == '00000'), 'unexpected_candidate_result')
        lab.require(row['existingMetadataUnchanged'] and row['dataUnchanged'], 'candidate_changed_existing_state')
        if expected != '00000':
            lab.require(row['objectsUnchanged'], 'partial_objects_on_failure')

    attempt('without_grant', '42501')
    lab.require(experiment.read(OBJECTS_SQL) == {'function': None, 'trigger': None}, 'partial_objects_without_grant')

    def cycle(label, expected):
        report['phase'] = label
        before_objects = experiment.read(OBJECTS_SQL)
        row = {'cycle': label, 'grantWithdrawn': False}
        report['cycles'].append(row)
        # The local superuser only enables acting as the actual view owner/grantor.
        experiment.psql("""set role unimarket_public_reader;
 grant trigger on public.unimarket_public_products to postgres;
 reset role;""")
        try:
            added = canonical(experiment.read(VIEW_ACL_SQL)) - canonical(original_acl)
            removed = canonical(original_acl) - canonical(experiment.read(VIEW_ACL_SQL))
            row['onlyTriggerGranted'] = added == {json.dumps({'grantee': 'postgres',
                'grantor': 'unimarket_public_reader', 'privilege': 'TRIGGER', 'grantable': False}, sort_keys=True)} and not removed
            row['membershipsUnchangedWhileGranted'] = experiment.read(MEMBERS_SQL) == original_members
            row['stateWhileGranted'] = experiment.state()
            expected_state = {**initial, 'trigger': True}
            lab.require(row['onlyTriggerGranted'] and row['membershipsUnchangedWhileGranted']
                and row['stateWhileGranted'] == expected_state, 'temporary_grant_mismatch')
            attempt(label, expected)
        finally:
            experiment.psql("""set role unimarket_public_reader;
 revoke trigger on public.unimarket_public_products from postgres;
 reset role;""")
            row['stateAfterWithdrawal'] = experiment.state()
            row['aclRestored'] = experiment.read(VIEW_ACL_SQL) == original_acl
            row['membershipsRestored'] = experiment.read(MEMBERS_SQL) == original_members
            row['existingMetadataRestored'] = experiment.read(METADATA_SQL) == original_metadata
            row['dataUnchanged'] = experiment.snapshot() == original_data
            row['grantWithdrawn'] = row['stateAfterWithdrawal'] == initial
            lab.require(all(row[k] for k in ['aclRestored','membershipsRestored',
                'existingMetadataRestored','dataUnchanged','grantWithdrawn']), 'withdrawal_not_confirmed')
        if expected == '42710':
            row['previousCandidateObjectsPreserved'] = experiment.read(OBJECTS_SQL) == before_objects
            lab.require(row['previousCandidateObjectsPreserved'], 'existing_objects_changed_on_collision')

    cycle('successful_installation', '00000')
    objects = experiment.read(OBJECTS_SQL)
    report['functionOwnedByPostgres'] = objects['function']['owner'] == 'postgres'
    report['triggerInstalled'] = objects['trigger']['functionMatches'] and objects['trigger']['type'] == 93
    lab.require(report['functionOwnedByPostgres'] and report['triggerInstalled'], 'installed_objects_mismatch')
    cycle('failed_installation_collision', '42710')
    report['finalState'] = experiment.state()
    report['finalCounts'] = lab.counts(experiment.snapshot())
    report['status'] = 'passed_local'


def main():
    report = {'protocol': 'f03-permission-cycle-v1', 'status': 'preparing',
        'supabaseConnected': False, 'supabaseEquivalence': False, 'httpExecuted': False,
        'attempts': [], 'cycles': []}
    try:
        raw = CANDIDATE.read_bytes()
        report['candidateSHA256'] = hashlib.sha256(raw).hexdigest()
        lab.require(report['candidateSHA256'] == EXPECTED_HASH, 'candidate_hash_mismatch')
        lock = lab.validate_lock(json.loads((lab.ROOT / 'images.lock.json').read_text(encoding='utf8')))
        report['postgresImage'] = lock['postgres']['digest']
        with tempfile.TemporaryDirectory(prefix='f03-permission-cycle-config-') as config:
            experiment = CycleLab(lab.Docker(config), lock)
            try:
                validate(experiment, raw, report)
            except Exception as error:
                report['status'] = 'stopped'
                report.update(lab.error_fields(error, getattr(experiment, 'stage', 'local_preflight')))
            finally:
                report['verifiedVersions'] = experiment.report['verifiedVersions']
                try:
                    experiment.close()
                    report['labResourcesRemoved'] = True
                except Exception as error:
                    report['status'] = 'stopped'
                    report['labResourcesRemoved'] = False
                    report['cleanupDiagnostic'] = lab.error_fields(error, 'lab_cleanup')['diagnostic']
                report['candidateFileUnchanged'] = hashlib.sha256(CANDIDATE.read_bytes()).hexdigest() == EXPECTED_HASH
                name = experiment.run + '-permission-cycle.json'
                directory = lab.ROOT / 'results'
                directory.mkdir(exist_ok=True)
                with (directory / name).open('x', encoding='utf8') as output:
                    json.dump(report, output, indent=2)
                print(json.dumps({'reportFile': name, **report}))
        return 0 if report['status'] == 'passed_local' and report['candidateFileUnchanged'] else 2
    except Exception as error:
        print(json.dumps({'status': 'stopped', **lab.error_fields(error)}))
        return 2


if __name__ == '__main__':
    sys.exit(main())
