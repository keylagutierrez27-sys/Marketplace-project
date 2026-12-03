import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {WorkerLifecycle,runSupervisedK6} from '../scripts/worker-lifecycle.mjs';
import {installRuntimeObserver} from '../scripts/wrangler-runtime-observer.mjs';
import {exitDetails,processErrorDetails,runtimeEvent} from '../scripts/runtime-diagnostic.mjs';
import vm from 'node:vm';
import {generationKey,generationHook,instrumentControlEnqueue} from '../scripts/wrangler-control-generation.mjs';
import {maxInitialUpdates} from '../scripts/local-startup-policy.mjs';
const token='synthetic-channel';
const message=(guard,event,id=1,role='proxy')=>guard.message({type:'unimarket-lifecycle-v1',token,event,id,role,generation:0});
function preparing(){const guard=new WorkerLifecycle(token);message(guard,'observer_ready');message(guard,'runtime_spawned');message(guard,'runtime_spawned',2,'worker');message(guard,'runtime_ready',2,'worker');return guard;}
function ready(){const guard=preparing();guard.logReady();message(guard,'play_requested');message(guard,'play_acknowledged');return guard;}
function clock(){let fire;return {setTimer:callback=>{fire=callback;return 1;},clearTimer:()=>{},expire:()=>fire()};}
class FakeChild extends EventEmitter{
  stdout=new EventEmitter();stderr=new EventEmitter();kills=0;
  kill(){this.kills++;queueMicrotask(()=>this.emit('close',null));return true;}
}
test('Ready antes de play no libera preparación ni permite iniciar k6',async()=>{
  const guard=preparing(),time=clock();guard.logReady();let released=false;
  const wait=guard.waitReady(time).then(()=>{released=true;});
  await Promise.resolve();assert.equal(released,false);assert.throws(()=>guard.startLoad(),e=>e.category==='local_proxy_play_missing');
  message(guard,'play_requested');message(guard,'play_acknowledged');await wait;assert.equal(released,true);
});
for(const role of ['proxy','worker'])test(`${role} terminado antes de play bloquea preparación y k6`,async()=>{
  const guard=preparing(),time=clock();guard.logReady();const wait=guard.waitReady(time);
  message(guard,'runtime_exited',role==='proxy'?1:2,role);
  await assert.rejects(wait,e=>e.category==='local_'+role+'_exited');
  let spawned=0;
  await assert.rejects(async()=>runSupervisedK6({guard,spawn:()=>{spawned++;},command:'unused',args:[],options:{}}));
  assert.equal(spawned,0);
});
test('salida de Wrangler antes de play bloquea sin ejecutar k6',async()=>{
  const guard=preparing(),time=clock(),wait=guard.waitReady(time);guard.wranglerExit();
  await assert.rejects(wait,e=>e.category==='local_wrangler_exited');assert.equal(guard.started,false);
});
test('plazo de preparación vencido sin Ready devuelve categoría sanitizada',async()=>{
  const guard=preparing(),time=clock(),wait=guard.waitReady(time);time.expire();
  await assert.rejects(wait,e=>e.category==='local_preparation_timeout');assert.equal(guard.started,false);
});
test('Ready sin ACK hasta el plazo se clasifica como play ausente',async()=>{
  const guard=preparing(),time=clock();guard.logReady();const wait=guard.waitReady(time);time.expire();
  await assert.rejects(wait,e=>e.category==='local_proxy_play_missing');assert.equal(guard.started,false);
});
test('no se acepta ACK sin proceso proxy vivo o de otro canal',()=>{
  const guard=preparing();guard.logReady();guard.message({type:'unimarket-lifecycle-v1',token:'other',event:'play_acknowledged',id:1,role:'proxy'});
  assert.equal(guard.isReady(),false);message(guard,'play_acknowledged',99);assert.equal(guard.failure,'local_proxy_not_alive');
});
test('Ready y ACK sin runtime de aplicación observado tampoco bastan',()=>{
  const guard=new WorkerLifecycle(token);message(guard,'observer_ready');message(guard,'runtime_spawned');guard.logReady();message(guard,'play_acknowledged');assert.equal(guard.isReady(),false);
});
test('una pausa invalida Ready hasta un nuevo ACK; durante carga detiene',()=>{
  const guard=ready();message(guard,'proxy_paused');assert.equal(guard.isReady(),false);
  message(guard,'play_acknowledged');guard.startLoad();message(guard,'proxy_paused');assert.equal(guard.failure,'local_proxy_readiness_lost');
});
for(const role of ['proxy','worker'])test(`salida de ${role} mientras k6 corre cancela el hijo en paralelo`,async()=>{
  const guard=ready(),child=new FakeChild();let spawned=0;
  const running=runSupervisedK6({guard,spawn:()=>{spawned++;return child;},command:'synthetic-k6',args:[],options:{}});
  child.stdout.emit('data',Buffer.from('{}'));message(guard,'runtime_exited',role==='proxy'?1:2,role);
  const result=await running;assert.equal(spawned,1);assert.equal(child.kills,1);assert.equal(result.errorCategory,'local_'+role+'_exited');
});
test('final normal supervisado conserva solo stdout; stderr se drena sin retener',async()=>{
  const guard=ready(),child=new FakeChild();const running=runSupervisedK6({guard,spawn:()=>child,command:'synthetic',args:[],options:{}});
  child.stderr.emit('data',Buffer.from('DO_NOT_FORWARD'));child.stdout.emit('data',Buffer.from('{"safe":true}'));child.emit('close',0);
  const result=await running;assert.equal(result.status,0);assert.equal(result.errorCategory,null);assert.equal(result.stdout,'{"safe":true}');assert.ok(!JSON.stringify(result).includes('DO_NOT_FORWARD'));
});
test('el cierre esperado no se convierte en fallo inesperado',()=>{
  const guard=ready();guard.finish();guard.wranglerExit();message(guard,'runtime_exited');assert.equal(guard.failure,null);
});

