import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {monitorFrozenInputs,instrumentFrozenWorker} from '../scripts/frozen-worker-inputs.mjs';
import {instrumentBundleEvents} from '../scripts/wrangler-bundle-observer.mjs';
import {instrumentControlEnqueue} from '../scripts/wrangler-control-generation.mjs';
import {localBrowserChannel} from '../scripts/local-browser.mjs';

const cli=await readFile(new URL('../node_modules/wrangler/wrangler-dist/cli.js',import.meta.url),'utf8');
test('setupDevEnv fijado recibe watch=false y las instrumentaciones siguen componiendo',async()=>{
  const patched=instrumentFrozenWorker(cli);assert.throws(()=>instrumentFrozenWorker(patched),/source_mismatch/);assert.throws(()=>instrumentFrozenWorker('unknown'),/source_mismatch/);
  assert.ok(instrumentControlEnqueue(instrumentBundleEvents(patched)).includes('unimarket frozen input'));
  const start=patched.indexOf('async function setupDevEnv(devEnv, configPath, auth, args) {');
  const end=patched.indexOf('\n\t\tbindings:',start);assert.ok(end>start);
  // Evaluate exactly the dev input object, not the rest of CLI startup.
  const dev=patched.indexOf('\n\t\tdev: {',end),tail=patched.indexOf('\n\t\t\tremote:',dev);
  const value=new vm.Script('({'+patched.slice(dev+3,tail)+ '}})').runInNewContext({auth:'synthetic'});
  assert.equal(value.dev.watch,false);assert.equal(value.dev.auth,'synthetic');
});

for(const watch of [false,true])test(`runBuild real noBundle con watch=${watch}: origen del callback observable sin red`,async()=>{
  const start=cli.indexOf('function runBuild({ entry, destination,');const end=cli.indexOf('\nvar init_use_esbuild',start);assert.ok(start>0&&end>start);
  let bundle,callbacks=0,watchers=0,changed;
  const context=vm.createContext({noopModuleCollector:{},dedupeModulesByName:v=>v,
    node_path:{default:{dirname:()=>'/synthetic',resolve:v=>v}},node_fs:{realpathSync:v=>v,readFileSync:()=> 'synthetic'},
    watch$1(){watchers++;return {on(event,callback){assert.equal(event,'change');changed=callback;return this;},async close(){}};},
    guessWorkerFormat:async()=>({exports:['default']}),shouldApplyMiddlewareLoaderFacade:()=>false,
    node_assert:{default:assert},getBundleType:()=> 'esm',logger$4:{once:{warn(){throw new Error('unexpected_warning');}}},
  });
  const build=new vm.Script('('+cli.slice(start,end).trim()+')').runInContext(context);
  const cleanup=build({entry:{file:'/synthetic/worker.mjs',moduleRoot:'/synthetic',format:'modules',exports:['default']},destination:'/synthetic/out',noBundle:true,processEntrypoint:false,watch,additionalModules:[],findAdditionalModules:false},cb=>{bundle=cb(bundle);callbacks++;},error=>{throw error;});
  for(let i=0;i<12;i++)await Promise.resolve();assert.equal(callbacks,1);assert.equal(watchers,watch?1:0);
  if(watch)changed();await cleanup();assert.equal(callbacks,watch?2:1);
});

test('inputs congelados estables no bloquean; cambio real se detecta sin exponer contenido',async()=>{
  const codes=[];let timer,cleared=false,changed=false;
  const monitor=await monitorFrozenInputs('/synthetic',code=>codes.push(code),{read:async()=>changed?'DO_NOT_PRINT':'synthetic',setTimer:cb=>{timer=cb;return 1;},clearTimer:()=>{cleared=true;}});
  await monitor.check();assert.deepEqual(codes,[]);
  changed=true;await monitor.check();await monitor.check();monitor.stop();timer();assert.equal(cleared,true);
  assert.deepEqual(codes,['local_frozen_input_changed']);assert.ok(!JSON.stringify(codes).includes('DO_NOT_PRINT'));
});

test('checkpoint espera una lectura periódica en curso antes de permitir la carga',async()=>{
  let release,delay=false;const codes=[];
  const monitor=await monitorFrozenInputs('/synthetic',code=>codes.push(code),{read:async()=>{if(delay)await new Promise(resolve=>{release??= [];release.push(resolve);});return delay?'changed':'initial';},setTimer:()=>1,clearTimer:()=>{}});
  delay=true;const first=monitor.check(),second=monitor.check();assert.equal(first,second);
  for(const resolve of release)resolve();await second;monitor.stop();assert.deepEqual(codes,['local_frozen_input_changed']);
});

test('input ilegible detiene de forma sanitizada; sin fallback',async()=>{
  let unreadable=false;const codes=[];
  const monitor=await monitorFrozenInputs('/synthetic',code=>codes.push(code),{read:async()=>{if(unreadable)throw new Error('DO_NOT_PRINT');return 'synthetic';},setTimer:()=>1,clearTimer:()=>{}});
  unreadable=true;await monitor.check();monitor.stop();assert.deepEqual(codes,['local_frozen_input_unreadable']);
});

test('Edge local existente se selecciona solo en Windows offline, sin cambiar CI/remoto',()=>{
  const offline={UNIMARKET_TEST_MODE:'offline'};
  assert.equal(localBrowserChannel(offline,'win32',()=>true),'msedge');
  assert.equal(localBrowserChannel(offline,'win32',()=>false),undefined);
  assert.equal(localBrowserChannel({...offline,CI:'true'},'win32',()=>true),undefined);
  assert.equal(localBrowserChannel(offline,'linux',()=>true),undefined);
  assert.equal(localBrowserChannel({UNIMARKET_TEST_MODE:'remote'},'win32',()=>true),undefined);
  assert.equal(localBrowserChannel({...offline,PLAYWRIGHT_CHANNEL:'chrome'},'win32',()=>true),'chrome');
});

test('guarda post-ACK y perfil se mantienen; monitor se retira antes de limpiar temporales',async()=>{
  const source=await readFile(new URL('../scripts/check-wrangler-local.mjs',import.meta.url),'utf8');
  assert.ok(source.indexOf('inputMonitor=await monitorFrozenInputs')<source.indexOf('child=spawn('));
  assert.ok(source.indexOf('await inputMonitor.check()')<source.indexOf('const run=await runSupervisedK6'));
  assert.ok(source.indexOf('inputMonitor?.stop()')<source.indexOf('await rm(directory'));
});
