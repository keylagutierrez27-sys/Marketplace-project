"""Local-only alternative: PostgREST pre-request, never install a view trigger."""
import base64
import hashlib
import hmac
import http.client
import json
from pathlib import Path
import tempfile
import time
import re
import lab
from compose_prerequest import render_chain
from validate_permission_cycle import CycleLab, MEMBERS_SQL
from validate_candidate import METADATA_SQL

CANDIDATE = lab.ROOT.parents[1] / 'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'
PROTECTED = {
    'supabase/migrations/20261125000100_product_purchase_requests.sql': '1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4',
    'supabase/candidates/20261130000100_public_catalog_readonly_guard.sql': '4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3',
}
HOOK = 'unimarket_http_guard.pre_request_chain'
PREVIOUS_HOOK = 'f03_previous_guard.check_request'
MESSAGE = 'UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY'
JWT_SECRET = 'synthetic-local-prerequest-secret-at-least-32-characters'


def protected_hashes():
    for name, expected in PROTECTED.items():
        lab.require(hashlib.sha256((lab.ROOT.parents[1] / name).read_bytes()).hexdigest() == expected, 'protected_sql_hash_mismatch')


def token(role='authenticated'):
    encode = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=')
    header = encode(b'{"alg":"HS256","typ":"JWT"}')
    body = encode(json.dumps({'role': role, 'exp': int(time.time()) + 300}).encode())
    unsigned = header + b'.' + body
    return (unsigned + b'.' + encode(hmac.new(JWT_SECRET.encode(), unsigned, hashlib.sha256).digest())).decode()


class AlternativeLab(CycleLab):
    def start_api(self, guarded):
        if self.proxy:
            self.proxy.close(); self.proxy = None
        if self.api in self.started:
            self.docker.call('rm', '-f', self.api)
            self.started.remove(self.api)
        self.api = self.run + ('-guarded' if guarded else '-baseline')
        self.started.append(self.api)
        self.step('postgrest_start')
        self.docker.env['PGRST_DB_URI'] = f'postgres://f03_authenticator:f03-lab-only-synthetic@{self.pg}:5432/f03_lab'
        self.docker.env['PGRST_JWT_SECRET'] = JWT_SECRET
        try:
            options = ['run', '-d', '--pull=never', '--name', self.api, '--network', self.net,
                       '--label', 'unimarket.f03=' + self.run, '--read-only',
                       '-e', 'PGRST_DB_URI', '-e', 'PGRST_JWT_SECRET', '-e', 'PGRST_DB_ANON_ROLE=anon',
                       '-e', 'PGRST_DB_SCHEMAS=public', '-e', 'PGRST_SERVER_HOST=0.0.0.0', '-e', 'PGRST_SERVER_PORT=3000']
            options += ['-e', 'PGRST_DB_PRE_REQUEST=' + (HOOK if guarded else PREVIOUS_HOOK)]
            self.docker.call(*options, self.lock['postgrest']['digest'])
        finally:
            self.docker.env.pop('PGRST_DB_URI'); self.docker.env.pop('PGRST_JWT_SECRET')
        self.bind_postgrest()
        for _ in range(50):
            try:
                self.read_check()
                return
            except (lab.LabError, OSError):
                time.sleep(.2)
        raise lab.LabError('postgrest_not_ready')

    def http(self, method, path='/unimarket_public_products', body=None, authenticated=False, role=None, prior_deny=False):
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        headers = {'Content-Type': 'application/json', 'Prefer': 'return=representation'}
        if authenticated or role:
            headers['Authorization'] = 'Bearer ' + token(role or 'authenticated')
        if prior_deny:
            headers['X-F03-Prior-Deny'] = 'yes'
        try:
            connection.request(method, path, body=json.dumps(body) if body is not None else None, headers=headers)
            response = connection.getresponse()
            raw = response.read(1024 * 1024)
            try: data = json.loads(raw) if raw else None
            except ValueError: data = None
            return response.status, data
        finally:
            connection.close()

    def stable(self):
        previous = self.read("""select jsonb_agg(jsonb_build_object('definition',pg_get_functiondef(p.oid),
 'owner',pg_get_userbyid(p.proowner),'acl',p.proacl::text,'config',p.proconfig,'securityDefiner',p.prosecdef) order by p.oid)
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='f03_previous_guard'""")
        return self.read(METADATA_SQL), self.read(MEMBERS_SQL), self.snapshot(), self.state(), previous

    def context_probe(self, role, method, path):
        quote = lambda value: "'" + value.replace("'", "''") + "'"
        text = ("\\set ON_ERROR_STOP off\n\\set VERBOSITY sqlstate\nbegin;\nset local role " + role + ";\n"
                + "select pg_catalog.set_config('request.method'," + quote(method) + ",true);\n"
                + "select pg_catalog.set_config('request.path'," + quote(path) + ",true);\n"
                + "select unimarket_http_guard.require_anonymous_read_only();\n"
                + "\\echo F03_CONTEXT_STATE :SQLSTATE\nrollback;\n")
        result = self.psql(text, strict=False, operation='sql_probe')
        codes = re.findall(r'^F03_CONTEXT_STATE ([A-Z0-9]{5})\s*$', result.stdout, re.M)
        lab.require(result.returncode == 0 and len(codes) == 1, 'context_probe_failed')
        return codes[0]


