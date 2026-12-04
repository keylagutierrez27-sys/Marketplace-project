import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import { readFile,writeFile,mkdtemp,readdir,realpath,rm,unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { newManifest,fingerprint } from '../scripts/t034/journal.mjs';
import { createDriver,READ_VISIBILITY_SQL } from '../scripts/t034/transport.mjs';
import { createPhasedJournal,openPhasedJournal,projectPhase } from '../scripts/t034/phased-journal.mjs';
import { phaseSqlBundle } from '../scripts/t034/phased-sql.mjs';
import { advancePhased } from '../scripts/t034/phased-controller.mjs';
import { main,localCheck } from '../scripts/t034-phased.mjs';
import { policyDouble } from './helpers/t034-policy-double.mjs';
import { waitForTechnicalSignal,confirmTechnical,technicalReadiness } from '../scripts/t034/phased-technical-gate.mjs';
const actors=['A','B','C','D','E'];
let originalFetch;
before(()=>{originalFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('NETWORK_FORBIDDEN_IN_LOCAL_PHASE_REVIEW');};});
after(()=>{globalThis.fetch=originalFetch;});
const passwords=()=>Object.fromEntries(actors.map(a=>[a,'Aa1!synthetic-local-test-password-only']));
function setup(options={}){
  const t=policyDouble(options);t.m.version=2;const artifacts={};
  const state={version:1,run:t.m.run,targetHash:t.m.targetHash,stage:'accounts',artifacts:{},verified:{members:false,technical:false,business:false}};
  const j={manifest:t.m,state,finished:false,saves:[],async save(){this.saves.push(structuredClone(projectPhase(this.manifest,this.state)));},
    async bundle(n,c){if(artifacts[n])assert.equal(artifacts[n],c);artifacts[n]=c;state.artifacts[n]=fingerprint(c);await this.save();},
    async verifyBundles(p){for(const n of [`${p}.sql`,`${p}-verify.sql`])assert.equal(state.artifacts[n],fingerprint(artifacts[n]));},
    async finish(){assert.ok(state.verified.business);assert.ok(Object.values(t.m.users).every(u=>u.state==='deleted'));this.finished=true;await this.save();}};
  t.d.inspectAccount=async a=>t.accounts.has(t.m.users[a].id)?{id:t.m.users[a].id,email:`${a.toLowerCase()}.t034.${t.m.run}@example.com`,identities:[{
    provider:'email',user_id:t.m.users[a].id,identity_data:{email:`${a.toLowerCase()}.t034.${t.m.run}@example.com`}}]}:null;
  const login=t.d.login;t.d.login=async a=>{await login(a);t.events.push({label:`login_${a}`,enabledAtLogin:t.data.members.find(r=>r.user_id===t.m.users[a].id)?.enabled??false});};
  return {...t,j,artifacts,async advance(action='continue',options={}){return advancePhased({journal:j,driver:t.d,action,passwords:passwords(),...options});},
    applyMembers(){t.data.members=actors.slice(0,4).map(a=>({user_id:t.m.users[a].id,enabled:true}));},
    applyTechnical(){t.data.products.find(r=>r.id===t.m.products.P_H.id).is_available=false;t.data.members.find(r=>r.user_id===t.m.users.D.id).enabled=false;},
    applyCleanup(){t.data.members=[];t.data.products=[];t.data.requests=[];}};
}
async function technical(t){assert.equal((await t.advance()).stage,'members_wait');t.applyMembers();assert.equal((await t.advance()).stage,'technical_wait');}
async function proceedTechnical(t){return t.advance('continue',{waitForTechnical:async()=>t.applyTechnical()});}
async function business(t){await technical(t);const r=await proceedTechnical(t);assert.equal(r.stage,'business_wait');assert.equal(r.category,'awaiting_sql_editor');}
test('first phase creates exactly five accounts and stops before memberships or fixtures',async()=>{
  const t=setup(),ids=actors.map(a=>t.m.users[a].id);const r=await t.advance();
  assert.equal(r.stage,'members_wait');assert.equal(t.accounts.size,5);assert.equal(t.data.members.length,0);assert.equal(t.data.products.length,0);
  assert.ok(t.artifacts['members.sql']);assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
  assert.deepEqual(actors.map(a=>t.m.users[a].id),ids);assert.ok(!t.events.some(e=>e.label==='members'));
  assert.equal(r.accountsCreated,5);assert.equal(r.registeredMembers,0);assert.equal(r.registeredProducts,0);assert.equal(r.registeredRequests,0);assert.equal(r.sqlFilesReady,true);
});
test('continue before manual membership change only pauses, never duplicates accounts',async()=>{
  const t=setup();await t.advance();const r=await t.advance();assert.equal(r.category,'awaiting_sql_editor');
  assert.equal(t.events.filter(e=>e.label.startsWith('account_')).length,5);assert.equal(t.data.products.length,0);
});
test('four exact manual memberships unlock four products and three requests once',async()=>{
  const t=setup();await technical(t);const r=await t.advance();assert.equal(r.stage,'technical_wait');
  assert.equal(t.data.products.length,4);assert.equal(t.data.requests.length,3);assert.equal(t.accounts.size,5);
  assert.ok(!t.events.some(e=>e.label==='technical'));assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('partial or foreign membership sets stop before fixtures',async()=>{
  for(const wrong of ['partial','E']){const t=setup();await t.advance();t.applyMembers();
    if(wrong==='partial')t.data.members.pop();else t.data.members[3].user_id=t.m.users.E.id;
    const r=await t.advance();assert.equal(r.category,'inventory_mismatch');assert.equal(t.data.products.length,0);assert.equal(t.j.finished,false);}
});
test('technical half-change stops; cases require both conditions verified',async()=>{
  const t=setup();await technical(t);
  const r=await t.advance('continue',{waitForTechnical:async()=>{t.data.products.find(r=>r.id===t.m.products.P_H.id).is_available=false;}});
  assert.equal(r.category,'technical_change_not_confirmed');assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('entire phased flow runs real case definitions only with independent doubles, then waits for SQL cleanup',async()=>{
  const t=setup();await business(t);assert.ok(Object.values(t.m.cases).every(v=>v==='observed'));assert.equal(t.data.products.length,5);assert.equal(t.data.requests.length,4);
  assert.ok(!t.events.some(e=>e.label==='delete_business'));assert.ok(!t.events.some(e=>e.label.startsWith('delete_account')));assert.equal(t.j.finished,false);
  const r=await t.advance();assert.equal(r.stage,'business_wait');assert.equal(t.data.products.length,5);
});
test('Auth-only refuses business rows, then after manual cleanup verifies five absences and closes',async()=>{
  const t=setup();await business(t);assert.equal((await t.advance('auth-only')).category,'business_absence_unconfirmed');
  t.applyCleanup();assert.equal((await t.advance()).category,'ready_auth_only');
  const r=await t.advance('auth-only');assert.equal(r.category,'passed');assert.equal(r.accountsAbsenceVerified,5);assert.equal(r.lockReleased,true);
  assert.equal(t.j.finished,true);assert.equal(t.accounts.size,0);assert.ok(Object.values(t.m.cases).every(v=>v==='passed'));
});
test('resources reappearing after cleanup block Auth removal without deleting any account',async()=>{
  const t=setup();await business(t);t.applyCleanup();await t.advance();t.data.members.push({user_id:t.m.users.A.id,enabled:true});
  const r=await t.advance('auth-only');assert.equal(r.category,'business_resources_present');assert.equal(t.accounts.size,5);assert.equal(t.j.finished,false);
});
test('Auth partial failure is resumable without recreating or deleting A twice',async()=>{
  const options={cleanupAuthFails:'B'},t=setup(options);await business(t);t.applyCleanup();await t.advance();
  let r=await t.advance('auth-only');assert.equal(r.lockReleased,false);assert.equal(t.m.users.A.state,'deleted');assert.equal(t.accounts.size,4);
  options.cleanupAuthFails=null;r=await t.advance('auth-only');assert.equal(r.category,'passed');
  assert.equal(t.events.filter(e=>e.label==='delete_account_A').length,1);assert.equal(t.events.filter(e=>e.label.startsWith('account_')).length,5);
});
test('failure within cases blocks replay and preserves checkpoint/lock for cleanup review',async()=>{
  const t=setup({failPublic:true});await technical(t);const r=await proceedTechnical(t);assert.equal(r.stage,'blocked');assert.equal(r.category,'functional_cases_failed');
  assert.equal((await t.advance()).category,'phase_requires_review');assert.equal(t.accounts.size,5);assert.equal(t.j.finished,false);
});
test('uncertain product POST without returned ID is never retried',async()=>{
  const t=setup();await t.advance();t.applyMembers();const real=t.d.api;
  t.d.api=async(...args)=>{if(args[0]==='A'&&args[1]==='/products'){await real(...args);throw new Error('lost response');}return real(...args);};
  await t.advance();assert.equal(t.data.products.length,1);await t.advance();assert.equal(t.data.products.length,1);assert.equal(t.j.finished,false);
});
test('cleanup action prepares exact-ID SQL after case failure without running deletion',async()=>{
  const t=setup({failPublic:true});await technical(t);await proceedTechnical(t);const r=await t.advance('cleanup');
  assert.equal(r.stage,'business_wait');assert.ok(t.artifacts['cleanup.sql']);assert.equal(t.data.products.length,4);assert.equal(t.accounts.size,5);
  t.applyCleanup();await t.advance();assert.equal((await t.advance('auth-only')).category,'aborted_clean');assert.ok(Object.values(t.m.cases).some(v=>v==='failed'));
});
test('SQL templates: technical only two exact updates; cleanup order and no Auth/DDL/grants',async()=>{
  const t=setup();await technical(t);let sql=t.artifacts['technical.sql'];assert.equal((sql.match(/\n update /g)||[]).length,2);
  assert.match(sql,/unimarket_product_values/);assert.match(sql,/guard_product_values\(\)/);assert.match(sql,/tgtype=23/);
  assert.ok(sql.includes(t.m.products.P_H.id));assert.ok(sql.includes(t.m.users.D.id));
  await proceedTechnical(t);sql=t.artifacts['cleanup.sql'];
  assert.ok(sql.indexOf('delete from public.unimarket_purchase_requests')<sql.indexOf('delete from public.unimarket_products'));
  assert.ok(sql.indexOf('delete from public.unimarket_products')<sql.indexOf('delete from public.unimarket_demo_members'));
  assert.doesNotMatch(sql,/\b(grant|revoke|create|alter|truncate)\s|delete from auth/i);
  assert.ok(Object.values(t.m.products).every(r=>sql.includes(r.id)));assert.ok(Object.values(t.m.requests).every(r=>sql.includes(r.id)));
});
test('driver sqlEditorOnly refuses every legacy SQL mutation before fetch',async()=>{
  const m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);let calls=0;
  const d=createDriver({ref:'a'.repeat(20),origin:`https://${'a'.repeat(20)}.supabase.co`,pat:'fake',key:'sb_publishable_fake'},
    {manifest:m,sqlEditorOnly:true,fetcher:async()=>{calls++;return new Response(JSON.stringify({name:'UniMarket Desarrollo',ref:'a'.repeat(20),status:'ACTIVE_HEALTHY'}));}});
  d.setPhase('preparation');await d.verifyTarget();for(const fn of ['prepareMembers','technicalChanges','cleanupBusiness'])await assert.rejects(d[fn](),/manual_sql_required/);
  assert.equal(calls,1);
});
test('read-only inventory requires full visibility and sends read_only=true only',async()=>{
  const m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);let calls=0;
  const d=createDriver({ref:'a'.repeat(20),origin:`https://${'a'.repeat(20)}.supabase.co`,pat:'fake',key:'sb_publishable_fake'},{manifest:m,sqlEditorOnly:true,fetcher:async(url,init)=>{
    calls++;if(calls===1)return new Response(JSON.stringify({name:'UniMarket Desarrollo',ref:'a'.repeat(20),status:'ACTIVE_HEALTHY'}));
    assert.equal(JSON.parse(init.body).read_only,true);assert.equal(JSON.parse(init.body).query,READ_VISIBILITY_SQL);
    return new Response(JSON.stringify([{execution_role:'readonly',unfiltered_select:false}]));}});
  d.setPhase('preparation');await d.verifyTarget();await assert.rejects(d.inventory(),/inventory_visibility_unconfirmed/);assert.equal(calls,2);
});
test('live read-only inventory query repeats the session-role and visibility check in the same request',async()=>{
  const m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);let calls=0;
  const d=createDriver({ref:'a'.repeat(20),origin:`https://${'a'.repeat(20)}.supabase.co`,pat:'fake',key:'sb_publishable_fake'},{manifest:m,sqlEditorOnly:true,fetcher:async(url,init)=>{
    calls++;if(calls===1)return new Response(JSON.stringify({name:'UniMarket Desarrollo',ref:'a'.repeat(20),status:'ACTIVE_HEALTHY'}));
    const body=JSON.parse(init.body);assert.equal(body.read_only,true);
    if(body.query===READ_VISIBILITY_SQL)return new Response(JSON.stringify([{execution_role:'readonly',unfiltered_select:true}]));
    assert.match(body.query,/^select q\.\* from \(/);assert.match(body.query,/current_user::text=convert_from\(decode/);assert.match(body.query,/has_table_privilege/);
    return new Response(JSON.stringify([{inventory:{members:[],products:[],requests:[]}}]));}});
  d.setPhase('cleanup');await d.verifyTarget();assert.deepEqual(await d.inventory(),{members:[],products:[],requests:[]});assert.equal(calls,3);
});
test('projection excludes passwords, JWTs, arbitrary payloads and old histories',()=>{
  const t=setup();t.m.secret='hidden';t.j.state.verified.secret='hidden';const p=JSON.stringify(projectPhase(t.m,t.j.state));assert.ok(!p.includes('hidden'));assert.ok(!p.includes('@example.com'));
});
async function base(t){const p=await mkdtemp(path.join(tmpdir(),'unimarket-phase-unit-'));t.after(async()=>{
  assert.equal(path.dirname(await realpath(p)),await realpath(tmpdir()));assert.match(path.basename(p),/^unimarket-phase-unit-/);await rm(p,{recursive:true,force:true});});return p;}
test('filesystem checkpoint can reopen a manual pause without replacing origin, IDs or bundles',async t=>{
  const b=await base(t),m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);m.version=2;let j=await createPhasedJournal(m,{base:b});
  const origin=await readFile(path.join(j.directory,'origin.json'));const ids=Object.values(j.manifest.users).map(r=>r.id);
  const file=path.join(j.directory,'checkpoint.json');await j.close();j=await openPhasedJournal(file,{base:b});
  assert.deepEqual(Object.values(j.manifest.users).map(r=>r.id),ids);assert.deepEqual(await readFile(path.join(j.directory,'origin.json')),origin);
  await assert.rejects(openPhasedJournal(file,{base:b}),/controller_busy/);await j.close();
});
test('active target lock prevents a second new run; new UUID generation never consumes the prior manifest',async t=>{
  const b=await base(t),first=newManifest(`https://${'a'.repeat(20)}.supabase.co`);first.version=2;const j=await createPhasedJournal(first,{base:b});
  const second=newManifest(`https://${'a'.repeat(20)}.supabase.co`);second.version=2;
  assert.notEqual(first.run,second.run);assert.ok(Object.values(second.users).every(u=>!Object.values(first.users).some(v=>u.id===v.id)));
  await assert.rejects(createPhasedJournal(second,{base:b}),/pending_manifest/);await j.close();
});
test('real local journal reopens all manual boundaries and releases only its lock after full simulated absence',async t=>{
  const b=await base(t),sim=setup();let j=await createPhasedJournal(sim.m,{base:b});
  const origin=await readFile(path.join(j.directory,'origin.json')),file=path.join(j.directory,'checkpoint.json'),lock=path.join(b,`unimarket-t034-${sim.m.targetHash}.lock`);
  const bind=()=>{Object.assign(sim.m,j.manifest);j.manifest=sim.m;};bind();
  const step=action=>advancePhased({journal:j,driver:sim.d,action,passwords:passwords(),waitForTechnical:async()=>sim.applyTechnical()});
  assert.equal((await step('continue')).stage,'members_wait');await j.close();j=await openPhasedJournal(file,{base:b});bind();
  sim.applyMembers();assert.equal((await step('continue')).stage,'technical_wait');await j.close();j=await openPhasedJournal(file,{base:b});bind();
  assert.equal((await step('continue')).stage,'business_wait');await j.close();j=await openPhasedJournal(file,{base:b});bind();
  sim.applyCleanup();assert.equal((await step('continue')).category,'ready_auth_only');assert.equal((await step('auth-only')).category,'passed');
  await assert.rejects(readFile(lock),{code:'ENOENT'});assert.deepEqual(await readFile(path.join(j.directory,'origin.json')),origin);
  const checkpoint=JSON.parse(await readFile(file));assert.equal(checkpoint.state.stage,'completed');assert.equal(checkpoint.manifest.closure.accountsAbsenceVerified,5);
  await j.close();await assert.rejects(openPhasedJournal(file,{base:b}),/closed_run/);
});
test('SQL artifact tampering is detected and never overwritten',async t=>{
  const b=await base(t),m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);m.version=2;const j=await createPhasedJournal(m,{base:b});
  try{await j.bundle('members.sql','synthetic SQL text');await j.bundle('members-verify.sql','select 1;');await writeFile(path.join(j.directory,'members.sql'),'changed');
    await assert.rejects(j.verifyBundles('members'),/sql_artifact_changed/);assert.equal(await readFile(path.join(j.directory,'members.sql'),'utf8'),'changed');
  }finally{await j.close();}
});
test('failed lock release restores prior checkpoint and keeps the original lock and origin',async t=>{
  const b=await base(t),m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);m.version=2;let j=await createPhasedJournal(m,{base:b});
  const file=path.join(j.directory,'checkpoint.json'),lock=path.join(b,`unimarket-t034-${m.targetHash}.lock`),lockRaw=await readFile(lock);
  await j.close();j=await openPhasedJournal(file,{base:b,removeLock:async()=>{throw new Error('simulated local release failure');}});
  j.state.stage='auth_cleaning';j.state.verified.business=true;j.manifest.phase='cleanup';for(const a of actors)j.manifest.users[a].state='deleted';await j.save();
  const before=await readFile(file);j.state.stage='completed';j.manifest.phase='completed';j.manifest.cleanup='complete';j.manifest.outcome='aborted_clean';j.manifest.closure={accountsAbsenceVerified:5};
  await assert.rejects(j.finish(),/simulated local release failure/);assert.deepEqual(await readFile(file),before);assert.deepEqual(await readFile(lock),lockRaw);assert.equal(j.state.stage,'auth_cleaning');
  await j.close();
});
test('v1 aborted_clean histories cannot open as a phased checkpoint',async t=>{
  const b=await base(t),dir=await mkdtemp(path.join(b,'unimarket-t034-'));await writeFile(path.join(dir,'checkpoint.json'),JSON.stringify({manifest:{version:1,outcome:'aborted_clean'},state:{}}));
  await assert.rejects(openPhasedJournal(path.join(dir,'checkpoint.json'),{base:b}),/phase_state_invalid/);
});
test('local entry check pins reviewed dependencies but keeps remote continuation closed',async()=>{
  assert.equal((await localCheck()).remoteExecutionReady,false);let calls=0;
  const r=await main({action:'check',env:{},fetcher:async()=>{calls++;assert.fail('network forbidden');}});
  assert.equal(r.remoteExecutionReady,false);assert.equal(r.localImplementationReady,true);assert.equal(calls,0);
  const source=await readFile(new URL('../scripts/t034-phased.mjs',import.meta.url),'utf8');
  assert.ok(source.indexOf("ensure(contract.remoteExecutionReady===true")<source.indexOf('config=readInputs('));
});
test('new PowerShell entry Check is noninteractive, no credentials, and default is not New',()=>{
  const p=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-phased-manual.ps1'],{encoding:'utf8',cwd:new URL('../',import.meta.url),timeout:10000});
  assert.equal(p.status,0);const r=JSON.parse(p.stdout);assert.equal(r.categoria,'local_ready_remote_review_required');assert.equal(r.remoteExecutionReady,false);
});