function observerHarness({killResult=true,killThrows=false}={}){
  const events=[],children=[];let resolveResponse;
  let response=Promise.resolve({status:204});
  const cp={spawn(){const child=new FakeChild();if(killResult===false||killThrows)child.kill=()=>{if(killThrows)throw Object.assign(new Error('DO_NOT_FORWARD'),{code:'EPERM'});return false;};children.push(child);queueMicrotask(()=>child.emit('spawn'));return child;}};
  class Miniflare{
    constructor(){this.ready=this.spawnNew();this.dispatchFetch=()=>response;}
    spawnNew(){return new Promise(resolve=>queueMicrotask(()=>{this.child=cp.spawn('/synthetic/workerd.exe');this.child.once('spawn',()=>resolve(new URL('http://127.0.0.1:9999')));}));}
    setOptions(options){const update=Promise.resolve().then(()=>{if(options?.failUpdate)throw new Error('DO_NOT_FORWARD');if(options?.killExisting||options?.deferredKill){this.child.kill('SIGKILL');this.child.emit('exit',null,'SIGKILL');}if(options?.failAfterExit)throw new Error('DO_NOT_FORWARD');return this.spawnNew();});this.ready=update;return update;}
    dispose(){this.child.kill('SIGKILL');this.child.emit('exit',null,'SIGKILL');return Promise.resolve();}
  }
  const Module={_load:()=>({Miniflare,other:1})};
  const restore=installRuntimeObserver({Module,childProcess:cp,send:value=>events.push(value)});
  const trace=restore.bundleObserver,observe=trace.observe;let selected=null;
  trace.observe=(event,phase)=>{if(phase!=='received')selected=phase;return observe(event,phase);};
  const bundle=(phase,producer='bundle_callback')=>{
    let event;trace.emit({emitBundleCompleteEvent(config,bundle){event=trace.makeEvent(config,bundle);}},producer,{compatibilityDate:'2026-11-25'},{entrypointSource:'synthetic',modules:[]});
    trace.observe(event,'received');trace.observe(event,phase);return event;
  };
  return {events,children,cp,Module,restore,bundle,
    create(options={workers:[{config:{name:'ProxyWorker'}}]}){
      const worker=options.workers?.some(w=>w.config?.name!=='ProxyWorker');
      if(worker&&selected!=='construct')bundle('construct');
      const app=new (Module._load('miniflare').Miniflare)(options);selected=null;
      if(worker){const setOptions=app.setOptions;app.rawSetOptions=(...args)=>setOptions.apply(app,args);
        app.setOptions=(...args)=>{if(selected!=='set_options')bundle('set_options');selected=null;return setOptions.apply(app,args);};}
      return app;
    },
    async readyApplication(){this.create({workers:[{config:{name:'application'}}]});for(let i=0;i<6;i++)await Promise.resolve();},
    control(value){return {...value,cf:{...value.cf,hostMetadata:restore.tagControlMessage(value.cf.hostMetadata)}};},
    defer(){response=new Promise(resolve=>{resolveResponse=resolve;});},resolve(status=204){resolveResponse({status});}};
}
const input='http://dummy/cdn-cgi/ProxyWorker/play';
const init={headers:{Authorization:'DO_NOT_FORWARD'},cf:{hostMetadata:{type:'play'}}};
test('observador emite ACK solo después de que dispatch real responda 204 y runtime vivo',async()=>{
  const h=observerHarness();h.defer();const proxy=h.create();await h.readyApplication();
  const request=proxy.dispatchFetch(input,h.control(init));assert.ok(h.events.some(e=>e.event==='play_requested'));assert.ok(!h.events.some(e=>e.event==='play_acknowledged'));
  h.resolve();await request;assert.ok(h.events.some(e=>e.event==='play_acknowledged'));
  assert.ok(!JSON.stringify(h.events).includes('DO_NOT_FORWARD'));assert.ok(!JSON.stringify(h.events).includes('http://'));h.restore();
});
test('control no 204 y respuesta tardía después de pause nunca confirman play',async()=>{
  for(const pause of [false,true]){
    const h=observerHarness();h.defer();const proxy=h.create();await h.readyApplication();const request=proxy.dispatchFetch(input,h.control(init));
    if(pause)void proxy.dispatchFetch('http://dummy/cdn-cgi/ProxyWorker/pause',h.control({cf:{hostMetadata:{type:'pause'}}}));
    h.resolve(pause?204:500);await request;
    assert.ok(!h.events.some(e=>e.event==='play_acknowledged'));assert.ok(h.events.some(e=>e.event==='proxy_control_failed'));h.restore();
  }
});
test('observa por separado workerd del proxy y de la aplicación y sus salidas',async()=>{
  const h=observerHarness();h.create();h.create({workers:[{config:{name:'application'}}]});await Promise.resolve();await Promise.resolve();
  assert.deepEqual(h.events.filter(e=>e.event==='runtime_spawned').map(e=>e.role),['proxy','worker']);
  h.children[0].emit('exit',1);assert.ok(h.events.some(e=>e.event==='runtime_exited'&&e.role==='proxy'));
  h.children[1].emit('exit',1);assert.ok(h.events.some(e=>e.event==='runtime_exited'&&e.role==='worker'));h.restore();
});
test('workerd sin instancia identificada produce bloqueo, nunca ACK inventado',async()=>{
  const h=observerHarness();h.cp.spawn('/synthetic/workerd.exe');await Promise.resolve();
  assert.ok(h.events.some(e=>e.event==='observer_unsupported'));assert.ok(!h.events.some(e=>e.event==='play_acknowledged'));h.restore();
});
test('fuentes observadas fijadas por versión y SHA; no se modifican dependencias',async()=>{
  const pin=JSON.parse(await readFile(new URL('../scripts/wrangler-observer-pin.json',import.meta.url),'utf8'));
  for(const [file,hash] of Object.entries(pin.files))assert.equal(createHash('sha256').update(await readFile(new URL('../'+file,import.meta.url))).digest('hex'),hash);
  assert.equal(pin.wranglerVersion,'4.170.0');
});

