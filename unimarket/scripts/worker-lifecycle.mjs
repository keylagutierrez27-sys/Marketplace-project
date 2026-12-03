// No network/process access. All incoming events and errors are sanitized.
import {runtimeEvent,exitDetails,processErrorDetails} from './runtime-diagnostic.mjs';
import {maxInitialUpdates} from './local-startup-policy.mjs';
export class WorkerLifecycle{
  constructor(token){this.token=token;this.runtimes=new Map();this.listeners=new Set();this.waiters=new Set();this.observer=false;this.readyLog=false;this.play=false;this.failure=null;this.started=false;this.closed=false;this.events=[];
    this.generation=0;this.workerOrdinal=null;this.workerReady=false;this.pendingUpdate=null;this.updateCount=0;this.proxyPaused=false;this.playRequested=false;this.acknowledgedOnce=false;this.preparationDeadline=null;}
  note(event,details){const entry=runtimeEvent(this.closed?'cleanup':this.started?'load':'preparation',event,details);if(entry&&this.events.length<512)this.events.push(entry);}
  fail(category){if(this.closed||this.failure)return;this.failure=category;this.note('supervision_failed',{errorCategory:category});this.update();for(const callback of this.listeners)callback(category);}
  onFailure(callback){this.listeners.add(callback);return ()=>this.listeners.delete(callback);}
  logReady(){if(!this.readyLog){this.readyLog=true;this.note('wrangler_ready_log');this.update();}}
  wranglerExit(code,signal){this.note('wrangler_exited',{role:'wrangler',...exitDetails(code,signal),terminationOrigin:'unobserved'});if(!this.closed)this.fail('local_wrangler_exited');}
  wranglerError(error){this.note('wrangler_error',{role:'wrangler',...processErrorDetails(error)});if(!this.closed)this.fail('local_wrangler_error');}
  message(value){
    if(value?.type!=='unimarket-lifecycle-v1'||value.token!==this.token)return;
    const observational=['runtime_exited','runtime_error','termination_requested','termination_request_accepted','termination_request_rejected','lifecycle_operation_started','lifecycle_operation_finished','lifecycle_operation_failed'];
    if(this.closed&&!observational.includes(value.event))return;
    const {event,id,role,generation}=value;
    if(event==='observer_ready'){this.observer=true;this.note(event);this.update();return;}
    if(event==='observer_unsupported'){this.fail('local_observer_unavailable');return;}
    if(event==='bundle_event_received'||event==='bundle_event_classified'){
      this.note(event,value);
      if(value.bundleProducer!=='bundle_callback'){this.fail('local_unexpected_bundle_producer');return;}
      if(this.acknowledgedOnce){this.fail(this.started?'local_update_during_load':'local_update_after_ack');return;}
      // A newer bundle supersedes a pending play even before setOptions starts.
      if(event==='bundle_event_received'){this.latestBundleEvent=value.bundleEventOrdinal;this.play=false;}
      return;
    }
    // Initial pause/play may precede OS spawn; never turn it into a fake process.
    const earlyControl=['proxy_paused','play_requested','proxy_control_failed'].includes(event)&&role==='proxy'&&id===0;
    if((!Number.isInteger(id)||id<1)&&!earlyControl||!['proxy','worker'].includes(role)){this.fail('local_runtime_unidentified');return;}
    const known=this.runtimes.get(id);
    if(known&&known.role!==role){this.fail('local_runtime_identity_mismatch');return;}
    if(this.closed){this.note(event,value);if(known&&['runtime_exited','runtime_error'].includes(event))known.live=false;return;}
    if(!Number.isInteger(generation)||generation<0){this.fail('local_generation_mismatch');return;}
    if(event==='update_started'){
      this.note(event,value);
      if(this.started){this.fail('local_update_during_load');return;}
      if(this.acknowledgedOnce){this.fail('local_update_after_ack');return;}
      if(this.updateCount>=maxInitialUpdates){this.fail('local_startup_update_limit');return;}
      if(this.pendingUpdate&&(!this.pendingUpdate.completed||!this.workerReady)){this.fail('local_update_invalid');return;}
      if(role!=='worker'||id!==this.workerOrdinal||!known?.live||generation!==this.generation+1||(!this.proxyPaused&&!this.playRequested)){this.fail('local_update_invalid');return;}
      this.updateCount++;this.generation=generation;this.workerReady=false;this.play=false;
      this.pendingUpdate={oldOrdinal:id,generation,requested:false,accepted:false,exited:false,replacement:null,completed:false};this.update();return;
    }
    if(['termination_requested','termination_request_accepted','termination_request_rejected'].includes(event)){
      this.note(event,value);const pending=this.pendingUpdate;
      if(this.started||role!=='worker'||!pending||id!==pending.oldOrdinal||generation!==pending.generation||value.signal!=='SIGKILL'||value.terminationOrigin!=='miniflare_set_options'){
        this.fail('local_unexpected_termination_request');return;
      }
      if(event==='termination_requested')pending.requested=true;
      else if(event==='termination_request_accepted'&&pending.requested)pending.accepted=true;
      else this.fail('local_startup_update_failed');
      return;
    }
    if(event==='update_failed'||event==='runtime_ready_failed'){this.note(event,value);this.fail('local_startup_update_failed');return;}
    if(event==='update_completed'){
      this.note(event,value);const pending=this.pendingUpdate;
      if(!pending||generation!==pending.generation||id!==pending.replacement||!known?.live){this.fail('local_startup_update_failed');return;}
      pending.completed=true;this.update();return;
    }
    if(event==='runtime_ready'){
      this.note(event,value);
      if(role!=='worker'||generation!==this.generation||id!==this.workerOrdinal||known?.generation!==generation||!known.live){this.fail('local_generation_mismatch');return;}
      this.workerReady=true;this.update();return;
    }
    if(event==='stale_play_ignored'){
      this.note(event,value);
      if(!this.acknowledgedOnce&&!this.started&&generation<=this.generation)return;
      this.fail('local_generation_mismatch');return;
    }
    if(observational.includes(event)&&!['runtime_exited','runtime_error'].includes(event)){this.note(event,value);return;}
    if(event==='runtime_spawned'){
      if(this.runtimes.has(id)){this.fail('local_runtime_restarted');return;}
      if(role==='worker'){
        const pending=this.pendingUpdate;
        if(pending){
          if(!pending.exited||pending.replacement||generation!==pending.generation){this.fail('local_update_invalid');return;}
          pending.replacement=id;
        }else if(this.workerOrdinal!==null||generation!==0){this.fail('local_runtime_restarted');return;}
        this.workerOrdinal=id;this.workerReady=false;
      }else if([...this.runtimes.values()].some(record=>record.role==='proxy')){this.fail('local_runtime_restarted');return;}
      this.runtimes.set(id,{role,live:true,generation});this.note('runtime_spawned',value);
    }else if(event==='runtime_exited'||event==='runtime_error'){
      const record=this.runtimes.get(id);if(record)record.live=false;
      this.note(event,value);
      const pending=this.pendingUpdate;
      if(event==='runtime_exited'&&role==='worker'&&!this.started&&pending&&!pending.exited&&record?.generation===pending.generation-1&&id===pending.oldOrdinal&&generation===pending.generation&&pending.requested&&pending.accepted&&value.signal==='SIGKILL'&&value.exitCode===null){
        pending.exited=true;this.note('expected_runtime_exit',value);this.update();return;
      }
      this.fail('local_'+role+(event==='runtime_exited'?'_exited':'_error'));return;
    }else if(event==='proxy_paused'||event==='play_requested'){
      if(role!=='proxy'){this.fail('local_runtime_unidentified');return;}
      // A queued initial play can reach the proxy after a replacement.
      // It never confirms readiness and must retain its original generation.
      if(event==='play_requested'&&!this.acknowledgedOnce&&!this.started&&generation<this.generation){this.note(event,value);return;}
      this.play=false;this.note(event,value);this.proxyPaused=event==='proxy_paused';
      this.playRequested=event==='play_requested';
      if(this.started){this.fail('local_proxy_readiness_lost');return;}
      if(event==='play_requested'&&generation!==this.generation){this.fail('local_generation_mismatch');return;}
    }else if(event==='proxy_control_failed'){this.note(event,value);this.fail('local_proxy_control_failed');return;
    }else if(event==='play_acknowledged'){
      const record=this.runtimes.get(id);
      if(role!=='proxy'||!record?.live){this.fail('local_proxy_not_alive');return;}
      if(generation!==this.generation){this.fail('local_generation_mismatch');return;}
      if(!this.workerReady||!this.runtimes.get(this.workerOrdinal)?.live||this.pendingUpdate&&!this.pendingUpdate.completed){this.fail('local_play_before_worker_ready');return;}
      this.pendingUpdate=null;this.proxyPaused=false;
      this.play=true;this.acknowledgedOnce=true;this.note(event,value);
    }else return;
    this.update();
  }
  isReady(){return !this.failure&&this.observer&&this.readyLog&&this.play&&this.workerReady&&!this.pendingUpdate&&
    ['proxy','worker'].every(role=>[...this.runtimes.values()].some(record=>record.role===role&&record.live));}
  assertReady(){if(!this.isReady())throw Object.assign(new Error(),{category:this.failure??'local_proxy_play_missing'});}
  startupAcceptance(){
    this.assertReady();
    const startupPath=this.updateCount===0&&this.generation===0?'direct':this.updateCount<=maxInitialUpdates&&this.updateCount===this.generation?'bounded-initial-updates':null;
    if(!startupPath||!this.acknowledgedOnce)throw Object.assign(new Error(),{category:'local_update_invalid'});
    return {startupPath,generation:this.generation,initialReplacements:this.updateCount};
  }
  update(){for(const callback of [...this.waiters])callback();}
  waitReady({timeoutMs=35000,setTimer=setTimeout,clearTimer=clearTimeout,now=()=>performance.now()}={}){
    this.preparationDeadline??=now()+timeoutMs;
    return new Promise((resolve,reject)=>{
      let timer;
      const check=()=>{if(this.failure||this.isReady()){this.waiters.delete(check);clearTimer(timer);this.failure?reject(Object.assign(new Error(),{category:this.failure})):resolve();}};
      this.waiters.add(check);
      const expire=()=>this.fail(this.pendingUpdate?'local_startup_replacement_timeout':this.readyLog&&!this.play?'local_proxy_play_missing':'local_preparation_timeout');
      const remaining=this.preparationDeadline-now();
      if(remaining<=0)expire();else timer=setTimer(expire,remaining);
      check();
    });
  }
  startLoad(){this.assertReady();this.started=true;this.note('k6_started');}
  finish(){this.closed=true;this.note('cleanup_started');}
}