test('reviewed baseline is tied to the dependency commit, retaining the historical hash',async()=>{
  const c=await localCheck();assert.equal(c.files.length,50);assert.equal(c.files[4].path,'package-lock.json');
  assert.equal(c.files[4].sha256,'708e88bf291f026bc3d85fa822d5b5d365aa6a765e3ce2a69a2d26e9391d7bd0');
  assert.equal(c.baselineReview.dependencyCommit,'0dff65b21c1a91c678494aebd9737639996a9d34');
  assert.equal(c.baselineReview.previousPackageLockSha256,'4d80d800c945ea1d7a2428686a3dcec50748bf4619bb3750af8e8d10b5aa32c3');
  assert.equal(c.baselineReview.type,'reviewed_current_snapshot_not_historical_reconstruction');
});
for(const action of ['new','continue','cleanup','auth-only'])test(`closed remote gate rejects ${action} before inputs, journals or network`,async()=>{
  let calls=0;
  const r=await main({action,checkpointPath:'DO_NOT_OPEN_PRESERVED_CHECKPOINT',env:{},fetcher:async()=>{calls++;assert.fail('network forbidden');}});
  assert.equal(r.category,'remote_review_required');assert.equal(r.lockReleased,false);assert.equal(calls,0);
});
test('D session is captured while enabled and is not replaced after technical changes',async()=>{
  const t=setup();await business(t);const logins=t.events.filter(e=>e.label==='login_D');
  assert.equal(logins.length,2); // fixture preparation, then live technical gate
  assert.ok(logins.every(e=>e.enabledAtLogin===true));assert.ok(Object.values(t.m.cases).every(v=>v==='observed'));
});
test('already applied technical change without retained JWT cannot start F01-F11',async()=>{
  const t=setup();await technical(t);t.applyTechnical();const r=await t.advance();
  assert.equal(r.category,'pre_disable_session_lost');assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('expired pre-disable JWT stops before any case and never silently logs D in again',async()=>{
  const t=setup();await technical(t);t.d.identity=async()=>({status:401,data:{}});const r=await proceedTechnical(t);
  assert.equal(r.category,'pre_disable_session_expired');assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('successful B deletion with lost response can resume after already-absent A without losing B intent',async()=>{
  const t=setup();await business(t);t.applyCleanup();await t.advance();
  const remove=t.d.deleteAccount;let lost=true;
  t.d.deleteAccount=async a=>{await remove(a);if(a==='B'&&lost){lost=false;throw new Error('response lost');}};
  let r=await t.advance('auth-only');assert.equal(r.lockReleased,false);assert.equal(t.m.pending,'delete_user_B');assert.equal(t.accounts.size,3);
  r=await t.advance('auth-only');assert.equal(r.category,'passed');assert.equal(t.events.filter(e=>e.label==='delete_account_B').length,1);
});
test('unexpected business data during account resume stops before further account creation',async()=>{
  const t=setup();t.accounts.add(t.m.users.A.id);t.m.users.A.state='created';t.data.members=[{user_id:t.m.users.A.id,enabled:true}];
  const r=await t.advance();assert.equal(r.category,'unexpected_resources');assert.equal(t.accounts.size,1);assert.equal(t.m.users.B.state,'planned');
});
test('registered SQL file removed by operator is not silently regenerated',async t=>{
  const b=await base(t),m=newManifest(`https://${'a'.repeat(20)}.supabase.co`);m.version=2;const j=await createPhasedJournal(m,{base:b});
  try{await j.bundle('members.sql','synthetic text');await unlink(path.join(j.directory,'members.sql'));
    await assert.rejects(j.bundle('members.sql','synthetic text'),/sql_artifact_changed/);await assert.rejects(readFile(path.join(j.directory,'members.sql')),{code:'ENOENT'});
  }finally{await j.close();}
});
test('unregistered SQL bundle recovers an interrupted generation without creating accounts twice',async()=>{
  const t=setup();let interrupted=true;const real=t.j.bundle;
  t.j.bundle=async(n,c)=>{if(n==='members-verify.sql'&&interrupted){interrupted=false;throw new Error('local interruption');}return real.call(t.j,n,c);};
  const first=await t.advance();assert.equal(first.lockReleased,false);assert.equal(t.j.state.stage,'members_wait');assert.equal(t.accounts.size,5);
  const second=await t.advance();assert.equal(second.category,'awaiting_sql_editor');assert.equal(second.sqlFilesReady,true);
  assert.equal(t.events.filter(e=>e.label.startsWith('account_')).length,5);
});
async function technicalJournal(t){
  const b=await base(t),sim=setup();const j=await createPhasedJournal(sim.m,{base:b});Object.assign(sim.m,j.manifest);j.manifest=sim.m;
  const advance=()=>advancePhased({journal:j,driver:sim.d,passwords:passwords()});
  assert.equal((await advance()).stage,'members_wait');sim.applyMembers();assert.equal((await advance()).stage,'technical_wait');
  return {b,sim,j,file:path.join(j.directory,'checkpoint.json')};
}
test('local handshake binds acknowledgment to active controller, checkpoint and SQL hash without credentials',async t=>{
  const {b,j,file}=await technicalJournal(t);let ack=false;
  try{await waitForTechnicalSignal(j,{base:b,timeoutMs:10000,pollMs:0,sleep:async()=>{
    if(!ack){assert.equal((await technicalReadiness(file,{base:b})).category,'technical_session_ready');assert.equal((await confirmTechnical(file,{base:b})).category,'technical_acknowledged');ack=true;}
  }});assert.equal(ack,true);
  const ready=await readFile(path.join(j.directory,'technical-ready.json'),'utf8');assert.doesNotMatch(ready,/password|access_token|sb_secret|@example/);
  }finally{await j.close();}
});
test('local technical handshake times out and does not perform SQL or mark cases verified',async t=>{
  const {b,j}=await technicalJournal(t);let now=0;
  try{await assert.rejects(waitForTechnicalSignal(j,{base:b,clock:()=>now,timeoutMs:3,sleep:async()=>{now++;}}),/technical_wait_timeout/);
    assert.equal(j.state.verified.technical,false);assert.ok(Object.values(j.manifest.cases).every(v=>v==='not_run'));
  }finally{await j.close();}
});
test('acknowledgment from a different controller activation is refused',async t=>{
  const {b,j,file}=await technicalJournal(t);let now=0;
  try{await assert.rejects(waitForTechnicalSignal(j,{base:b,clock:()=>now,timeoutMs:1,sleep:async()=>{now++;}}),/technical_wait_timeout/);
    const p=path.join(j.directory,'technical-ready.json'),ready=JSON.parse(await readFile(p));ready.controllerSha256='0'.repeat(64);await writeFile(p,JSON.stringify(ready));
    await assert.rejects(confirmTechnical(file,{base:b}),/technical_signal_invalid/);
  }finally{await j.close();}
});
test('cases_ready reopened after losing the in-memory D session cannot start any case',async()=>{
  const t=setup();await technical(t);t.applyTechnical();t.j.state.verified.technical=true;t.j.state.stage='cases_ready';t.m.pending=null;
  const r=await t.advance();assert.equal(r.category,'pre_disable_session_lost');assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('cleanup pause rejects a decision state contradicting completed F10',async()=>{
  const t=setup();await business(t);t.data.requests.find(r=>r.id===t.m.requests.R_A.id).status='pending';
  const r=await t.advance();assert.equal(r.category,'inventory_mismatch');assert.equal(t.accounts.size,5);assert.equal(t.j.finished,false);
});
test('lost pre-disable JWT permits exact-ID cleanup of the applied technical state without claiming F01-F11',async()=>{
  const t=setup();await technical(t);t.applyTechnical();assert.equal((await t.advance()).category,'pre_disable_session_lost');
  let r=await t.advance('cleanup');assert.equal(r.category,'awaiting_sql_editor');assert.equal(t.j.state.cleanupSnapshot,'after_technical');
  assert.equal(t.j.state.verified.technical,false);assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
  r=await t.advance();assert.equal(r.category,'awaiting_sql_editor');assert.equal(t.data.products.length,4);assert.equal(t.data.requests.length,3);
  t.applyCleanup();assert.equal((await t.advance()).category,'ready_auth_only');assert.equal((await t.advance('auth-only')).category,'aborted_clean');
  assert.equal(t.accounts.size,0);assert.ok(Object.values(t.m.cases).every(v=>v==='not_run'));
});
test('expired retained JWT also leaves an abort cleanup route, not a false technical proof',async()=>{
  const t=setup();await technical(t);t.d.identity=async()=>({status:401,data:{}});
  assert.equal((await proceedTechnical(t)).category,'pre_disable_session_expired');
  const r=await t.advance('cleanup');assert.equal(r.category,'awaiting_sql_editor');assert.equal(t.j.state.verified.technical,false);
  assert.equal(t.j.state.cleanupSnapshot,'after_technical');
});
test('abort after five accounts but before memberships creates no-delete verification SQL and can close Auth safely',async()=>{
  const t=setup();await t.advance();assert.equal((await t.advance('cleanup')).category,'awaiting_sql_editor');
  assert.equal(t.j.state.cleanupSnapshot,'empty');assert.doesNotMatch(t.artifacts['cleanup.sql'],/delete\s+from/i);
  assert.match(t.artifacts['cleanup.sql'],/T034_EMPTY_SNAPSHOT_CHANGED/);
  assert.equal((await t.advance()).category,'ready_auth_only');assert.equal((await t.advance('auth-only')).category,'aborted_clean');
  assert.equal(t.accounts.size,0);assert.equal(t.events.filter(e=>e.label==='members'||e.label==='technical').length,0);
});
test('an empty cleanup snapshot cannot expand to deleting new memberships',async()=>{
  const t=setup();await t.advance();await t.advance('cleanup');const sql=t.artifacts['cleanup.sql'];t.applyMembers();
  assert.equal((await t.advance()).category,'cleanup_snapshot_mismatch');assert.equal((await t.advance('cleanup')).category,'cleanup_snapshot_mismatch');
  assert.equal(t.artifacts['cleanup.sql'],sql);assert.equal(t.accounts.size,5);assert.equal(t.j.finished,false);
});
test('a half-applied technical state still blocks cleanup pending explicit reconciliation',async()=>{
  const t=setup();await technical(t);t.data.products.find(r=>r.id===t.m.products.P_H.id).is_available=false;
  assert.equal((await t.advance('cleanup')).category,'cleanup_snapshot_mismatch');assert.ok(!t.artifacts['cleanup.sql']);assert.equal(t.accounts.size,5);
});
test('post-technical cleanup snapshot persists independently of technical JWT proof across reopen',async t=>{
  const {b,sim,j,file}=await technicalJournal(t);sim.applyTechnical();
  assert.equal((await advancePhased({journal:j,driver:sim.d,action:'cleanup'})).category,'awaiting_sql_editor');
  const original=await readFile(path.join(j.directory,'origin.json'));await j.close();const reopened=await openPhasedJournal(file,{base:b});
  try{assert.equal(reopened.state.cleanupSnapshot,'after_technical');assert.equal(reopened.state.verified.technical,false);
    assert.deepEqual(await readFile(path.join(reopened.directory,'origin.json')),original);
  }finally{await reopened.close();}
});
test('repeating Cleanup after manual deletion preserves the original SQL/hash instead of changing its snapshot',async()=>{
  const t=setup();await business(t);const sql=t.artifacts['cleanup.sql'],sha=t.j.state.artifacts['cleanup.sql'];t.applyCleanup();
  assert.equal((await t.advance('cleanup')).category,'awaiting_sql_editor');assert.equal(t.j.state.cleanupSnapshot,'after_technical');
  assert.equal(t.artifacts['cleanup.sql'],sql);assert.equal(t.j.state.artifacts['cleanup.sql'],sha);
});
