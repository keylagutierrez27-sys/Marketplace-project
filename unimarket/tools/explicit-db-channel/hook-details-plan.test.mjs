import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildHookDetailsPlan,HOOK_DETAILS_SELECT} from './hook-details-plan.mjs';

const root=dirname(fileURLToPath(import.meta.url));
function input(){return {profile:{target:'development',projectRef:'a'.repeat(20),host:`db.${'a'.repeat(20)}.supabase.co`,
  port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/public.pem',caSha256:'b'.repeat(64)},workspace:'C:/synthetic/work'};}

test('hook plan can only select db query, read-only and fixed SELECT',()=>{
  const plan=buildHookDetailsPlan(input());
  assert.deepEqual(plan.args.slice(0,2),['db','query']);
  assert.deepEqual(plan.args.slice(5),['--read-only','--output-format','json']);
  assert.equal(plan.stdin,HOOK_DETAILS_SELECT);
  assert.equal(createHash('sha256').update(plan.stdin).digest('hex'),'4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb');
  assert.equal(plan.args.length,8);
  assert.equal(plan.env.PGSSLMODE,'verify-full');
  assert.equal(Object.hasOwn(plan.env,'PGPASSWORD'),false);
  assert.ok(Object.isFrozen(plan.args));
});
for(const [name,value] of [['mode','application'],['sql','select 2'],['args',['db','push']],['yes',true],['dryRun',true]]){
  test(`reject extra ${name} instead of dispatching elsewhere`,()=>{
    assert.throws(()=>buildHookDetailsPlan({...input(),[name]:value}),/unsupported_configuration/);
  });
}
test('transitive JS imports exclude application facade and entrypoint',()=>{
  const visited=new Set();
  function walk(file){
    if(visited.has(file))return;visited.add(file);
    const source=readFileSync(file,'utf8');
    assert.doesNotMatch(source,/['"]push['"]|buildPasswordFreePlan|prepare-plan\.mjs|channel\.mjs/);
    for(const match of source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g))walk(resolve(dirname(file),match[1]));
  }
  walk(resolve(root,'prepare-hook-details-plan.mjs'));
  assert.deepEqual([...visited].map(p=>p.split(/[\\/]/).at(-1)).sort(),
    ['connection-profile.mjs','hook-details-plan.mjs','hook-details-query.mjs','prepare-hook-details-plan.mjs']);
});
test('SELECT is metadata only; CREATE is a privilege literal, not a statement',()=>{
  const withoutLiterals=HOOK_DETAILS_SELECT.replace(/'(?:''|[^'])*'/g,"''");
  assert.doesNotMatch(withoutLiterals,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|GRANT|REVOKE|TRUNCATE|CALL|DO)\b/i);
  assert.match(HOOK_DETAILS_SELECT,/FROM pg_catalog\.pg_roles/);
  assert.match(HOOK_DETAILS_SELECT,/pg_catalog\.pg_db_role_setting/);
  assert.match(HOOK_DETAILS_SELECT,/m\.admin_option/);
  assert.match(HOOK_DETAILS_SELECT,/current_database\(\)/);
  assert.doesNotMatch(HOOK_DETAILS_SELECT,/pg_read_file|pg_read_binary_file|pg_notify|set_config|dblink/i);
  assert.doesNotMatch(HOOK_DETAILS_SELECT,/FROM\s+(?:public\.|auth\.)/i);
});
test('pinned installed CLI read-only wrapper uses BEGIN READ ONLY and ROLLBACK (static only)',()=>{
  const binary=readFileSync(resolve(root,'../../node_modules/@supabase/cli-windows-x64/bin/supabase.exe'));
  assert.equal(createHash('sha256').update(binary).digest('hex'),'8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa');
  const start=binary.indexOf(Buffer.from('oWo=(e,n)=>'));
  assert.ok(start>=0);
  const wrapper=binary.subarray(start,start+350).toString();
  assert.match(wrapper,/queryRaw\("BEGIN READ ONLY"\)/);
  assert.match(wrapper,/SET LOCAL lock_timeout/);
  assert.match(wrapper,/queryRaw\("ROLLBACK"\)/);
});
test('PowerShell dependency chain imports only prequery module and neutral transport',()=>{
  const scripts=resolve(root,'../../scripts');
  const entry=readFileSync(resolve(scripts,'prequery-hook-details-manual.ps1'),'utf8');
  const module=readFileSync(resolve(scripts,'hook-details-prequery.psm1'),'utf8');
  const transport=readFileSync(resolve(scripts,'explicit-process.psm1'),'utf8');
  for(const source of [entry,module,transport]){
    assert.doesNotMatch(source,/apply-mvp|explicit-db-channel\.psm1|Invoke-ExplicitLocalCli|New-ExplicitPlan|Copy-Item|supabase\/migrations|['"]push['"]|--yes|--dry-run/);
  }
  assert.match(entry,/hook-details-prequery\.psm1/);
  assert.match(module,/explicit-process\.psm1/);
  assert.match(module,/prepare-hook-details-plan\.mjs/);
  assert.doesNotMatch(transport,/Import-Module/);
});

test('details resolves catalogs only, never invokes the hook or reload function',()=>{
 assert.match(HOOK_DETAILS_SELECT,/pg_catalog\.pg_proc/);
 assert.match(HOOK_DETAILS_SELECT,/pg_catalog\.aclexplode/);
 assert.match(HOOK_DETAILS_SELECT,/has_schema_privilege/);
 assert.match(HOOK_DETAILS_SELECT,/has_function_privilege/);
 assert.match(HOOK_DETAILS_SELECT,/pg_catalog\.pg_parameter_acl/);
 assert.doesNotMatch(HOOK_DETAILS_SELECT,/SELECT\s+pg_catalog\.pg_reload_conf\s*\(/i);
 assert.doesNotMatch(HOOK_DETAILS_SELECT,/pg_notify|set_config|pg_read_file|pg_get_functiondef/);
 assert.match(HOOK_DETAILS_SELECT,/prokind='f'/);
 assert.match(HOOK_DETAILS_SELECT,/other_role/);
});
