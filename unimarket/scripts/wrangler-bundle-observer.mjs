// Observational only. Payloads are compared in memory and never serialized.
export const bundleHook=Symbol.for('unimarket.local.bundle-observer');
const object=value=>value!==null&&typeof value==='object';
const producers=new Set(['custom_build','bundle_callback','asset_refresh','unknown']);
const relation=(a,b,compare)=>a==null||b==null?'unavailable':compare(a,b)?'same':'changed';
function snapshot(data){
  const bundle=data?.bundle,config=data?.config;
  const source=typeof bundle?.entrypointSource==='string'?bundle.entrypointSource:null;
  let modules=null;
  if(Array.isArray(bundle?.modules)&&bundle.modules.every(m=>typeof m?.name==='string'&&typeof m?.type==='string'&&(typeof m.content==='string'||m.content instanceof Uint8Array)))
    modules=bundle.modules.map(m=>({name:m.name,type:m.type,content:typeof m.content==='string'?m.content:new Uint8Array(m.content)}));
  const publicConfig=object(config)?JSON.stringify({compatibilityDate:config.compatibilityDate??null,
    compatibilityFlags:Array.isArray(config.compatibilityFlags)?[...config.compatibilityFlags]:null,
    format:config.build?.format??null,bundle:config.build?.bundle??null}):null;
  return {bundle,source,modules,publicConfig};
}
function sameModules(a,b){return a.length===b.length&&a.every((m,i)=>{
  const n=b[i];if(m.name!==n.name||m.type!==n.type||typeof m.content!==typeof n.content)return false;
  return typeof m.content==='string'?m.content===n.content:m.content.length===n.content.length&&m.content.every((v,j)=>v===n.content[j]);
});}
export function createBundleObserver(notify){
  const events=new WeakMap(),bundles=new WeakMap(),configs=new WeakMap(),origins=new WeakMap();
  let eventSerial=0,bundleSerial=0,configSerial=0,lastSelection=null,activeProducer='unknown';
  const ordinal=(map,value,next)=>{if(!object(value))return null;if(!map.has(value))map.set(value,next());return map.get(value);};
  const observe=(data,phase)=>{
    if(!object(data)||!['received','construct','set_options'].includes(phase))return null;
    let event=events.get(data);if(!event){event={id:++eventSerial,deliveries:0};events.set(data,event);}
    if(phase==='received')event.deliveries++;
    const current=snapshot(data),base=lastSelection;
    const entry=base?relation(current.source,base.source,(a,b)=>a===b):current.source===null?'unavailable':'first';
    const modules=base?relation(current.modules,base.modules,sameModules):current.modules===null?'unavailable':'first';
    const config=base?relation(current.publicConfig,base.publicConfig,(a,b)=>a===b):current.publicConfig===null?'unavailable':'first';
    const classification=event.deliveries>1?'repeated_event_identity':!base?'first_observation':
      entry==='changed'||modules==='changed'?'changed_bundle_payload':config==='changed'?'public_configuration_changed':current.bundle===base.bundle?'reused_bundle_reference':
        entry==='same'&&modules==='same'&&config==='same'?'same_visible_payload_new_reference':'new_reference_unclassified_payload';
    const result={bundleEventOrdinal:event.id,bundleOrdinal:ordinal(bundles,data.bundle,()=>++bundleSerial),configurationOrdinal:ordinal(configs,data.config,()=>++configSerial),
      bundlePhase:phase,bundleProducer:origins.get(data)??'unknown',deliveryRelation:event.deliveries>1?'repeated_delivery':event.deliveries===1?'first_delivery':'not_observed',
      entrySourceRelation:entry,moduleSourceRelation:modules,publicConfigRelation:config,bundleClassification:classification,configurationFullyCompared:false};
    if(phase!=='received')lastSelection=current;
    notify(result);return result;
  };
  return {observe,
    emit(controller,producer,config,bundle){const old=activeProducer;activeProducer=producers.has(producer)?producer:'unknown';try{return controller.emitBundleCompleteEvent(config,bundle);}finally{activeProducer=old;}},
    makeEvent(config,bundle){const event={type:'bundleComplete',config,bundle};origins.set(event,activeProducer);return event;}};
}

export function instrumentBundleEvents(source){
  if(source.includes('unimarket.local.bundle-observer'))throw new Error('local_bundle_observer_source_mismatch');
  const hook="globalThis[Symbol.for('unimarket.local.bundle-observer')]";
  const patchRegion=(startMarker,patch)=>{
    const start=source.indexOf(startMarker),end=source.indexOf('//#endregion',start);
    if(start<0||end<start)throw new Error('local_bundle_observer_source_mismatch');
    source=source.slice(0,start)+patch(source.slice(start,end))+source.slice(end);
  };
  const once=(text,from,to)=>{if(text.split(from).length!==2)throw new Error('local_bundle_observer_source_mismatch');return text.replace(from,to);};
  patchRegion('BundlerController = class',text=>{
    text=once(text,'this.emitBundleCompleteEvent(config, {',hook+".emit(this,'custom_build',config, {");
    text=once(text,'this.emitBundleCompleteEvent(config, newBundle);',hook+".emit(this,'bundle_callback',config,newBundle);");
    text=once(text,'this.emitBundleCompleteEvent(config, this.#currentBundle);',hook+".emit(this,'asset_refresh',config,this.#currentBundle);");
    const pattern=/emitBundleCompleteEvent\(config, bundle\) \{\s*this\.bus\.dispatch\(\{\s*type: "bundleComplete",\s*config,\s*bundle\s*\}\);\s*\}/;
    if(!pattern.test(text))throw new Error('local_bundle_observer_source_mismatch');
    return text.replace(pattern,'emitBundleCompleteEvent(config,bundle){this.bus.dispatch('+hook+'.makeEvent(config,bundle));}');
  });
  patchRegion('LocalRuntimeController = class extends RuntimeController',text=>{
    text=once(text,'onBundleComplete(data) {','onBundleComplete(data) {'+hook+".observe(data,'received');");
    text=once(text,'this.#mf = new miniflare.Miniflare(miniflareOptions);',hook+".observe(data,'construct');this.#mf = new miniflare.Miniflare(miniflareOptions);");
    return once(text,'await this.#mf.setOptions(miniflareOptions);',hook+".observe(data,'set_options');await this.#mf.setOptions(miniflareOptions);");
  });
  return source;
}