export function runSupervisedK6({guard,spawn,command,args,options,timeoutMs=25000,onChild=()=>{},setTimer=setTimeout,clearTimer=clearTimeout}){
  guard.assertReady();
  return new Promise(resolve=>{
    let child,stdout='',failure=null,done=false,killTimer;
    const stop=(category,origin='supervision_cancellation')=>{failure??=category;guard.note('termination_requested',{role:'k6',signal:'SIGTERM',errorCategory:'termination_requested',terminationOrigin:origin});child?.kill();killTimer??=setTimer(()=>finish(null),5000);};
    const unsubscribe=guard.onFailure(stop);
    const timer=setTimer(()=>stop('local_k6_process_timeout','k6_timeout'),timeoutMs);
    const finish=(status)=>{if(done)return;done=true;clearTimer(timer);clearTimer(killTimer);unsubscribe();guard.note('k6_returned');resolve({status,stdout,errorCategory:failure});};
    try{
      guard.startLoad();child=spawn(command,args,options);
      onChild(child);
      child.stdout.on('data',part=>{if(stdout.length+part.length<=1024*1024)stdout+=part.toString('utf8');else stop('local_k6_output_limit','output_limit');});
      child.stderr.on('data',()=>{});
      child.once('error',()=>{failure??='local_k6_spawn_failed';finish(null);});
      child.once('close',code=>finish(code));
      if(guard.failure)stop(guard.failure);
    }catch{failure??=guard.failure??'local_k6_spawn_failed';finish(null);}
  });
}
