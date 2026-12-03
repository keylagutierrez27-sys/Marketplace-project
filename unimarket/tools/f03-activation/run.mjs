// Dedicated runner. No environment-file loader. Only --check or --execute.
import {readFile,lstat,realpath,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CLI_SHA256,CLI_VERSION,buildExplicitConnection,exactKeys} from '../explicit-db-channel/connection-profile.mjs';
import {ACTIVATE_SQL,ROLLBACK_SQL,ACTIVATE_HASH,ROLLBACK_HASH} from './config-sql.mjs';
import {CANDIDATE_HASH,hash,requireSafe,validateManifest,executeFlow} from './flow.mjs';
import {createSqlTransport} from './cli-transport.mjs';
import {validatePublicCa,CA_FAILURE_CATEGORIES} from './ca-validation.mjs';
import {createPsqlInstaller,TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED} from './psql-installation.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CANDIDATE=path.join(ROOT,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql');
const CLI=path.join(ROOT,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe');
let remoteAttempted=false;
const equalPath=(a,b)=>path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
async function artifacts(){
 const raw=await readFile(CANDIDATE);requireSafe(hash(raw)===CANDIDATE_HASH,'candidate_hash_mismatch');
 const cliBytes=await readFile(CLI);requireSafe(hash(cliBytes)===CLI_SHA256,'cli_hash_mismatch');
 requireSafe(hash(ACTIVATE_SQL)===ACTIVATE_HASH&&hash(ROLLBACK_SQL)===ROLLBACK_HASH,'plan_hash_mismatch');
 const plan=(await readFile(path.join(ROOT,'docs/testing/t034-plan-activacion-hook.md'),'utf8')).replaceAll('\r\n','\n');
 const blocks=[...plan.matchAll(/```sql\n([\s\S]*?)\n```/g)].map(x=>x[1]);
 requireSafe(blocks.length===2&&blocks[0]===ACTIVATE_SQL&&blocks[1]===ROLLBACK_SQL,'plan_hash_mismatch');
 // Keep every real operation disabled until this diff/client are reviewed.
 requireSafe(TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED,'transactional_installation_review_pending');
 return raw.toString('utf8');
}
const categories=new Set(['candidate_hash_mismatch','candidate_invalid','cli_hash_mismatch','plan_hash_mismatch','target_mismatch','manifest_invalid','lock_mismatch','checkpoint_changed',
 'concurrent_controller','invalid_input',...CA_FAILURE_CATEGORIES,'secret_detected','cli_failed','cli_timeout','tls_failure','authentication','permissions','baseline_changed',
 'preflight_mismatch','existing_hook','metadata_invalid','metadata_changed','data_changed','inventory_mismatch','fixture_identity_mismatch','installation_verification_failed',
 'configuration_mismatch','F03_http_failed','F03_guard_not_observed','http_timeout','http_connection','invalid_response','local_failure',
 'cli_batch_protocol_incompatible','cli_batch_protocol_unproven','transactional_installation_review_pending','activation_channel_unreviewed',
 'psql_client_invalid','psql_client_unavailable','psql_client_hash_mismatch','psql_installer_disposed','candidate_transaction_invalid',
 'credential_fallback_file_present','psql_timeout','psql_process_failed','psql_script_failed','psql_connection_failed','psql_failed',
 'psql_installation_already_attempted','psql_workspace_check_failed']);
async function execute(input){
 exactKeys(input,['profile','confirmedRef','workspace','runBase','checkpointPath','psqlClient']);
 const {profile,workspace}=input;
 requireSafe(profile.target==='development'&&profile.projectRef===input.confirmedRef,'target_mismatch');
 await validatePublicCa(profile);
 const connection=buildExplicitConnection(profile,workspace);
 requireSafe(path.basename(workspace).match(/^unimarket-hook-f03-[a-f0-9]{32}$/),'invalid_input');
 requireSafe(equalPath(path.dirname(workspace),input.runBase),'invalid_input');
 requireSafe(!(await lstat(workspace)).isSymbolicLink()&&equalPath(await realpath(workspace),workspace),'invalid_input');
 const password=process.env.PGPASSWORD,key=process.env.F03_PUBLISHABLE_KEY;
 requireSafe(typeof password==='string'&&password.length>0&&!/[\r\n\0]/.test(password)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key??''),'invalid_input');
 requireSafe(!JSON.stringify(input).includes(password)&&!JSON.stringify(input).includes(key),'secret_detected');
 const checkSecrets=text=>{for(const value of [password,key])requireSafe(!text.includes(value)&&!text.includes(encodeURIComponent(value)),'secret_detected');};
 const directory=path.join(input.runBase,'unimarket-t034-woQ13f');
 requireSafe(equalPath(input.checkpointPath,path.join(directory,'checkpoint.json'))&&equalPath(await realpath(directory),directory),'manifest_invalid');
 const saved=new Map();
 const capture=async name=>{const file=path.join(directory,name);requireSafe(!(await lstat(file)).isSymbolicLink(),'manifest_invalid');const bytes=await readFile(file);saved.set(file,bytes);return JSON.parse(bytes);};
 const checkpoint=await capture('checkpoint.json'),origin=await capture('origin.json');
 requireSafe(/^[a-f0-9]{64}$/.test(checkpoint?.manifest?.targetHash??''),'manifest_invalid');
 const lockFile=path.join(input.runBase,`unimarket-t034-${checkpoint.manifest.targetHash}.lock`);
 requireSafe(!(await lstat(lockFile)).isSymbolicLink(),'lock_mismatch');const lockRaw=await readFile(lockFile);saved.set(lockFile,lockRaw);
 const m=validateManifest(checkpoint,origin,JSON.parse(lockRaw),profile.projectRef);
 const candidate=await artifacts();
 const local=async()=>{
  requireSafe(await artifacts()===candidate,'candidate_hash_mismatch');
  await validatePublicCa(profile);
  for(const [file,raw]of saved)requireSafe((await readFile(file)).equals(raw),'checkpoint_changed');
  let controller=false;try{await access(path.join(directory,'phase-controller.lock'));controller=true;}catch(e){if(e.code!=='ENOENT')throw e;}
  requireSafe(!controller,'concurrent_controller');
 };
 const transport=createSqlTransport({program:CLI,connection,workspace,password,key,local,onAttempt:()=>{remoteAttempted=true;}});
 const invoke=(sql,readOnly)=>transport.invoke(sql,readOnly);
 const installer=createPsqlInstaller({profile,workspace,client:input.psqlClient,password,local,
  enabled:TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED,onAttempt:()=>{remoteAttempted=true;}});
 const io={local,read:(_stage,sql)=>invoke(sql,true),write:async(stage,sql)=>{
  requireSafe(stage==='install','activation_channel_unreviewed');
  requireSafe(hash(sql)===CANDIDATE_HASH,'candidate_hash_mismatch');
  return installer.install(await readFile(CANDIDATE));
 },http:async request=>{
  requireSafe(['unimarket_demo_members','unimarket_products','unimarket_purchase_requests','unimarket_public_products'].includes(request.table)&&['GET','POST','PATCH','DELETE'].includes(request.method),'invalid_input');
  const url=new URL(`/rest/v1/${request.table}`,`https://${profile.projectRef}.supabase.co`);url.search=request.query;
  const headers={apikey:key,'Content-Type':'application/json',Prefer:'return=representation'};
  let response;
  try{response=await fetch(url,{method:request.method,headers,...(request.body?{body:JSON.stringify(request.body)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});}
  catch(e){requireSafe(false,['TimeoutError','AbortError'].includes(e.name)?'http_timeout':'http_connection');}
  const text=await response.text();requireSafe(text.length<1024*1024,'invalid_response');
  let data;try{data=text?JSON.parse(text):null;}catch{requireSafe(false,'invalid_response');}
  return {status:response.status,code:typeof data?.code==='string'?data.code:null,message:typeof data?.message==='string'?data.message:null};
 }};
 try{const result=await executeFlow({manifest:m,candidate,io});result.remoteAttempted=remoteAttempted;checkSecrets(JSON.stringify(result));return result;}
 finally{installer.dispose();transport.dispose();delete process.env.PGPPASSWORD;delete process.env.F03_PUBLISHABLE_KEY;}
}
let answer;
try{
 requireSafe(process.argv.length===3&&['--check','--execute'].includes(process.argv[2]),'invalid_input');
 await artifacts();
 if(process.argv[2]==='--check')answer={category:'hook_F03_launcher_ready',candidateHashMatches:true,cliVersionPinned:CLI_VERSION,cliExecuted:false,remoteExecuted:false};
 else{
  let text='';for await(const part of process.stdin){text+=part;requireSafe(text.length<=16000,'invalid_input');}
  answer=await execute(JSON.parse(text));
 }
}catch(e){answer={category:categories.has(e?.category)?e.category:'local_failure',stage:remoteAttempted?'execution':'local_preflight',remoteAttempted};}
if(!['hook_F03_launcher_ready','activation_F03_completed'].includes(answer.category)&&!categories.has(answer.category))answer.category='execution_failed';
process.stdout.write(JSON.stringify(answer));
process.exitCode=['hook_F03_launcher_ready','activation_F03_completed'].includes(answer.category)?0:1;
