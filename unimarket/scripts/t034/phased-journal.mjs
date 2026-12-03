import { readFile, writeFile, rename, open, unlink, mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ensure, fingerprint, privateProjection, MIGRATION_HASH } from './journal.mjs';
export const STAGES = ['accounts','members_wait','fixtures','technical_wait','cases_ready','cases_running','business_wait','auth_ready','auth_cleaning','completed','blocked'];
export function projectPhase(m,s) {
  ensure(m.version===2 && STAGES.includes(s.stage) && s.version===1 && s.run===m.run && s.targetHash===m.targetHash,'phase_state_invalid');
  ensure(Object.keys(s.artifacts).every(k=>/^(members|technical|cleanup)(-verify)?\.sql$/.test(k)) && Object.values(s.artifacts).every(h=>/^[a-f0-9]{64}$/.test(h)),'phase_state_invalid');
  ensure(s.verified && ['members','technical','business'].every(k=>typeof s.verified[k]==='boolean'),'phase_state_invalid');
  ensure(s.cleanupSnapshot==null||['empty','before_technical','after_technical'].includes(s.cleanupSnapshot),'phase_state_invalid');
  const outcome=m.outcome;ensure(['pending','failed','passed','aborted_clean'].includes(outcome),'phase_state_invalid');
  const manifest={...privateProjection({...m,outcome:outcome==='aborted_clean'?'failed':outcome}),version:2,outcome};
  if(m.closure){ensure(m.cleanup==='complete'&&Object.values(m.users).every(u=>u.state==='deleted'),'phase_state_invalid');
    manifest.closure={mode:'SqlEditorPhased',accountsAbsenceVerified:5,functionalCasesPassed:Object.values(m.cases).every(v=>v==='passed')};}
  return {manifest,state:{version:1,run:m.run,targetHash:m.targetHash,stage:s.stage,artifacts:{...s.artifacts},
    verified:{members:s.verified.members,technical:s.verified.technical,business:s.verified.business},cleanupSnapshot:s.cleanupSnapshot??null}};
}
async function atomic(dir,file,content){const next=path.join(dir,`phase-${randomUUID()}.next`);await writeFile(next,content,{flag:'wx',mode:0o600});await rename(next,file);}
export async function createPhasedJournal(m,{base=tmpdir()}={}){
  ensure(m.version===2,'phase_state_invalid');const root=await realpath(base);
  const lockPath=path.join(root,`unimarket-t034-${m.targetHash}.lock`);let h;
  try{h=await open(lockPath,'wx',0o600);}catch(e){if(e.code==='EEXIST')ensure(false,'pending_manifest');throw e;}
  let directory;try{directory=await mkdtemp(path.join(root,'unimarket-t034-'));await h.writeFile(JSON.stringify({run:m.run,directory:path.basename(directory)}));}finally{await h.close();}
  const s={version:1,run:m.run,targetHash:m.targetHash,stage:'accounts',artifacts:{},verified:{members:false,technical:false,business:false},cleanupSnapshot:null};
  const projection=projectPhase(m,s);await writeFile(path.join(directory,'origin.json'),JSON.stringify(projection),{flag:'wx',mode:0o600});
  await writeFile(path.join(directory,'checkpoint.json'),JSON.stringify(projection),{flag:'wx',mode:0o600});
  return openPhasedJournal(path.join(directory,'checkpoint.json'),{base:root});
}
export async function openPhasedJournal(checkpointPath,{base=tmpdir(),removeLock=unlink}={}){
  const directory=await realpath(path.dirname(checkpointPath)),root=await realpath(base);
  ensure(path.dirname(directory)===root&&/^unimarket-t034-[A-Za-z0-9]+$/.test(path.basename(directory))&&path.basename(checkpointPath)==='checkpoint.json','phase_state_invalid');
  const target=path.join(directory,'checkpoint.json');let original=await readFile(target);const data=JSON.parse(original);
  projectPhase(data.manifest,data.state);ensure(data.manifest.migrationHash===MIGRATION_HASH&&data.state.stage!=='completed'&&data.manifest.cleanup!=='complete','closed_run');
  const lockPath=path.join(root,`unimarket-t034-${data.manifest.targetHash}.lock`),lockRaw=await readFile(lockPath),lock=JSON.parse(lockRaw);
  ensure(lock.run===data.manifest.run&&lock.directory===path.basename(directory),'phase_state_invalid');
  const originRaw=await readFile(path.join(directory,'origin.json')),origin=JSON.parse(originRaw);projectPhase(origin.manifest,origin.state);
  ensure(origin.manifest.run===data.manifest.run&&origin.manifest.targetHash===data.manifest.targetHash
    &&JSON.stringify(Object.values(origin.manifest.users).map(u=>u.id))===JSON.stringify(Object.values(data.manifest.users).map(u=>u.id)),'phase_state_invalid');
  const guardPath=path.join(directory,'phase-controller.lock'),token=Buffer.from(randomUUID());let guard;
  try{guard=await open(guardPath,'wx',0o600);}catch(e){if(e.code==='EEXIST')ensure(false,'controller_busy');throw e;}
  try{await guard.writeFile(token);}finally{await guard.close();}
  const unchanged=async()=>ensure((await readFile(target)).equals(original)&&(await readFile(lockPath)).equals(lockRaw)
    &&(await readFile(path.join(directory,'origin.json'))).equals(originRaw)&&(await readFile(guardPath)).equals(token),'checkpoint_changed');
  return {directory,manifest:data.manifest,state:data.state,
    async save(){await unchanged();const content=JSON.stringify(projectPhase(this.manifest,this.state),null,2);await atomic(directory,target,content);original=Buffer.from(content);},
    async bundle(name,content){await unchanged();ensure(/^(members|technical|cleanup)(-verify)?\.sql$/.test(name),'phase_state_invalid');
      const file=path.join(directory,name),sha=fingerprint(content);let prior;try{prior=await readFile(file);}catch(e){if(e.code!=='ENOENT')throw e;}
      if(this.state.artifacts[name])ensure(prior&&fingerprint(prior)===this.state.artifacts[name]&&this.state.artifacts[name]===sha,'sql_artifact_changed');
      else if(prior)ensure(fingerprint(prior)===sha,'sql_artifact_changed');
      else await writeFile(file,content,{flag:'wx',mode:0o600});
      this.state.artifacts[name]=sha;await this.save();},
    async verifyBundles(prefix){await unchanged();for(const n of [`${prefix}.sql`,`${prefix}-verify.sql`])ensure(this.state.artifacts[n]
      &&fingerprint(await readFile(path.join(directory,n)))===this.state.artifacts[n],'sql_artifact_changed');},
    async finish(){ensure(this.state.stage==='completed'&&this.manifest.cleanup==='complete'&&this.state.verified.business
      &&Object.values(this.manifest.users).every(u=>u.state==='deleted'),'absence_not_confirmed');
      const prior=original;
      try{await this.save();await unchanged();await removeLock(lockPath);}
      catch(error){
        // Restore only our own checkpoint if the original lock still belongs to us.
        if((await readFile(target)).equals(original)&&(await readFile(lockPath)).equals(lockRaw)){
          await atomic(directory,target,prior);original=prior;const restored=JSON.parse(prior);
          for(const k of Object.keys(this.manifest))delete this.manifest[k];Object.assign(this.manifest,restored.manifest);
          for(const k of Object.keys(this.state))delete this.state[k];Object.assign(this.state,restored.state);
        }
        throw error;
      }
    },
    async close(){ensure((await readFile(guardPath)).equals(token),'checkpoint_changed');await unlink(guardPath);}
  };
}
