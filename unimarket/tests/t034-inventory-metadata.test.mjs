import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {TABLES,FLAGS,METADATA_SQL,sanitizeMetadata,diagnoseMetadata,main} from '../scripts/t034-inventory-metadata.mjs';
const ref='a'.repeat(20),origin=`https://${ref}.supabase.co`;
const env=()=>({SUPABASE_URL:origin,UNIMARKET_CONFIRMED_PROJECT_REF:ref,SUPABASE_ACCESS_TOKEN:'synthetic-test-only',UNIMARKET_TARGET:'development'});
const rows=()=>TABLES.map(table=>({table,current_user:'supabase_read_only_user',session_user:'supabase_read_only_user',rolbypassrls:false,
  relrowsecurity:true,relforcerowsecurity:false,row_security_active:true,select:true}));
const response=(v,status=200)=>new Response(JSON.stringify(v),{status});
test('fixed metadata query has no business FROM, mutation or caller-provided SQL',()=>{
  const stripped=METADATA_SQL.replace(/'[^']*'/g,"''");
  assert.doesNotMatch(stripped,/\b(insert|update|delete|truncate|grant|revoke|alter|create|drop|do|call|execute|set)\b/i);
  assert.doesNotMatch(stripped,/\b(public|auth)\./i);
  assert.equal((METADATA_SQL.match(/;/g)||[]).length,1);
  for(const x of ['pg_catalog.pg_roles','pg_catalog.pg_class','pg_catalog.pg_namespace','pg_catalog.row_security_active','pg_catalog.has_table_privilege'])assert.ok(METADATA_SQL.includes(x));
});
test('same endpoint: target GET then exactly one metadata POST with read_only true',async()=>{
  let calls=0;const input=env();
  const result=await diagnoseMetadata(input,async(url,init)=>{
    calls++;assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
    assert.equal(init.headers.Authorization,'Bearer synthetic-test-only');
    if(calls===1){assert.equal(url,`https://api.supabase.com/v1/projects/${ref}`);assert.equal(init.method,undefined);return response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'});}
    assert.equal(url,`https://api.supabase.com/v1/projects/${ref}/database/query`);
    assert.equal(init.method,'POST');assert.deepEqual(JSON.parse(init.body),{query:METADATA_SQL,read_only:true});return response(rows());
  });
  assert.equal(calls,2);assert.equal(result.category,'metadata_read');
  assert.ok(result.tables.every(t=>t.row_security_active===true));assert.equal(input.SUPABASE_ACCESS_TOKEN,undefined);
});
test('sanitizer emits only fixed roles, table labels and requested booleans',()=>{
  const input=rows();input[0].private='synthetic-private';input[0].token='synthetic-token';
  const safe=sanitizeMetadata(input);assert.deepEqual(Object.keys(safe),['current_user','session_user','rolbypassrls','tables']);
  assert.deepEqual(Object.keys(safe.tables[0]),['table',...FLAGS]);
  assert.doesNotMatch(JSON.stringify(safe),/synthetic-private|synthetic-token/);
});
test('missing tables and nonboolean/contradicting roles fail closed',()=>{
  for(const mutate of [x=>x.pop(),x=>x[0].relrowsecurity=null,x=>x[0].select='true',x=>x[0].current_user='other',x=>x[0].table=x[1].table]){
    const x=rows();mutate(x);assert.throws(()=>sanitizeMetadata(x),/metadata_unconfirmed/);
  }
});
test('missing inputs and mismatched destination stop before metadata',async()=>{
  let calls=0;assert.equal((await diagnoseMetadata({},async()=>calls++)).category,'invalid_input');assert.equal(calls,0);
  const r=await diagnoseMetadata(env(),async()=>{calls++;return response({name:'Other',ref,status:'ACTIVE_HEALTHY'});});
  assert.equal(r.category,'target_mismatch');assert.equal(calls,1);
});
test('provider/connection errors never include private response or exception',async()=>{
  for(const fail of [async()=>response({message:'synthetic-private'},403),async()=>{throw new Error('synthetic-private');},async()=>new Response('synthetic-private')]){
    let calls=0;const r=await diagnoseMetadata(env(),async()=>++calls===1?response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'}):fail());
    assert.equal(calls,2);assert.ok(['provider_rejected','connection_failed','invalid_response'].includes(r.category));assert.doesNotMatch(JSON.stringify(r),/synthetic-private|synthetic-test-only/);
  }
});
test('CheckOnly performs no fetch and needs neither credentials nor manifest',async()=>{
  assert.deepEqual(await main(['--check-only'],{},()=>assert.fail('network forbidden')),{category:'ready_readonly',remoteExecuted:false});
  const p=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-inventory-metadata-manual.ps1','-CheckOnly'],{encoding:'utf8',cwd:new URL('../',import.meta.url),timeout:15000});
  assert.equal(p.status,0);assert.deepEqual(JSON.parse(p.stdout),{category:'ready_readonly',remoteExecuted:false});
});
test('diagnostic has no mutation/SDK/env-file path and launcher isolates secrets',async()=>{
  const source=await readFile(new URL('../scripts/t034-inventory-metadata.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/writeFile|readFile|unlink|createClient|dotenv|read_only:\s*false|newManifest|createPhasedJournal/);
  const ps=await readFile(new URL('../scripts/t034-inventory-metadata-manual.ps1',import.meta.url),'utf8');
  assert.match(ps,/Read-T034Hidden/);assert.match(ps,/Environment\.Clear\(\)/);assert.match(ps,/values\.Clear\(\)/);assert.match(ps,/SUPABASE_TELEMETRY_DISABLED.*'1'/);
  assert.doesNotMatch(ps,/t034-phased|SUPABASE_PUBLISHABLE_KEY|DATABASE_URL|service_role/);
});
