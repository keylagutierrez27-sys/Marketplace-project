"""Apply the exact reviewed candidate ONLY in an isolated, disposable local lab."""
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile
import time
import lab

CANDIDATE = lab.ROOT.parents[1] / 'supabase/candidates/20261130000100_public_catalog_readonly_guard.sql'
EXPECTED_HASH = '4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3'
FUNCTION = 'unimarket_private.reject_public_product_write()'
TRIGGER = 'unimarket_public_products_read_only'
METADATA_SQL = """select jsonb_build_object(
 'relations',(select jsonb_agg(jsonb_build_object('name',c.relname,'owner',pg_get_userbyid(c.relowner),
   'acl',c.relacl::text,'options',c.reloptions,'rls',c.relrowsecurity,'forced',c.relforcerowsecurity) order by c.relname)
   from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
   and c.relname in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests','unimarket_public_products')),
 'view',pg_get_viewdef('public.unimarket_public_products'::regclass,true),
 'columns',(select jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'acl',attacl::text) order by attnum)
   from pg_attribute where attrelid='public.unimarket_public_products'::regclass and attnum>0 and not attisdropped),
 'baseColumnAcl',(select jsonb_agg(jsonb_build_object('table',c.relname,'name',a.attname,'acl',a.attacl::text) order by c.relname,a.attnum)
   from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid
   where n.nspname='public' and c.relname in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')
   and a.attnum>0 and not a.attisdropped),
 'policies',(select jsonb_agg(to_jsonb(p) order by tablename,policyname) from pg_policies p where schemaname='public'),
 'defaults',(select jsonb_agg(to_jsonb(d) order by oid) from pg_default_acl d),
 'existingTriggers',(select jsonb_agg(pg_get_triggerdef(t.oid) order by t.tgrelid,t.tgname) from pg_trigger t
   join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and not t.tgisinternal
   and not(c.relname='unimarket_public_products' and t.tgname='unimarket_public_products_read_only')),
 'effectiveAcl',(select jsonb_agg(jsonb_build_object('role',r.name,'table',c.relname,'privilege',v.name,
   'allowed',has_table_privilege(r.name,c.oid,v.name)) order by r.name,c.relname,v.name)
   from (values('anon'),('authenticated'),('service_role'),('unimarket_public_reader')) r(name)
   cross join (values('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRIGGER')) v(name)
   cross join pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
   and c.relname in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests','unimarket_public_products')))
"""
OBJECTS_SQL = """select jsonb_build_object(
 'function',(select jsonb_build_object('owner',pg_get_userbyid(proowner),'securityDefiner',prosecdef,
   'config',proconfig,'acl',proacl::text,'body',prosrc,'kind',prokind,'returnType',prorettype::regtype::text)
   from pg_proc where oid=to_regprocedure('unimarket_private.reject_public_product_write()')),
 'trigger',(select jsonb_build_object('definition',pg_get_triggerdef(oid),'type',tgtype,'enabled',tgenabled,
   'functionMatches',tgfoid=to_regprocedure('unimarket_private.reject_public_product_write()'))
   from pg_trigger where tgrelid='public.unimarket_public_products'::regclass and tgname='unimarket_public_products_read_only'))
"""


