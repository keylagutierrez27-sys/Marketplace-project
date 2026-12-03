import { readFile } from 'node:fs/promises';
import { fileURLToPath,pathToFileURL } from 'node:url';
import path from 'node:path';
import { fingerprint,newManifest,MIGRATION_HASH,ensure,safeDiagnostic } from './t034/journal.mjs';
import { checkPrerequisites } from './t034-rls-preflight.mjs';
import { readInputs,createDriver } from './t034/transport.mjs';
import { createPhasedJournal,openPhasedJournal } from './t034/phased-journal.mjs';
import { advancePhased } from './t034/phased-controller.mjs';
import { waitForTechnicalSignal,confirmTechnical,technicalReadiness } from './t034/phased-technical-gate.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const protocol='unimarket-t034-phases-v1';
export async function localCheck(){
  const contract=JSON.parse(await readFile(path.join(root,'scripts/t034-phased.contract.json'),'utf8'));
  ensure(contract.protocol===protocol&&contract.localImplementationReady===true&&typeof contract.remoteExecutionReady==='boolean','phase_contract_invalid');
  ensure(Array.isArray(contract.files)&&contract.files.length>=8,'phase_contract_invalid');
  for(const required of ['scripts/t034-phased.mjs','scripts/t034-phased-manual.ps1','scripts/t034-manual.ps1','scripts/t034-rls-preflight.mjs',
    'scripts/t034/phased-controller.mjs','scripts/t034/phased-journal.mjs','scripts/t034/phased-sql.mjs','scripts/t034/phased-technical-gate.mjs','scripts/t034/transport.mjs'])
    ensure(contract.files.some(e=>e.path===required),'phase_contract_invalid');
  for(const entry of contract.files){
    ensure(/^(scripts\/t034\/[a-z-]+\.mjs|scripts\/t034-(phased|rls-preflight|phased-manual|manual)\.(mjs|ps1)|apps\/api\/src\/[A-Za-z0-9/_-]+\.ts|package-lock\.json|supabase\/migrations\/20261125000100_product_purchase_requests\.sql)$/.test(entry.path),'phase_contract_invalid');
    ensure(fingerprint(await readFile(path.join(root,entry.path)))===entry.sha256,'phase_hash_mismatch');
  }
  ensure(fingerprint(await readFile(path.join(root,'supabase/migrations/20261125000100_product_purchase_requests.sql')))===MIGRATION_HASH,'phase_hash_mismatch');
  checkPrerequisites(await readFile(path.join(root,'specs/002-first-delivery/tasks.md'),'utf8'));
  return contract;
}
export async function main({action='check',checkpointPath,env=process.env,fetcher=globalThis.fetch}={}){
  let j,d,config;const passwords={};
  try{
    const contract=await localCheck();
    if(action==='check')return {protocol,category:'local_ready_remote_review_required',localImplementationReady:true,remoteExecutionReady:contract.remoteExecutionReady};
    if(action==='confirm-technical'){ensure(checkpointPath,'missing_checkpoint');return {protocol,...await confirmTechnical(checkpointPath)};}
    if(action==='technical-readiness'){ensure(checkpointPath,'missing_checkpoint');return {protocol,...await technicalReadiness(checkpointPath)};}
    ensure(contract.remoteExecutionReady===true,'remote_review_required');
    ensure(['new','continue','cleanup','auth-only'].includes(action),'phase_action_invalid');
    config=readInputs({...env,SUPABASE_PUBLISHABLE_KEY:env.SUPABASE_PUBLISHABLE_KEY??(['cleanup','auth-only'].includes(action)?'sb_publishable_unused':undefined)});
    for(const a of ['A','B','C','D','E'])passwords[a]=env[`T034_PASSWORD_${a}`];
    if(action==='new'){
      ensure(!checkpointPath,'phase_action_invalid');ensure(Object.values(passwords).every(p=>typeof p==='string'&&p.length>0),'missing_synthetic_password');
      const m=newManifest(config.origin);m.version=2;j=await createPhasedJournal(m);
    }else{ensure(checkpointPath,'missing_checkpoint');j=await openPhasedJournal(checkpointPath);}
    ensure(j.manifest.targetHash===fingerprint(config.origin),'target_mismatch');
    d=createDriver(config,{root,directory:j.directory,manifest:j.manifest,fetcher,sqlEditorOnly:true,
      onDiagnostic:async value=>{j.manifest.diagnostic=safeDiagnostic(value);await j.save();}});
    const result=await advancePhased({journal:j,driver:d,action:action==='new'?'continue':action,passwords,waitForTechnical:waitForTechnicalSignal});
    return {protocol,...result,directoryName:path.basename(j.directory)};
  }catch(error){
    const allowed=['remote_review_required','phase_contract_invalid','phase_hash_mismatch','phase_action_invalid','missing_synthetic_password','missing_checkpoint',
      'pending_manifest','controller_busy','closed_run','phase_state_invalid','target_mismatch','missing_input','checkpoint_changed','technical_signal_invalid'];
    return {protocol,category:allowed.includes(error?.category)?error.category:'phased_entry_stopped',lockReleased:false};
  }finally{
    if(d){try{await d.close();}catch{/* preserve primary sanitized result */}}
    if(j){try{await j.close();}catch{/* keep unverifiable guard */}}
    for(const a of Object.keys(passwords))passwords[a]=null;
    for(const n of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF',...['A','B','C','D','E'].map(a=>`T034_PASSWORD_${a}`)])delete env[n];
    if(config){config.pat=null;config.key=null;}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const [action='check',checkpointPath,...extra]=process.argv.slice(2);
  const result=extra.length?{protocol,category:'phase_action_invalid'}:await main({action,checkpointPath});
  console.info(JSON.stringify(result));process.exitCode=['local_ready_remote_review_required','awaiting_sql_editor','ready_auth_only','technical_session_ready','technical_acknowledged','passed','aborted_clean'].includes(result.category)?0:2;
}
