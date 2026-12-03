// In-memory, version-pinned observation only. Adds no requests or permissions.
import {AsyncLocalStorage} from 'node:async_hooks';
import {exitDetails,processErrorDetails,killErrorDetails,terminationOrigin,bundleDiagnostic} from './runtime-diagnostic.mjs';
import {generationKey} from './wrangler-control-generation.mjs';
import {createBundleObserver} from './wrangler-bundle-observer.mjs';
import {maxInitialUpdates} from './local-startup-policy.mjs';
export function installRuntimeObserver({Module,childProcess,send}){
  const storage=new AsyncLocalStorage();let serial=0,cached,application=null,applicationGeneration=0,applicationReady=null,pendingBundleSelection=null,applicationAcknowledged=false;
  const originalLoad=Module._load,originalSpawn=childProcess.spawn;
  const emit=(event,record,details={})=>send({event,id:record?.id??0,role:record?.role??'unknown',
    exitCode:details.exitCode??null,signal:details.signal??null,errorCategory:details.errorCategory??null,
    terminationOrigin:terminationOrigin(details.terminationOrigin),generation:details.generation??record?.configurationGeneration??0,
    ...bundleDiagnostic({bundleEventOrdinal:Object.hasOwn(details,'bundleEventOrdinal')?details.bundleEventOrdinal:record?.bundleEventOrdinal}),
    ...(details.bundleMetadata?bundleDiagnostic(details.bundleMetadata,true):{})});
  let latestBundleEvent=null,sourceBlocked=false,updateInProgress=false;
  const bundles=createBundleObserver(metadata=>{
    if(metadata.bundleProducer!=='bundle_callback'||applicationAcknowledged)sourceBlocked=true;
    if(metadata.bundlePhase==='received')latestBundleEvent=metadata.bundleEventOrdinal;
    if(metadata.bundlePhase!=='received')pendingBundleSelection=metadata;
    const live=application?[...application.processes].find(p=>p.live):null;
    emit(metadata.bundlePhase==='received'?'bundle_event_received':'bundle_event_classified',live??{role:'worker',id:0},{generation:applicationGeneration,bundleMetadata:metadata});
  });
  const consumeBundle=phase=>{const selection=pendingBundleSelection?.bundlePhase===phase?pendingBundleSelection:null;pendingBundleSelection=null;return selection;};
  childProcess.spawn=function(command,...args){
    const runtime=typeof command==='string'&&/(?:^|[\\/])workerd(?:\.exe)?$/i.test(command);
    const record=storage.getStore();
    // Ordinal belongs to each OS child, not its potentially reused Miniflare instance.
    const processRecord=runtime?{id:++serial,role:record?.role??'unknown',live:false,configurationGeneration:record?.configurationGeneration??0,bundleEventOrdinal:record?.bundleEventOrdinal??null}:null;
    let child;try{child=originalSpawn.call(this,command,...args);}catch(error){if(runtime)emit('runtime_error',processRecord,processErrorDetails(error));throw error;}
    if(runtime){
      if(!record)emit('observer_unsupported');
      const kill=child.kill;
      child.kill=function(...values){
        if(this!==child){emit('observer_unsupported');return kill.apply(this,values);}
        const origin=terminationOrigin(storage.getStore()?.terminationOrigin)??'wrangler_child_kill_unknown_context';
        const requestGeneration=storage.getStore()?.configurationGeneration??processRecord.configurationGeneration;
        processRecord.requestedGeneration=requestGeneration;
        const scope=storage.getStore();
        processRecord.requestedBundleEventOrdinal=scope&&Object.hasOwn(scope,'bundleEventOrdinal')?scope.bundleEventOrdinal:processRecord.bundleEventOrdinal;
        const details={...exitDetails(null,values[0]??'SIGTERM'),terminationOrigin:origin,errorCategory:'termination_requested',generation:requestGeneration,bundleEventOrdinal:processRecord.requestedBundleEventOrdinal};
        emit('termination_requested',processRecord,details);
        let accepted;try{accepted=kill.apply(this,values);}catch(error){emit('termination_request_rejected',processRecord,{...details,...killErrorDetails(error)});throw error;}
        emit(accepted?'termination_request_accepted':'termination_request_rejected',processRecord,{...details,errorCategory:accepted?'kill_request_accepted':'kill_request_rejected'});
        return accepted;
      };
      child.once('spawn',()=>{processRecord.live=true;record?.processes.add(processRecord);emit('runtime_spawned',processRecord);record?.onSpawn?.();});
      child.once('error',error=>{processRecord.live=false;emit('runtime_error',processRecord,processErrorDetails(error));});
      child.once('exit',(code,signal)=>{processRecord.live=false;emit('runtime_exited',processRecord,{...exitDetails(code,signal),terminationOrigin:'unobserved',generation:processRecord.requestedGeneration??processRecord.configurationGeneration,bundleEventOrdinal:Object.hasOwn(processRecord,'requestedBundleEventOrdinal')?processRecord.requestedBundleEventOrdinal:processRecord.bundleEventOrdinal});});
    }
    return child;
  };
  Module._load=function(request,...rest){
    const loaded=originalLoad.call(this,request,...rest);
    if(request!=='miniflare')return loaded;
    if(cached)return cached;
    const Original=loaded.Miniflare;
    class Observed extends Original{
      constructor(options,...args){
        const supplied=options?.workers??(options?.script||options?.modules?[options]:[]);
        const workers=Array.isArray(supplied)?supplied:[];
        // Wrangler converts v4 options to installed Miniflare v5: name is nested
        // in config. Preserve v4 support for controlled offline doubles only.
        const record={role:workers.some(w=>(w.config?.name??w.name)==='ProxyWorker')?'proxy':workers.length?'worker':'unknown',processes:new Set(),controlEpoch:0,configurationGeneration:0,terminationOrigin:'miniflare_initialization',readyGeneration:null,readyEmitted:null};
        const selected=record.role==='worker'?consumeBundle('construct'):null;
        record.bundleEventOrdinal=selected?.bundleEventOrdinal??null;
        if(record.role==='worker'&&(!selected||sourceBlocked||selected.bundleProducer!=='bundle_callback'))throw new Error('LOCAL_STARTUP_SOURCE_BLOCKED');
        const liveProcess=()=>{const alive=[...record.processes].filter(p=>p.live);return alive.length===1?alive[0]:{role:record.role,id:0};};
        if(record.role==='worker'){
          if(application)emit('observer_unsupported');else application=record;
        }
        const maybeReady=()=>{
          if(record.role!=='worker'||record.readyGeneration!==record.configurationGeneration||record.readyEmitted===record.readyGeneration)return;
          const process=liveProcess();if(!process.id||process.configurationGeneration!==record.readyGeneration)return;
          record.readyEmitted=record.readyGeneration;applicationReady={generation:record.readyGeneration,ordinal:process.id};
          emit('runtime_ready',process,{generation:record.readyGeneration});
        };
        record.onSpawn=maybeReady;
        if(record.role==='unknown')emit('observer_unsupported',record);
        const instance=storage.run(record,()=>Reflect.construct(Original,[options,...args],new.target));
        if(record.role==='worker')void Promise.resolve(instance.ready).then(()=>{
          if(record.configurationGeneration!==0)return;record.readyGeneration=0;maybeReady();
        },()=>emit('runtime_ready_failed',liveProcess()));
        const dispatch=instance.dispatchFetch;
        instance.dispatchFetch=async function(input,init){
          let action;
          if(record.role==='proxy'&&typeof input==='string'){
            try{const url=new URL(input);const type=init?.cf?.hostMetadata?.type;
              if(url.origin==='http://dummy'&&url.pathname==='/cdn-cgi/ProxyWorker/'+type&&['pause','play'].includes(type))action=type;
            }catch{}
          }
          const epoch=action?++record.controlEpoch:record.controlEpoch;
          const generation=init?.cf?.hostMetadata?.[generationKey];
          if(action)emit(action==='pause'?'proxy_paused':'play_requested',liveProcess(),{generation:Number.isInteger(generation)?generation:-1});
          let response;try{response=await storage.run(record,()=>dispatch.call(instance,input,init));}
          catch(error){if(action)emit('proxy_control_failed',liveProcess());throw error;}
          if(action==='play'){
            const process=liveProcess();
            if(response?.status===204&&!applicationAcknowledged&&Number.isInteger(generation)&&(generation<applicationGeneration||application?.bundleEventOrdinal!==latestBundleEvent))emit('stale_play_ignored',process,{generation});
            else if(response?.status===204&&!sourceBlocked&&!updateInProgress&&epoch===record.controlEpoch&&process.id>0&&generation===applicationGeneration&&applicationReady?.generation===generation&&application.bundleEventOrdinal===latestBundleEvent&&[...application.processes].some(p=>p.live&&p.id===applicationReady.ordinal)){
              applicationAcknowledged=true;emit('play_acknowledged',process,{generation});
            }
            else emit('proxy_control_failed',process,{generation:Number.isInteger(generation)?generation:-1});
          }
          return response;
        };
        for(const [method,origin] of [['setOptions','miniflare_set_options'],['dispose','miniflare_dispose']]){
          const original=instance[method];if(!original)continue;
          instance[method]=function(...values){
            const updating=method==='setOptions'&&record.role==='worker';
            let generation=record.configurationGeneration,previousProcess=null,bundleEventOrdinal=record.bundleEventOrdinal;
            if(updating){
              const selected=consumeBundle('set_options');bundleEventOrdinal=selected?.bundleEventOrdinal??null;
              generation=++applicationGeneration;const previous=liveProcess();previousProcess=previous;
              emit('update_started',previous,{generation,terminationOrigin:origin,bundleEventOrdinal});
              if(applicationAcknowledged||sourceBlocked||!selected||selected.bundleProducer!=='bundle_callback'||bundleEventOrdinal!==latestBundleEvent||generation>maxInitialUpdates||!previous.id||updateInProgress)throw new Error('LOCAL_STARTUP_UPDATE_BLOCKED');
              updateInProgress=true;
              record.configurationGeneration=generation;record.bundleEventOrdinal=bundleEventOrdinal;applicationReady=null;
            }
            const notify=event=>{for(const process of record.processes)if(process.live)emit(event,process,{terminationOrigin:origin,errorCategory:event,generation,bundleEventOrdinal});};
            const failure=()=>{notify('lifecycle_operation_failed');if(updating){sourceBlocked=true;updateInProgress=false;const process=liveProcess();emit('update_failed',process.id?process:previousProcess,{generation,bundleEventOrdinal});}};
            const finish=async value=>{
              if(updating){
                await instance.ready;
                if(generation!==record.configurationGeneration)throw new Error('LOCAL_STARTUP_GENERATION_CHANGED');
                const process=liveProcess();
                if(!process.id||process.configurationGeneration!==generation)throw new Error('LOCAL_STARTUP_REPLACEMENT_UNVERIFIED');
                emit('update_completed',process,{generation});record.readyGeneration=generation;maybeReady();updateInProgress=false;
              }
              notify('lifecycle_operation_finished');return value;
            };
            return storage.run({...record,configurationGeneration:generation,bundleEventOrdinal,terminationOrigin:origin},()=>{
              notify('lifecycle_operation_started');
              try{
                const result=original.apply(instance,values);
                if(updating)return Promise.resolve(result).then(finish).catch(error=>{failure();throw error;});
                if(result&&typeof result.then==='function')return result.then(value=>{notify('lifecycle_operation_finished');return value;},error=>{failure();throw error;});
                notify('lifecycle_operation_finished');return result;
              }catch(error){failure();throw error;}
            });
          };
        }
        return instance;
      }
    }
    cached={...loaded,Miniflare:Observed};return cached;
  };
  emit('observer_ready');
  const restore=()=>{Module._load=originalLoad;childProcess.spawn=originalSpawn;};
  restore.tagControlMessage=message=>{
    if(!message||!['play','pause'].includes(message.type)||Object.hasOwn(message,generationKey))return message;
    return {...message,[generationKey]:message.type==='play'&&applicationReady?.generation!==applicationGeneration?-1:applicationGeneration};
  };
  restore.bundleObserver=bundles;
  return restore;
}
