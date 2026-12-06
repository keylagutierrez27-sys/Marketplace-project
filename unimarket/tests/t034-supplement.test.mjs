import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdtempSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fixture,through} from './helpers/t034-supplement-double.mjs';
import {CASES,GUARDS,guardProfile,guardTarget,guardInventory,guardBusinessContext,safeResult,digest} from '../scripts/t034-supplement/guards.mjs';
import {buildPlan,guardOperation} from '../scripts/t034-supplement/plans.mjs';
import {createOfflineExecutor,initialSupplement,checkOnly} from '../scripts/t034-supplement/runner.mjs';
import {createOfflineJournal,verifyEventChain} from '../scripts/t034-supplement/journal.mjs';
let originalFetch,networkAttempts=0;
before(()=>{originalFetch=globalThis.fetch;globalThis.fetch=()=>{networkAttempts++;throw Error('NETWORK_FORBIDDEN');};});
after(()=>{globalThis.fetch=originalFetch;assert.equal(networkAttempts,0);});
const category=(fn,name)=>assert.throws(fn,e=>e.category===name);
const passed=results=>assert.ok(results.every(r=>['case_observed','partial_observed'].includes(r.category)),JSON.stringify(results));
const actual=(f,route)=>f.calls().filter(c=>c.route===route);
const clone=x=>structuredClone(x);

