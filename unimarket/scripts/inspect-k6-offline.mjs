// Native parsing only: inspect never runs setup/default, creates VUs or sends HTTP.
import { spawnSync } from 'node:child_process';
import { mkdtemp,readFile,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { locateK6 } from './check-k6-worker-local.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const directory=await mkdtemp(path.join(tmpdir(),'unimarket-k6-inspect-'));
try{
  const binary=await locateK6();if(!binary)throw new Error();
  const env={};for(const name of ['PATH','Path','SystemRoot','WINDIR','ComSpec'])if(process.env[name])env[name]=process.env[name];
  for(const name of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[name]=directory;
  Object.assign(env,{K6_NO_USAGE_REPORT:'true',K6_LOG_OUTPUT:'none',UNIMARKET_K6_OFFLINE_INSPECT:'1',UNIMARKET_K6_LOCAL_BASE:'http://127.0.0.1:8787/api/v1'});
  await writeFile(path.join(directory,'k6-config.json'),'{}');
  for(const name of ['catalog.k6.js','profile.mjs','worker-local.k6.js','worker-local-policy.mjs'])
    await writeFile(path.join(directory,name),await readFile(path.join(root,'tests/load',name)));
  const results=[];
  for(const name of ['catalog.k6.js','worker-local.k6.js']){
    const result=spawnSync(binary,['inspect','--include-system-env-vars','--config',path.join(directory,'k6-config.json'),path.join(directory,name)],
      {env,cwd:directory,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:1024*1024});
    let options;try{options=JSON.parse(result.stdout);}catch{}
    const ok=!result.error&&result.status===0&&Boolean(options?.scenarios);
    results.push({profile:name,exitCode:result.status,nativeParsingPassed:ok});
    if(!ok)process.exitCode=1;
  }
  console.log(JSON.stringify({mode:'native-inspect-only',httpRequests:0,virtualUsersStarted:0,privateFilesRead:false,results}));
}catch{console.log(JSON.stringify({mode:'native-inspect-only',category:'local_inspection_failed'}));process.exitCode=1;}
finally{
  if(path.dirname(path.resolve(directory))!==path.resolve(tmpdir()))throw new Error('cleanup_scope_invalid');
  await rm(directory,{recursive:true,force:true});
}