for(const [role,index,code] of [['proxy',0,17],['worker',1,0]])test(`diagnóstico de salida de ${role} conserva su ordinal y código sin mezclar el otro proceso`,async()=>{
  const h=observerHarness();h.create();h.create({workers:[{config:{name:'application'}}]});await Promise.resolve();await Promise.resolve();
  const guard=new WorkerLifecycle(token);let delivered=0;
  const deliver=()=>{for(const event of h.events.slice(delivered))guard.message({type:'unimarket-lifecycle-v1',token,...event});delivered=h.events.length;};
  deliver();h.children[index].emit('exit',code,null);deliver();
  const rows=guard.events.filter(e=>e.event==='runtime_exited');
  assert.deepEqual(rows,[{stage:'preparation',event:'runtime_exited',role,ordinal:index+1,exitCode:code,signal:null,errorCategory:code===0?'process_exit_zero':'process_exit_nonzero',terminationOrigin:'unobserved',generation:0,...(role==='worker'?{bundleEventOrdinal:1}:{})}]);
  assert.equal(guard.runtimes.get(index===0?2:1).live,true);assert.equal(guard.started,false);h.restore();
});
test('dos salidas diferentes mantienen código/señal de cada ordinal y la primera causa',async()=>{
  const h=observerHarness();h.create();h.create({workers:[{config:{name:'application'}}]});await Promise.resolve();await Promise.resolve();
  const guard=new WorkerLifecycle(token);let delivered=0;
  const deliver=()=>{for(const event of h.events.slice(delivered))guard.message({type:'unimarket-lifecycle-v1',token,...event});delivered=h.events.length;};
  deliver();h.children[0].emit('exit',9,null);h.children[1].emit('exit',null,'SIGTERM');deliver();
  const rows=guard.events.filter(e=>e.event==='runtime_exited');
  assert.deepEqual(rows.map(e=>[e.role,e.ordinal,e.exitCode,e.signal]),[['proxy',1,9,null],['worker',2,null,'SIGTERM']]);
  assert.equal(guard.failure,'local_proxy_exited');h.restore();
});
test('dos OS hijos de la misma instancia reciben ordinales distintos',async()=>{
  const h=observerHarness(),proxy=h.create();await Promise.resolve();await Promise.resolve();
  await proxy.setOptions({});
  const rows=h.events.filter(e=>e.event==='runtime_spawned');assert.deepEqual(rows.map(e=>e.id),[1,2]);
  h.children[0].emit('exit',0,null);h.children[1].emit('exit',4,null);
  assert.deepEqual(h.events.filter(e=>e.event==='runtime_exited').map(e=>[e.id,e.exitCode]),[[1,0],[2,4]]);h.restore();
});
test('esquema de registro excluye mensajes, rutas, argumentos, secretos y valores no permitidos',()=>{
  const row=runtimeEvent('preparation','runtime_error',{id:2,role:'worker',...processErrorDetails({code:'EPERM',message:'DO_NOT_FORWARD'}),path:'DO_NOT_FORWARD',args:['DO_NOT_FORWARD']});
  assert.deepEqual(Object.keys(row),['stage','event','role','ordinal','exitCode','signal','errorCategory','terminationOrigin','generation']);
  assert.equal(row.errorCategory,'spawn_permission_denied');assert.ok(!JSON.stringify(row).includes('DO_NOT_FORWARD'));
  assert.equal(runtimeEvent('load','DO_NOT_FORWARD'),null);
  assert.equal(runtimeEvent('preparation','runtime_error',{role:'DO_NOT_FORWARD',exitCode:'DO_NOT_FORWARD',errorCategory:'DO_NOT_FORWARD'}).errorCategory,null);
  assert.deepEqual(exitDetails(null,'DO_NOT_FORWARD'),{exitCode:null,signal:'unknown_signal',errorCategory:'process_signaled'});
  assert.equal(exitDetails(undefined,undefined).errorCategory,'exit_details_unavailable');
});
test('un ordinal registrado no puede reasignarse de proxy a aplicación',()=>{
  const guard=preparing();message(guard,'runtime_exited',1,'worker');
  assert.equal(guard.failure,'local_runtime_identity_mismatch');assert.equal(guard.events.filter(e=>e.event==='runtime_exited').length,0);
});

