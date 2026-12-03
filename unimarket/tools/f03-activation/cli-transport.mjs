// Transport only. Test doubles are injected in unit tests, never via the launcher.
import {spawnSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {requireSafe} from './flow.mjs';
function classify(text){
 if(/certificate|hostname|issuer|CERT_|TLS|SSL/i.test(text))return 'tls_failure';
 if(/28P01|password authentication failed/i.test(text))return 'authentication';
 if(/42501|permission denied/i.test(text))return 'permissions';
 if(/55000|baseline changed/i.test(text))return 'baseline_changed';
 return 'cli_failed';
}
export function createSqlTransport({program,connection,workspace,password,key,local,onAttempt=()=>{},run=spawnSync,scanFiles=scanWorkspace,parentEnvironment=process.env}){
 const secrets=[password,key];
 const safe=text=>{for(const value of secrets)requireSafe(!text.includes(value)&&!text.includes(encodeURIComponent(value)),'secret_detected');};
 const env={};
 for(const n of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT'])if(parentEnvironment[n])env[n]=parentEnvironment[n];
 for(const n of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[n]=workspace;
 Object.assign(env,connection.env,{PGPASSWORD:password});
 return {async invoke(sql,readOnly){
  requireSafe(readOnly===true,'cli_mutation_not_allowed');
  await local();
  const args=['db','query',`--remote=${connection.url}`,'--workdir',workspace,'--output-format','json','--read-only'];
  safe(args.join(' '));onAttempt();
  const result=run(program,args,{input:sql,encoding:'utf8',env,cwd:workspace,windowsHide:true,timeout:45000,maxBuffer:2*1024*1024});
  const stdout=result.stdout??'',stderr=result.stderr??'';safe(stdout);safe(stderr);
  await scanFiles(workspace,safe);
  requireSafe(!result.error&&result.status===0,result.error?.code==='ETIMEDOUT'?'cli_timeout':classify(stdout+'\n'+stderr));
  let rows;try{rows=JSON.parse(stdout);}catch{requireSafe(false,'invalid_response');}
  requireSafe(Array.isArray(rows)&&rows.length===1&&rows[0]&&typeof rows[0]==='object','invalid_response');return rows[0];
 },dispose(){for(const k of Object.keys(env))delete env[k];secrets.length=0;}};
}
async function scanWorkspace(workspace,safe){
 for(const file of await readdir(workspace,{recursive:true,withFileTypes:true})){
  requireSafe(!file.isSymbolicLink(),'secret_detected');
  if(file.isFile())safe((await readFile(path.join(file.parentPath,file.name))).toString('utf8'));
 }
}