def validate(experiment, raw, report):
    def data(sql):
        return experiment.json_sql(sql, 'sql_snapshot')

    def stage(name):
        report['validationStage'] = name
        experiment.step('schema_setup')

    def attempt(name, actor, state):
        stage(name)
        before = data(METADATA_SQL), data(OBJECTS_SQL), experiment.snapshot()
        # Candidate body is unmodified: the role selection is a separate preceding statement.
        result = experiment.psql('set role ' + actor + ';\n' + raw.decode('utf8'), strict=False, operation='sql_schema')
        diagnostic = lab.sanitized_failure('schema_setup', 'sql_schema', result.returncode, result.stdout, result.stderr)
        after = data(METADATA_SQL), data(OBJECTS_SQL), experiment.snapshot()
        row = {'case': name, 'actor': actor, 'exitCode': result.returncode,
               'sqlstate': diagnostic['sqlstate'] if result.returncode else '00000',
               'metadataUnchanged': before[0] == after[0], 'objectsUnchanged': before[1] == after[1],
               'dataUnchanged': before[2] == after[2]}
        report['installationCases'].append(row)
        if state is not None:
            lab.require(result.returncode != 0 and row['sqlstate'] == state and all(
                row[k] for k in ['metadataUnchanged', 'objectsUnchanged', 'dataUnchanged']), 'negative_case_failed')
        else:
            lab.require(result.returncode == 0 and row['metadataUnchanged'] and row['dataUnchanged'], 'candidate_installation_failed')
        return after

    stage('local_startup')
    experiment.start()
    stage('prepare_candidate_roles')
    experiment.psql((lab.ROOT / 'candidate-setup.sql').read_text(encoding='utf8'), operation='sql_schema')
    base_metadata = data(METADATA_SQL)
    base_snapshot = experiment.snapshot()
    report['initialCounts'] = lab.counts(base_snapshot)
    lab.require(report['initialCounts'] == {'members': 4, 'products': 4, 'requests': 3}, 'fixture_counts_mismatch')
    lab.require(data(OBJECTS_SQL) == {'function': None, 'trigger': None}, 'initial_collision')

    attempt('unauthorized_migrator', 'f03_unprivileged', '42501')
    lab.require(data(OBJECTS_SQL) == {'function': None, 'trigger': None}, 'partial_objects_after_denial')

    stage('prepare_function_collision')
    experiment.psql("create function unimarket_private.reject_public_product_write() returns trigger language plpgsql as $$ begin raise exception using errcode='42501'; end; $$;")
    attempt('function_collision', 'f03_migrator', '42710')
    experiment.psql('drop function unimarket_private.reject_public_product_write();')

    stage('prepare_trigger_collision')
    experiment.psql("""create function unimarket_private.f03_collision() returns trigger language plpgsql as $$
 begin raise exception using errcode='42501'; end; $$;
 create trigger unimarket_public_products_read_only instead of insert on public.unimarket_public_products
 for each row execute function unimarket_private.f03_collision();""")
    attempt('trigger_collision', 'f03_migrator', '42710')
    experiment.psql('drop trigger unimarket_public_products_read_only on public.unimarket_public_products; drop function unimarket_private.f03_collision();')

    stage('verify_before_success')
    lab.require(data(METADATA_SQL) == base_metadata and experiment.snapshot() == base_snapshot, 'baseline_changed')
    lab.require(data(OBJECTS_SQL) == {'function': None, 'trigger': None}, 'collision_fixture_remaining')
    _, objects, _ = attempt('authorized_non_superuser', 'f03_migrator', None)
    function, trigger = objects['function'], objects['trigger']
    config = function['config'] if function else []
    report['installedObjects'] = {
        'functionOwnerIsMigrator': bool(function and function['owner'] == 'f03_migrator'),
        'securityInvoker': bool(function and function['securityDefiner'] is False),
        'emptySearchPath': len(config) == 1 and config[0] in ['search_path=', 'search_path=""'],
        'returnsTrigger': bool(function and function['returnType'] == 'trigger'),
        'triggerThreeEventsInsteadOfRow': bool(trigger and trigger['type'] == 93 and trigger['enabled'] == 'O' and trigger['functionMatches'])}
    lab.require(all(report['installedObjects'].values()), 'installed_objects_mismatch')
    execution = data("""select jsonb_object_agg(name,has_function_privilege(name,
 'unimarket_private.reject_public_product_write()','EXECUTE'))
 from(values('anon'),('authenticated'),('service_role'),('unimarket_public_reader')) r(name)""")
    report['apiFunctionExecute'] = execution
    lab.require(all(v is False for v in execution.values()), 'function_execute_not_revoked')
    report['existingMetadataUnchanged'] = data(METADATA_SQL) == base_metadata
    experiment.privileges()
    lab.require(report['existingMetadataUnchanged'], 'existing_metadata_changed')

    stage('postgrest_schema_refresh')
    experiment.docker.call('restart', experiment.api)
    experiment.bind_postgrest()
    for _ in range(40):
        try:
            experiment.read_check()
            break
        except (lab.LabError, OSError):
            time.sleep(.5)
    else:
        raise lab.LabError('postgrest_not_ready')
    for method in lab.STATEMENTS:
        stage('anon_' + method)
        before = experiment.snapshot()
        status, body = experiment.request(method, lab.BODY if method == 'POST' else {'title': 'Denied'} if method == 'PATCH' else None)
        code = body.get('code') if isinstance(body, dict) else None
        code = code if isinstance(code, str) and re.fullmatch(r'(?:[A-Z0-9]{5}|PGRST[0-9]{3})', code) else None
        after = experiment.snapshot()
        row = {'method': method, 'http': status, 'providerCode': code,
               'before': lab.counts(before), 'afterHttp': lab.counts(after), 'httpUnchanged': before == after}
        report['httpCases'].append(row)
        lab.require(status in [401, 403] and code == '42501' and before == after, 'anon_http_failed')
        row['sqlstate'] = experiment.sql_probe(method)
        row['afterSql'] = lab.counts(experiment.snapshot())
        row['sqlUnchanged'] = before == experiment.snapshot()
        row['publicRead'] = experiment.read_check()
        lab.require(row['sqlstate'] == '42501' and row['sqlUnchanged'], 'anon_sql_failed')
        experiment.privileges()
    stage('final_comparison')
    report['finalMetadataUnchanged'] = data(METADATA_SQL) == base_metadata
    report['finalDataUnchanged'] = experiment.snapshot() == base_snapshot
    lab.require(report['finalMetadataUnchanged'] and report['finalDataUnchanged'], 'final_state_changed')
    report['status'] = 'passed_local'


def main():
    report = {'protocol': 'f03-exact-candidate-v1', 'status': 'preparing',
              'supabaseEquivalence': False, 'installationCases': [], 'httpCases': [],
              'anonTriggerExecutionInstrumented': False}
    experiment = None
    try:
        raw = CANDIDATE.read_bytes()
        report['candidateSHA256'] = hashlib.sha256(raw).hexdigest()
        lab.require(report['candidateSHA256'] == EXPECTED_HASH, 'candidate_hash_mismatch')
        lock = lab.validate_lock(json.loads((lab.ROOT / 'images.lock.json').read_text(encoding='utf8')))
        report['images'] = {k: lock[k]['digest'] for k in lab.TAGS}
        with tempfile.TemporaryDirectory(prefix='f03-candidate-docker-config-') as config:
            docker = lab.Docker(config)
            experiment = lab.Experiment(docker, lock)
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
                results = lab.ROOT / 'results'
                results.mkdir(exist_ok=True)
                report_name = experiment.run + '-candidate.json'
                with (results / report_name).open('x', encoding='utf8') as output:
                    json.dump(report, output, indent=2)
                print(json.dumps({'reportFile': report_name, **report}))
        return 0 if report['status'] == 'passed_local' and report['candidateFileUnchanged'] else 2
    except Exception as error:
        print(json.dumps({'status': 'stopped', **lab.error_fields(error)}))
        return 2


if __name__ == '__main__':
    sys.exit(main())