for(const operation of ['setOptions','dispose'])test(`kill solicitado dentro de ${operation}: origen permitido y ordinal correcto`,async()=>{
  const h=observerHarness(),app=h.create({workers:[{config:{name:'application'}}]});await Promise.resolve();await Promise.resolve();
  if(operation==='setOptions')await app.setOptions({killExisting:true});else await app.dispose();
  const request=h.events.find(e=>e.event==='termination_requested');
  assert.equal(request.role,'worker');assert.equal(request.id,1);assert.equal(request.signal,'SIGKILL');
  assert.equal(request.terminationOrigin,operation==='setOptions'?'miniflare_set_options':'miniflare_dispose');
  assert.ok(h.events.some(e=>e.event==='termination_request_accepted'&&e.id===1));
  assert.ok(!JSON.stringify(h.events).includes('killExisting'));h.restore();
});
test('salida sin llamada kill observada mantiene origen desconocido',async()=>{
  const h=observerHarness();h.create();await Promise.resolve();await Promise.resolve();h.children[0].emit('exit',null,'SIGKILL');
  assert.ok(!h.events.some(e=>e.event==='termination_requested'));
  assert.equal(h.events.find(e=>e.event==='runtime_exited').terminationOrigin,'unobserved');h.restore();
});
test('kill desde contexto no identificado no se atribuye falsamente a dispose',async()=>{
  const h=observerHarness();h.create();await Promise.resolve();await Promise.resolve();h.children[0].kill('SIGKILL');
  assert.equal(h.events.find(e=>e.event==='termination_requested').terminationOrigin,'wrangler_child_kill_unknown_context');h.restore();
});
test('rechazo de kill y excepción conservan resultado original sin secretos',async()=>{
  for(const options of [{killResult:false},{killThrows:true}]){
    const h=observerHarness(options);h.create();await Promise.resolve();await Promise.resolve();
    if(options.killThrows)assert.throws(()=>h.children[0].kill('SIGKILL'),/DO_NOT_FORWARD/);else assert.equal(h.children[0].kill('SIGKILL'),false);
    assert.ok(!h.events.some(e=>e.event==='termination_request_accepted'));
    assert.equal(h.events.find(e=>e.event==='termination_request_rejected').errorCategory,options.killThrows?'kill_permission_denied':'kill_request_rejected');
    assert.ok(!JSON.stringify(h.events).includes('DO_NOT_FORWARD'));h.restore();
  }
});
test('cleanup se registra aparte sin cambiar el primer fallo de preparación',()=>{
  const guard=preparing();message(guard,'runtime_exited',2,'worker');guard.finish();
  guard.note('termination_requested',{role:'wrangler',terminationOrigin:'harness_cleanup',errorCategory:'forced_tree_cleanup_requested'});
  guard.wranglerExit(null,'SIGKILL');
  const events=guard.events;
  assert.equal(events.find(e=>e.event==='runtime_exited').stage,'preparation');
  assert.equal(events.find(e=>e.event==='termination_requested').stage,'cleanup');
  assert.equal(events.find(e=>e.event==='wrangler_exited').stage,'cleanup');
  assert.equal(guard.failure,'local_worker_exited');
});
test('cancelación durante carga marca origen sin atribuirlo al Worker',async()=>{
  const guard=ready(),child=new FakeChild();const running=runSupervisedK6({guard,spawn:()=>child,command:'synthetic',args:[],options:{}});
  guard.wranglerExit(1,null);await running;
  const request=guard.events.find(e=>e.event==='termination_requested');
  assert.equal(request.role,'k6');assert.equal(request.terminationOrigin,'supervision_cancellation');assert.equal(request.stage,'load');
});
test('un origen libre se descarta y nunca se publica una pila o mensaje',()=>{
  const entry=runtimeEvent('preparation','termination_requested',{role:'worker',id:1,terminationOrigin:'DO_NOT_FORWARD',stack:'DO_NOT_FORWARD',message:'DO_NOT_FORWARD'});
  assert.equal(entry.terminationOrigin,null);assert.ok(!JSON.stringify(entry).includes('DO_NOT_FORWARD'));
});
test('el contexto de setOptions se conserva cuando kill ocurre después de un await',async()=>{
  const h=observerHarness(),app=h.create({workers:[{config:{name:'application'}}]});await Promise.resolve();await Promise.resolve();
  await app.setOptions({deferredKill:true});
  assert.equal(h.events.find(e=>e.event==='termination_requested').terminationOrigin,'miniflare_set_options');h.restore();
});
test('timeout simulado registra origen k6_timeout sin esperar ni iniciar un proceso real',async()=>{
  const guard=ready(),child=new FakeChild();const callbacks=[];
  const running=runSupervisedK6({guard,spawn:()=>child,command:'synthetic',args:[],options:{},setTimer:callback=>{callbacks.push(callback);return callbacks.length;},clearTimer:()=>{}});
  callbacks[0]();const result=await running;
  assert.equal(result.errorCategory,'local_k6_process_timeout');
  const request=guard.events.find(e=>e.event==='termination_requested');
  assert.equal(request.terminationOrigin,'k6_timeout');assert.equal(request.role,'k6');assert.equal(child.kills,1);
});

