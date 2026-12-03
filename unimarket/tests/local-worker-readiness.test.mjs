// Offline inspection of the installed Wrangler code and the real readiness loop.
// No process, socket, k6, Wrangler runtime or real HTTP client is started.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const runner=await readFile(new URL('../scripts/check-wrangler-local.mjs',import.meta.url),'utf8');
const cli=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
const proxySource=await readFile(new URL('../node_modules/wrangler/wrangler-dist/ProxyWorker.js',import.meta.url),'utf8');
const pin=JSON.parse(await readFile(new URL('../node_modules/wrangler/package.json',import.meta.url),'utf8'));
const historicalUrl=new URL('../docs/testing/evidencias/sprint2-k6-local-intento-03.json',import.meta.url);
const historical=await readFile(historicalUrl);
assert.equal(pin.version,'4.170.0');
function section(source,start,end){
  const offset=source.indexOf(start);assert.ok(offset>=0);
  const finish=source.indexOf(end,offset+start.length);assert.ok(finish>offset);
  return source.slice(offset,finish).trim();
}
test('modo k6 espera la guarda de ACK, sin hacer GET de readiness',()=>{
  const branch=section(runner,"if(supervised){stage='proxy_play_preparation'",'else{');
  assert.match(branch,/await lifecycle\.waitReady\(\)/);assert.match(branch,/lifecycle\.assertReady\(\)/);
  assert.doesNotMatch(branch,/call\(|fetch\(|Ready on/);
});

test('prepare-only y carga usan la misma aceptación de arranque sin exigir reemplazo',()=>{
  const preparation=section(runner,'if(prepareOnly){','}else{');
  assert.match(preparation,/startupAcceptance:lifecycle\.startupAcceptance\(\)/);
  const loading=section(runner,"stage='native_k6_local';",'report.measurementExecuted=true');
  assert.ok(loading.indexOf('await lifecycle.waitReady()')<loading.indexOf('report.startupAcceptance=lifecycle.startupAcceptance()'));
  assert.ok(loading.indexOf('report.startupAcceptance=lifecycle.startupAcceptance()')<loading.indexOf('runSupervisedK6('));
  assert.doesNotMatch(preparation,/updateCount|replacements|setOptions\(/);
});

test('archivos de k6 se preparan antes de Wrangler y no se escriben después del ACK',()=>{
  const spawn=runner.indexOf('child=spawn(process.execPath');
  for(const token of ["for(const name of ['worker-local.k6.js','worker-local-policy.mjs'])","await writeFile(path.join(directory,'k6-config.json')"]){
    assert.ok(runner.indexOf(token)>0&&runner.indexOf(token)<spawn);
  }
  const loading=section(runner,"stage='native_k6_local';",'report.measurementExecuted=true');
  assert.doesNotMatch(loading,/writeFile\(/);assert.equal((runner.match(/const run=await runSupervisedK6\(/g)??[]).length,1);
});

function initialControllerHarness(){
  const region=section(cli,'LocalRuntimeController = class extends RuntimeController','//#endregion');
  const method=section(region,'async #onBundleComplete(data, id) {','onBundleComplete(data) {')
    .replace('async #onBundleComplete','async execute').replaceAll('this.#','this.state.');
  const observed={conversions:[],built:[],constructed:[],reloads:[],errors:[],setOptions:0};
  let release;const ready=new Promise(resolve=>{release=resolve;});
  let delayConversion=null;
  const context=vm.createContext({
    convertToConfigBundle:async data=>{observed.conversions.push(data);if(delayConversion)await delayConversion;return {name:'synthetic-current',bindings:{},input:data};},
    buildMiniflareOptions:async(log,bundle)=>{const options={input:bundle.input};observed.built.push(options);return options;},
    miniflare:{convertV4MiniflareOptions:options=>({converted:options}),Miniflare:class{
      constructor(options){observed.constructed.push(options);this.ready=ready;}
      setOptions(){observed.setOptions++;throw new Error('unexpected_update');}
    }},logger$4:{log(){}},chalk:{dim:v=>v},getUserWorkerInnerUrlOverrides:()=>({}),castErrorCause$1:e=>e,
  });
  const controller=new vm.Script('({'+method+'})').runInContext(context);
  Object.assign(controller,{state:{currentBundleId:1,mf:undefined,remoteProxySessionData:null},
    prepareContainerImages:async()=>({}),emitReloadCompleteEvent:e=>observed.reloads.push(e),emitErrorEvent:e=>observed.errors.push(e)});
  return {controller,observed,release,delay(value){delayConversion=value;}};
}

test('rama inicial exacta de Wrangler construye con opciones del bundle actual y espera ready sin setOptions',async()=>{
  const h=initialControllerHarness(),data={config:{dev:{remote:false},name:'current-synthetic'},bundle:{entry:{format:'modules'},entrypointSource:'synthetic-current'}};
  const pending=h.controller.execute(data,1);
  for(let i=0;i<12;i++)await Promise.resolve();
  assert.equal(h.observed.constructed.length,1);assert.equal(h.observed.constructed[0].converted,h.observed.built[0]);
  assert.equal(h.observed.built[0].input,data);assert.equal(h.observed.reloads.length,0);assert.equal(h.observed.setOptions,0);
  h.release(new URL('http://127.0.0.1:9999'));await pending;
  assert.equal(h.observed.reloads.length,1);assert.equal(h.observed.reloads[0].config,data.config);assert.equal(h.observed.reloads[0].bundle,data.bundle);
  assert.equal(h.observed.errors.length,0);assert.equal(h.observed.setOptions,0);
});

test('Wrangler descarta configuración obsoleta antes de construir y no confirma bundle obsoleto tras ready',async()=>{
  const data={config:{dev:{remote:false}},bundle:{entry:{format:'modules'}}};
  const stale=initialControllerHarness();await stale.controller.execute(data,0);assert.equal(stale.observed.conversions.length,0);assert.equal(stale.observed.constructed.length,0);
  const duringConversion=initialControllerHarness();let releaseConversion;
  duringConversion.delay(new Promise(resolve=>{releaseConversion=resolve;}));const converting=duringConversion.controller.execute(data,1);
  duringConversion.controller.state.currentBundleId=2;releaseConversion();await converting;assert.equal(duringConversion.observed.constructed.length,0);
  const duringReady=initialControllerHarness(),pending=duringReady.controller.execute(data,1);
  for(let i=0;i<12;i++)await Promise.resolve();assert.equal(duringReady.observed.constructed.length,1);
  duringReady.controller.state.currentBundleId=2;duringReady.release(new URL('http://127.0.0.1:9999'));await pending;
  assert.equal(duringReady.observed.reloads.length,0);assert.equal(duringReady.observed.errors.length,0);
});
test('observador se precarga solo en hijo nativo directo y usa IPC aislado',()=>{
  assert.match(runner,/wrangler-play-preload\.mjs/);assert.match(runner,/node_modules\/wrangler\/wrangler-dist\/cli\.js/);
  assert.match(runner,/child\.on\('message',message=>lifecycle\.message\(message\)\)/);
  assert.match(runner,/UNIMARKET_LOCAL_OBSERVER_NONCE/);
});
test('salida y error del hijo Wrangler alimentan la supervisión',()=>{
  assert.match(runner,/child\.on\('exit',\(code,signal\)=>lifecycle\?\.wranglerExit\(code,signal\)\)/);
  assert.match(runner,/child\.on\('error',error=>lifecycle\?\.wranglerError\(error\)\)/);
});
test('la carga se espera asíncronamente; no bloquea el drenaje de logs o eventos',()=>{
  assert.match(runner,/const run=await runSupervisedK6\(/);
  assert.doesNotMatch(runner,/const run=spawnSync\(argumentsPassed/);
});

test('Wrangler espera reloadComplete para logReady pero no espera ACK de play',async()=>{
  const controllerSection=cli.slice(cli.indexOf('ProxyController = class extends Controller'));
  const complete=section(controllerSection,'onReloadComplete(data) {','onProxyWorkerMessage(message) {');
  const loggerSection=cli.slice(cli.indexOf('ProxyControllerLogger = class extends WranglerLog'));
  const logReady=section(loggerSection,'logReady(message) {','log(message) {');
  const events=[];let resolveLocal,resolvePlay;
  const local=new Promise(resolve=>{resolveLocal=resolve;});
  const play=new Promise(resolve=>{resolvePlay=resolve;});
  const logger=new vm.Script(`({${logReady}})`).runInNewContext();
  Object.setPrototypeOf(logger,{logReady:()=>events.push('ready_logged')});logger.localServerReady=local;
  const controller=new vm.Script(`({${complete}})`).runInNewContext();
  Object.assign(controller,{localServerReady:{resolve(){events.push('reload_complete');resolveLocal();}},inspectorEnabled:false,
    sendMessageToProxyWorker(message){assert.equal(message.type,'play');events.push('play_requested');return play;}});
  logger.logReady('synthetic_ready');await Promise.resolve();assert.deepEqual(events,[]);
  controller.onReloadComplete({config:{},bundle:{},proxyData:{}});
  await Promise.resolve();
  assert.deepEqual(events,['reload_complete','play_requested','ready_logged']);
  // Deliberately resolve only after the Ready log. No sockets or real proxy.
  resolvePlay();await play;events.push('play_acknowledged');
  assert.equal(events.at(-1),'play_acknowledged');
});

test('ProxyWorker real encola el marcador sin play y lo libera con play, con transporte doble',async()=>{
  let forwards=0;
  // Workerd's Headers.getAll is absent from Node's WHATWG implementation.
  // Supply only this API shim; this VM is not a Workers integration test.
  class LocalHeaders extends Headers{getAll(name){return name.toLowerCase()==='set-cookie'?this.getSetCookie():this.has(name)?[this.get(name)]:[];}}
  class LocalResponse extends Response{constructor(...args){super(...args);Object.defineProperty(this,'headers',{value:new LocalHeaders(super.headers)});}}
  const context=vm.createContext({assert,Request,Response:LocalResponse,Headers:LocalHeaders,URL,
    fetch:async()=>{forwards++;return new LocalResponse('{}',{headers:{'Content-Type':'application/json'}});}});
  const source=proxySource.replace(/^import .*;\r?$/gm,'').replace(/export \{[\s\S]*?\};?\s*$/,'')+'\nglobalThis.Proxy=ProxyWorker;';
  assert.doesNotMatch(source,/\bimport\s/);
  new vm.Script(source).runInContext(context);
  const proxy=new context.Proxy({getWebSockets:()=>[]},{PROXY_CONTROLLER_AUTH_SECRET:'synthetic-control'});
  const marker=new Request('http://127.0.0.1:8787/__local-measurement');
  let settled=false;
  const result=proxy.fetch(marker).then(response=>{settled=true;return response;});
  await Promise.resolve();assert.equal(forwards,0);assert.equal(settled,false);assert.equal(proxy.requestQueue.size,1);
  const control=new Request('http://127.0.0.1:8787/control');
  Object.defineProperty(control,'cf',{value:{hostMetadata:{type:'play',proxyData:{userWorkerUrl:{protocol:'http:',hostname:'127.0.0.1',port:'9999'}}}}});
  proxy.processProxyControllerRequest(control);
  assert.equal((await result).status,200);assert.equal(forwards,1);assert.equal(proxy.requestQueue.size,0);
});

test('timeout HTTP intacto y cierre propio posterior al retorno asíncrono de k6',async()=>{
  const load=runner.indexOf('const run=await runSupervisedK6(');
  const returned=runner.indexOf('report.measurementExecuted=true;',load);
  const cleanup=runner.indexOf('finally {',returned);
  const kill=runner.indexOf("spawnSync(killer,",cleanup);
  assert.ok(load>0&&returned>load&&cleanup>returned&&kill>cleanup);
  const lifecycle=await readFile(new URL('../scripts/worker-lifecycle.mjs',import.meta.url),'utf8');
  assert.match(lifecycle,/timeoutMs=25000/);
  const profile=await readFile(new URL('./load/worker-local.k6.js',import.meta.url),'utf8');
  assert.match(profile,/local_fixture_marker/);assert.match(profile,/timeout:'2s'/);
  assert.match(runner,/logs='';console\.info\(JSON\.stringify\(report\)\)/);
  // Static order proves where the harness closes its own child, not that the OS
  // process could not have exited independently during the synchronous k6 wait.
});
test('el registro conservado no resuelve la carrera o salida y sigue idéntico',async()=>{
  const value=JSON.parse(historical);
  assert.equal(value.k6ExitCode,108);assert.equal(value.setupDiagnostic.transportCode,1050);
  assert.equal(value.setupDiagnostic.httpStatus,0);assert.equal(value.temporaryResourcesRemoved,true);
  assert.equal(value.readyTimestamp,undefined);assert.equal(value.workerExitTimestamp,undefined);assert.equal(value.playAcknowledged,undefined);
  assert.deepEqual(await readFile(historicalUrl),historical);
});
test('prepare-only es mutuamente exclusivo del modo k6 y no ejecuta llamadas de negocio',async()=>{
  const declarations=section(runner,'const argumentsPassed=','const measurement=');
  const context=vm.createContext({process:{argv:['node','script','--prepare-only'],exit(){throw new Error('unexpected_exit');}},path:{isAbsolute(){throw new Error('unexpected_k6_path');}}});
  const modes=new vm.Script(declarations+'\n({prepareOnly,nativeLoad,supervised})').runInContext(context);
  assert.equal(modes.prepareOnly,true);assert.equal(modes.nativeLoad,false);assert.equal(modes.supervised,true);
  const branch=section(runner,'  if(prepareOnly){','  }else{');
  const result=await new vm.Script(`(async()=>{${branch}}return report;})()`).runInNewContext({prepareOnly:true,report:{},
    lifecycle:{startupAcceptance(){return {startupPath:'direct',generation:0,initialReplacements:0};}},
    call(){throw new Error('business_call_forbidden');},runSupervisedK6(){throw new Error('k6_forbidden');}});
  assert.equal(result.status,'prepared-no-load');assert.equal(result.measurementExecuted,false);
  assert.equal(result.startupAcceptance.startupPath,'direct');
});
