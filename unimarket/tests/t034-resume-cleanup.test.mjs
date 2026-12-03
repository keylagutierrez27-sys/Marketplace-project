import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash, randomBytes } from 'node:crypto';
import { mkdtemp, writeFile, readFile, readdir, unlink, rm, realpath } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { main } from '../scripts/t034-reconcile.mjs';
import { MIGRATION_HASH } from '../scripts/t034/journal.mjs';
import { AUTHORITY_SQL, validateAuthority, roleGuard, resumeMembersSql, loadResumeState, resumeCleanupOnly } from '../scripts/t034/resume-cleanup.mjs';

const aliases=['A','B','C','D','E'];
const hash = v => createHash('sha256').update(v).digest('hex');
function manifest() {
  return {version:1,run:randomUUID(),targetHash:'a'.repeat(64),migrationHash:MIGRATION_HASH,
    phase:'preparation',outcome:'failed',cleanup:'not_started',pending:'members',
    users:Object.fromEntries(aliases.map(a=>[a,{id:randomUUID(),state:'created'}])),members:[],products:{},requests:{},attempts:{},
    unexpected:{members:[],products:[],requests:[]},checks:[],cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,'not_run']))};
}
function user(m,a) { const email=`${a.toLowerCase()}.t034.${m.run}@example.com`,id=m.users[a].id;
  return {id,email,identities:[{provider:'email',user_id:id,identity_data:{email}}]}; }