async function integrated(){
  const h=observerHarness(),proxy=h.create(),app=h.create({workers:[{config:{name:'application'}}]});
  for(let i=0;i<8;i++)await Promise.resolve();
  const guard=new WorkerLifecycle(token);let delivered=0;
  const deliver=()=>{for(const event of h.events.slice(delivered))guard.message({type:'unimarket-lifecycle-v1',token,...event});delivered=h.events.length;};
  deliver();guard.logReady();
  await proxy.dispatchFetch('http://dummy/cdn-cgi/ProxyWorker/pause',h.control({cf:{hostMetadata:{type:'pause'}}}));deliver();
  return {h,proxy,app,guard,deliver,async update(){await app.setOptions({killExisting:true});deliver();},async play(){await proxy.dispatchFetch(input,h.control(init));deliver();}};
}
test('integración real del arnés con dobles: único reemplazo correlacionado, ready y ACK generación 1',async()=>{
  const s=await integrated();try{
    assert.equal(s.guard.workerOrdinal,2);await s.update();
    assert.equal(s.guard.failure,null);assert.equal(s.guard.generation,1);assert.equal(s.guard.workerOrdinal,3);
    assert.equal(s.guard.workerReady,true);assert.equal(s.guard.pendingUpdate.completed,true);assert.equal(s.guard.isReady(),false);
    const expected=s.guard.events.find(e=>e.event==='expected_runtime_exit');assert.equal(expected.ordinal,2);assert.equal(expected.generation,1);
    assert.equal(s.guard.runtimes.get(2).live,false);assert.equal(s.guard.runtimes.get(3).generation,1);
    await s.play();assert.equal(s.guard.isReady(),true);assert.equal(s.guard.pendingUpdate,null);s.guard.startLoad();
  }finally{s.h.restore();}
});
test('SIGKILL sin correlación de setOptions continúa bloqueado',async()=>{
  const s=await integrated();try{s.h.children[1].emit('exit',null,'SIGKILL');s.deliver();assert.equal(s.guard.failure,'local_worker_exited');assert.equal(s.guard.isReady(),false);}finally{s.h.restore();}
});
test('segundo reemplazo se detiene antes de aplicar otra actualización',async()=>{
  const s=await integrated();try{
    await s.update();await s.play();const children=s.h.children.length;
    assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
    assert.equal(s.guard.failure,'local_update_after_ack');assert.equal(s.h.children.length,children);assert.equal(s.guard.isReady(),false);
  }finally{s.h.restore();}
});
test('actualización durante k6 simulado se detiene aunque sea la primera',async()=>{
  const s=await integrated();try{await s.play();s.guard.startLoad();assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();assert.equal(s.guard.failure,'local_update_during_load');assert.equal(s.guard.isReady(),false);}finally{s.h.restore();}
});
test('setOptions rechazado no habilita reemplazo o play',async()=>{
  const s=await integrated();try{await assert.rejects(s.app.setOptions({failUpdate:true}),/DO_NOT_FORWARD/);s.deliver();assert.equal(s.guard.failure,'local_startup_update_failed');assert.equal(s.guard.isReady(),false);assert.ok(!JSON.stringify(s.guard.events).includes('DO_NOT_FORWARD'));}finally{s.h.restore();}
});
test('muerte del nuevo runtime o del proxy bloquea, sin aceptarla como el cierre anterior',async()=>{
  for(const index of [0,2]){const s=await integrated();try{await s.update();s.h.children[index].emit('exit',null,'SIGKILL');s.deliver();assert.equal(s.guard.failure,index===0?'local_proxy_exited':'local_worker_exited');assert.equal(s.guard.isReady(),false);}finally{s.h.restore();}}
});
test('plazo de preparación no se reinicia al comenzar el reemplazo',async()=>{
  const s=await integrated();try{
    const time=clock(),wait=s.guard.waitReady(time);
    await s.update();assert.equal(s.guard.failure,null);time.expire();
    await assert.rejects(wait,e=>e.category==='local_startup_replacement_timeout');assert.equal(s.guard.isReady(),false);
  }finally{s.h.restore();}
});
test('guardia exige ready del reemplazo y fin de actualización; ACK temprano no basta',()=>{
  for(const omitted of ['runtime_ready','update_completed']){
    const guard=preparing(),send=(event,id,generation,details={})=>guard.message({type:'unimarket-lifecycle-v1',token,event,id,role:id===1?'proxy':'worker',generation,...details});
    guard.logReady();send('proxy_paused',1,0);send('update_started',2,1);
    const details={signal:'SIGKILL',terminationOrigin:'miniflare_set_options'};
    send('termination_requested',2,1,details);send('termination_request_accepted',2,1,details);send('runtime_exited',2,1,{signal:'SIGKILL',exitCode:null});send('runtime_spawned',3,1);
    if(omitted!=='runtime_ready')send('runtime_ready',3,1);if(omitted!=='update_completed')send('update_completed',3,1);
    send('play_acknowledged',1,1);assert.equal(guard.failure,'local_play_before_worker_ready');assert.equal(guard.isReady(),false);
  }
});
test('instrumentación exacta del enqueue conserva generación antigua a través del mutex',async()=>{
  const s=await integrated();try{
    const source=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
    const instrumented=instrumentControlEnqueue(source),start=instrumented.indexOf('async sendMessageToProxyWorker(message, retries = 3) {',instrumented.indexOf('ProxyController = class extends Controller'));
    assert.throws(()=>instrumentControlEnqueue(instrumented),/source_mismatch/);
    const end=instrumented.indexOf('async sendMessageToInspectorProxyWorker',start);assert.ok(end>start);
    let release;const mutex=new Promise(resolve=>{release=resolve;});
    const context=vm.createContext();context[generationHook]=s.h.restore.tagControlMessage;
    const controller=new vm.Script('({'+instrumented.slice(start,end).trim()+'})').runInContext(context);
    Object.assign(controller,{runtimeMessageMutex:{runWith:callback=>mutex.then(callback)},ready:{promise:Promise.resolve({proxyWorker:s.proxy})},secret:'DO_NOT_FORWARD',emitErrorEvent(){throw new Error('unexpected_control_error');}});
    const queued=controller.sendMessageToProxyWorker({type:'play',proxyData:{}}); // Stamped 0 now, before mutex.
    await s.update();release();await queued;s.deliver();
    assert.equal(s.guard.failure,null);assert.equal(s.guard.isReady(),false);assert.ok(s.h.events.some(e=>e.event==='stale_play_ignored'&&e.generation===0));
    assert.ok(!s.h.events.some(e=>e.event==='play_acknowledged'&&e.generation===1));
    const tagged=s.h.restore.tagControlMessage({type:'play'});assert.equal(tagged[generationKey],1);
    assert.equal(s.h.restore.tagControlMessage({...tagged,[generationKey]:0})[generationKey],0); // retry never retags.
    assert.ok(!JSON.stringify(s.guard.events).includes('DO_NOT_FORWARD'));
  }finally{s.h.restore();}
});
test('nuevos campos de generación no permiten texto libre o valores no finitos',()=>{
  assert.equal(runtimeEvent('preparation','update_started',{generation:'DO_NOT_FORWARD'}).generation,null);
  assert.equal(runtimeEvent('preparation','update_started',{generation:Infinity}).generation,null);
  assert.throws(()=>instrumentControlEnqueue('unrecognized source'),/source_mismatch/);
});
test('revalidar readiness pre-ACK usa el plazo restante, no 35 segundos nuevos',async()=>{
  const guard=preparing();guard.logReady();let tick=0;const delays=[],callbacks=[];
  const clock={timeoutMs:35000,now:()=>tick,setTimer:(callback,delay)=>{delays.push(delay);callbacks.push(callback);return callbacks.length;},clearTimer:()=>{}};
  const initial=guard.waitReady(clock);tick=12000;
  message(guard,'play_requested');guard.message({type:'unimarket-lifecycle-v1',token,event:'update_started',role:'worker',id:2,generation:1});
  const waiting=guard.waitReady(clock);assert.deepEqual(delays,[35000,23000]);callbacks[1]();
  await assert.rejects(initial,e=>e.category==='local_startup_replacement_timeout');
  await assert.rejects(waiting,e=>e.category==='local_startup_replacement_timeout');assert.equal(guard.started,false);
});
test('fallo de actualización después del cierre conserva ordinal anterior y generación',async()=>{
  const s=await integrated();try{
    await assert.rejects(s.app.setOptions({killExisting:true,failAfterExit:true}),/DO_NOT_FORWARD/);s.deliver();
    assert.equal(s.guard.failure,'local_startup_update_failed');
    const event=s.guard.events.find(e=>e.event==='update_failed');assert.equal(event.ordinal,2);assert.equal(event.generation,1);assert.equal(s.guard.isReady(),false);
  }finally{s.h.restore();}
});
test('una solicitud de kill de otra generación no se considera reemplazo esperado',()=>{
  const guard=preparing();message(guard,'proxy_paused');guard.message({type:'unimarket-lifecycle-v1',token,event:'update_started',role:'worker',id:2,generation:1});
  guard.message({type:'unimarket-lifecycle-v1',token,event:'termination_requested',role:'worker',id:2,generation:0,signal:'SIGKILL',terminationOrigin:'miniflare_set_options'});
  assert.equal(guard.failure,'local_unexpected_termination_request');assert.equal(guard.isReady(),false);
});
test('un ACK que sigue válido no permite iniciar carga después de vencer el plazo total',async()=>{
  const guard=ready();let tick=0;
  const clock={timeoutMs:35000,now:()=>tick,setTimer:()=>1,clearTimer:()=>{}};
  await guard.waitReady(clock);tick=35001;
  await assert.rejects(guard.waitReady(clock),e=>e.category==='local_preparation_timeout');
  assert.equal(guard.isReady(),false);assert.equal(guard.started,false);
});
test('falta de selección de bundle detiene setOptions antes del método original',async()=>{
  const h=observerHarness();const app=h.create({workers:[{config:{name:'application'}}]});for(let i=0;i<8;i++)await Promise.resolve();
  try{const before=h.children.length;assert.throws(()=>app.rawSetOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);
    assert.equal(h.children.length,before);assert.ok(!h.events.some(e=>e.event==='termination_requested'));
  }finally{h.restore();}
});

