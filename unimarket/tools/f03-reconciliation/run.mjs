// Independent read-only entry: no import of installation/F03/rollback executors.
import {readFile,lstat,realpath,access,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildExplicitConnection,CLI_SHA256,exactKeys} from '../explicit-db-channel/connection-profile.mjs';
import {validatePublicCa,CA_FAILURE_CATEGORIES} from '../f03-activation/ca-validation.mjs';
import {buildReconciliationQueries} from '../f03-activation/reconciliation-queries.mjs';
import {createReadOnlyChannel,collectReconciliation,stopped} from './read-only-channel.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CLI=path.join(ROOT,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe');
const BUNDLE_HASH='ff9a103a2b6c91c707c9fd95d65a3e52806c145654dad4d3d647d93044bb3a87';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const same=(a,b)=>path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(s);
const check=(ok,category)=>{if(!ok)stopped(category);};
let attempted=false,stage='local_preflight';
async function artifacts(){
 const bundle=buildReconciliationQueries(await readFile(path.join(ROOT,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql')));
 check(bundle.bundleSha256===BUNDLE_HASH,'query_bundle_changed');
 check(sha(await readFile(CLI))===CLI_SHA256,'cli_hash_mismatch');return bundle;
}
async function runReadOnly(input){
 exactKeys(input,['profile','confirmedRef','workspace','runBase','checkpointPath']);
 const p=input.profile;
 check(p.target==='development'&&p.projectRef===input.confirmedRef,'target_mismatch');
 await validatePublicCa(p);
 const connection=buildExplicitConnection(p,input.workspace);
 check(/^unimarket-hook-reconcile-[a-f0-9]{32}$/.test(path.basename(input.workspace))&&same(path.dirname(input.workspace),input.runBase)&&
  !(await lstat(input.workspace)).isSymbolicLink()&&same(await realpath(input.workspace),input.workspace),'local_scope_invalid');
 const password=process.env.PGPASSWORD;
 check(typeof password==='string'&&password.length>0&&!/[\r\n\0]/.test(password),'password_invalid');
 const safe=text=>check(!text.includes(password)&&!text.includes(encodeURIComponent(password)),'secret_detected');
 safe(JSON.stringify(input));
 const directory=path.join(input.runBase,'unimarket-t034-woQ13f');
 check(same(input.checkpointPath,path.join(directory,'checkpoint.json'))&&same(await realpath(directory),directory),'checkpoint_scope_invalid');
 const saved=new Map();
 const capture=async file=>{check(!(await lstat(file)).isSymbolicLink(),'checkpoint_scope_invalid');const raw=await readFile(file);saved.set(file,raw);return JSON.parse(raw);};
 const checkpoint=await capture(input.checkpointPath),origin=await capture(path.join(directory,'origin.json'));
 const m=checkpoint?.manifest;
 check(/^[a-f0-9]{64}$/.test(m?.targetHash??'')&&uuid(m?.run),'checkpoint_scope_invalid');
 const lock=await capture(path.join(input.runBase,`unimarket-t034-${m.targetHash}.lock`));
 check(m.targetHash===sha(`https://${p.projectRef}.supabase.co`)&&origin.manifest?.targetHash===m.targetHash,'target_mismatch');
 check(origin.manifest?.run===m.run&&checkpoint.state?.run===m.run&&lock.run===m.run&&lock.directory==='unimarket-t034-woQ13f','lock_mismatch');
 const bundle=await artifacts();
 const local=async()=>{
  await artifacts();await validatePublicCa(p);
  for(const [file,raw]of saved)check((await readFile(file)).equals(raw),'checkpoint_changed');
  let busy=false;try{await access(path.join(directory,'phase-controller.lock'));busy=true;}catch(e){if(e.code!=='ENOENT')throw e;}
  check(!busy,'controller_busy');
  for(const file of await readdir(input.workspace,{recursive:true,withFileTypes:true})){
   check(!file.isSymbolicLink(),'local_scope_invalid');if(file.isFile())safe((await readFile(path.join(file.parentPath,file.name))).toString('utf8'));
  }
 };
 const channel=createReadOnlyChannel({program:CLI,connection,workspace:input.workspace,bundle,password,beforeRead:local,onAttempt:()=>{attempted=true;}});
 try{
  const answer=await collectReconciliation(channel,name=>{stage=name;});
  await local();answer.originalArtifactsUnchanged=true;safe(JSON.stringify(answer));return answer;
 }finally{channel.dispose();delete process.env.PGPASSWORD;}
}
let answer;
try{
 check(process.argv.length===3&&['--check','--read-only'].includes(process.argv[2]),'unsupported_arguments');
 const bundle=await artifacts();
 if(process.argv[2]==='--check')answer={category:'hook_reconciliation_ready',candidateHashMatches:true,cliHashMatches:true,queryBundleMatches:true,queryCount:5,
  readOnly:true,mutationAvailable:false,F03Available:false,dataCleanupAvailable:false,cliExecuted:false,remoteAttempted:false};
 else{let text='';for await(const part of process.stdin){text+=part;check(text.length<=16000,'invalid_input');}answer=await runReadOnly(JSON.parse(text));}
}catch(e){
 const allowed=new Set(['candidate_hash_mismatch','candidate_definition_invalid','query_bundle_changed','cli_hash_mismatch','target_mismatch','local_scope_invalid','password_invalid',
  'secret_detected','checkpoint_scope_invalid','lock_mismatch','checkpoint_changed','controller_busy','unsupported_arguments','invalid_input','query_not_allowed',
  'reconciliation_response_invalid','reconciliation_context_mismatch','read_timeout','authentication','permissions','tls_failure','read_failed',...CA_FAILURE_CATEGORIES]);
 answer={category:allowed.has(e?.category??e?.message)?(e.category??e.message):'reconciliation_stopped',stage,exitCode:1,remoteAttempted:attempted,applicationEnabled:false};
}
process.stdout.write(JSON.stringify(answer));process.exitCode=['hook_reconciliation_ready','hook_reconciliation_completed'].includes(answer.category)?0:1;
