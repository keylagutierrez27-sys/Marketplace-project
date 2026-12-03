// Proposed policy model ONLY. Not imported by the runnable harness.
// No processes, timers, network or business logic. Requires explicit review.
export class ProposedStartupReload{
  constructor({workerOrdinal=2,proxyOrdinal=1}={}){
    this.worker=workerOrdinal;this.proxy=proxyOrdinal;this.seen=new Set([workerOrdinal,proxyOrdinal]);
    this.generation=0;this.update=null;this.ready=false;this.failure=null;this.loaded=false;this.updates=0;
  }
  reject(category){this.failure=category;this.ready=false;throw Object.assign(new Error(category),{category});}
  begin({oldOrdinal,generation,proxyPaused}){
    if(this.loaded||this.update||this.updates>=1||oldOrdinal!==this.worker||generation!==this.generation+1||!proxyPaused)this.reject('startup_update_not_approved');
    this.ready=false;this.generation=generation;this.updates++;
    this.update={oldOrdinal,generation,request:false,oldExited:false,replacement:null,runtimeReady:false,completed:false};
  }
  requested({ordinal,generation,origin,signal,accepted}){
    if(!this.update||ordinal!==this.update.oldOrdinal||generation!==this.generation||origin!=='miniflare_set_options'||signal!=='SIGKILL'||accepted!==true)this.reject('unexpected_termination_request');
    this.update.request=true;
  }
  exited({ordinal,signal}){
    if(!this.update||ordinal!==this.update.oldOrdinal||!this.update.request||signal!=='SIGKILL')this.reject('unexpected_runtime_exit');
    this.update.oldExited=true;
  }
  spawned({ordinal,generation}){
    if(!this.update?.oldExited||generation!==this.generation||this.seen.has(ordinal)||!Number.isInteger(ordinal)||ordinal<1)this.reject('replacement_identity_invalid');
    this.seen.add(ordinal);this.update.replacement=ordinal;
  }
  runtimeReady({ordinal,generation}){
    if(!this.update||ordinal!==this.update.replacement||generation!==this.generation)this.reject('replacement_not_verified');
    this.update.runtimeReady=true;
  }
  completed({generation}){
    if(!this.update?.runtimeReady||generation!==this.generation)this.reject('update_not_verified');
    this.update.completed=true;
  }
  play({generation,proxyOrdinal,status}){
    if(!this.update?.completed||!this.update.runtimeReady||proxyOrdinal!==this.proxy||generation!==this.generation||status!==204)this.reject('play_not_current');
    this.worker=this.update.replacement;this.update=null;this.ready=true;
  }
  startLoad(){if(!this.ready||this.failure)this.reject('load_blocked');this.loaded=true;}
  deadline(){this.reject('replacement_preparation_timeout');}
}