test('play solicitado sin ACK permite un reemplazo inicial; exige ACK nuevo de la generación viva',async()=>{
  const s=await integrated();try{
    s.h.defer();const oldPlay=s.proxy.dispatchFetch(input,s.h.control(init));s.deliver();
    assert.equal(s.guard.playRequested,true);assert.equal(s.guard.acknowledgedOnce,false);assert.equal(s.guard.proxyPaused,false);
    await s.update();assert.equal(s.guard.failure,null);assert.equal(s.guard.pendingUpdate.completed,true);
    assert.equal(s.guard.workerOrdinal,3);assert.equal(s.guard.runtimes.get(3).live,true);assert.equal(s.guard.workerReady,true);
    assert.equal(s.guard.isReady(),false);
    s.h.resolve();await oldPlay;s.deliver();
    assert.equal(s.guard.failure,null);assert.equal(s.guard.acknowledgedOnce,false);assert.equal(s.guard.isReady(),false);
    assert.ok(s.guard.events.some(e=>e.event==='stale_play_ignored'&&e.generation===0));
    await s.play();assert.equal(s.guard.isReady(),true);assert.equal(s.guard.acknowledgedOnce,true);
    assert.equal(s.guard.events.filter(e=>e.event==='play_acknowledged').length,1);
    assert.equal(s.guard.events.find(e=>e.event==='play_acknowledged').generation,1);
    assert.equal(s.guard.started,false);
  }finally{s.h.restore();}
});

