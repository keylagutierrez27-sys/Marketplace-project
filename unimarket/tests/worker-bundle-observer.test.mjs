// Offline classification only. No CLI, filesystem payload reads, sockets or HTTP.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createBundleObserver,instrumentBundleEvents,bundleHook} from '../scripts/wrangler-bundle-observer.mjs';
import {instrumentControlEnqueue} from '../scripts/wrangler-control-generation.mjs';
import {runtimeEvent} from '../scripts/runtime-diagnostic.mjs';
const config=()=>({compatibilityDate:'2026-11-25',compatibilityFlags:['nodejs_compat'],build:{format:'modules',bundle:false},bindings:{private:'DO_NOT_FORWARD'}});
const bundle=()=>({entrypointSource:'export default {}',modules:[{name:'synthetic.js',type:'esm',content:'export const value=1'}]});
const event=(cfg=config(),value=bundle())=>({type:'bundleComplete',config:cfg,bundle:value});
test('misma identidad de evento se distingue de nuevas referencias',()=>{
  const rows=[],observer=createBundleObserver(row=>rows.push(row)),a=event();
  observer.observe(a,'received');observer.observe(a,'construct');
  const repeated=observer.observe(a,'received');assert.equal(repeated.bundleEventOrdinal,1);assert.equal(repeated.bundleClassification,'repeated_event_identity');
  const other=observer.observe(event(a.config,a.bundle),'received');assert.equal(other.bundleEventOrdinal,2);assert.equal(other.bundleOrdinal,1);assert.equal(other.bundleClassification,'reused_bundle_reference');
});
test('contenido visible igual con referencias nuevas no demuestra duplicado ni configuración completa igual',()=>{
  const observer=createBundleObserver(()=>{});observer.observe(event(),'construct');
  const next=event();next.config.bindings.private='OTHER_DO_NOT_FORWARD';
  const row=observer.observe(next,'set_options');assert.equal(row.bundleClassification,'same_visible_payload_new_reference');assert.equal(row.configurationFullyCompared,false);
  assert.ok(!JSON.stringify(row).includes('DO_NOT_FORWARD'));
});
test('cambio de entrypoint o módulos se distingue de repetición visible',()=>{
  for(const change of [data=>{data.bundle.entrypointSource+=';';},data=>{data.bundle.modules[0].content+=';';}]){
    const observer=createBundleObserver(()=>{});observer.observe(event(),'construct');const next=event();change(next);
    assert.equal(observer.observe(next,'set_options').bundleClassification,'changed_bundle_payload');
  }
});
test('se toma snapshot de bytes; mutar el mismo bundle no es una prueba de igualdad',()=>{
  const observer=createBundleObserver(()=>{}),a=event();a.bundle.modules[0].content=new Uint8Array([1,2]);observer.observe(a,'construct');a.bundle.modules[0].content[0]=3;
  const row=observer.observe(a,'set_options');assert.equal(row.moduleSourceRelation,'changed');assert.equal(row.bundleClassification,'changed_bundle_payload');
});
test('sin contenido de módulos se clasifica incompleto y nunca se lee filePath',()=>{
  const observer=createBundleObserver(()=>{}),make=()=>{const data=event();data.bundle.modules=[{name:'synthetic',type:'esm',get filePath(){throw new Error('file_read_forbidden');}}];return data;};
  observer.observe(make(),'construct');const row=observer.observe(make(),'set_options');assert.equal(row.moduleSourceRelation,'unavailable');assert.equal(row.bundleClassification,'new_reference_unclassified_payload');
});
test('cambio público de compatibilidad es distinto de cambio de código',()=>{
  const observer=createBundleObserver(()=>{});observer.observe(event(),'construct');const next=event();next.config.compatibilityDate='2026-11-26';
  const row=observer.observe(next,'set_options');assert.equal(row.entrySourceRelation,'same');assert.equal(row.bundleClassification,'public_configuration_changed');
});
test('mismo objeto de evento mutado sigue siendo identidad repetida, sin ocultar cambio de fuente',()=>{
  const observer=createBundleObserver(()=>{}),data=event();observer.observe(data,'received');observer.observe(data,'construct');data.bundle.entrypointSource+=';';
  const row=observer.observe(data,'received');assert.equal(row.bundleClassification,'repeated_event_identity');assert.equal(row.entrySourceRelation,'changed');assert.equal(row.configurationFullyCompared,false);
});
test('productor fijo se conserva aunque el evento se entregue fuera de la pila del emisor',async()=>{
  const source=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
  const transformed=instrumentBundleEvents(source);assert.throws(()=>instrumentBundleEvents(transformed),/source_mismatch/);assert.throws(()=>instrumentBundleEvents('unknown'),/source_mismatch/);
  assert.ok(instrumentControlEnqueue(transformed).includes('unimarket.local.control-generation'));
  const method=transformed.match(/emitBundleCompleteEvent\(config,bundle\)\{this\.bus\.dispatch\([^\n]+\);\}/)?.[0];assert.ok(method);
  const observer=createBundleObserver(()=>{}),context=vm.createContext();context[bundleHook]=observer;
  const controller=new vm.Script('({'+method+'})').runInContext(context);let emitted;controller.bus={dispatch:value=>{emitted=value;}};
  for(const producer of ['custom_build','bundle_callback','asset_refresh']){
    const cfg=config(),data=bundle();observer.emit(controller,producer,cfg,data);
    assert.equal(emitted.config,cfg);assert.equal(emitted.bundle,data);assert.deepEqual(Object.keys(emitted),['type','config','bundle']);
    await Promise.resolve();assert.equal(observer.observe(emitted,'received').bundleProducer,producer);
  }
});
test('observación seleccionada ocurre antes de constructor y setOptions, con el mismo ordinal de evento recibido',async()=>{
  const source=instrumentBundleEvents(await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8'));
  const local=source.slice(source.indexOf('LocalRuntimeController = class extends RuntimeController'));
  assert.ok(local.includes("onBundleComplete(data) {globalThis[Symbol.for('unimarket.local.bundle-observer')].observe(data,'received');"));
  const start=local.indexOf('const miniflareOptions ='),end=local.indexOf('const userWorkerInspectorUrl =',start);assert.ok(end>start);
  const rows=[],observer=createBundleObserver(row=>rows.push(row)),context=vm.createContext({miniflare:{convertV4MiniflareOptions:value=>value,Miniflare:class{
    constructor(){assert.equal(rows.at(-1).bundlePhase,'construct');this.ready=Promise.resolve('synthetic-ready');}
    setOptions(){assert.equal(rows.at(-1).bundlePhase,'set_options');return Promise.resolve();}
  }},logger$4:{log:()=>{}},chalk:{dim:value=>value}});context[bundleHook]=observer;
  const call=new vm.Script('(async(data,state)=>{const options={};'+local.slice(start,end).replaceAll('this.#mf','state.mf')+'})').runInContext(context);
  const state={},first=event(),second=event();observer.observe(first,'received');await call(first,state);observer.observe(second,'received');await call(second,state);
  assert.deepEqual(rows.map(row=>[row.bundleEventOrdinal,row.bundlePhase]),[[1,'received'],[1,'construct'],[2,'received'],[2,'set_options']]);
});
test('filtro de salida descarta datos y clasificaciones ajenos',()=>{
  const row=runtimeEvent('preparation','bundle_event_classified',{role:'worker',bundleEventOrdinal:2,bundleClassification:'DO_NOT_FORWARD',bundleProducer:'DO_NOT_FORWARD',secret:'DO_NOT_FORWARD',configurationFullyCompared:true});
  assert.equal(row.bundleClassification,null);assert.equal(row.bundleProducer,null);assert.equal(row.configurationFullyCompared,false);assert.ok(!JSON.stringify(row).includes('DO_NOT_FORWARD'));
});
test('intento 07 no contiene procedencia ni comparación que permita identificar un duplicado',async()=>{
  const url=new URL('../docs/testing/evidencias/sprint2-k6-validacion-integrada-07-preparacion.json',import.meta.url),bytes=await readFile(url),data=JSON.parse(bytes);
  const update=data.diagnostics.find(row=>row.event==='update_started'&&row.generation===2);assert.ok(update);
  assert.equal(update.bundleEventOrdinal,undefined);assert.equal(update.bundleClassification,undefined);assert.deepEqual(await readFile(url),bytes);
});