test('O01 F04: own membership, D disabled/E absent and autoactivation denied',async()=>{
 const f=fixture(),x=f.executor(),before=f.inventory();passed(await through(x,'F04'));assert.deepEqual(f.inventory(),before);assert.equal(actual(f,'members.own').length,5);assert.equal(actual(f,'members.insert').length,5);assert.equal(actual(f,'members.enable').length,5);
 const bad=fixture();bad.ports.business.attempt=async s=>s.route==='members.own'&&s.actor==='E'?{status:200,data:[{user_id:bad.config.ids.users.E,enabled:true}]}:bad.perform(s);const rs=await through(bad.executor(),'F04');assert.equal(rs.at(-1).category,'assertion_failed');
});
test('O02 F05: own hidden, third hidden, disabled base and public exclusion',async()=>{
 const f=fixture();passed(await through(f.executor(),'F05'));assert.equal(actual(f,'products.hidden').length,5);assert.equal(actual(f,'products.public_hidden').length,5);
 const bad=fixture();bad.ports.business.attempt=async s=>s.caseId==='F05'&&s.route==='products.hidden'&&s.actor==='B'?{status:200,data:[bad.inventory().products.find(p=>p.id===bad.config.ids.products.P_H)]}:bad.perform(s);assert.equal((await through(bad.executor(),'F05')).at(-1).category,'assertion_failed');
});
test('O03 F06: one P_N, durable inflight intent and protected columns denied',async()=>{
 const f=fixture();f.ports.business.attempt=async s=>{if(s.creates==='P_N'){const record=f.journal.read();assert.equal(record.resources.P_N.state,'inflight');assert.equal(f.journal.events().at(-1).kind,'intent');assert.ok(record.attempted.includes(digest(s.key)));}return f.perform(s);};const x=f.executor();passed(await through(x,'F06'));assert.equal(f.inventory().products.length,5);assert.equal(x.record().resources.P_N.state,'created_observed');assert.equal(f.calls().filter(s=>s.creates==='P_N').length,1);assert.equal(actual(f,'products.update').length,1);assert.equal(actual(f,'products.delete').length,1);
});
test('O04 F07: exact cents, precision/negative/empty/spaces denied without rows',async()=>{
 const f=fixture();passed(await through(f.executor(),'F07'));assert.equal(f.inventory().products.length,5);assert.equal(f.calls().filter(s=>s.caseId==='F07'&&s.expect==='validation_denied').length,9);assert.equal(f.inventory().products.at(-1).price_amount,'1.23');
 const bad=fixture();bad.ports.business.attempt=async s=>s.caseId==='F07'&&s.key.endsWith('.precision')?{status:500,data:{error:{code:'unclassified'}}}:bad.perform(s);assert.equal((await through(bad.executor(),'F07')).at(-1).category,'assertion_failed');
});
test('O05 F08: one R_N; self, hidden, disabled and forged parties denied',async()=>{
 const f=fixture(),x=f.executor();passed(await through(x,'F08'));assert.equal(f.inventory().requests.length,4);assert.equal(x.record().resources.R_N.state,'created_observed');assert.equal(x.record().resources.R_N.operationKey,f.config.keys.R_N);assert.equal(f.calls().filter(s=>s.creates==='R_N').length,1);assert.ok(f.calls().some(s=>s.caseId==='F08'&&s.channel==='data'));
});
test('O06 F09: participant history without product lookup, uniform third-party denials',async()=>{
 const f=fixture();passed(await through(f.executor(),'F09'));const calls=f.calls().filter(s=>s.caseId==='F09');assert.ok(calls.some(s=>s.alias==='R_H'));assert.ok(calls.every(s=>!s.route.startsWith('products.')));assert.equal(calls.filter(s=>s.route==='requests.detail').length,15);
 const bad=fixture();bad.ports.business.attempt=async s=>s.caseId==='F09'&&s.actor==='C'&&s.route==='requests.detail'?{status:200,data:bad.inventory().requests[0]}:bad.perform(s);assert.equal((await through(bad.executor(),'F09')).at(-1).category,'assertion_failed');
});
test('O07 F10: foreign negatives precede decisions, compatible replay keeps timestamp',async()=>{
 const f=fixture(),x=f.executor();passed(await through(x,'F10'));const calls=f.calls().filter(s=>s.caseId==='F10'),first=calls.findIndex(s=>s.expect==='decision');assert.ok(first>=10);assert.equal(calls.slice(0,first).filter(s=>['B','C','D','E'].includes(s.actor)).length,8);assert.equal(f.inventory().requests.find(r=>r.id===f.config.ids.requests.R_A).status,'accepted');assert.equal(f.inventory().requests.find(r=>r.id===f.config.ids.requests.R_R).status,'rejected');
 const bad=fixture();bad.ports.business.attempt=async s=>{const r=bad.perform(s);if(s.expect==='decision_replay')r.data.decided_at='2026-12-04T00:00:00Z';return r;};assert.equal((await through(bad.executor(),'F10')).at(-1).category,'assertion_failed');
 assert.equal(x.record().decisions.R_A.state,'observed');assert.equal(x.record().decisions.R_A.status,'accepted');assert.equal(x.record().decisions.R_R.status,'rejected');assert.equal(x.record().decisions.R_A.decided_at,f.inventory().requests.find(r=>r.id===f.config.ids.requests.R_A).decided_at);
});
test('O08 F11: sequential existing/hidden replay, conflict and no duplicate/replacement',async()=>{
 const f=fixture(),x=f.executor();passed(await through(x,'F11'));assert.equal(f.inventory().products.length,5);assert.equal(f.inventory().requests.length,4);assert.equal(f.inventory().requests.find(r=>r.id===f.config.ids.requests.R_H).status,'pending');const replays=f.calls().filter(s=>s.caseId==='F11'&&s.expect==='request_replay');assert.equal(replays.length,2);assert.ok(replays.some(s=>s.body.idempotency_key===f.config.keys.R_H));
 const bad=fixture();bad.ports.business.attempt=async s=>{const r=bad.perform(s);if(s.caseId==='F11'&&s.expect==='request_replay')r.data.id=randomUUID();return r;};assert.equal((await through(bad.executor(),'F11')).at(-1).category,'assertion_failed');
});
test('O09 G01/G07: missing prior D JWT blocks full profile before ports/login/network',()=>{
 const f=fixture();let touched=0;const ports=new Proxy({},{get(){touched++;throw Error('PORT_FORBIDDEN');}});category(()=>createOfflineExecutor({...f.config,profile:'full_F04_F11'},ports),'pre_disable_D_JWT_unavailable');assert.equal(touched,0);assert.equal(f.calls().length,0);assert.equal(f.reads(),0);
});
test('O10 G07: a fresh D login or replacement token never supplies prior evidence',()=>{
 const f=fixture();for(const addition of [{freshDLogin:true},{priorDJWT:'synthetic-new-login'},{previousDSessionAvailable:true}])category(()=>guardProfile({...f.config,profile:'full_F04_F11',...addition}),'pre_disable_D_JWT_unavailable');assert.equal(f.reads(),0);assert.equal(f.calls().length,0);
});
test('O11 G02: wrong target/CA/hostname/TLS/fallback stops before effects',()=>{
 const f=fixture();for(const patch of [{marker:'production'},{actualHash:digest('other')},{sqlHash:digest('other')},{apiHash:digest('other')},{authHash:digest('other')},{tlsMode:'verify-ca'},{caApproved:false},{caVerified:false},{hostnameVerified:false},{fallback:true}])category(()=>guardTarget({...f.config.target,...patch}),'target_or_tls_invalid');assert.equal(f.calls().length,0);
});
test('O12 G03: checkpoint/origin/manifest/lock/contract change stops without repair',async()=>{
 for(const name of ['checkpoint','origin','manifest_projection','target_lock','contract']){const f=fixture(),x=f.executor();const changed={...f.config.parent,[name]:digest('changed')};f.ports.parentFingerprint=async()=>changed;const r=await x.runCase('F04');assert.equal(r.category,'parent_changed');assert.equal(r.parentIntegrity,'changed');assert.equal(changed[name],digest('changed'));assert.equal(f.calls().length,0);}
});
test('O13 G04: second controller or active parent controller blocks',async()=>{
 for(const patch of [{supplementControllers:2},{parentControllerActive:true},{exclusiveOperatorWindow:false}]){const f=fixture();Object.assign(f.config.control,patch);category(()=>f.executor(),'controller_conflict');assert.equal(f.calls().length,0);}const f=fixture(),x=f.executor();f.ports.exclusivity=async()=>({...f.config.control,supplementControllers:2});assert.equal((await x.runCase('F04')).category,'controller_conflict');assert.equal(f.calls().length,0);
});
test('O14 G05/G06: unknown identity/ID/relation or filtered inventory blocks',async()=>{
 for(const mutate of [s=>s.identities[0].identityHash=digest('other'),s=>s.products[0].id=randomUUID(),s=>s.requests[0].buyer_id=s.identities[2].id,s=>s.unfiltered=false,s=>s.visibility='rls_filtered']){const f=fixture(),x=f.executor();f.mutate(mutate);const r=await x.runCase('F04');assert.ok(['identity_mismatch','inventory_invalid'].includes(r.category));assert.equal(f.calls().length,0);}
});
test('O15 G08: F01–F03, other methods/routes and cleanup cannot enter plan',async()=>{
 const f=fixture(),context={ids:f.config.ids,keys:f.config.keys};for(const c of ['F01','F02','F03','New','Continue','cleanup'])category(()=>buildPlan(c,context),'operation_not_allowed');const step=buildPlan('F04',context)[0];for(const patch of [{route:'sql'},{method:'DELETE'},{channel:'admin'},{caseId:'F03'}])category(()=>guardOperation({...step,...patch},context),'operation_not_allowed');assert.equal((await f.executor().runCase('F03')).category,'operation_not_allowed');assert.equal(f.calls().length,0);
});
test('O16 G09: journal failure prevents attempt; real test journal is exclusive and torn tail stops',async()=>{
 const f=fixture();f.ports.journal={...f.journal,commit(){return {durable:false};}};assert.equal((await f.executor().runCase('F04')).category,'journal_failed');assert.equal(f.calls().length,0);
 const root=mkdtempSync(path.join(tmpdir(),'unimarket-supplement-offline-tests-')),parent=path.join(root,'synthetic-parent');mkdirSync(parent);writeFileSync(path.join(parent,'lock'),'synthetic-parent-untouched');const directory=path.join(root,'unimarket-t034-supplement-'+randomUUID()),g=fixture(),snapshot=initialSupplement(g.config);
 const j=createOfflineJournal(directory,{repoRoot:process.cwd(),originalDirectory:parent,snapshot});const evt={operation:digest('synthetic-event'),caseId:'F04',kind:'case_result',category:'case_observed'};j.commit(evt,snapshot);assert.equal(j.read().sequence,1);assert.equal(readFileSync(path.join(parent,'lock'),'utf8'),'synthetic-parent-untouched');
 const stable=readFileSync(path.join(directory,'events.ndjson'));category(()=>j.commit(evt,{...j.read(),parentLink:{...snapshot.parentLink,origin:digest('wrong-parent')}}),'journal_corrupt');assert.deepEqual(readFileSync(path.join(directory,'events.ndjson')),stable);
 category(()=>createOfflineJournal(directory,{repoRoot:process.cwd(),originalDirectory:parent,snapshot}),'journal_failed');appendFileSync(path.join(directory,'events.ndjson'),'{"truncated":');const retained=readFileSync(path.join(directory,'events.ndjson'));category(()=>j.read(),'journal_corrupt');assert.deepEqual(readFileSync(path.join(directory,'events.ndjson')),retained);assert.ok(existsSync(path.join(directory,'supplement-controller.lock')));
 // Deliberately retained: no deletion or release, even of the new synthetic journal.
});
test('O17 G09/G12: lost P_N response records uncertain; never re-POST',async()=>{
 const f=fixture();f.ports.business.attempt=async s=>{const r=f.perform(s);if(s.creates==='P_N')throw Error('synthetic_transport_failure');return r;};const x=f.executor();const result=(await through(x,'F06')).at(-1);assert.equal(result.category,'uncertain_write');assert.equal(x.record().resources.P_N.state,'uncertain');assert.equal(f.inventory().products.length,5);const count=f.calls().length;await x.runCase('F06');assert.equal(f.calls().length,count);assert.equal(x.record().status,'awaiting_reconciliation');
});
test('O18 G09/G12: lost R_N response preserves exact key with no repost',async()=>{
 const f=fixture();f.ports.business.attempt=async s=>{const r=f.perform(s);if(s.creates==='R_N')throw Error('synthetic_transport_failure');return r;};const x=f.executor();assert.equal((await through(x,'F08')).at(-1).category,'uncertain_write');assert.equal(x.record().resources.R_N.operationKey,f.config.keys.R_N);assert.equal(x.record().resources.R_N.state,'uncertain');assert.equal(f.inventory().requests.length,4);const count=f.calls().length;await x.runCase('F08');assert.equal(f.calls().length,count);
});
test('O19 G10: second positive product/request or unplanned membership blocked',async()=>{
 const f=fixture(),x=f.executor();passed(await through(x,'F08'));const before=f.calls().length;assert.equal((await x.runCase('F06')).category,'already_attempted');assert.equal(f.calls().length,before);assert.equal(x.record().cases.F06,'observed');
 const second=fixture(),secondExecutor=second.executor();passed(await through(secondExecutor,'F08'));const requestCalls=second.calls().length;assert.equal((await secondExecutor.runCase('F08')).category,'already_attempted');assert.equal(second.calls().length,requestCalls);
 for(const table of ['products','requests','members']){const g=fixture(),s=clone(g.config.initial);if(table==='products')s.products.push({...s.products[0],id:randomUUID()},{...s.products[0],id:randomUUID()});if(table==='requests')s.requests.push({...s.requests[0],id:randomUUID()},{...s.requests[0],id:randomUUID()});if(table==='members')s.members.push({user_id:s.identities[4].id,enabled:true});category(()=>guardInventory(s,s),'budget_exceeded');}
});
test('O20 G11: denied HTTP with data change fails and preserves unexpected ID',async()=>{
 const f=fixture(),unexpected=randomUUID();f.ports.business.attempt=async s=>{const r=f.perform(s);if(s.route==='members.insert')f.mutate(d=>d.products.push({...d.products[0],id:unexpected}));return r;};const x=f.executor();assert.equal((await through(x,'F04')).at(-1).category,'unexpected_effects');assert.ok(f.journal.events().some(e=>e.unexpectedIds?.includes(unexpected)));assert.equal(x.record().status,'awaiting_reconciliation');const count=f.calls().length;await x.runCase('F05');assert.equal(f.calls().length,count);
});
test('O21 G11/G12: snapshot timeout stays unknown, never unchanged/rollback/success',async()=>{
 const f=fixture();let n=0;f.ports.inventory.read=async()=>{if(++n===2)throw Error('synthetic_timeout');return f.inventory();};const x=f.executor(),r=await x.runCase('F04');assert.equal(r.category,'snapshot_unavailable');assert.equal(r.stage,'after');assert.equal(r.dataUnchanged,undefined);assert.equal(x.record().status,'awaiting_reconciliation');assert.equal(f.calls().length,1);await x.runCase('F04');assert.equal(f.calls().length,1);
 const g=fixture(),y=g.executor();passed(await through(y,'F05'));let responseSeen=false;g.ports.business.attempt=async s=>{const r=g.perform(s);if(s.creates==='P_N')responseSeen=true;return r;};g.ports.inventory.read=async()=>{if(responseSeen)throw Error('synthetic_timeout');return g.inventory();};assert.equal((await y.runCase('F06')).category,'snapshot_unavailable');assert.equal(y.record().resources.P_N.id,g.inventory().products.at(-1).id);assert.equal(y.record().resources.P_N.state,'uncertain');
});
test('O22 G13: privileged roles/secret headers never reach business double',async()=>{
 const base={kind:'synthetic_user',actor:'A',publicKeyKind:'publishable',role:'authenticated',jwtOrigin:'offline_double'};for(const patch of [{role:'service_role'},{role:'postgres'},{publicKeyKind:'secret'},{headers:{Authorization:'synthetic_canary_not_a_credential'}},{jwtOrigin:'fresh_D_login'}])category(()=>guardBusinessContext({...base,...patch},'A'),'privileged_business_context');const f=fixture();f.ports.business.context=a=>({...base,actor:a,role:'service_role'});assert.equal((await f.executor().runCase('F04')).category,'privileged_business_context');assert.equal(f.calls().length,0);
});
test('O23 G14: success/failure neither delete nor release/write parent artifacts',async()=>{
 for(const fail of [false,true]){const f=fixture(),initial=digest(f.config.parent),x=f.executor();if(fail)f.ports.business.context=()=>({role:'postgres'});await through(x,'F11');assert.equal(digest(f.config.parent),initial);assert.deepEqual(Object.keys(x).sort(),['record','report','runCase']);assert.equal(x.report().parentArtifactsWritten,false);assert.equal(x.report().T034Complete,false);assert.ok(!Object.keys(f.ports).some(k=>/delete|cleanup|release|writeParent/i.test(k)));}
});
test('O24 G15: Buffer/text/nested errors and private values never enter output/journal',()=>{
 const canary='synthetic_canary_not_a_credential';for(const raw of [canary,Buffer.from(canary),{cause:{stderr:Buffer.from(canary),password:canary},token:canary}]){const r=safeResult({category:raw,stage:raw,actor:canary,response:raw,status:500,sqlstate:canary});assert.ok(!JSON.stringify(r).includes(canary));assert.equal(r.category,'assertion_failed');}
 const f=fixture(),before=digest(f.journal.read());category(()=>f.journal.commit({operation:digest('x'),kind:'stop',category:canary},f.journal.read()),'journal_failed');category(()=>f.journal.commit({operation:digest('x'),kind:'stop',category:'stopped',response:Buffer.from(canary)},f.journal.read()),'journal_failed');assert.equal(digest(f.journal.read()),before);
});
test('O25 G16: closed import graph, no legacy/transport modules; CheckOnly has no effects',()=>{
 const files=['scripts/t034-f04-f11.mjs',...readdirSync('scripts/t034-supplement').filter(x=>x.endsWith('.mjs')).map(x=>'scripts/t034-supplement/'+x)];
 for(const file of files){const code=readFileSync(file,'utf8');assert.doesNotMatch(code,/\bfetch\s*\(|\bspawn(?:Sync)?\s*\(|process\.env|dotenv|\.env["']/);for(const match of code.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)){const ref=match[1];assert.ok(ref.startsWith('node:')||ref.startsWith('./'));if(ref.startsWith('./'))assert.ok(files.includes(path.relative(process.cwd(),path.resolve(path.dirname(file),ref)).replaceAll('\\','/')));assert.doesNotMatch(ref,/phased|preflight|transport|t034-rls|reconcile|cleanup|postgres|supabase/i);}}
 const r=spawnSync(process.execPath,['scripts/t034-f04-f11.mjs','--check-only'],{encoding:'utf8',env:{},windowsHide:true});assert.equal(r.status,0);const result=JSON.parse(r.stdout);assert.equal(result.implementedGuards,16);assert.equal(result.offlineTests,26);assert.equal(result.parentArtifactsRead,false);assert.equal(result.remoteExecutionReady,false);
 const design=JSON.parse(readFileSync('docs/testing/t034-f04-f11-diseno.json','utf8'));assert.deepEqual(GUARDS,design.guards);assert.equal(design.offlineTestsPlanned.length,26);
});
test('O26 G01/G14: partial/offline observations never claim D, historical F03 or T034 complete',async()=>{
 const f=fixture(),x=f.executor();passed(await through(x,'F11'));const r=x.report();assert.equal(r.category,'partial_observed');assert.equal(r.coverage,'incomplete_prior_D_JWT_unavailable');assert.equal(r.F03Historical,'failed');assert.equal(r.T034Complete,false);assert.equal(r.remoteAttempted,false);assert.equal(x.record().mode,'offline_doubles');assert.equal(Object.keys(x.record().resources).length,2);assert.equal(checkOnly().freshDLoginEquivalent,false);category(()=>createOfflineExecutor({...f.config,mode:'remote',remote:true},f.ports),'remote_execution_disabled');for(const patch of [{offlineScopeReviewed:false},{cases:['F04']}])category(()=>createOfflineExecutor({...f.config,...patch},f.ports),'scope_review_required');
});