def validate(experiment, raw, report):
    experiment.database_only()
    # Synthetic initial fixture only; no membership/owner changes after baseline.
    experiment.psql("""grant create on database f03_lab to postgres;
 grant authenticated,service_role to f03_authenticator;
 create function public.f03_prior_context() returns boolean language sql security invoker set search_path='' as 'select true';
 revoke all on function public.f03_prior_context() from public;
 grant execute on function public.f03_prior_context() to anon,authenticated,service_role;
 create schema f03_previous_guard;
 revoke all on schema f03_previous_guard from public;
 grant usage on schema f03_previous_guard to anon,authenticated,service_role;
 create function f03_previous_guard.check_request() returns void language plpgsql security invoker as $$
 begin
   if not f03_prior_context() then raise exception 'F03_PRIOR_CONTEXT_FAILED'; end if;
   perform pg_catalog.set_config('f03.previous_called','yes',true);
   if (pg_catalog.current_setting('request.headers',true)::jsonb ->> 'x-f03-prior-deny')='yes' then
     raise exception using errcode='42501',message='F03_PREVIOUS_HOOK_DENIED';
   end if;
 end;
 $$;
 revoke all on function f03_previous_guard.check_request() from public;
 grant execute on function f03_previous_guard.check_request() to anon,authenticated,service_role;
 create function public.f03_readonly_control() returns boolean language sql security invoker set search_path=''
 as $$select pg_catalog.current_setting('f03.previous_called',true)='yes'$$;
 create function public.unimarket_public_products() returns boolean language sql security invoker set search_path=''
 as $$select pg_catalog.current_setting('f03.previous_called',true)='yes'$$;
 revoke all on function public.f03_readonly_control(),public.unimarket_public_products() from public;
 grant execute on function public.f03_readonly_control(),public.unimarket_public_products() to anon,authenticated,service_role;""")
    report['initialMigrator'] = experiment.state()
    lab.require(report['initialMigrator']['superuser'] is False and report['initialMigrator']['trigger'] is False,
                'migrator_authority_not_reproduced')
    baseline = experiment.stable()
    lab.require(lab.counts(baseline[2]) == {'members': 4, 'products': 4, 'requests': 3}, 'fixture_counts_mismatch')
    specs = [
        ('catalog_post','POST','/unimarket_public_products',lab.BODY,None,False,True),
        ('catalog_patch','PATCH','/unimarket_public_products?id=eq.'+lab.PRODUCT,{'title':'Denied'},None,False,True),
        ('catalog_delete','DELETE','/unimarket_public_products?id=eq.'+lab.PRODUCT,None,None,False,True),
        ('encoded_catalog','POST','/%75nimarket_public_products',lab.BODY,None,False,True),
        ('catalog_get','GET','/unimarket_public_products',None,None,False,False),
        ('catalog_head','HEAD','/unimarket_public_products',None,None,False,False),
        ('rpc_post_anon','POST','/rpc/f03_readonly_control',{},None,False,False),
        ('rpc_same_name','POST','/rpc/unimarket_public_products',{},None,False,False),
        ('rpc_authenticated','POST','/rpc/f03_readonly_control',{},'authenticated',False,False),
        ('rpc_service_control','POST','/rpc/f03_readonly_control',{},'service_role',False,False),
        ('other_post','POST','/unimarket_products',lab.BODY,None,False,False),
        ('other_patch','PATCH','/unimarket_products?id=eq.'+lab.PRODUCT,{'title':'Denied'},None,False,False),
        ('other_delete','DELETE','/unimarket_products?id=eq.'+lab.PRODUCT,None,None,False,False),
        ('other_route','POST','/unimarket_public_products_extra',{},None,False,False),
        ('trailing_slash','POST','/unimarket_public_products/',lab.BODY,None,False,False),
        ('put_pass_through','PUT','/unimarket_public_products?id=eq.'+lab.PRODUCT,lab.BODY,None,False,False),
        ('authenticated_catalog_post','POST','/unimarket_public_products',lab.BODY,'authenticated',False,False),
        ('previous_deny_rpc','POST','/rpc/f03_readonly_control',{},None,True,False),
        ('previous_deny_catalog','POST','/unimarket_public_products',lab.BODY,None,True,False),
        ('previous_deny_get','GET','/unimarket_public_products',None,None,True,False),
    ]
    def exercise(spec):
        name,method,path,body,role,prior_deny,_ = spec
        before = experiment.snapshot()
        status,data = experiment.http(method,path,body,role=role,prior_deny=prior_deny)
        lab.require(before == experiment.snapshot(),'http_changed_data')
        return status,data
    experiment.start_api(False)  # Existing hook is active even in baseline.
    observations = {}
    for spec in specs:
        status,data = exercise(spec)
        observations[spec[0]] = status,data
        if spec[0] in ('catalog_post','catalog_patch','catalog_delete'):
            lab.require(status == 500 and data.get('code') == '55000','baseline_not_reproduced')
    report['baselineWithPreviousHook'] = {key:{'http':value[0],'code':value[1].get('code') if isinstance(value[1],dict) else None}
                                          for key,value in observations.items()}
    result = experiment.psql_as(raw.decode('utf8'),'postgres',strict=False)
    diagnostic = lab.sanitized_failure('schema_setup','sql_schema',result.returncode,result.stdout,result.stderr)
    report['installation'] = {'exitCode':result.returncode,'sqlstate':diagnostic['sqlstate'] if result.returncode else '00000'}
    lab.require(result.returncode == 0,'new_candidate_installation_failed')
    lab.require(experiment.stable() == baseline,'existing_metadata_or_data_changed')
    # The real prior hook is unknown; only the explicitly identified synthetic one is composed here.
    chain_sql = render_chain('f03_previous_guard','check_request')
    report['syntheticCompositionSqlSha256'] = hashlib.sha256(chain_sql.encode()).hexdigest()
    result = experiment.psql_as(chain_sql,'postgres',strict=False)
    diagnostic = lab.sanitized_failure('schema_setup','sql_schema',result.returncode,result.stdout,result.stderr)
    report['composition'] = {'exitCode':result.returncode,'sqlstate':diagnostic['sqlstate'] if result.returncode else '00000'}
    lab.require(result.returncode == 0,'reviewed_chain_creation_failed')
    experiment.start_api(True)
    report['activationMode'] = 'reviewed_previous_hook_first_then_catalog_guard'
    report['publicGet'] = experiment.read_check()
    for spec in specs:
        name,method,path,body,role,prior_deny,targeted = spec
        status,data = exercise(spec)
        matched = isinstance(data,dict) and data.get('code') == '42501' and data.get('message') == MESSAGE
        prior_matched = isinstance(data,dict) and data.get('message') == 'F03_PREVIOUS_HOOK_DENIED'
        row = {'case':name,'method':method,'role':role or 'anon','http':status,
               'code':data.get('code') if isinstance(data,dict) else None,
               'newGuardDenied':matched,'previousHookDenied':prior_matched,'unchanged':True}
        report['cases'].append(row)
        if targeted:
            lab.require(status == 401 and matched,'catalog_guard_missing')
        else:
            old_status,old_data = observations[name]
            lab.require(status == old_status and data == old_data and not matched,'non_target_or_previous_hook_regression')
            row['sameAsPreviousHookBaseline'] = True
        if name.startswith('rpc_'):
            lab.require(status == 200 and data is True,'previous_hook_not_executed_or_rpc_blocked')
        if prior_deny:
            lab.require(status == 401 and prior_matched,'previous_denial_lost')
    vectors = [
        ('anon_post','anon','POST','/unimarket_public_products','42501'),
        ('anon_patch','anon','PATCH','/unimarket_public_products','42501'),
        ('anon_delete','anon','DELETE','/unimarket_public_products','42501'),
        ('get','anon','GET','/unimarket_public_products','00000'),
        ('head','anon','HEAD','/unimarket_public_products','00000'),
        ('put','anon','PUT','/unimarket_public_products','00000'),
        ('rpc','anon','POST','/rpc/unimarket_public_products','00000'),
        ('other','anon','POST','/unimarket_products','00000'),
        ('similar','anon','POST','/unimarket_public_products_extra','00000'),
        ('authenticated','authenticated','POST','/unimarket_public_products','00000'),
        ('service_control','service_role','POST','/unimarket_public_products','00000'),
        ('gateway_path','anon','POST','/rest/v1/unimarket_public_products','42501'),
        ('encoded','anon','POST','/%75nimarket_public_products','42501'),
        ('double_encoded','anon','POST','/%2575nimarket_public_products','00000'),
        ('trailing','anon','POST','/unimarket_public_products/','00000'),
    ]
    report['scopeContexts'] = []
    for name,role,method,path,expected in vectors:
        actual = experiment.context_probe(role,method,path)
        report['scopeContexts'].append({'case':name,'sqlstate':actual})
        lab.require(actual == expected,'context_scope_mismatch')
    report['guardNotExposedAsRpc'] = experiment.http('POST','/rpc/require_anonymous_read_only',{},authenticated=True)[0] == 404
    report['chainNotExposedAsRpc'] = experiment.http('POST','/rpc/pre_request_chain',{},authenticated=True)[0] == 404
    lab.require(report['guardNotExposedAsRpc'] and report['chainNotExposedAsRpc'],'private_guard_exposure')
    report['directSqlStates'] = {method:experiment.sql_probe(method) for method in ['POST','PATCH','DELETE']}
    lab.require(set(report['directSqlStates'].values()) == {'55000'},'unexpected_direct_sql_semantics')
    after = experiment.stable()
    for key,index in [('existingMetadataAclRlsUnchanged',0),('membershipsUnchanged',1),('dataUnchanged',2),
                      ('migratorUnchanged',3),('previousHookUnchanged',4)]:
        report[key] = baseline[index] == after[index]
        lab.require(report[key],'existing_state_changed')
    report['finalMigrator'] = after[3]
    report['newGuard'] = experiment.read("""select json_build_object('owner',pg_get_userbyid(p.proowner),
 'securityDefiner',p.prosecdef,'searchPathEmpty',p.proconfig=array['search_path=""'],
 'anonViewDml',has_table_privilege('anon','public.unimarket_public_products','INSERT')
  or has_table_privilege('anon','public.unimarket_public_products','UPDATE')
  or has_table_privilege('anon','public.unimarket_public_products','DELETE'),
 'anonSchemaCreate',has_schema_privilege('anon','unimarket_http_guard','CREATE'),
 'chainKeepsAmbientSearchPath',(select proconfig is null from pg_proc where oid='unimarket_http_guard.pre_request_chain()'::regprocedure))
 from pg_proc p where p.oid='unimarket_http_guard.require_anonymous_read_only()'::regprocedure""")
    lab.require(report['newGuard']['owner'] == 'postgres' and not report['newGuard']['securityDefiner'] and
                report['newGuard']['searchPathEmpty'] and not report['newGuard']['anonViewDml'] and
                not report['newGuard']['anonSchemaCreate'] and report['newGuard']['chainKeepsAmbientSearchPath'],
                'guard_security_mismatch')