function harness(m) {
  const state={originalSha256:'test',status:'in_progress',accounts:Object.fromEntries(aliases.map(a=>[a,'present']))};
  const absent=new Set(),log=[];let members=aliases.slice(0,4).map(a=>({user_id:m.users[a].id,enabled:true}));
  return {state,absent,log,
    driver:{async target(){log.push('target');},async authority(){log.push('authority');},
      async account(id){log.push('account');return absent.has(id)?null:user(m,aliases.find(a=>m.users[a].id===id));},
      async inventory(){log.push('inventory');return {members:structuredClone(members),products:0,requests:0};},
      async removeMembers(rows){log.push('delete_members');assert.deepEqual(rows,members);members=[];},
      async removeAccount(id){log.push('delete_account');absent.add(id);}},
    journal:{async save(s){log.push(s);},async complete(){log.push('complete');}},
    setMembers(rows){members=rows;}};
}
test('resumes uncertain membership cleanup with reads before mutation and final verification',async()=>{
  const m=manifest(),h=harness(m),r=await resumeCleanupOnly(m,h.driver,h.journal,h.state);
  assert.equal(r.category,'aborted_clean');assert.equal(r.accountsAbsenceVerified,5);
  assert.equal(h.log.slice(0,h.log.indexOf('readonly_verified')).filter(s=>s==='account').length,5);
  assert.equal(h.log.at(-1),'complete');assert.equal(m.outcome,'failed');
});
test('already absent memberships require no SQL mutation',async()=>{
  const m=manifest(),h=harness(m);h.setMembers([]);const r=await resumeCleanupOnly(m,h.driver,h.journal,h.state);
  assert.equal(r.membershipsDeleted,0);assert.ok(!h.log.includes('delete_members'));
});
test('known interrupted account deletion can resume from verified 404',async()=>{
  const m=manifest(),h=harness(m);h.state.accounts.A='deleting';h.absent.add(m.users.A.id);
  const r=await resumeCleanupOnly(m,h.driver,h.journal,h.state);assert.equal(r.accountsDeleted,4);assert.equal(r.accountsAbsenceVerified,5);
});
test('unexpected account absence stops before writes',async()=>{
  const m=manifest(),h=harness(m);h.absent.add(m.users.A.id);
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state),/identity_mismatch/);assert.ok(!h.log.includes('delete_members'));
});
test('a previously confirmed deleted account cannot reappear',async()=>{
  const m=manifest(),h=harness(m);h.state.accounts.A='absent';
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state),/identity_mismatch/);assert.ok(!h.log.includes('delete_members'));
});
for(const mutation of [h=>h.driver.account=async()=>({id:randomUUID(),email:'other@example.com'}),
  h=>h.driver.inventory=async()=>({members:[],products:1,requests:0}),
  h=>h.driver.inventory=async()=>({members:[],products:0,requests:1}),
  (h,m)=>h.setMembers([{user_id:m.users.E.id,enabled:true}])]) test('foreign identity or inventory stops without deleting or completing',async()=>{
  const m=manifest(),h=harness(m);mutation(h,m);
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state));assert.ok(!h.log.includes('delete_members'));assert.ok(!h.log.includes('complete'));
});
test('insufficient SQL authority stops before even reading account data',async()=>{
  const m=manifest(),h=harness(m);h.driver.authority=async()=>{throw new Error('authority_insufficient');};
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state),/authority_insufficient/);assert.deepEqual(h.log,['target']);
});
test('cleanup failure never finalizes or releases the original lock',async()=>{
  const m=manifest(),h=harness(m);h.driver.removeMembers=async()=>{throw new Error('cleanup_partial');};
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state),/cleanup_partial/);assert.ok(!h.log.includes('delete_account'));assert.ok(!h.log.includes('complete'));
});
test('unconfirmed account removal remains deleting and never completes',async()=>{
  const m=manifest(),h=harness(m);h.driver.removeAccount=async()=>{};
  await assert.rejects(resumeCleanupOnly(m,h.driver,h.journal,h.state),/cleanup_partial/);assert.equal(h.state.accounts.A,'deleting');assert.ok(!h.log.includes('complete'));
});
test('authority requires actual privileges and unfiltered RLS, not merely BYPASSRLS',()=>{
  assert.match(AUTHORITY_SQL,/current_user::text as execution_role/);assert.match(AUTHORITY_SQL,/has_table_privilege/);
  assert.match(AUTHORITY_SQL,/relforcerowsecurity/);assert.match(AUTHORITY_SQL,/has_language_privilege/);
  assert.equal(validateAuthority([{execution_role:'postgres',authorized:true}]),'postgres');
  assert.throws(()=>validateAuthority([{execution_role:'service_role',authorized:false}]),/authority_insufficient/);
  assert.throws(()=>validateAuthority([{execution_role:'other',authorized:true}],'postgres'),/execution_role_changed/);
});
test('mutation repeats role and privilege guard in the same SQL statement with no grants',()=>{
  const m=manifest(),sql=resumeMembersSql(m,[{user_id:m.users.A.id,enabled:true}],"a'private-role");
  assert.ok(sql.includes(roleGuard("a'private-role")));assert.ok(!sql.includes("a'private-role"));
  assert.ok(sql.indexOf('raise insufficient_privilege')<sql.indexOf('delete from'));
  assert.doesNotMatch(sql,/\b(grant|revoke|create|alter)\b/i);
});

