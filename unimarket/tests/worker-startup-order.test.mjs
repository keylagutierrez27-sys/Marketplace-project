// Existing pinned code is isolated in VM with doubles. Model tests are a proposal,
// not an implementation change or a validation of the real Workers runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ProposedStartupReload} from './fixtures/worker-startup-reload.model.mjs';
const cli=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
const mf=await readFile(new URL('../node_modules/miniflare/dist/src/index.js',import.meta.url),'utf8');
const slice=(source,first,last)=>{const start=source.indexOf(first),end=source.indexOf(last,start+first.length);assert.ok(start>=0&&end>start);return source.slice(start,end).trim();};
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};
test('fuentes bajo prueba coinciden con las versiones/fuentes fijadas',async()=>{
  const pin=JSON.parse(await readFile(new URL('../scripts/wrangler-observer-pin.json',import.meta.url),'utf8'));
  assert.equal(pin.wranglerVersion,'4.170.0');assert.equal(pin.miniflareVersion,'5.20261129.0-beta');
  for(const [file,hash] of Object.entries(pin.files))assert.equal(createHash('sha256').update(await readFile(new URL('../'+file,import.meta.url))).digest('hex'),hash);
});
test('controlador real: constructor recibe opciones primero; segunda entrega llama setOptions y espera actualización/ready',async()=>{
  const controller=cli.slice(cli.indexOf('LocalRuntimeController = class extends RuntimeController'));
  const code=slice(controller,'const miniflareOptions =','const userWorkerInspectorUrl =').replaceAll('this.#mf','state.mf');
  assert.doesNotMatch(code,/#/);
  const firstReady=deferred(),secondReady=deferred(),applied=deferred(),events=[];
  class FakeMiniflare{
    constructor(options){this.options=options;this.ready=firstReady.promise;events.push('constructor_with_options');}
    setOptions(options){assert.equal(options,this.options);events.push('set_options_after_first_instance');this.ready=secondReady.promise;return applied.promise;}
  }
  const run=new vm.Script('(async(options,state)=>{'+code+';return userWorkerUrl;})').runInNewContext({miniflare:{convertV4MiniflareOptions:value=>value,Miniflare:FakeMiniflare},logger$4:{log:()=>{}},chalk:{dim:value=>value}});
  const options={workers:[{config:{name:'synthetic-application'}}]},state={};
  const first=run(options,state);assert.deepEqual(events,['constructor_with_options']);firstReady.resolve('first-ready');assert.equal(await first,'first-ready');
  let finished=false;const second=run(options,state).then(value=>{finished=true;return value;});
  assert.deepEqual(events,['constructor_with_options','set_options_after_first_instance']);assert.equal(finished,false);
  applied.resolve();await Promise.resolve();assert.equal(finished,false);secondReady.resolve('replacement-ready');assert.equal(await second,'replacement-ready');
});
test('setOptions real vuelve a ensamblar incluso con el mismo objeto, sin exigir un campo modificado',async()=>{
  const definition=mf.slice(mf.indexOf('var Miniflare = class _Miniflare'));
  const privateMethod=slice(definition,'async #setOptions(opts) {','\n  setOptions(opts) {');
  const publicMethod=slice(definition,'\n  setOptions(opts) {','dispatchFetch = async');
  let assemblies=0;
  const Class=new vm.Script(`(class {
    #sharedOpts={};#workerOpts=[];#previousSharedOpts;#previousWorkerOpts;#log;#hyperdriveProxyController={};#proxyClient;
    #runtimeMutex={runWith:callback=>callback()};#devRegistry={updateRegistryPath:async()=>{},unregisterWorkers(){}};
    #checkDisposed(){} #queueRegistryUpdate(){} #assembleAndUpdateConfig(){return h.assemble();}
    ${privateMethod} ${publicMethod}
  })`).runInNewContext({h:{assemble:async()=>{assemblies++;}},validateOptions:options=>[{},options.workers]});
  const instance=new Class(),options={workers:[{config:{name:'synthetic'}}]};
  await instance.setOptions(options);await instance.setOptions(options);assert.equal(assemblies,2);
});
test('Runtime real: updateConfig espera salida del anterior tras SIGKILL antes de crear reemplazo',async()=>{
  const definition=mf.slice(mf.indexOf('    Runtime = class {'));
  const dispose=slice(definition,'dispose() {','\n    };');
  const prefix=slice(definition,'async updateConfig(configBuffer, options, workerNames, abortSignal) {','const command = getRuntimeCommand();');
  const oldExit=deferred(),events=[];
  const old={stdin:{destroy(){}},stdout:{destroy(){}},stderr:{destroy(){}},stdio:[],kill:signal=>{events.push(signal);return true;}};
  const Class=new vm.Script(`(class {
    #process;#processExitPromise;constructor(child,exit){this.#process=child;this.#processExitPromise=exit;}
    ${dispose}
    ${prefix} return h.startNew(); }
  })`).runInNewContext({import_node_stream:{Readable:class{}},h:{startNew(){events.push('replacement_spawn');return 3;}}});
  const runtime=new Class(old,oldExit.promise);const update=runtime.updateConfig(null,{},[],{});
  await Promise.resolve();assert.deepEqual(events,['SIGKILL']);
  oldExit.resolve();assert.equal(await update,3);assert.deepEqual(events,['SIGKILL','replacement_spawn']);
});

const begin=model=>model.begin({oldOrdinal:2,generation:1,proxyPaused:true});
const requested=model=>model.requested({ordinal:2,generation:1,origin:'miniflare_set_options',signal:'SIGKILL',accepted:true});
const oldExited=model=>model.exited({ordinal:2,signal:'SIGKILL'});
test('propuesta: reinicio conocido no habilita carga hasta nueva instancia, ready, actualización finalizada y ACK actual',()=>{
  const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);
  assert.equal(model.ready,false);model.spawned({ordinal:3,generation:1});assert.equal(model.ready,false);
  model.runtimeReady({ordinal:3,generation:1});assert.equal(model.ready,false);model.completed({generation:1});assert.equal(model.ready,false);
  model.play({generation:1,proxyOrdinal:1,status:204});model.startLoad();assert.equal(model.worker,3);assert.equal(model.loaded,true);
});
test('propuesta: un SIGKILL sin solicitud correlacionada no se trata como recarga esperada',()=>{
  const model=new ProposedStartupReload();begin(model);assert.throws(()=>oldExited(model),/unexpected_runtime_exit/);assert.equal(model.ready,false);
});
test('propuesta: la salida del proxy nunca se convierte en reemplazo de aplicación',()=>{
  const model=new ProposedStartupReload();begin(model);requested(model);assert.throws(()=>model.exited({ordinal:1,signal:'SIGKILL'}),/unexpected_runtime_exit/);
});
test('propuesta: no se reutilizan ordinales ni una generación antigua',()=>{
  for(const replacement of [{ordinal:2,generation:1},{ordinal:3,generation:0}]){
    const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);assert.throws(()=>model.spawned(replacement),/replacement_identity_invalid/);
  }
});
test('propuesta: ACK anticipado, obsoleto o distinto de 204 no abre la puerta',()=>{
  for(const ack of [{generation:0,proxyOrdinal:1,status:204},{generation:1,proxyOrdinal:1,status:500}]){
    const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);model.spawned({ordinal:3,generation:1});model.runtimeReady({ordinal:3,generation:1});model.completed({generation:1});assert.throws(()=>model.play(ack),/play_not_current/);
  }
  const model=new ProposedStartupReload();begin(model);assert.throws(()=>model.play({generation:1,proxyOrdinal:1,status:204}),/play_not_current/);
});
test('propuesta: sin ready de reemplazo no basta que setOptions termine',()=>{
  const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);model.spawned({ordinal:3,generation:1});assert.throws(()=>model.completed({generation:1}),/update_not_verified/);
});
test('propuesta: plazo vencido detiene, sin repetición automática',()=>{
  const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);assert.throws(()=>model.deadline(),/replacement_preparation_timeout/);assert.equal(model.ready,false);
});
test('propuesta: no permitir recargas ilimitadas o durante la carga',()=>{
  const model=new ProposedStartupReload();begin(model);requested(model);oldExited(model);model.spawned({ordinal:3,generation:1});model.runtimeReady({ordinal:3,generation:1});model.completed({generation:1});model.play({generation:1,proxyOrdinal:1,status:204});model.startLoad();
  assert.throws(()=>model.begin({oldOrdinal:3,generation:2,proxyPaused:true}),/startup_update_not_approved/);
});
