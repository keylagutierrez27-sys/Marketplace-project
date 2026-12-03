// Independent opt-in runner. No migration/activation/cleanup executors imported.
import {readFile,lstat,realpath,access,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildExplicitConnection,CLI_SHA256,exactKeys} from '../explicit-db-channel/connection-profile.mjs';
import {validatePublicCa,CA_FAILURE_CATEGORIES} from '../f03-activation/ca-validation.mjs';
import {CANDIDATE_HASH,sha,check,validateRun,CONTEXT_SQL,inventorySql,requests,runF03Only,safeCategory} from './core.mjs';
import {createTransport} from './transport.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CANDIDATE=path.join(ROOT,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql');
const CLI=path.join(ROOT,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe');
const same=(a,b)=>path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
let remoteAttempted=false;
async function artifacts(){
 check(sha(await readFile(CANDIDATE))===CANDIDATE_HASH,'candidate_hash_mismatch');
 check(sha(await readFile(CLI))===CLI_SHA256,'cli_hash_mismatch');
}
async function execute(input){
 exactKeys(input,['profile','confirmedRef','workspace','runBase','checkpointPath']);const p=input.profile;
 check(p.target==='development'&&p.projectRef===input.confirmedRef,'target_mismatch');
 await validatePublicCa(p);const connection=buildExplicitConnection(p,input.workspace);
 check(/^unimarket-f03-only-[a-f0-9]{32}$/.test(path.basename(input.workspace))&&same(path.dirname(input.workspace),input.runBase)&&
  !(await lstat(input.workspace)).isSymbolicLink()&&same(await realpath(input.workspace),input.workspace),'local_scope_invalid');
 const password=process.env.PGPASSWORD,key=process.env.F03_ONLY_PUBLISHABLE_KEY;
 check(typeof password==='string'&&password.length>0&&!/[\r\n\0]/.test(password)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key??''),'credentials_invalid');
 const safe=text=>{for(const s of [password,key])check(!text.includes(s)&&!text.includes(encodeURIComponent(s)),'secret_detected');};safe(JSON.stringify(input));
 const directory=path.join(input.runBase,'unimarket-t034-woQ13f');
 check(same(input.checkpointPath,path.join(directory,'checkpoint.json'))&&!(await lstat(directory)).isSymbolicLink()&&same(await realpath(directory),directory),'local_scope_invalid');
 const saved=new Map();
 const capture=async file=>{check(!(await lstat(file)).isSymbolicLink(),'local_scope_invalid');const raw=await readFile(file);saved.set(file,raw);return JSON.parse(raw);};
 const checkpoint=await capture(input.checkpointPath),origin=await capture(path.join(directory,'origin.json'));
 check(/^[a-f0-9]{64}$/.test(checkpoint?.manifest?.targetHash??''),'run_invalid');
 const lock=await capture(path.join(input.runBase,`unimarket-t034-${checkpoint.manifest.targetHash}.lock`));
 const manifest=validateRun(checkpoint,origin,lock,p.projectRef);
 const local=async()=>{
  await artifacts();await validatePublicCa(p);
  for(const [file,raw]of saved)check(!(await lstat(file)).isSymbolicLink()&&(await readFile(file)).equals(raw),'local_artifacts_changed');
  let busy=false;try{await access(path.join(directory,'phase-controller.lock'));busy=true;}catch(e){if(e.code!=='ENOENT')throw e;}
  check(!busy,'controller_busy');
  // Isolated client workspace only; never write diagnostics to the preserved run.
  for(const f of await readdir(input.workspace,{recursive:true,withFileTypes:true})){
   check(!f.isSymbolicLink(),'local_scope_invalid');if(f.isFile())safe((await readFile(path.join(f.parentPath,f.name))).toString('utf8'));
  }
 };
 await local();
 const channel=createTransport({program:CLI,connection,workspace:input.workspace,password,key,
  queries:Object.freeze({context:CONTEXT_SQL,inventory:inventorySql(manifest)}),requestPlan:requests(manifest),projectRef:p.projectRef,
  local,onAttempt:()=>{remoteAttempted=true;}});
 try{
  const result=await runF03Only({manifest,io:{local,read:channel.read,http:channel.http}});
  result.remoteAttempted=remoteAttempted;safe(JSON.stringify(result));return result;
 }finally{channel.dispose();delete process.env.PGPASSWORD;delete process.env.F03_ONLY_PUBLISHABLE_KEY;}
}
let answer;
try{
 check(process.argv.length===3&&['--check','--execute-f03-only'].includes(process.argv[2]),'unsupported_arguments');
 await artifacts();
 if(process.argv[2]==='--check')answer={category:'F03_only_ready',scope:'catalog_only',httpMaximum:5,anonymousWriteAttemptsMaximum:3,
  sqlReadOnly:true,applicationEnabled:false,installationAvailable:false,activationAvailable:false,cleanupAvailable:false,
  otherCasesAvailable:false,cliExecuted:false,remoteAttempted:false};
 else{let input='';for await(const chunk of process.stdin){input+=chunk;check(input.length<=16000,'invalid_input');}answer=await execute(JSON.parse(input));}
}catch(e){
 const extra=['candidate_hash_mismatch','cli_hash_mismatch','local_scope_invalid','credentials_invalid','unsupported_arguments','invalid_input',...CA_FAILURE_CATEGORIES];
 answer={category:extra.includes(e?.category)?e.category:safeCategory(e),stage:'preflight',remoteAttempted,applicationEnabled:false,T034Complete:false};
}finally{delete process.env.PGPASSWORD;delete process.env.F03_ONLY_PUBLISHABLE_KEY;}
process.stdout.write(JSON.stringify(answer));process.exitCode=['F03_only_ready','F03_catalog_only_completed'].includes(answer.category)?0:1;
