// Local-only handshake: no HTTP, SQL execution, passwords or JWT serialization.
import { readFile,writeFile,rename,realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ensure,fingerprint,isUuid } from './journal.mjs';
import { projectPhase } from './phased-journal.mjs';
async function context(checkpointPath,{base=tmpdir()}={}){
  const dir=await realpath(path.dirname(checkpointPath));
  ensure(path.dirname(dir)===await realpath(base)&&/^unimarket-t034-[A-Za-z0-9]+$/.test(path.basename(dir))&&path.basename(checkpointPath)==='checkpoint.json','technical_signal_invalid');
  const raw=await readFile(path.join(dir,'checkpoint.json')),data=JSON.parse(raw);projectPhase(data.manifest,data.state);
  ensure(data.state.stage==='technical_wait'&&!data.state.verified.technical,'technical_signal_invalid');
  const lock=JSON.parse(await readFile(path.join(base,`unimarket-t034-${data.manifest.targetHash}.lock`),'utf8'));
  ensure(lock.run===data.manifest.run&&lock.directory===path.basename(dir),'technical_signal_invalid');
  const controller=await readFile(path.join(dir,'phase-controller.lock'));
  for(const name of ['technical.sql','technical-verify.sql'])ensure(data.state.artifacts[name]
    &&fingerprint(await readFile(path.join(dir,name)))===data.state.artifacts[name],'technical_signal_invalid');
  return {dir,run:data.manifest.run,checkpointSha256:fingerprint(raw),sqlSha256:data.state.artifacts['technical.sql'],controllerSha256:fingerprint(controller)};
}
const same=(a,b)=>['run','checkpointSha256','sqlSha256','controllerSha256'].every(k=>a[k]===b[k]);
async function activeReady(checkpointPath,options){
  const c=await context(checkpointPath,options);let ready;
  try{ready=JSON.parse(await readFile(path.join(c.dir,'technical-ready.json'),'utf8'));}catch{ensure(false,'technical_signal_invalid');}
  ensure(ready.protocol==='t034-pre-disable-session-v1'&&isUuid(ready.activation)&&same(ready,c),'technical_signal_invalid');
  ensure(Number.isSafeInteger(ready.controllerPid)&&ready.controllerPid>0,'technical_signal_invalid');
  try{process.kill(ready.controllerPid,0);}catch{ensure(false,'technical_signal_invalid');} // liveness check only; never terminates a process
  return {c,ready};
}
export async function technicalReadiness(checkpointPath,options={}){
  await activeReady(checkpointPath,options);return {category:'technical_session_ready',stage:'technical_wait',lockReleased:false};
}
export async function confirmTechnical(checkpointPath,options={}){
  const {c,ready}=await activeReady(checkpointPath,options);
  const file=path.join(c.dir,`technical-ack-${ready.activation}.json`),content=JSON.stringify({protocol:ready.protocol,activation:ready.activation,run:c.run,sqlSha256:c.sqlSha256,confirmed:true});
  try{await writeFile(file,content,{flag:'wx',mode:0o600});}
  catch(error){if(error.code!=='EEXIST')throw error;ensure((await readFile(file,'utf8'))===content,'technical_signal_invalid');}
  return {category:'technical_acknowledged',stage:'technical_wait',lockReleased:false};
}
export async function waitForTechnicalSignal(j,{base=tmpdir(),timeoutMs=300000,pollMs=250,clock=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  await j.save();const checkpoint=path.join(j.directory,'checkpoint.json'),c=await context(checkpoint,{base});
  const ready={protocol:'t034-pre-disable-session-v1',activation:randomUUID(),run:c.run,checkpointSha256:c.checkpointSha256,
    sqlSha256:c.sqlSha256,controllerSha256:c.controllerSha256,controllerPid:process.pid};
  const temporary=path.join(c.dir,`technical-ready-${ready.activation}.next`);
  await writeFile(temporary,JSON.stringify(ready),{flag:'wx',mode:0o600});await rename(temporary,path.join(c.dir,'technical-ready.json'));
  const deadline=clock()+timeoutMs,ackFile=path.join(c.dir,`technical-ack-${ready.activation}.json`);
  while(clock()<deadline){
    const live=await context(checkpoint,{base});ensure(same(live,c),'technical_signal_invalid');
    let ack;try{ack=JSON.parse(await readFile(ackFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
    if(ack){ensure(ack.protocol===ready.protocol&&ack.activation===ready.activation&&ack.run===c.run&&ack.sqlSha256===c.sqlSha256&&ack.confirmed===true,'technical_signal_invalid');return;}
    await sleep(pollMs);
  }
  ensure(false,'technical_wait_timeout');
}
