import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildIdentityPlan,DIAGNOSTIC_SELECT} from './identity-plan.mjs';

const root=dirname(fileURLToPath(import.meta.url));
function input(){return {profile:{target:'development',projectRef:'a'.repeat(20),host:`db.${'a'.repeat(20)}.supabase.co`,
  port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/public.pem',caSha256:'b'.repeat(64)},workspace:'C:/synthetic/work'};}

test('identity plan can only select db query, read-only and fixed SELECT',()=>{
  const plan=buildIdentityPlan(input());
  assert.deepEqual(plan.args.slice(0,2),['db','query']);
  assert.deepEqual(plan.args.slice(5),['--read-only','--output-format','json']);
  assert.equal(plan.stdin,DIAGNOSTIC_SELECT);
  assert.equal(createHash('sha256').update(plan.stdin).digest('hex'),'3f02a987e34247039fe91c6eb7585aed3f6c347670a7d84fa4111d3fbe50b7aa');
  assert.equal(plan.args.length,8);
  assert.equal(plan.env.PGSSLMODE,'verify-full');
  assert.equal(Object.hasOwn(plan.env,'PGPASSWORD'),false);
  assert.ok(Object.isFrozen(plan.args));
});
for(const [name,value] of [['mode','application'],['sql','select 2'],['args',['db','push']],['yes',true],['dryRun',true]]){
  test(`reject extra ${name} instead of dispatching elsewhere`,()=>{
    assert.throws(()=>buildIdentityPlan({...input(),[name]:value}),/unsupported_configuration/);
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
  walk(resolve(root,'prepare-identity-plan.mjs'));
  assert.deepEqual([...visited].map(p=>p.split(/[\\/]/).at(-1)).sort(),
    ['connection-profile.mjs','identity-plan.mjs','identity-query.mjs','prepare-identity-plan.mjs']);
});
test('SELECT is metadata only; CREATE is a privilege literal, not a statement',()=>{
  const withoutLiterals=DIAGNOSTIC_SELECT.replace(/'(?:''|[^'])*'/g,"''");
  assert.doesNotMatch(withoutLiterals,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|GRANT|REVOKE|TRUNCATE|CALL|DO)\b/i);
  assert.match(DIAGNOSTIC_SELECT,/FROM pg_catalog\.pg_roles/);
  assert.doesNotMatch(DIAGNOSTIC_SELECT,/FROM\s+(?:public\.|auth\.)/i);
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
  const entry=readFileSync(resolve(scripts,'prequery-identity-manual.ps1'),'utf8');
  const module=readFileSync(resolve(scripts,'identity-prequery.psm1'),'utf8');
  const transport=readFileSync(resolve(scripts,'explicit-process.psm1'),'utf8');
  for(const source of [entry,module,transport]){
    assert.doesNotMatch(source,/apply-mvp|explicit-db-channel\.psm1|Invoke-ExplicitLocalCli|New-ExplicitPlan|Copy-Item|supabase\/migrations|['"]push['"]|--yes|--dry-run/);
  }
  assert.match(entry,/identity-prequery\.psm1/);
  assert.match(module,/explicit-process\.psm1/);
  assert.match(module,/prepare-identity-plan\.mjs/);
  assert.doesNotMatch(transport,/Import-Module/);
});
