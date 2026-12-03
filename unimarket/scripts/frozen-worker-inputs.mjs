import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

// Only inputs of the prebuilt, self-contained local measurement fixture.
const names=['application.mjs','wrangler.toml','configuration.fixture'];
export async function monitorFrozenInputs(directory,onFailure,{read=readFile,setTimer=setInterval,clearTimer=clearInterval}={}){
  const digest=async()=>Promise.all(names.map(async name=>createHash('sha256').update(await read(path.join(directory,name))).digest('hex')));
  const initial=await digest();let stopped=false,failed=false,inFlight=null;
  const check=()=>{
    if(stopped||failed)return Promise.resolve();
    if(inFlight)return inFlight;
    inFlight=(async()=>{
      try{const current=await digest();if(!stopped&&current.some((value,i)=>value!==initial[i])){failed=true;onFailure('local_frozen_input_changed');}}
      catch{if(!stopped){failed=true;onFailure('local_frozen_input_unreadable');}}
      finally{inFlight=null;}
    })();
    return inFlight;
  };
  const timer=setTimer(()=>{void check();},100);
  return {check,stop(){stopped=true;clearTimer(timer);}};
}

// No CLI --no-watch option is assumed. Use the pinned setupDevEnv input field.
// This alters only the owned local CLI in memory; it does not suppress callbacks.
export function instrumentFrozenWorker(source){
  const start=source.indexOf('async function setupDevEnv(devEnv, configPath, auth, args) {');
  if(start<0||source.includes('/* unimarket frozen input */'))throw new Error('local_frozen_source_mismatch');
  const offset=source.indexOf('\n\t\tdev: {\n\t\t\tauth,',start);
  if(offset<0)throw new Error('local_frozen_source_mismatch');
  const prefix=source.slice(0,offset),suffix=source.slice(offset);
  return prefix+suffix.replace('\n\t\tdev: {\n\t\t\tauth,','\n\t\tdev: {\n\t\t\twatch: false, /* unimarket frozen input */\n\t\t\tauth,');
}
