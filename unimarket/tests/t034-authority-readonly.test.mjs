import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { AUTHORITY_DIAGNOSTIC_SQL, TABLES, FLAGS, diagnoseAuthority, sanitizeAuthority } from '../scripts/t034-authority-readonly.mjs';

const ref='a'.repeat(20),origin=`https://${ref}.supabase.co`;
const scope={targetHash:createHash('sha256').update(origin).digest('hex')};
const env=()=>({SUPABASE_URL:origin,UNIMARKET_CONFIRMED_PROJECT_REF:ref,SUPABASE_ACCESS_TOKEN:'synthetic-test-token',UNIMARKET_TARGET:'development'});
const rows=()=>[{current_user:'postgres',session_user:'postgres',tables:TABLES.map(table=>({table,...Object.fromEntries(FLAGS.map(f=>[f,true]))}))}];
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
test('fixed SQL references only catalogs and known built-in metadata functions',()=>{
  const stripped=AUTHORITY_DIAGNOSTIC_SQL.replace(/'[^']*'/g,"''");
  assert.match(stripped,/^with expected/);assert.match(stripped,/current_user::text/);assert.match(stripped,/session_user::text/);
  assert.doesNotMatch(stripped,/\b(insert|update|delete|truncate|grant|revoke|alter|create|drop|do|call|execute|set)\b/i);
  assert.doesNotMatch(stripped,/\bpublic\.|\bauth\./i);
  assert.equal((AUTHORITY_DIAGNOSTIC_SQL.match(/;/g)||[]).length,1);
  assert.match(stripped,/pg_catalog\.has_table_privilege/);assert.match(stripped,/pg_catalog\.pg_class/);
  assert.match(AUTHORITY_DIAGNOSTIC_SQL,/pg_catalog\.has_table_privilege\(current_user,c\.oid,'INSERT'\)/);
});
test('same Management API channel sends exactly one fixed read_only query; no admin keys or Auth',async()=>{
  const calls=[],values=env();
  const result=await diagnoseAuthority(scope,values,async(url,init)=>{
    calls.push({url,init});
    assert.equal(init.redirect,'error');assert.equal(init.headers.Authorization,'Bearer synthetic-test-token');
    if(calls.length===1)return response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'});
    assert.equal(url,`https://api.supabase.com/v1/projects/${ref}/database/query`);
    assert.equal(init.method,'POST');assert.deepEqual(JSON.parse(init.body),{query:AUTHORITY_DIAGNOSTIC_SQL,read_only:true});
    return response(rows(),201);
  });
  assert.equal(calls.length,2);assert.equal(result.category,'metadata_read');assert.equal(result.current_user,'postgres');
  assert.equal(values.SUPABASE_ACCESS_TOKEN,undefined);assert.equal(values.SUPABASE_URL,undefined);
});
test('diagnostic displays false permissions without granting or attempting cleanup',async()=>{
  const data=rows();data[0].current_user='read_only_role';data[0].tables[0].delete=false;data[0].tables[0].insert=false;data[0].tables[1].owner_authority=false;
  let count=0;const r=await diagnoseAuthority(scope,env(),async()=>++count===1?response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'}):response(data));
  assert.equal(r.category,'metadata_read');assert.equal(count,2);assert.equal(r.tables[0].delete,false);assert.equal(r.tables[0].insert,false);
});
test('wrong development target stops before SQL',async()=>{
  let count=0;const r=await diagnoseAuthority(scope,env(),async()=>{count++;return response({name:'Other',ref,status:'ACTIVE_HEALTHY'});});
  assert.equal(count,1);assert.equal(r.category,'target_mismatch');
});
test('absent input stops before any request',async()=>{
  let count=0;const r=await diagnoseAuthority(scope,{},async()=>{count++;});assert.equal(count,0);assert.equal(r.category,'missing_or_invalid_input');
});
test('rejects unexpected response shapes and removes all private extra fields',()=>{
  assert.throws(()=>sanitizeAuthority({result:rows()}),/unexpected_response/);
  const data=rows();data[0].private='synthetic-secret';data[0].tables[0].owner='private-owner';
  const safe=JSON.stringify(sanitizeAuthority(data));assert.ok(!safe.includes('private'));assert.ok(!safe.includes('synthetic-secret'));
  data[0].tables[0].delete='true';assert.throws(()=>sanitizeAuthority(data),/unexpected_response/);
});
test('provider response code is allowlisted and full errors are never returned',async()=>{
  let count=0;const r=await diagnoseAuthority(scope,env(),async()=>++count===1?response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'}):
    response({code:'42501',message:'private database response',details:'synthetic-secret'},403));
  assert.equal(r.providerCode,'42501');assert.equal(r.httpStatus,403);assert.ok(!JSON.stringify(r).includes('private'));assert.ok(!JSON.stringify(r).includes('synthetic-secret'));
});
test('arbitrary provider strings are discarded',async()=>{
  let count=0;const r=await diagnoseAuthority(scope,env(),async()=>++count===1?response({name:'UniMarket Desarrollo',ref,status:'ACTIVE_HEALTHY'}):response({code:'synthetic-secret'},400));
  assert.equal(r.providerCode,null);
});
test('diagnostic module contains no filesystem mutator, environment-file loader, cleanup module or arbitrary SQL interface',async()=>{
  const source=await readFile(new URL('../scripts/t034-authority-readonly.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/writeFile|rename\(|unlink\(|createClient|resume-cleanup|cleanupMembersSql|dotenv|read_only:\s*false/);
  assert.match(source,/query:AUTHORITY_DIAGNOSTIC_SQL,read_only:true/);
});
