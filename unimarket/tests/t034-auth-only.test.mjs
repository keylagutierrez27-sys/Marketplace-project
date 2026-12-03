import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID,randomBytes,createHash } from 'node:crypto';
import { mkdtemp,readFile,writeFile,readdir,realpath,unlink,rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { authOnly,main } from '../scripts/t034-auth-only.mjs';
import { MIGRATION_HASH } from '../scripts/t034/journal.mjs';
const aliases=['A','B','C','D','E'];
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(){return {version:1,run:randomUUID(),targetHash:'a'.repeat(64),migrationHash:MIGRATION_HASH,
  phase:'preparation',outcome:'failed',cleanup:'not_started',pending:'members',
  users:Object.fromEntries(aliases.map(a=>[a,{id:randomUUID(),state:'created'}])),members:[],products:{},requests:{},attempts:{},
  unexpected:{members:[],products:[],requests:[]},checks:[],cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,'not_run']))};}
const prerequisite={source:'operator_reported_sql_editor',session:'postgres',unfilteredVisibility:true,memberships:0,products:0,requests:0,authAccountsBeforeCleanup:5};
function user(m,a){const id=m.users[a].id,email=`${a.toLowerCase()}.t034.${m.run}@example.com`;return {id,email,identities:[{provider:'email',user_id:id,identity_data:{email}}]};}
function doubles(m){
  const log=[],gone=new Set(),state={originalSha256:'test',status:'in_progress',accounts:Object.fromEntries(aliases.map(a=>[a,'present'])),sqlEditorVerification:{...prerequisite}};
  return {log,gone,state,driver:{async target(){log.push('target');},async account(id){log.push('read');return gone.has(id)?null:user(m,aliases.find(a=>m.users[a].id===id));},
    async removeAccount(id){log.push('delete');gone.add(id);}},journal:{async save(s){log.push(s);},async complete(){log.push('complete');}}};
}
test('all identities checked before first delete, target checked before each phase, five absences required',async()=>{
  const m=fixture(),d=doubles(m),r=await authOnly(m,d.driver,d.journal,d.state);
  assert.equal(r.accountsAbsenceVerified,5);assert.equal(r.category,'aborted_clean');assert.equal(d.log.slice(0,d.log.indexOf('all_identities_verified')).filter(s=>s==='read').length,5);
  assert.equal(d.log.filter(s=>s==='target').length,7);assert.equal(d.log.filter(s=>s==='delete').length,5);assert.equal(d.log.at(-1),'complete');
});
test('foreign identity stops before deletion',async()=>{
  const m=fixture(),d=doubles(m);d.driver.account=async()=>({...user(m,'A'),email:'foreign@example.com'});
  await assert.rejects(authOnly(m,d.driver,d.journal,d.state),/identity_mismatch/);assert.ok(!d.log.includes('delete'));
});
test('unexpected absent account stops before deletion',async()=>{
  const m=fixture(),d=doubles(m);d.gone.add(m.users.B.id);
  await assert.rejects(authOnly(m,d.driver,d.journal,d.state),/identity_mismatch/);assert.ok(!d.log.includes('delete'));
});
test('known interrupted deletion resumes from verified absence',async()=>{
  const m=fixture(),d=doubles(m);d.gone.add(m.users.A.id);d.state.accounts.A='deleting';
  const r=await authOnly(m,d.driver,d.journal,d.state);assert.equal(r.accountsDeleted,4);assert.equal(r.accountsAbsenceVerified,5);
});
test('failed absence check preserves deleting state and prevents completion',async()=>{
  const m=fixture(),d=doubles(m);d.driver.removeAccount=async()=>{};
  await assert.rejects(authOnly(m,d.driver,d.journal,d.state),/absence_not_confirmed/);assert.equal(d.state.accounts.A,'deleting');assert.ok(!d.log.includes('complete'));
});
test('target mismatch prevents deletion',async()=>{
  const m=fixture(),d=doubles(m);d.driver.target=async()=>{throw new Error('target_mismatch');};
  await assert.rejects(authOnly(m,d.driver,d.journal,d.state),/target_mismatch/);assert.ok(!d.log.includes('delete'));
});
test('reappearance after confirmed absence stops',async()=>{
  const m=fixture(),d=doubles(m);d.state.accounts.A='absent';
  await assert.rejects(authOnly(m,d.driver,d.journal,d.state),/identity_mismatch/);assert.ok(!d.log.includes('delete'));
});
async function local(t){
  const directory=await mkdtemp(path.join(tmpdir(),'unimarket-t034-'));
  const ref=Array.from(randomBytes(20),b=>String.fromCharCode(97+b%26)).join(''),origin=`https://${ref}.supabase.co`,m=fixture();m.targetHash=hash(origin);
  const manifestPath=path.join(directory,'manifest.json'),raw=Buffer.from(JSON.stringify(m));
  const lockPath=path.join(tmpdir(),`unimarket-t034-${m.targetHash}.lock`),lockRaw=Buffer.from(JSON.stringify({run:m.run,directory:path.basename(directory)}));
  await writeFile(manifestPath,raw);await writeFile(lockPath,lockRaw,{flag:'wx'});await writeFile(path.join(directory,'manifest.before-reconciliation.json'),raw);
  const old=JSON.stringify({status:'in_progress',step:'members_deleting',originalSha256:hash(raw)});await writeFile(path.join(directory,'reconciliation.json'),old);
  await writeFile(path.join(directory,'auth-only-sql-editor-confirmation.json'),JSON.stringify({version:1,originalSha256:hash(raw),sqlEditorVerification:{...prerequisite}}));
  t.after(async()=>{await unlink(lockPath).catch(e=>{if(e.code!=='ENOENT')throw e;});
    assert.equal(path.dirname(await realpath(directory)),await realpath(tmpdir()));assert.match(path.basename(directory),/^unimarket-t034-[A-Za-z0-9]+$/);await rm(directory,{recursive:true,force:true});});
  return {directory,manifestPath,m,raw,lockPath,lockRaw,old,ref,origin,
    env:()=>({SUPABASE_URL:origin,UNIMARKET_CONFIRMED_PROJECT_REF:ref,SUPABASE_ACCESS_TOKEN:'test-token-not-real',UNIMARKET_TARGET:'development'})};
}
function transport(f,options={}){
  const gone=new Set(),calls=[];const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'Content-Type':'application/json'}});
  return {calls,fetcher:async(input,init={})=>{
    const u=new URL(input),method=init.method??'GET';calls.push({path:u.pathname,method});
    assert.ok(!u.pathname.includes('/database/'));assert.ok(!u.pathname.includes('/rest/'));assert.ok(['GET','DELETE'].includes(method));
    if(u.origin==='https://api.supabase.com'){
      assert.equal(method,'GET');assert.equal(init.headers.Authorization,'Bearer test-token-not-real');
      if(u.pathname.endsWith('/api-keys'))return json([{type:'secret',api_key:'sb_secret_test_only'}]);
      assert.equal(u.pathname,`/v1/projects/${f.ref}`);return json({name:options.wrongTarget?'Other':'UniMarket Desarrollo',ref:f.ref,status:'ACTIVE_HEALTHY'});
    }
    assert.equal(u.origin,f.origin);const a=aliases.find(a=>u.pathname===`/auth/v1/admin/users/${f.m.users[a].id}`);assert.ok(a);
    if(method==='DELETE'){
      assert.deepEqual(JSON.parse(init.body),{should_soft_delete:false});
      if(options.failAlias===a)return json({code:'unexpected_failure',message:'private response never print'},400);
      if(!options.noDelete)gone.add(a);return json({});
    }
    if(gone.has(a))return json({code:'user_not_found',msg:'User not found'},404);
    return json(options.badIdentity&&a==='E'?{...user(f.m,a),email:'foreign@example.com'}:user(f.m,a));
  }};
}
test('simulated run uses only GET management and exact Auth GET/DELETE and preserves original copy',async t=>{
  const f=await local(t),d=transport(f),r=await main(f.manifestPath,f.env(),{fetcher:d.fetcher});
  assert.equal(r.category,'aborted_clean');assert.equal(r.accountsAbsenceVerified,5);assert.equal(r.lockReleased,true);
  assert.equal(d.calls.filter(c=>c.method==='DELETE').length,5);
  assert.deepEqual(await readFile(path.join(f.directory,'manifest.before-reconciliation.json')),f.raw);
  assert.equal(await readFile(path.join(f.directory,'reconciliation.json'),'utf8'),f.old);
  const updated=JSON.parse(await readFile(f.manifestPath));assert.equal(updated.reconciliation.mode,'AuthOnly');assert.equal(updated.outcome,'aborted_clean');
  assert.ok(Object.values(updated.cases).every(s=>s==='not_run'));await assert.rejects(readFile(f.lockPath),{code:'ENOENT'});
});
test('CheckOnly performs no requests or writes',async t=>{
  const f=await local(t),before=await readdir(f.directory);let calls=0;
  const r=await main(f.manifestPath,{T034_AUTH_ONLY_CHECK_ONLY:'1'},{fetcher:async()=>{calls++;}});
  assert.equal(r.category,'ready_auth_only');assert.equal(calls,0);assert.deepEqual(await readdir(f.directory),before);
});
test('PowerShell AuthOnly CheckOnly is noninteractive and selects Auth-only',async t=>{
  const f=await local(t),r=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-reconcile-manual.ps1','-ManifestPath',f.manifestPath,'-AuthOnly','-CheckOnly'],
    {cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:10000});assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).categoria,'ready_auth_only');
});
test('PowerShell rejects mixing modes before prompting',async t=>{
  const f=await local(t),r=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-reconcile-manual.ps1','-ManifestPath',f.manifestPath,'-AuthOnly','-ResumeCleanupOnly','-CheckOnly'],
    {cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:10000});assert.notEqual(r.status,0);assert.match(r.stdout,/invalid_mode/);
});
test('wrong target or identity preserves manifest and lock, with zero deletions',async t=>{
  const f=await local(t);for(const options of [{wrongTarget:true},{badIdentity:true}]){
    const d=transport(f,options),r=await main(f.manifestPath,f.env(),{fetcher:d.fetcher});
    assert.ok(['target_mismatch','identity_mismatch'].includes(r.category));assert.ok(!d.calls.some(c=>c.method==='DELETE'));
    assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
  }
});
test('partial deletion stops, preserves manifest and lock, and can explicitly resume without deleting A again',async t=>{
  const f=await local(t),options={failAlias:'B'},d=transport(f,options);
  const first=await main(f.manifestPath,f.env(),{fetcher:d.fetcher});assert.equal(first.category,'cleanup_partial');assert.equal(first.accountsAbsenceVerified,1);
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
  const state=JSON.parse(await readFile(path.join(f.directory,'auth-only-progress.json')));assert.equal(state.accounts.A,'absent');assert.equal(state.accounts.B,'deleting');
  options.failAlias=null;const second=await main(f.manifestPath,f.env(),{fetcher:d.fetcher});assert.equal(second.category,'aborted_clean');assert.equal(second.accountsDeleted,4);
  assert.equal(d.calls.filter(c=>c.method==='DELETE'&&c.path.endsWith(f.m.users.A.id)).length,1);
});
test('absence not confirmed never releases lock or alters original manifest',async t=>{
  const f=await local(t),d=transport(f,{noDelete:true}),r=await main(f.manifestPath,f.env(),{fetcher:d.fetcher});
  assert.equal(r.category,'absence_not_confirmed');assert.equal(r.lockReleased,false);assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
});
test('no SQL, business API, creation or sign-in operation is reachable',async()=>{
  const s=await readFile(new URL('../scripts/t034-auth-only.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(s,/['"`]\/database\/query|['"`]\/rest\/v1|\.signIn|\.createUser|executePreflight/);
  assert.match(s,/suffix===''\|\|suffix==='\/api-keys\?reveal=true'/);assert.match(s,/\['GET','DELETE'\]/);
});
test('SQL Editor confirmation must belong to this exact preserved manifest',async t=>{
  const f=await local(t);await writeFile(path.join(f.directory,'auth-only-sql-editor-confirmation.json'),JSON.stringify({version:1,originalSha256:'0'.repeat(64),sqlEditorVerification:{...prerequisite}}));
  let calls=0;const r=await main(f.manifestPath,f.env(),{fetcher:async()=>{calls++;}});
  assert.equal(r.category,'sql_editor_confirmation_mismatch');assert.equal(calls,0);
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
});
