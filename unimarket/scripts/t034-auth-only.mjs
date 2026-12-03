// Auth-only: no SQL endpoint, Data API, fixtures, account creation or F01–F11.
import { readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { ensure, MIGRATION_HASH } from './t034/journal.mjs';
import { validatePartial, validateAccount } from './t034/reconcile-contract.mjs';
import { createCleanupJournal } from './t034/cleanup-journal.mjs';

const aliases=['A','B','C','D','E'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const protocol='unimarket-t034-auth-only-v1';
const codes=new Set(['user_not_found','not_admin','bad_jwt','invalid_credentials','invalid_api_key','unexpected_failure','over_request_rate_limit']);
const sqlEditorVerification=Object.freeze({source:'operator_reported_sql_editor',session:'postgres',unfilteredVisibility:true,
  memberships:0,products:0,requests:0,authAccountsBeforeCleanup:5});

function validateState(state,originalSha256){
  ensure(state && state.originalSha256===originalSha256 && ['in_progress','cleanup_verified'].includes(state.status),'progress_invalid');
  ensure(Object.keys(state.accounts??{}).sort().join()===aliases.join() &&
    aliases.every(a=>['present','deleting','absent'].includes(state.accounts[a])),'progress_invalid');
  ensure(JSON.stringify(state.sqlEditorVerification)===JSON.stringify(sqlEditorVerification),'progress_invalid');
}
export async function authOnly(m,driver,journal,state){
  validatePartial(m);validateState(state,state.originalSha256);
  await driver.target();
  // Verify every account before deleting the first. Only recorded interrupted deletes may already be absent.
  for(const a of aliases){
    const u=await driver.account(m.users[a].id);
    if(u){ensure(state.accounts[a]!=='absent','identity_mismatch');validateAccount(m,a,u);}
    else ensure(['deleting','absent'].includes(state.accounts[a]),'identity_mismatch');
  }
  await journal.save('all_identities_verified');
  let deleted=0;
  for(const a of aliases){
    await driver.target();
    const u=await driver.account(m.users[a].id);
    if(u){
      ensure(state.accounts[a]!=='absent','identity_mismatch');validateAccount(m,a,u);
      state.accounts[a]='deleting';await journal.save(`auth_delete_${a}`);
      await driver.removeAccount(m.users[a].id);deleted++;
      ensure(await driver.account(m.users[a].id)===null,'absence_not_confirmed');
    }else ensure(['deleting','absent'].includes(state.accounts[a]),'identity_mismatch');
    state.accounts[a]='absent';await journal.save(`auth_absent_${a}`);
  }
  await driver.target();
  for(const a of aliases)ensure(await driver.account(m.users[a].id)===null,'absence_not_confirmed');
  const counts={accountsDeleted:deleted,accountsAbsenceVerified:5,businessRowsDeleted:0,
    businessAbsenceSource:'operator_reported_sql_editor',functionalCasesExecuted:false};
  await journal.complete(counts);
  return {protocol,category:'aborted_clean',stage:'completed',accountsDeleted:deleted,accountsAbsenceVerified:5,lockReleased:true};
}
export async function loadAuthOnlyScope(manifestPath){
  const dir=await realpath(path.dirname(manifestPath)),temp=await realpath(tmpdir());
  ensure(path.dirname(dir)===temp && /^unimarket-t034-[A-Za-z0-9]+$/.test(path.basename(dir)) && path.basename(manifestPath)==='manifest.json','manifest_invalid');
  manifestPath=path.join(dir,'manifest.json');
  const raw=await readFile(manifestPath),m=JSON.parse(raw);validatePartial(m);
  const lockPath=path.join(temp,`unimarket-t034-${m.targetHash}.lock`),lockRaw=await readFile(lockPath),lock=JSON.parse(lockRaw);
  ensure(lock.run===m.run&&lock.directory===path.basename(dir),'manifest_invalid');
  ensure((await readFile(path.join(dir,'manifest.before-reconciliation.json'))).equals(raw),'backup_mismatch');
  // Prepared only from the operator's confirmed SQL Editor result, bound to this exact manifest.
  // The runner never creates this confirmation or assumes it for another run.
  const confirmation=JSON.parse(await readFile(path.join(dir,'auth-only-sql-editor-confirmation.json'),'utf8'));
  ensure(confirmation.version===1&&confirmation.originalSha256===hash(raw)
    &&JSON.stringify(confirmation.sqlEditorVerification)===JSON.stringify(sqlEditorVerification),'sql_editor_confirmation_mismatch');
  ensure(hash(await readFile(new URL('../supabase/migrations/20261125000100_product_purchase_requests.sql',import.meta.url)))===MIGRATION_HASH,'manifest_invalid');
  try{await readFile(path.join(dir,'resume-cleanup.lock'));ensure(false,'cleanup_busy');}catch(e){if(e.code!=='ENOENT')throw e;}
  const old=JSON.parse(await readFile(path.join(dir,'reconciliation.json'),'utf8'));
  ensure(old.originalSha256===hash(raw)&&old.status==='in_progress'&&['members_deleting','members_deleted'].includes(old.step),'progress_invalid');
  try{
    const other=JSON.parse(await readFile(path.join(dir,'cleanup-resume.json'),'utf8'));
    ensure(other.originalSha256===hash(raw)&&Object.keys(other.accounts??{}).sort().join()===aliases.join()
      &&aliases.every(a=>other.accounts[a]==='present'),'different_cleanup_progress');
  }catch(e){if(e.code!=='ENOENT')throw e;}
  let state;
  try{state=JSON.parse(await readFile(path.join(dir,'auth-only-progress.json'),'utf8'));validateState(state,hash(raw));}
  catch(e){if(e.code!=='ENOENT')throw e;}
  state??={originalSha256:hash(raw),status:'in_progress',step:'local_validated',
    accounts:Object.fromEntries(aliases.map(a=>[a,'present'])),sqlEditorVerification:{...sqlEditorVerification}};
  return {directory:dir,manifestPath,raw,manifest:m,lockPath,lockRaw,state};
}
export async function main(manifestPath,env=process.env,{fetcher=globalThis.fetch}={}){
  let stage='local_validation',httpStatus=null,providerCode=null,journal,client;
  let state;
  const fail=category=>Object.assign(new Error(category),{category});
  try{
    const scope=await loadAuthOnlyScope(manifestPath);state=scope.state;
    if(env.T034_AUTH_ONLY_CHECK_ONLY==='1')return {protocol,category:'ready_auth_only',remoteExecuted:false};
    const ref=env.UNIMARKET_CONFIRMED_PROJECT_REF,origin=env.SUPABASE_URL,pat=env.SUPABASE_ACCESS_TOKEN;
    ensure(typeof ref==='string'&&/^[a-z]{20}$/.test(ref)&&origin===`https://${ref}.supabase.co`&&hash(origin)===scope.manifest.targetHash
      &&typeof pat==='string'&&pat.length>0&&env.UNIMARKET_TARGET==='development','missing_or_invalid_input');
    for(const n of ['SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF'])delete env[n];
    journal=await createCleanupJournal({...scope,state,mode:'AuthOnly',stateFile:'auth-only-progress.json'});
    const management=async suffix=>{
      // Allowlist excludes database/query and every mutation, regardless of caller.
      ensure(suffix===''||suffix==='/api-keys?reveal=true','request_not_allowed');
      const r=await fetcher(`https://api.supabase.com/v1/projects/${ref}${suffix}`,{method:'GET',
        headers:{Authorization:`Bearer ${pat}`},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
      httpStatus=r.status;providerCode=null;
      let data;try{data=await r.json();}catch{throw fail(r.status>=500?'upstream_error':'invalid_response');}
      if(!r.ok)throw fail(r.status>=500?'upstream_error':'management_rejected');return data;
    };
    const target=async()=>{
      stage='target';const p=await management('');
      ensure(p?.name==='UniMarket Desarrollo'&&(p.ref??p.id)===ref&&p.status==='ACTIVE_HEALTHY','target_mismatch');
    };
    await target();stage='admin_keys';
    const keys=await management('/api-keys?reveal=true');ensure(Array.isArray(keys),'admin_key_ambiguous');
    try{
      const modern=keys.filter(k=>k.type==='secret'&&typeof k.api_key==='string'&&k.api_key.startsWith('sb_secret_'));
      const choices=modern.length===1?modern:keys.filter(k=>k.name==='service_role'&&typeof k.api_key==='string');
      ensure(choices.length===1,'admin_key_ambiguous');
      client=createClient(origin,choices[0].api_key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
        global:{fetch:async(input,init={})=>{
          const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
          const exact=aliases.map(a=>`/auth/v1/admin/users/${scope.manifest.users[a].id}`);
          ensure(u.origin===origin&&!u.search&&exact.includes(u.pathname)&&['GET','DELETE'].includes(init.method??'GET'),'request_not_allowed');
          const r=await fetcher(input,{...init,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});httpStatus=r.status;providerCode=null;return r;
        }}});
    }finally{for(const k of keys)k.api_key=null;}
    const driver={target,
      async account(id){
        stage='auth_inspection';const r=await client.auth.admin.getUserById(id);
        if(r.error?.status===404&&!r.data?.user)return null;
        if(r.error){providerCode=codes.has(r.error.code)?r.error.code:null;throw fail('auth_rejected');}
        ensure(r.data?.user?.id===id,'identity_mismatch');return r.data.user;
      },
      async removeAccount(id){
        stage='auth_deletion';const r=await client.auth.admin.deleteUser(id,false);
        if(r.error){providerCode=codes.has(r.error.code)?r.error.code:null;throw fail('cleanup_partial');}
      }};
    return await authOnly(scope.manifest,driver,journal,state);
  }catch(error){
    const allowed=['manifest_invalid','backup_mismatch','cleanup_busy','progress_invalid','different_cleanup_progress','missing_or_invalid_input',
      'target_mismatch','admin_key_ambiguous','request_not_allowed','upstream_error','invalid_response','management_rejected','auth_rejected',
      'identity_mismatch','absence_not_confirmed','cleanup_partial','manifest_changed','sql_editor_confirmation_mismatch'];
    return {protocol,category:allowed.includes(error?.category)?error.category:'auth_only_stopped',stage,httpStatus,providerCode,
      accountsAbsenceVerified:state?Object.values(state.accounts).filter(s=>s==='absent').length:0,lockReleased:false};
  }finally{
    if(journal){try{await journal.releaseGuard();}catch{/* preserve an unverifiable auxiliary guard */}}
    client=null;for(const n of ['SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF'])delete env[n];
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const result=process.argv.length===3?await main(process.argv[2]):{protocol,category:'manifest_invalid'};
  console.info(JSON.stringify(result));process.exitCode=['ready_auth_only','aborted_clean'].includes(result.category)?0:2;
}