test('ACK inicial cierra reemplazos aun sin k6 y una pausa posterior no reabre la puerta',async()=>{
  for(const pause of [false,true]){
    const s=await integrated();try{
      await s.play();if(pause){await s.proxy.dispatchFetch('http://dummy/cdn-cgi/ProxyWorker/pause',s.h.control({cf:{hostMetadata:{type:'pause'}}}));s.deliver();}
      const children=s.h.children.length,kills=s.h.children[1].kills;
      assert.equal(s.guard.started,false);
      assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
      assert.equal(s.guard.failure,'local_update_after_ack');assert.equal(s.h.children.length,children);assert.equal(s.h.children[1].kills,kills);
      assert.ok(!s.h.events.some(e=>e.event==='termination_requested'));assert.equal(s.guard.updateCount,0);
    }finally{s.h.restore();}
  }
});

test('sin pausa ni play observado no se admite actualización inicial',()=>{
  const guard=preparing();guard.message({type:'unimarket-lifecycle-v1',token,event:'update_started',id:2,role:'worker',generation:1});
  assert.equal(guard.failure,'local_update_invalid');assert.equal(guard.updateCount,0);
});

test('ACK nuevo antes de completar reemplazo o ready continúa siendo inválido tras play solicitado',()=>{
  for(const omitted of ['runtime_ready','update_completed']){
    const guard=preparing(),send=(event,id,generation,extra={})=>guard.message({type:'unimarket-lifecycle-v1',token,event,id,role:id===1?'proxy':'worker',generation,...extra});
    guard.logReady();send('play_requested',1,0);send('update_started',2,1);
    const request={signal:'SIGKILL',terminationOrigin:'miniflare_set_options'};
    send('termination_requested',2,1,request);send('termination_request_accepted',2,1,request);send('runtime_exited',2,1,{exitCode:null,signal:'SIGKILL'});send('runtime_spawned',3,1);
    if(omitted!=='runtime_ready')send('runtime_ready',3,1);if(omitted!=='update_completed')send('update_completed',3,1);
    send('play_acknowledged',1,1);assert.equal(guard.failure,'local_play_before_worker_ready');assert.equal(guard.acknowledgedOnce,false);
  }
});

test('ACK antiguo tras ACK vigente no se ignora como inicialización',async()=>{
  const s=await integrated();try{
    await s.update();await s.play();
    await s.proxy.dispatchFetch(input,{cf:{hostMetadata:{type:'play',[generationKey]:0}}});s.deliver();
    assert.equal(s.guard.failure,'local_generation_mismatch');assert.equal(s.guard.isReady(),false);
  }finally{s.h.restore();}
});

test('respuesta antigua no 204 falla aunque exista reemplazo inicial pendiente de ACK',async()=>{
  const s=await integrated();try{
    s.h.defer();const old=s.proxy.dispatchFetch(input,s.h.control(init));s.deliver();await s.update();
    s.h.resolve(500);await old;s.deliver();assert.equal(s.guard.failure,'local_proxy_control_failed');
    assert.ok(!s.h.events.some(e=>e.event==='play_acknowledged'));
  }finally{s.h.restore();}
});

test('runtime nuevo muerto antes de responder play no puede producir ACK',async()=>{
  const s=await integrated();try{
    await s.update();s.h.defer();const play=s.proxy.dispatchFetch(input,s.h.control(init));s.deliver();
    s.h.children[2].emit('exit',null,'SIGKILL');s.deliver();s.h.resolve();await play;s.deliver();
    assert.equal(s.guard.failure,'local_worker_exited');assert.ok(!s.h.events.some(e=>e.event==='play_acknowledged'));
  }finally{s.h.restore();}
});

