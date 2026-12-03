// Exact-candidate installer only. No hook configuration, HTTP, retry or cleanup.
import {spawnSync} from 'node:child_process';
import {readFile,lstat,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {buildExplicitConnection,exactKeys,absoluteLocalPath} from '../explicit-db-channel/connection-profile.mjs';
import {validatePublicCa} from './ca-validation.mjs';
import {countTopLevelStatements} from './cli-batch-diagnostic.mjs';
export const TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false;
export const PSQL_CLIENT_VERSION='17.12';
export const INSTALLATION_CANDIDATE_HASH='85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd';
const hash=raw=>createHash('sha256').update(raw).digest('hex');
function stop(category,diagnostic){throw Object.assign(new Error(category),{category,...(diagnostic?{diagnostic}:{})});}
function need(value,category){if(!value)stop(category);}
// spawnSync returns Buffers by default; doubles/encoded callers may return strings.
// Decode only in memory. Neither full output nor decoding errors are forwarded.
function capturedText(value){
 if(value==null)return '';
 if(Buffer.isBuffer(value))return value.toString('utf8');
 if(typeof value==='string')return value;
 stop('psql_process_failed');
}
export function buildPsqlInstallationPlan(input){
 exactKeys(input,['profile','workspace','client','candidateBytes']);
 const {profile,workspace,client,candidateBytes}=input;
 exactKeys(client,['path','sha256','version']);
 need(absoluteLocalPath(client.path)&&!/["\r\n\0]/.test(client.path)&&['psql','psql.exe'].includes(path.win32.basename(client.path).toLowerCase()),'psql_client_invalid');
 need(client.version===PSQL_CLIENT_VERSION&&/^[a-f0-9]{64}$/.test(client.sha256),'psql_client_invalid');
 need(Buffer.isBuffer(candidateBytes)&&hash(candidateBytes)===INSTALLATION_CANDIDATE_HASH,'candidate_hash_mismatch');
 const source=candidateBytes.toString('utf8');
 need(countTopLevelStatements(source)===11&&/^(?:\s|--[^\r\n]*(?:\r?\n|$))*begin;/i.test(source)&&/\bcommit;\s*$/i.test(source),'candidate_transaction_invalid');
 const connection=buildExplicitConnection(profile,workspace);
 // Keep the target client's path syntax when a Windows host prepares a Linux lab plan.
 const windowsTarget=/^[A-Za-z]:/.test(client.path);
 const passfile=(windowsTarget?path.win32:path.posix).join(workspace,'pgpass-disabled');
 const url=new URL(connection.url);url.searchParams.set('passfile',passfile);
 return Object.freeze({program:client.path,clientSha256:client.sha256,input:Buffer.from(candidateBytes),
  args:Object.freeze(['--no-psqlrc','--no-password','--quiet',`--dbname=${url.href}`,
   '--set=ON_ERROR_STOP=1','--set=ON_ERROR_ROLLBACK=off','--set=VERBOSITY=sqlstate','--set=SHOW_CONTEXT=never',
   '--set=ECHO=none','--set=ECHO_HIDDEN=off','--file=-']),
  env:Object.freeze({...connection.env,PGPASSFILE:passfile,PGCLIENTENCODING:'UTF8',PSQL_HISTORY:windowsTarget?'NUL':'/dev/null'}),
  transactionCount:1,transactionSource:'candidate_explicit_begin_commit',processCount:1,passwordTransport:'child_environment_only'});
}
function diagnosticOf(r){
 const processCodes=['ENOENT','EACCES','EPERM','EINVAL','ETIMEDOUT','ENOBUFS'];
 const processCode=processCodes.includes(r.error?.code)?r.error.code:null;
 const allowedStates=new Set(['42601','42501','42710','42P06','42723','42P01','42703','55000','23505','23503','23514','28P01','28000','08001','08003','08004','08006','57P03','57014','25006','0A000','XX000']);
 const match=capturedText(r.stderr).match(/\b(?:ERROR|FATAL|PANIC):\s*([A-Z0-9]{5})(?:\s|$)/m);
 const sqlstate=allowedStates.has(match?.[1])?match[1]:null;
 const exitCode=Number.isSafeInteger(r.status)&&r.status>=0&&r.status<=4294967295?r.status:null;
 const signal=['SIGTERM','SIGKILL','SIGABRT','SIGINT'].includes(r.signal)?r.signal:null;
 return {exitCode,processCode,sqlstate,signal};
}
async function noPassfile(file){try{await lstat(file);stop('credential_fallback_file_present');}catch(e){if(e.code==='ENOENT')return;throw e;}}
async function scan(workspace,safe){
 for(const f of await readdir(workspace,{recursive:true,withFileTypes:true})){
  need(!f.isSymbolicLink(),'local_scope_invalid');if(f.isFile())safe((await readFile(path.join(f.parentPath,f.name))).toString('utf8'));
 }
}
export function createPsqlInstaller({profile,workspace,client,password,enabled=TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED,
 local=async()=>{},onAttempt=()=>{},run=spawnSync,binaryReader=readFile,checkCa=validatePublicCa,assertNoPassfile=noPassfile,scanFiles=scan,parent=process.env}){
 let disposed=false,attempted=false;
 return {async install(candidateBytes){
  need(!disposed,'psql_installer_disposed');need(!attempted,'psql_installation_already_attempted');need(enabled===true,'transactional_installation_review_pending');
  need(typeof password==='string'&&password.trim().length>0&&!/[\r\n\0]/.test(password),'password_invalid');
  const safe=text=>need(!text.includes(password)&&!text.includes(encodeURIComponent(password)),'secret_detected');
  // Copy/hash before async checks; never accept altered bytes or reconstructed SQL.
  const plan=buildPsqlInstallationPlan({profile,workspace,client,candidateBytes});
  safe(JSON.stringify({args:plan.args,env:plan.env}));
  await local();await checkCa(profile);
  let binary;try{binary=await binaryReader(plan.program);}catch{stop('psql_client_unavailable');}
  need(Buffer.isBuffer(binary)&&hash(binary)===plan.clientSha256,'psql_client_hash_mismatch');
  await assertNoPassfile(plan.env.PGPASSFILE);
  const env={};for(const n of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT'])if(parent[n])env[n]=parent[n];
  for(const n of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[n]=workspace;
  Object.assign(env,plan.env,{PGPASSWORD:password});
  try{
   need(hash(plan.input)===INSTALLATION_CANDIDATE_HASH,'candidate_hash_mismatch');
   attempted=true;onAttempt();
   let r;
   try{r=run(plan.program,[...plan.args],{input:plan.input,env,cwd:workspace,shell:false,windowsHide:true,timeout:45000,maxBuffer:1024*1024});}
   catch(e){stop('psql_process_failed',diagnosticOf({error:e,status:null}));}
   safe(capturedText(r.stdout));safe(capturedText(r.stderr));
   const diagnostic=diagnosticOf(r);
   try{await scanFiles(workspace,safe);}catch(e){stop(e.category==='secret_detected'?'secret_detected':'psql_workspace_check_failed',diagnostic);}
   if(r.error||r.status!==0){
    const category=r.error?.code==='ETIMEDOUT'?'psql_timeout':r.error?'psql_process_failed':r.status===3?'psql_script_failed':r.status===2?'psql_connection_failed':'psql_failed';
    stop(category,diagnostic);
   }
   return {category:'psql_client_completed',exitCode:0,transactionCount:1,metadataVerificationRequired:true};
  }finally{for(const n of Object.keys(env))delete env[n];}
 },dispose(){password=null;disposed=true;}};
}
