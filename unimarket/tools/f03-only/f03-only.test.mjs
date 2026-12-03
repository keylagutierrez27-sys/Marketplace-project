import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CANDIDATE_HASH,sha,MARKER,FIELDS,CONTEXT_SQL,inventorySql,validateRun,requests,runF03Only} from './core.mjs';
import {createTransport} from './transport.mjs';
import {buildExplicitConnection} from '../explicit-db-channel/connection-profile.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const ref='a'.repeat(20),password='SYNTHETIC_PASSWORD_ONLY',key='sb_publishable_SYNTHETIC_ONLY';
function fixture(){
 const users=Object.fromEntries(['A','B','C','D','E'].map((a,i)=>[a,{id:id(i+1),state:'created'}]));
 const m={version:2,run:id(50),migrationHash:'1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4',targetHash:sha(`https://${ref}.supabase.co`),pending:null,cleanup:'not_started',users,
  members:['A','B','C','D'].map(a=>users[a].id),products:Object.fromEntries(['P_A','P_B','P_H','P_D'].map((a,i)=>[a,{id:id(10+i)}])),
  requests:Object.fromEntries(['R_A','R_R','R_H'].map((a,i)=>[a,{id:id(20+i)}])),attempts:Object.fromEntries(['R_A','R_R','R_H'].map((a,i)=>[a,id(30+i)])),unexpected:{members:[],products:[],requests:[]},
  cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,i<2?'observed':i===2?'failed':'not_run']))};
 const inv={members:m.members.map((user_id,i)=>({user_id,enabled:i!==3})),products:Object.entries(m.products).map(([name,x])=>({id:x.id,owner_id:users[({P_A:'A',P_B:'B',P_H:'A',P_D:'D'})[name]].id,title:`T034 ${name}`,description:'Publicación sintética de comprobación',category:'Prueba',condition_description:'Prueba sintética',price_amount:'1.23',is_available:name!=='P_H',created_at:'2026-11-28T20:00:00+00:00'})),requests:Object.entries(m.requests).map(([name,x])=>({id:x.id,product_id:m.products[name==='R_H'?'P_H':'P_A'].id,buyer_id:users.B.id,seller_id:users.A.id,idempotency_key:m.attempts[name],status:'pending',decided_at:null,created_at:'2026-11-28T20:00:00Z'}))};
 return {m,inv};
}
function harness(options={}){
 const {m,inv}=fixture(),calls=[];let snapshot=0;
 const context={actor:'postgres',session_actor:'postgres',database_matches:true,tls:true,unfiltered_visibility:true,expected_hook_catalog:true,...options.context};
 const publicRows=inv.products.filter(x=>[m.products.P_A.id,m.products.P_B.id].includes(x.id)).map(x=>Object.fromEntries(FIELDS.map(k=>[k,k==='created_at'?new Date(x[k]).toISOString():x[k]])));
 const io={local:async()=>{},read:async name=>{
  calls.push(name);if(name==='context')return context;
  assert.equal(name,'inventory');snapshot++;const next=structuredClone(inv);
  if(snapshot>1&&options.change)next.products[0].title='changed';
  if(options.badBefore)next.members.pop();
  if(snapshot>1&&options.snapshotFail)throw Object.assign(new Error(password),{category:'read_failed'});
  return {inventory:next};
 },http:async req=>{
  calls.push(req.method);
  if(options.throwAt===req.method)throw Object.assign(new Error(password+key),{category:'http_timeout'});
  if(req.method==='GET')return {status:200,data:options.extraField?publicRows.map(x=>({...x,owner_id:id(1)})):publicRows};
  if(req.method==='HEAD')return {status:200,empty:true,contentRange:options.badHead?'0-2/3':'0-1/2'};
  return {status:options.status??401,code:options.badCode?'55000':'42501',marker:!options.badMarker};
 }};
 return {m,inv,io,calls};
}
test('success: exactly GET HEAD POST PATCH DELETE, snapshot after each and no mutation capability',async()=>{
 const h=harness(),before=JSON.stringify(h.m);const r=await runF03Only({manifest:h.m,io:h.io});
 assert.equal(r.category,'F03_catalog_only_completed');assert.equal(r.httpAttempted,5);assert.equal(r.denialsPassed,3);assert.equal(r.dataUnchanged,true);assert.equal(r.artifactsUnchanged,true);
 assert.equal(r.F03Historical,'failed');assert.equal(r.T034Complete,false);assert.equal(r.applicationEnabled,false);
 assert.deepEqual(h.calls,['context','inventory','GET','inventory','HEAD','inventory','POST','inventory','PATCH','inventory','DELETE','inventory']);assert.equal(JSON.stringify(h.m),before);
 assert.deepEqual(Object.keys(h.io).sort(),['http','local','read']);
});
for(const [field,value]of [['actor','other'],['session_actor','other'],['database_matches',false],['tls',false],['unfiltered_visibility',false],['expected_hook_catalog',false]])test(`preflight ${field} rejects before HTTP`,async()=>{
 const h=harness({context:{[field]:value}}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'context_mismatch');assert.equal(r.httpAttempted,0);assert.deepEqual(h.calls,['context']);
});
test('unexpected fixture count stops before HTTP',async()=>{const h=harness({badBefore:true}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'inventory_mismatch');assert.equal(r.httpAttempted,0);});
test('changed data stops and is never repaired or cleaned',async()=>{const h=harness({change:true}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'data_changed');assert.equal(r.dataUnchanged,false);assert.equal(r.httpAttempted,1);});
test('snapshot failure is unknown, no success assertion',async()=>{const h=harness({snapshotFail:true}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'read_failed');assert.equal(r.dataUnchanged,null);assert.equal(r.httpAttempted,1);assert.ok(!JSON.stringify(r).includes(password));});
for(const method of ['GET','HEAD','POST','PATCH','DELETE'])test(`timeout at ${method}: snapshot runs, no retry or later HTTP`,async()=>{
 const h=harness({throwAt:method}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'http_timeout');assert.equal(h.calls.at(-1),'inventory');assert.equal(h.calls.filter(x=>x===method).length,1);assert.equal(r.dataUnchanged,true);assert.ok(!JSON.stringify(r).includes(password));
});
for(const status of [200,201,400,404,429,500])test(`HTTP ${status} is not accepted as a denied write`,async()=>{
 const h=harness({status}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'anonymous_denial_failed');assert.equal(r.httpAttempted,3);assert.equal(r.denialsPassed,0);assert.equal(r.checks.at(-1).status,status);
});
test('403 with exact marker accepted',async()=>{const h=harness({status:403}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.denialsPassed,3);});
for(const opt of ['badCode','badMarker'])test(`${opt} rejects generic 401`,async()=>{const h=harness({[opt]:true}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,'hook_marker_missing');assert.equal(r.httpAttempted,3);});
for(const [opt,cat]of [['extraField','public_projection_failed'],['badHead','public_head_failed']])test(`${opt} stops before write attempts`,async()=>{const h=harness({[opt]:true}),r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.category,cat);assert.equal(r.denialsPassed,0);});
test('local artifact guard fails closed without HTTP',async()=>{const h=harness();h.io.local=async()=>{throw Object.assign(new Error('private'),{category:'local_artifacts_changed'});};const r=await runF03Only({manifest:h.m,io:h.io});assert.equal(r.httpAttempted,0);assert.equal(r.artifactsUnchanged,false);});
test('manifest binds original, target, lock and unchanged historical states',()=>{
 const {m}=fixture(),cp={manifest:m,state:{stage:'blocked',run:m.run,targetHash:m.targetHash}},origin={manifest:structuredClone(m)},lock={run:m.run,directory:'unimarket-t034-woQ13f'};
 assert.equal(validateRun(cp,origin,lock,ref),m);
 assert.throws(()=>validateRun(cp,origin,lock,'b'.repeat(20)),/target_mismatch/);
 assert.throws(()=>validateRun(cp,origin,{...lock,run:id(99)},ref),/lock_mismatch/);
 m.cases.F04='passed';assert.throws(()=>validateRun(cp,origin,lock,ref),/run_invalid/);
});
test('queries are fixed SELECTs and inventory constrained to exact IDs and relationships',()=>{
 const {m}=fixture();for(const sql of [CONTEXT_SQL,inventorySql(m)]){assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|GRANT|REVOKE|NOTIFY|CALL)\b/i);}
 assert.match(inventorySql(m),/owner_id IN/);assert.match(inventorySql(m),/buyer_id IN/);assert.match(inventorySql(m),/seller_id IN/);assert.match(inventorySql(m),/product_id IN/);
 m.products.P_A.id="'; DELETE";assert.throws(()=>inventorySql(m),/run_invalid/);
});
function transport(options={}){
 const {m}=fixture(),seen=[],profile={target:'development',projectRef:ref,host:`db.${ref}.supabase.co`,port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/ca.crt',caSha256:'b'.repeat(64)};
 const connection=buildExplicitConnection(profile,'C:/synthetic/workspace');
 const channel=createTransport({program:'synthetic-cli',connection,workspace:'C:/synthetic/workspace',password,key,queries:{context:CONTEXT_SQL,inventory:inventorySql(m)},requestPlan:requests(m),projectRef:ref,local:async()=>{},parent:{PGPASSWORD:'WRONG',SUPABASE_ACCESS_TOKEN:'DO_NOT_INHERIT'},
  run:(_p,args,opts)=>{seen.push({args,opts});return options.result??{status:0,stdout:Buffer.from('[{"ok":true}]'),stderr:Buffer.alloc(0)};},
  fetcher:async(url,opts)=>{seen.push({url,opts});if(options.fetchError)throw options.fetchError;return new Response(options.raw??'[]',{status:200});}});
 return {channel,seen,m,profile};
}
test('CLI double: read-only, verify-full/CA, password only child environment, no inherited secrets',async()=>{
 const {channel,seen}=transport();await channel.read('context');const {args,opts}=seen[0];assert.deepEqual(args.slice(0,2),['db','query']);assert.ok(args.includes('--read-only'));assert.doesNotMatch(args.join(' '),/push|--yes|SYNTHETIC_PASSWORD_ONLY|sb_publishable/);
 assert.equal(opts.env.PGPASSWORD,password);assert.equal(opts.env.PGSSLMODE,'verify-full');assert.equal(opts.env.PGSSLROOTCERT,'C:/synthetic/ca.crt');assert.equal(opts.env.SUPABASE_TELEMETRY_DISABLED,'1');assert.equal(opts.env.SUPABASE_ACCESS_TOKEN,undefined);assert.equal(opts.input,CONTEXT_SQL);channel.dispose();assert.deepEqual(opts.env,{});
});
for(const output of [password,Buffer.from(password)])test(`CLI secret output ${typeof output} never escapes`,async()=>{const {channel}=transport({result:{status:1,stdout:output,stderr:''}});await assert.rejects(channel.read('context'),/secret_detected/);channel.dispose();});
for(const [message,cat]of [['42501 permission denied','permissions'],['28P01 password authentication failed','authentication'],['TLS certificate failed','tls_failure'],['private details','read_failed']])test(`CLI safe category ${cat}, no retry`,async()=>{const {channel,seen}=transport({result:{status:1,stdout:'',stderr:Buffer.from(message)}});await assert.rejects(channel.read('inventory'),new RegExp(cat));assert.equal(seen.length,1);channel.dispose();});
test('unknown SQL name and arbitrary HTTP request rejected before any effects',async()=>{const {channel,seen}=transport();await assert.rejects(channel.read('install'),/read_failed/);await assert.rejects(channel.http({method:'POST',query:'',table:'other'}),/http_response_invalid/);assert.equal(seen.length,0);channel.dispose();});
test('HTTP URL is fixed, anonymous key only, redirect error and no-store',async()=>{
 const {channel,seen,m}=transport();await channel.http(requests(m)[0]);assert.equal(seen[0].url.origin,`https://${ref}.supabase.co`);assert.equal(seen[0].url.pathname,'/rest/v1/unimarket_public_products');assert.equal(seen[0].opts.headers.apikey,key);assert.equal(seen[0].opts.headers.Authorization,undefined);assert.equal(seen[0].opts.redirect,'error');assert.equal(seen[0].opts.cache,'no-store');assert.ok(!seen[0].url.href.includes(key));channel.dispose();
});
test('transport rejects a sixth request and repeated methods',async()=>{const {channel,m,seen}=transport();await channel.http(requests(m)[0]);await assert.rejects(channel.http(requests(m)[0]),/http_response_invalid/);assert.equal(seen.length,1);channel.dispose();});
test('HTTP errors contain only category and no private cause',async()=>{const {channel,m}=transport({fetchError:new Error(password+key)});await assert.rejects(channel.http(requests(m)[0]),e=>e.category==='http_connection'&&!e.message.includes(password));channel.dispose();});
test('HTTP secret in body is stopped without returning body',async()=>{const {channel,m}=transport({raw:JSON.stringify({private:password})});await assert.rejects(channel.http(requests(m)[0]),/secret_detected/);channel.dispose();});
test('HTTP double covers all five calls; only exact SQLSTATE/marker retained for denials',async()=>{
 const {m}=fixture(),plan=requests(m),seen=[];
 const channel=createTransport({program:'not_executed',connection:{env:{}},workspace:'synthetic',password,key,queries:{},requestPlan:plan,projectRef:ref,local:async()=>{},run:()=>{assert.fail('no CLI expected');},parent:{},
  fetcher:async(url,opts)=>{seen.push(opts.method);assert.equal(url.pathname,'/rest/v1/unimarket_public_products');
   if(opts.method==='HEAD')return new Response(null,{status:200,headers:{'content-range':'0-1/2'}});
   if(opts.method==='GET')return new Response('[]',{status:200});
   return new Response(JSON.stringify({code:'42501',message:MARKER,details:'PRIVATE_DO_NOT_RETURN'}),{status:401});}});
 for(const req of plan){const result=await channel.http(req);assert.ok(!JSON.stringify(result).includes('PRIVATE_DO_NOT_RETURN'));if(['POST','PATCH','DELETE'].includes(req.method))assert.deepEqual(result,{status:401,code:'42501',marker:true});}
 await assert.rejects(channel.http(plan[4]),/http_response_invalid/);assert.deepEqual(seen,['GET','HEAD','POST','PATCH','DELETE']);channel.dispose();
});
test('invalid HTTP JSON is sanitized and not retried',async()=>{const {channel,m,seen}=transport({raw:'PRIVATE_NON_JSON'});await assert.rejects(channel.http(requests(m)[0]),e=>e.category==='http_response_invalid'&&!e.message.includes('PRIVATE'));assert.equal(seen.length,1);channel.dispose();});
test('SQL timeout is sanitized and single attempt',async()=>{const {channel,seen}=transport({result:{status:null,error:{code:'ETIMEDOUT'},stderr:Buffer.from('PRIVATE'),stdout:''}});await assert.rejects(channel.read('context'),/read_timeout/);assert.equal(seen.length,1);channel.dispose();});
test('launcher/core/transport import graph cannot reach old flow, journal or mutating code',()=>{
 for(const file of ['run.mjs','core.mjs','transport.mjs']){
  const src=readFileSync(path.join(root,'tools/f03-only',file),'utf8');
  assert.doesNotMatch(src,/from ['"][^'"]*(?:flow|psql-installation|config-sql|t034|cli-transport)/);
  assert.doesNotMatch(src,/writeFile|unlink|rm\(|mkdir|api\.supabase\.com|auth\/v1|dotenv|db['"],\s*['"]push/);
 }
 const ps=readFileSync(path.join(root,'scripts/f03-only-manual.ps1'),'utf8');assert.match(ps,/Read-Host \$Prompt -AsSecureString/);assert.match(ps,/values.Clear\(\)/);assert.doesNotMatch(ps,/activate-hook|Continue|ConfirmTechnical|--yes|db push/);
 assert.ok(ps.indexOf('if(-not $ExecuteF03Only)')<ps.indexOf("$reference=Read-F03OnlyHidden"));
 assert.equal(sha(readFileSync(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'))),CANDIDATE_HASH);
});