test('Wrangler fijado publica reloadComplete después de setOptions y ready, y play sigue a reloadComplete',async()=>{
  const source=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
  const start=source.indexOf('LocalRuntimeController = class extends RuntimeController');
  const region=source.slice(start,source.indexOf('//#endregion',start));
  const update=region.indexOf('await this.#mf.setOptions(miniflareOptions);'),ready=region.indexOf('const userWorkerUrl = await this.#mf.ready;'),reload=region.indexOf('this.emitReloadCompleteEvent({');
  assert.ok(update>0&&ready>update&&reload>ready);
  const proxyStart=source.indexOf('ProxyController = class extends Controller');
  const proxy=source.slice(proxyStart,source.indexOf('//#endregion',proxyStart));
  const handler=proxy.slice(proxy.indexOf('onReloadComplete(data) {'));
  assert.match(handler,/sendMessageToProxyWorker\(\{\s*type: "play"/);
});

test('aceptación directa exige ready, procesos vivos y ACK vigente, sin invocar setOptions',async()=>{
  const s=await integrated();try{
    assert.throws(()=>s.guard.startupAcceptance(),e=>e.category==='local_proxy_play_missing');
    await s.play();
    assert.deepEqual(s.guard.startupAcceptance(),{startupPath:'direct',generation:0,initialReplacements:0});
    assert.ok(!s.h.events.some(e=>e.event==='update_started'||e.event==='update_completed'));
    assert.equal(s.h.children.length,2);assert.equal(s.guard.runtimes.get(2).live,true);
    assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
    assert.throws(()=>s.guard.startupAcceptance(),e=>e.category==='local_update_after_ack');
    assert.equal(s.h.children.length,2);
  }finally{s.h.restore();}
});

test('aceptación alternativa exige reemplazo completo y ACK de generación 1, nunca un segundo reemplazo',async()=>{
  const s=await integrated();try{
    await s.update();assert.throws(()=>s.guard.startupAcceptance(),e=>e.category==='local_proxy_play_missing');
    await s.play();assert.deepEqual(s.guard.startupAcceptance(),{startupPath:'bounded-initial-updates',generation:1,initialReplacements:1});
    assert.equal(s.guard.runtimes.get(2).live,false);assert.equal(s.guard.runtimes.get(3).live,true);
    assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
    assert.throws(()=>s.guard.startupAcceptance(),e=>e.category==='local_update_after_ack');
    assert.equal(s.h.children.length,3);
  }finally{s.h.restore();}
});

test('varios bundle_callback pre-ACK se aplican secuencialmente y solo la última generación confirma play',async()=>{
  const s=await integrated();try{
    s.h.defer();const old=s.proxy.dispatchFetch(input,s.h.control(init));s.deliver();
    for(let i=1;i<=3;i++){await s.update();assert.equal(s.guard.failure,null);assert.equal(s.guard.generation,i);assert.equal(s.guard.pendingUpdate.completed,true);assert.equal(s.guard.runtimes.get(i+2).live,true);assert.equal(s.guard.isReady(),false);}
    s.h.resolve();await old;s.deliver();assert.equal(s.guard.failure,null);assert.equal(s.guard.isReady(),false);
    await s.play();assert.deepEqual(s.guard.startupAcceptance(),{startupPath:'bounded-initial-updates',generation:3,initialReplacements:3});
    assert.equal(s.guard.events.filter(e=>e.event==='play_acknowledged').length,1);
    assert.equal(s.guard.events.find(e=>e.event==='play_acknowledged').generation,3);
    const before=s.h.children.length;assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
    assert.equal(s.guard.failure,'local_update_after_ack');assert.equal(s.h.children.length,before);
  }finally{s.h.restore();}
});

test('límite explícito de ocho actualizaciones rechaza la novena antes de kill o spawn',async()=>{
  const s=await integrated();try{
    assert.equal(maxInitialUpdates,8);
    for(let i=0;i<maxInitialUpdates;i++)await s.update();
    const count=s.h.children.length,kills=s.h.events.filter(e=>e.event==='termination_requested').length;
    assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);s.deliver();
    assert.equal(s.guard.failure,'local_startup_update_limit');assert.equal(s.guard.updateCount,8);
    assert.equal(s.h.children.length,count);assert.equal(s.h.events.filter(e=>e.event==='termination_requested').length,kills);
    assert.equal(s.guard.started,false);
  }finally{s.h.restore();}
});

test('ACK de la misma generación se invalida si llega otro bundle antes de setOptions',async()=>{
  const s=await integrated();try{
    s.h.defer();const old=s.proxy.dispatchFetch(input,s.h.control(init));s.deliver();
    s.h.bundle('set_options');s.deliver();s.h.resolve();await old;s.deliver();
    assert.ok(s.guard.events.some(e=>e.event==='stale_play_ignored'&&e.generation===0));
    assert.equal(s.guard.acknowledgedOnce,false);assert.equal(s.guard.failure,null);
    await s.update();await s.play();assert.equal(s.guard.isReady(),true);assert.equal(s.guard.generation,1);
  }finally{s.h.restore();}
});

test('productores inesperados detienen antes de crear o actualizar el runtime',async()=>{
  for(const producer of ['custom_build','asset_refresh','unknown']){
    const h=observerHarness();try{h.bundle('construct',producer);assert.throws(()=>h.create({workers:[{config:{name:'application'}}]}),/LOCAL_STARTUP_SOURCE_BLOCKED/);assert.equal(h.children.length,0);}finally{h.restore();}
    const s=await integrated();try{
      const count=s.h.children.length;s.h.bundle('set_options',producer);s.deliver();
      assert.equal(s.guard.failure,'local_unexpected_bundle_producer');assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);
      assert.equal(s.h.children.length,count);assert.ok(!s.h.events.some(e=>e.event==='termination_requested'));
    }finally{s.h.restore();}
  }
});

test('actualizaciones concurrentes no entran al setOptions original por segunda vez',async()=>{
  const s=await integrated();try{
    const first=s.app.setOptions({killExisting:true});
    assert.throws(()=>s.app.setOptions({killExisting:true}),/LOCAL_STARTUP_UPDATE_BLOCKED/);
    await first;s.deliver();assert.equal(s.guard.failure,'local_update_invalid');
    assert.equal(s.h.children.length,3);assert.equal(s.h.events.filter(e=>e.event==='termination_request_accepted').length,1);
  }finally{s.h.restore();}
});

test('muerte de runtime durante segunda actualización y plazo global conservan bloqueo',async()=>{
  const s=await integrated();try{
    let tick=0;const callbacks=[],delays=[];const timer={timeoutMs:35000,now:()=>tick,setTimer:(cb,ms)=>{callbacks.push(cb);delays.push(ms);return callbacks.length;},clearTimer:()=>{}};
    const initial=s.guard.waitReady(timer);await s.update();tick=15000;await s.update();
    const wait=s.guard.waitReady(timer);assert.deepEqual(delays,[35000,20000]);callbacks[1]();
    await assert.rejects(initial,e=>e.category==='local_startup_replacement_timeout');await assert.rejects(wait,e=>e.category==='local_startup_replacement_timeout');
    assert.equal(s.guard.started,false);
  }finally{s.h.restore();}
  const s2=await integrated();try{
    await s2.update();await s2.update();s2.h.children.at(-1).emit('exit',7);s2.deliver();
    assert.equal(s2.guard.failure,'local_worker_exited');assert.equal(s2.guard.isReady(),false);
  }finally{s2.h.restore();}
});