async function localRun(t) {
  const directory=await mkdtemp(path.join(tmpdir(),'unimarket-t034-'));
  const ref=Array.from(randomBytes(20),b=>String.fromCharCode(97+b%26)).join('');
  const origin=`https://${ref}.supabase.co`,m=manifest();m.targetHash=hash(origin);
  const manifestPath=path.join(directory,'manifest.json'),raw=Buffer.from(JSON.stringify(m));
  const lockPath=path.join(tmpdir(),`unimarket-t034-${m.targetHash}.lock`);
  const lockRaw=Buffer.from(JSON.stringify({run:m.run,directory:path.basename(directory)}));
  await writeFile(manifestPath,raw);await writeFile(lockPath,lockRaw,{flag:'wx'});
  await writeFile(path.join(directory,'manifest.before-reconciliation.json'),raw,{flag:'wx'});
  const progress=JSON.stringify({status:'in_progress',step:'members_deleting',originalSha256:hash(raw)});
  await writeFile(path.join(directory,'reconciliation.json'),progress,{flag:'wx'});
  t.after(async()=>{
    // Only paths generated by this test; never scan or remove a real run.
    await unlink(lockPath).catch(e=>{if(e.code!=='ENOENT')throw e;});
    assert.equal(path.dirname(await realpath(directory)),await realpath(tmpdir()));
    assert.match(path.basename(directory),/^unimarket-t034-[A-Za-z0-9]+$/);
    await rm(directory,{recursive:true,force:true});
  });
  const env=()=>({SUPABASE_URL:origin,UNIMARKET_CONFIRMED_PROJECT_REF:ref,SUPABASE_ACCESS_TOKEN:'test-only-no-real-token',UNIMARKET_TARGET:'development'});
  return {directory,m,manifestPath,raw,lockPath,lockRaw,progress,origin,env};
}
function transport(f,options={}) {
  const {authorized=true,rejectWrite=false,changeRole=false}=options;
  const absent=new Set();let members=aliases.slice(0,4).map(a=>({user_id:f.m.users[a].id,enabled:true})),authorityCalls=0;
  const calls=[];
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  return {calls,fetcher:async(input,init={})=>{
    const u=new URL(input);calls.push({method:init.method??'GET',path:u.pathname,body:init.body});
    if(u.origin==='https://api.supabase.com') {
      assert.equal(init.headers.Authorization,'Bearer test-only-no-real-token');
      const suffix=u.pathname.replace(/^\/v1\/projects\/[a-z]{20}/,'');
      if(suffix==='')return json({name:'UniMarket Desarrollo',ref:new URL(f.origin).hostname.split('.')[0],status:'ACTIVE_HEALTHY'});
      if(suffix==='/api-keys')return json([{type:'secret',api_key:'sb_secret_test_only'}]);
      if(suffix==='/database/query') {
        const body=JSON.parse(init.body);
        if(body.query===AUTHORITY_SQL){assert.equal(body.read_only,true);return json([{execution_role:changeRole&&++authorityCalls>1?'other':'postgres',authorized}]);}
        if(body.query.startsWith('select json_build_object')){
          assert.equal(body.read_only,true);assert.ok(body.query.includes(roleGuard('postgres')));
          return json([{inventory:{members,products:0,requests:0}}]);
        }
        assert.equal(body.read_only,false);assert.match(body.query,/^do \$t034\$/);assert.ok(body.query.includes(roleGuard('postgres')));
        if(rejectWrite)return json({code:'42501',message:'private response must not be saved'},400);
        members=[];return json([]);
      }
    }
    if(u.origin===f.origin&&u.pathname.startsWith('/auth/v1/admin/users/')){
      const id=u.pathname.split('/').at(-1),a=aliases.find(a=>f.m.users[a].id===id);assert.ok(a);
      if(init.method==='DELETE'){
        if(options.failAccountAlias===a)return json({code:'unexpected_failure',message:'private provider text'},400);
        absent.add(id);return json({});
      }
      return absent.has(id)?json({msg:'User not found',code:'user_not_found'},404):json(user(f.m,a));
    }
    throw new Error('unexpected simulated endpoint');
  }};
}
test('CheckOnly validates preserved files, makes no requests and changes no bytes',async t=>{
  const f=await localRun(t),before=await readdir(f.directory);let calls=0;
  const r=await main(f.manifestPath,{T034_RECONCILE_CHECK_ONLY:'1'},{resumeCleanupOnly:true,fetcher:async()=>{calls++;throw new Error('forbidden');}});
  assert.equal(r.category,'ready_for_inputs');assert.equal(calls,0);assert.deepEqual(await readdir(f.directory),before);
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
});
test('real Node CLI entry completes CheckOnly without loading env files or circular import deadlock',async t=>{
  const f=await localRun(t);
  const env={T034_RECONCILE_CHECK_ONLY:'1'};
  for(const key of ['SystemRoot','WINDIR','TEMP','TMP','PATH'])if(process.env[key])env[key]=process.env[key];
  const child=spawnSync(process.execPath,['scripts/t034-reconcile.mjs',f.manifestPath,'--resume-cleanup-only'],
    {cwd:new URL('../',import.meta.url),encoding:'utf8',env,timeout:10000});
  assert.equal(child.status,0);assert.deepEqual(JSON.parse(child.stdout),{category:'ready_for_inputs',remoteExecuted:false});
  assert.deepEqual(await readFile(f.manifestPath),f.raw);
});
test('PowerShell ResumeCleanupOnly CheckOnly works noninteractively without secret prompts',async t=>{
  const f=await localRun(t);
  const child=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-reconcile-manual.ps1',
    '-ManifestPath',f.manifestPath,'-ResumeCleanupOnly','-CheckOnly'],{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:10000});
  assert.equal(child.status,0);assert.deepEqual(JSON.parse(child.stdout),{categoria:'ready_for_inputs',salida:0});
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
});
test('full simulated Management/Auth flow preserves original copy and closes only verified run',async t=>{
  const f=await localRun(t),d=transport(f),r=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(r.category,'aborted_clean');assert.equal(r.accountsAbsenceVerified,5);
  assert.deepEqual(await readFile(path.join(f.directory,'manifest.before-reconciliation.json')),f.raw);
  assert.equal(await readFile(path.join(f.directory,'reconciliation.json'),'utf8'),f.progress);
  assert.equal(JSON.parse(await readFile(f.manifestPath)).outcome,'aborted_clean');
  await assert.rejects(readFile(f.lockPath),{code:'ENOENT'});
});
test('insufficient actual Management SQL authority preserves manifest and lock',async t=>{
  const f=await localRun(t),d=transport(f,{authorized:false}),r=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(r.category,'authority_insufficient');assert.equal(r.step,'sql_authority');
  assert.ok(!d.calls.some(c=>c.path.includes('/auth/')));
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
});
test('Management execution role change aborts before mutation',async t=>{
  const f=await localRun(t),d=transport(f,{changeRole:true}),r=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(r.category,'execution_role_changed');assert.ok(!d.calls.some(c=>c.body&&JSON.parse(c.body).read_only===false));
});
test('HTTP failure saves only sanitized diagnostic; original and lock survive',async t=>{
  const f=await localRun(t),d=transport(f,{rejectWrite:true}),r=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(r.category,'provider_rejected');assert.equal(r.providerCode,'42501');assert.equal(r.httpStatus,400);assert.equal(r.step,'members_cleanup');
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
  const diag=await readFile(path.join(f.directory,'cleanup-resume-diagnostic.json'),'utf8');
  assert.deepEqual(JSON.parse(diag),{step:'members_cleanup',category:'provider_rejected',httpStatus:400,providerCode:'42501'});
  assert.ok(!diag.includes('private'));assert.ok(!diag.includes('test-only'));assert.ok(!diag.includes(f.origin));
  assert.ok(!d.calls.some(c=>c.method==='DELETE'));
});
test('a further explicit resume handles a partial Auth cleanup without repeating the deleted account',async t=>{
  const f=await localRun(t),options={failAccountAlias:'B'},d=transport(f,options);
  const first=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(first.category,'cleanup_partial');
  assert.deepEqual(await readFile(f.manifestPath),f.raw);assert.deepEqual(await readFile(f.lockPath),f.lockRaw);
  const progress=JSON.parse(await readFile(path.join(f.directory,'cleanup-resume.json')));
  assert.equal(progress.accounts.A,'absent');assert.equal(progress.accounts.B,'deleting');
  options.failAccountAlias=null;
  const second=await main(f.manifestPath,f.env(),{resumeCleanupOnly:true,fetcher:d.fetcher});
  assert.equal(second.category,'aborted_clean');assert.equal(second.accountsDeleted,4);
  assert.equal(d.calls.filter(c=>c.method==='DELETE'&&c.path.endsWith(f.m.users.A.id)).length,1);
  assert.deepEqual(await readFile(path.join(f.directory,'manifest.before-reconciliation.json')),f.raw);
});
test('wrong original backup refuses resume before requests and never overwrites copy',async t=>{
  const f=await localRun(t);await writeFile(path.join(f.directory,'manifest.before-reconciliation.json'),'different-test-copy');let calls=0;
  const r=await main(f.manifestPath,{T034_RECONCILE_CHECK_ONLY:'1'},{resumeCleanupOnly:true,fetcher:async()=>{calls++;}});
  assert.equal(r.category,'backup_mismatch');assert.equal(calls,0);assert.equal(await readFile(path.join(f.directory,'manifest.before-reconciliation.json'),'utf8'),'different-test-copy');
});
