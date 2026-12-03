// No download, npm/npx, private configuration, cloud token or remote load.
import { access, stat, mkdtemp, rm, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
export async function locateK6(source=process.env,{knownLocations=true,projectPin=true}={}) {
  if(projectPin){
    const pin=JSON.parse(await readFile(path.join(root,'tools/k6/version.json'),'utf8'));
    const file=path.join(root,'.tools/k6',pin.version,'k6.exe');
    try{
      const bytes=await readFile(file);
      if(createHash('sha256').update(bytes).digest('hex')!==pin.executableSha256)throw new Error('local_k6_hash_mismatch');
      return file;
    }catch(error){if(error.code!=='ENOENT')throw error;}
  }
  const paths=(source.PATH??source.Path??'').split(path.delimiter).filter(Boolean).map(p=>path.join(p,process.platform==='win32'?'k6.exe':'k6'));
  if(process.platform==='win32'&&knownLocations)paths.push('C:/Program Files/k6/k6.exe','C:/ProgramData/chocolatey/bin/k6.exe',path.join(source.USERPROFILE??'C:/nonexistent','scoop/shims/k6.exe'));
  for(const file of paths)try{await access(file);if((await stat(file)).isFile())return path.resolve(file);}catch{}
  return null;
}
async function main(){
  if(process.argv.length!==3 || !['--check','--run'].includes(process.argv[2]))throw new Error();
  const binary=await locateK6();
  if(!binary){console.info(JSON.stringify({scope:'local-worker-measurement',status:'blocked',category:'local_k6_missing',workerStarted:false,httpRequests:0,downloaded:false}));process.exitCode=2;return;}
  const workspace=await mkdtemp(path.join(tmpdir(),'unimarket-k6-preflight-'));
  try{
  const env={};for(const name of ['PATH','Path','SystemRoot','WINDIR','ComSpec','TEMP','TMP'])if(process.env[name])env[name]=process.env[name];
  for(const name of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[name]=workspace;
  Object.assign(env,{K6_NO_USAGE_REPORT:'true',K6_LOG_OUTPUT:'none',WRANGLER_SEND_METRICS:'false'});
  const version=spawnSync(binary,['version'],{cwd:workspace,env,encoding:'utf8',timeout:10000,windowsHide:true});
  const match=version.stdout?.match(/\bk6(?:\.exe)? v(\d+\.\d+\.\d+)\b/);
  if(version.error||version.status!==0||!match)throw new Error();
  const pin=JSON.parse(await readFile(path.join(root,'tools/k6/version.json'),'utf8'));
  if(match[1]!==pin.version || createHash('sha256').update(await readFile(binary)).digest('hex')!==pin.executableSha256)throw new Error();
  if(process.argv[2]==='--check'){console.info(JSON.stringify({scope:'local-worker-measurement',status:'native_tool_available',version:match[1],measurementExecuted:false,downloaded:false}));return;}
  const result=spawnSync(process.execPath,[path.join(root,'scripts/check-wrangler-local.mjs'),'--benchmark-k6',binary],{cwd:root,env,encoding:'utf8',timeout:100000,windowsHide:true});
  const lines=(result.stdout??'').trim().split(/\r?\n/);const report=JSON.parse(lines.at(-1));
  if(report.scope!=='wrangler-dev-local'||report.providerContacted!==false)throw new Error();
  console.info(JSON.stringify({...report,k6Version:match[1]}));process.exitCode=result.status??1;
  }finally{if(path.dirname(path.resolve(workspace))!==path.resolve(tmpdir()))throw new Error();await rm(workspace,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(()=>{console.error('LOCAL_K6_BLOCKED: local_preflight_or_result_invalid');process.exitCode=1;});
