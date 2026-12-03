import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {CANDIDATE_HASH,MARKER,hash,validateManifest,validateInventory,f03Requests,executeFlow} from './flow.mjs';
import {ACTIVATE_SQL,ROLLBACK_SQL,ACTIVATE_HASH,ROLLBACK_HASH} from './config-sql.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const candidate=readFileSync(path.join(ROOT,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'),'utf8');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(){
 const users=Object.fromEntries(['A','B','C','D','E'].map((a,i)=>[a,{id:id(i+1),state:'created'}]));
 const m={version:2,run:id(50),migrationHash:'1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4',targetHash:hash(`https://${'a'.repeat(20)}.supabase.co`),pending:null,cleanup:'not_started',users,
 members:['A','B','C','D'].map(a=>users[a].id),products:Object.fromEntries(['P_A','P_B','P_H','P_D'].map((a,i)=>[a,{id:id(10+i)}])),
 requests:Object.fromEntries(['R_A','R_R','R_H'].map((a,i)=>[a,{id:id(20+i)}])),attempts:Object.fromEntries(['R_A','R_R','R_H'].map((a,i)=>[a,id(30+i)])),
 unexpected:{members:[],products:[],requests:[]},cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,i<2?'observed':i===2?'failed':'not_run']))};
 const inv={members:m.members.map((user_id,i)=>({user_id,enabled:i!==3})),products:Object.entries(m.products).map(([a,x])=>({id:x.id,owner_id:users[({P_A:'A',P_B:'B',P_H:'A',P_D:'D'})[a]].id,title:`T034 ${a}`,description:'Publicación sintética de comprobación',category:'Prueba',condition_description:'Prueba sintética',price_amount:'1.23',is_available:a!=='P_H',created_at:'2026-11-28T20:00:00Z'})),requests:Object.entries(m.requests).map(([a,x])=>({id:x.id,product_id:m.products[a==='R_H'?'P_H':'P_A'].id,buyer_id:users.B.id,seller_id:users.A.id,idempotency_key:m.attempts[a],status:'pending',decided_at:null,created_at:'2026-11-28T20:00:00Z'}))};
 return {m,inv};
}
function harness(options={}){
 const {m,inv}=fixture(),writes=[],requests=[];let installed=false,configured=false;
 const io={local:async()=>{if(options.changedLocal)throw Object.assign(new Error(),{category:'checkpoint_changed'});},
 read:async stage=>{
  if(stage==='context')return {current_user:'postgres',session_user:'postgres',database:'postgres',tls:true,can_create:true,language_usage:true,role_default_authority:true,roles_exist:true,namespace_absent:!installed,unfiltered_visibility:!options.filtered,expected_view:true};
  if(stage==='configuration'){
   if(options.preexisting||options.appearedBeforeActivation&&installed&&!configured)return {entries:1,own_entries:0};
   if(options.configurationChanged&&requests.length)return {entries:1,own_entries:0};
   return {entries:configured?1:0,own_entries:configured?1:0};
  }
  if(stage==='metadata')return {fingerprint:'b'.repeat(64)};
  if(stage==='inventory'){
   const next=structuredClone(inv);if(options.dataChanged&&requests.length)next.products[0].title='Changed';return {inventory:next};
  }
  if(stage==='installation_metadata')return {function_matches:!options.badFunction,api_acl_matches:true,no_extra_function_acl:true,no_extra_schema_acl:true};
  throw new Error('unexpected read');
 },write:async(stage,sql)=>{
  writes.push(stage);assert.equal(sql,stage==='install'?candidate:stage==='activate'?ACTIVATE_SQL:ROLLBACK_SQL);
  if(options.installFailure&&stage==='install')throw Object.assign(new Error(),{category:'permissions'});
  if(options.rollbackFailure&&stage==='rollback')throw Object.assign(new Error(),{category:'cli_failed'});
  if(stage==='install')installed=true;if(stage==='activate')configured=true;if(stage==='rollback')configured=false;
 },http:async req=>{requests.push(req);return {status:options.httpFail?500:401,code:'42501',message:req.guardMarker?(options.wrongMarker?'wrong':MARKER):'permission denied'};}};
 return {m,inv,io,writes,requests};
}
test('candidate and complete plan blocks are pinned; no new migration directory',()=>{
 assert.equal(hash(candidate),CANDIDATE_HASH);assert.equal(hash(ACTIVATE_SQL),ACTIVATE_HASH);assert.equal(hash(ROLLBACK_SQL),ROLLBACK_HASH);
 const plan=readFileSync(path.join(ROOT,'docs/testing/t034-plan-activacion-hook.md'),'utf8').replaceAll('\r\n','\n');assert.ok(plan.includes(ACTIVATE_SQL));assert.ok(plan.includes(ROLLBACK_SQL));
 for(const [sql,op]of [[ACTIVATE_SQL,'SET'],[ROLLBACK_SQL,'RESET']]){
  assert.match(sql,new RegExp(`ALTER ROLE authenticator IN DATABASE postgres\\s+${op} pgrst\\.db_pre_request`));
  assert.equal((sql.match(/ALTER ROLE/g)??[]).length,1);assert.match(sql,/NOTIFY pgrst, 'reload config'/);
 }
});
test('manifest validation binds target, exact preserved run and lock; no later cases',()=>{
 const {m}=fixture(),s={stage:'blocked',run:m.run,targetHash:m.targetHash};
 const origin={manifest:structuredClone(m)},lock={run:m.run,directory:'unimarket-t034-woQ13f'};
 assert.equal(validateManifest({manifest:m,state:s},origin,lock,'a'.repeat(20)),m);
 assert.throws(()=>validateManifest({manifest:m,state:s},origin,{...lock,run:id(99)},'a'.repeat(20)),/lock_mismatch/);
 assert.throws(()=>validateManifest({manifest:m,state:s},origin,lock,'z'.repeat(20)),/target_mismatch/);
 m.cases.F04='running';assert.throws(()=>validateManifest({manifest:m,state:s},origin,lock,'a'.repeat(20)),/manifest_invalid/);
});
test('F03 has exactly six base reads and twelve anonymous denied-write attempts',()=>{
 const {m}=fixture(),requests=f03Requests(m);assert.equal(requests.length,18);
 assert.equal(requests.filter(r=>r.method==='GET').length,6);assert.equal(requests.filter(r=>r.guardMarker).length,3);
 assert.deepEqual([...new Set(requests.map(r=>r.method))],['GET','POST','PATCH','DELETE']);
});
test('success installs once, activates once, tests only F03, never touches original objects',async()=>{
 const h=harness(),original=JSON.stringify(h.m);const r=await executeFlow({...h,manifest:h.m,candidate});
 assert.equal(r.category,'activation_F03_completed');assert.equal(r.F03,'passed');assert.equal(r.httpChecksPassed,18);
 assert.equal(r.dataUnchanged,true);assert.deepEqual(h.writes,['install','activate']);assert.equal(h.requests.length,18);assert.equal(JSON.stringify(h.m),original);
});
for(const [option,category]of [['preexisting','existing_hook'],['filtered','preflight_mismatch'],['changedLocal','checkpoint_changed']])test(`${option} stops before any write or HTTP`,async()=>{
 const h=harness({[option]:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.category,category);assert.deepEqual(h.writes,[]);assert.equal(h.requests.length,0);
});
test('hash mismatch stops before effects',async()=>{const h=harness();const r=await executeFlow({manifest:h.m,candidate:candidate+' ',io:h.io});assert.equal(r.category,'candidate_hash_mismatch');assert.deepEqual(h.writes,[]);});
test('installation failure is uncertain and never retried or followed by activation',async()=>{const h=harness({installFailure:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.candidateInstalled,'uncertain');assert.deepEqual(h.writes,['install']);assert.equal(h.requests.length,0);});
test('installation forwards only exit/process/SQLSTATE/signal metadata, never provider messages',async()=>{
 const h=harness();h.io.write=async(stage)=>{h.writes.push(stage);throw Object.assign(new Error('PRIVATE_PROVIDER_MESSAGE'),{category:'psql_script_failed',diagnostic:{exitCode:3,processCode:null,sqlstate:'42501',signal:null,message:'PRIVATE_PROVIDER_MESSAGE'}});};
 const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.deepEqual(r.diagnostic,{exitCode:3,processCode:null,sqlstate:'42501',signal:null});assert.ok(!JSON.stringify(r).includes('PRIVATE_PROVIDER_MESSAGE'));assert.deepEqual(h.writes,['install']);assert.equal(h.requests.length,0);
});
for(const option of ['badFunction','appearedBeforeActivation'])test(`${option} preserves existing state and stops before activation`,async()=>{const h=harness({[option]:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.notEqual(r.category,'activation_F03_completed');assert.deepEqual(h.writes,['install']);assert.equal(h.requests.length,0);});
test('HTTP failure takes an after-snapshot and rolls back only own configuration',async()=>{const h=harness({httpFail:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.F03,'failed');assert.equal(r.dataUnchanged,true);assert.equal(r.rollback,'verified_catalog');assert.deepEqual(h.writes,['install','activate','rollback']);assert.equal(h.requests.length,1);});
test('wrong view marker fails even with HTTP 401, then rolls back',async()=>{const h=harness({wrongMarker:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.category,'F03_guard_not_observed');assert.equal(r.httpChecksPassed,15);assert.equal(r.rollback,'verified_catalog');});
test('changed fixtures stop and are never cleaned or repaired',async()=>{const h=harness({dataChanged:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.dataUnchanged,false);assert.equal(r.rollback,'verified_catalog');assert.equal(h.requests.length,1);});
test('new foreign configuration prevents rollback overwrite',async()=>{const h=harness({httpFail:true,configurationChanged:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.rollback,'blocked_configuration_changed');assert.deepEqual(h.writes,['install','activate']);});
test('failed rollback is unconfirmed, not retried or followed by cleanup',async()=>{const h=harness({httpFail:true,rollbackFailure:true});const r=await executeFlow({manifest:h.m,candidate,io:h.io});assert.equal(r.rollback,'unconfirmed');assert.deepEqual(h.writes,['install','activate','rollback']);});
test('synthetic identity, exact counts and pending relationships are required',()=>{const {m,inv}=fixture();assert.doesNotThrow(()=>validateInventory(m,inv));inv.products.push({...inv.products[0],id:id(99)});assert.throws(()=>validateInventory(m,inv),/inventory_mismatch/);});
test('dedicated transport excludes old runner, auth provisioning, management, env files and db push',()=>{
 const src=readFileSync(path.join(ROOT,'tools/f03-activation/run.mjs'),'utf8');
 assert.doesNotMatch(src,/api\.supabase\.com|createAccount|auth\/v1|executePreflight|dotenv|openPhasedJournal|db['"],\s*['"]push/);
 assert.match(src,/buildExplicitConnection/);assert.match(src,/createSqlTransport/);
 const transport=readFileSync(path.join(ROOT,'tools/f03-activation/cli-transport.mjs'),'utf8');
 assert.match(transport,/PGPASSWORD:password/);assert.match(transport,/requireSafe\(readOnly===true,'cli_mutation_not_allowed'\)/);assert.doesNotMatch(transport,/--yes/);
 assert.match(src,/redirect:'error'/);assert.match(src,/apikey:key/);assert.doesNotMatch(src,/Authorization:/);
 const ps=readFileSync(path.join(ROOT,'scripts/activate-hook-f03-manual.ps1'),'utf8');assert.match(ps,/Read-Host \$Prompt -AsSecureString/);assert.match(ps,/values\['PGPASSWORD'\]/);assert.match(ps,/values.Clear\(\)/);
});