def main():
    experiment = None
    report = {'status': 'stopped', 'supabaseContacted': False, 'supabaseEquivalence': False, 'cases': [],
              'labResourcesRemoved': False, 'F03': 'failed', 'runState': 'blocked', 'T034': 'pending'}
    try:
        protected_hashes()
        raw = CANDIDATE.read_bytes()
        report['candidateSha256'] = hashlib.sha256(raw).hexdigest()
        with tempfile.TemporaryDirectory(prefix='f03-prerequest-empty-config-') as config:
            docker = lab.Docker(config)
            lock = lab.validate_lock(json.loads((lab.ROOT / 'images.lock.json').read_text()))
            experiment = AlternativeLab(docker, lock)
            try:
                docker.version(lock['postgrest']['digest'], 'postgrest')
                experiment.report['verifiedVersions']['postgrest'] = lab.VERSIONS['postgrest']
                validate(experiment, raw, report)
                report['verifiedVersions'] = experiment.report['verifiedVersions']
                report['status'] = 'passed_local_prerequest_alternative'
            finally:
                experiment.close()
                report['labResourcesRemoved'] = True
        protected_hashes()
    except Exception as error:
        report['status'] = 'stopped'
        report['category'] = str(error) if isinstance(error, lab.LabError) else 'local_unclassified'
        report['diagnostic'] = getattr(error, 'diagnostic', None)
    print(json.dumps(report, indent=2))
    return 0 if report['status'] == 'passed_local_prerequest_alternative' else 1


if __name__ == '__main__':
    raise SystemExit(main())
