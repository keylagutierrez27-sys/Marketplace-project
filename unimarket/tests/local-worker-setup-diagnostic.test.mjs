// Actual profile and marker code, executed in VM with no network modules.
// This is NOT a k6/runtime test and never starts a Worker or an HTTP listener.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { transformSync } from 'esbuild';
import { localWorkerBase,localProductId,syntheticCatalogPayload } from './load/worker-local-policy.mjs';
import { localK6SetupDiagnostic,localK6IterationDiagnostic,localK6AbortCategory } from '../scripts/local-k6-summary.mjs';

const source=await readFile(new URL('./load/worker-local.k6.js',import.meta.url),'utf8');
const historicalUrl=new URL('../docs/testing/evidencias/sprint2-k6-local.json',import.meta.url);
const historicalBytes=await readFile(historicalUrl);
const marker={scope:'synthetic-worker-local',provider:'in-memory',rlsVerified:false,syntheticProducts:1};
const product={id:localProductId,title:'Producto sintético de medición local',description:'Memoria',category:'Prueba',
  price_amount:'1.23',condition_description:'Sintético',created_at:'2026-12-02T12:00:00Z'};
class Stopped extends Error {}
function harness({status=200,errorCode=0,payload=marker,jsonThrows=false,env={},getThrows=false,abortThrows=true,readResponses=[]}={}){
  const calls=[],aborts=[],gauges={},checks=[],sleeps=[];
  class Gauge{constructor(name){this.name=name;}add(value){gauges[this.name]={value};}}
  const http={get(url,options){
    calls.push({url,options});
    if(getThrows)throw new Stopped('synthetic_transport_exception');
    if(calls.length===1)return {status,error_code:errorCode,error:'DO_NOT_FORWARD http://private.invalid',json(){if(jsonThrows)throw new Error('DO_NOT_FORWARD');return payload;}};
    const read=readResponses[calls.length-2]??{};
    if(read.throwTransport)throw new Error('DO_NOT_FORWARD http://private.invalid');
    return {status:read.status??200,error_code:read.errorCode??0,error:'DO_NOT_FORWARD http://private.invalid',headers:read.headers??{'Cache-Control':'no-store'},
      json(){if(read.jsonThrows)throw new Error('DO_NOT_FORWARD');return read.payload??{items:[product]};}};
  }};
  const context=vm.createContext({http,Gauge,check:value=>{checks.push(value);return value;},sleep:seconds=>sleeps.push(seconds),localWorkerBase,localProductId,syntheticCatalogPayload,
    __ENV:{UNIMARKET_K6_LOCAL_BASE:'http://127.0.0.1:8787/api/v1',K6_NO_USAGE_REPORT:'true',K6_LOG_OUTPUT:'none',...env},
    exec:{test:{abort(message){aborts.push(message);if(abortThrows)throw new Stopped(message);}},vu:{idInTest:1},instance:{vusActive:1},scenario:{startTime:Date.now()}}});
  // No imports survive; no fetch/process/require/http client is exposed to VM.
  const code=source.replace(/^import .*;\r?$/gm,'').replace('export default function (setupData)','function iteration(setupData)')
    .replace(/export (const|function) /g,'$1 ')+'\n globalThis.entry={setup,iteration,handleSummary};';
  assert.doesNotMatch(code,/\bimport\s/);
  const load=()=>new vm.Script(code).runInContext(context,{timeout:1000});
  return {calls,aborts,load,context,gauges,checks,sleeps,
    summary(){return JSON.parse(context.entry.handleSummary({metrics:Object.fromEntries(Object.entries(gauges).map(([key,values])=>[key,{values}]))}).stdout);},
    // Simulated lifecycle only. An aborted setup never reaches iteration.
    lifecycle(){const data=context.entry.setup();context.entry.iteration(data);}};
}

test('configuración inválida aborta antes de cualquier petición, incluso del marcador',()=>{
  for(const env of [{UNIMARKET_K6_LOCAL_BASE:'https://remote.invalid/api/v1'},
    {K6_NO_USAGE_REPORT:''},{K6_LOG_OUTPUT:'stderr'},{HTTP_PROXY:'DO_NOT_FORWARD'}]){
    const h=harness({env});assert.throws(h.load,/LOCAL_K6_BLOCKED/);assert.equal(h.calls.length,0);
  }
});

for(const [category,parameters,expected] of [
  ['transport_status_zero',{status:0,errorCode:1050},'marker_transport_error'],
  ['status_500',{status:500,errorCode:1500},'marker_http_status'],['status_503',{status:503},'marker_http_status'],
  ['json_invalid',{jsonThrows:true},'marker_invalid_json'],['body_null',{payload:null},'marker_contract_mismatch'],
  ['scope_mismatch',{payload:{...marker,scope:'different'}},'marker_contract_mismatch'],
  ['provider_mismatch',{payload:{...marker,provider:'different'}},'marker_contract_mismatch'],
  ['rls_flag_mismatch',{payload:{...marker,rlsVerified:true}},'marker_contract_mismatch'],
  ['product_count_mismatch',{payload:{...marker,syntheticProducts:0}},'marker_contract_mismatch'],
])test(`setup ${category}: categoría específica, un marcador y cero GET de catálogo`,()=>{
  const h=harness(parameters);h.load();assert.throws(h.lifecycle,Stopped);
  assert.deepEqual(h.aborts,['LOCAL_K6_STOP: '+expected]);
  const summary=JSON.parse(h.context.entry.handleSummary({metrics:Object.fromEntries(Object.entries(h.gauges).map(([key,values])=>[key,{values}]))}).stdout);
  assert.equal(localK6SetupDiagnostic(summary).category,expected);
  assert.equal(localK6SetupDiagnostic(summary).httpStatus,parameters.status??200);
  assert.equal(localK6SetupDiagnostic(summary).transportCode,parameters.errorCode??0);
  assert.ok(!JSON.stringify(summary).includes('DO_NOT_FORWARD'));
  assert.equal(h.calls.length,1);assert.equal(h.calls[0].url,'http://127.0.0.1:8787/__local-measurement');
  assert.equal(h.calls[0].options.timeout,'2s');assert.equal(h.calls[0].options.redirects,0);
  assert.equal(h.calls.filter(c=>new URL(c.url).pathname.startsWith('/api/v1/')).length,0);
});

test('excepción del transporte simulado tampoco alcanza iteraciones ni reintentos',()=>{
  const h=harness({getThrows:true});h.load();assert.throws(h.lifecycle,/marker_transport_error/);
  assert.equal(h.calls.length,1);assert.equal(h.aborts.length,1);
});

test('marcador válido permite la siguiente lectura: no hay fallo determinista en la URL o los campos esperados',()=>{
  const h=harness();h.load();h.lifecycle();
  assert.equal(h.aborts.length,0);assert.equal(h.calls.length,2);
  assert.equal(h.calls[0].url,'http://127.0.0.1:8787/__local-measurement');
  assert.equal(h.calls[1].url,'http://127.0.0.1:8787/api/v1/products');
});

test('iteración sin comprobante válido se detiene antes de cualquier GET incluso si abort retorna',()=>{
  const h=harness({abortThrows:false});h.load();
  for(const data of [undefined,null,{},false,{localFixtureValidated:false},{localFixtureValidated:'true'}])h.context.entry.iteration(data);
  assert.equal(h.calls.length,0);assert.equal(h.aborts.length,6);
  const failed=harness({status:500,abortThrows:false});failed.load();failed.lifecycle();
  assert.equal(failed.calls.length,1);assert.deepEqual(failed.aborts,['LOCAL_K6_STOP: marker_http_status','LOCAL_K6_STOP: setup_validation_required']);
});

test('diagnóstico solo enumera categoría fija y códigos numéricos válidos',()=>{
  for(const value of ['toString',6,0,NaN,'DO_NOT_FORWARD'])assert.equal(localK6SetupDiagnostic({scope:'local-worker-synthetic-only',metrics:{local_setup_category:{value}}}),null);
  const result=localK6SetupDiagnostic({scope:'local-worker-synthetic-only',secret:'DO_NOT_FORWARD',metrics:{
    local_setup_category:{value:1},local_setup_http_status:{value:'DO_NOT_FORWARD'},local_setup_transport_code:{value:Infinity}}});
  assert.deepEqual(result,{stage:'setup',category:'marker_transport_error',httpStatus:null,transportCode:null});
});

for(const [category,badRead] of [
  ['read_transport_error',{status:0,errorCode:1050}],
  ['read_transport_error',{throwTransport:true}],
  ['read_http_status',{status:500,errorCode:1500}],
  ['read_invalid_json',{jsonThrows:true}],
  ['read_cache_policy_mismatch',{headers:{'Cache-Control':'public, max-age=60'}}],
  ['read_payload_mismatch',{payload:{items:[{...product,title:'DO_NOT_FORWARD'}]}}],
])test(`una lectura válida seguida de ${category} reproduce la rama de check fallido sin red`,()=>{
  const h=harness({readResponses:[{},badRead]});h.load();
  const setup=h.context.entry.setup();h.context.entry.iteration(setup);
  assert.throws(()=>h.context.entry.iteration(setup),new RegExp(category));
  assert.equal(h.calls.length,3);assert.deepEqual(h.checks,[true,false]);
  assert.deepEqual(h.sleeps,[.5]);assert.deepEqual(h.aborts,['LOCAL_K6_STOP: '+category]);
  assert.ok(h.calls.slice(1).every(call=>new URL(call.url).pathname==='/api/v1/products'));
  const summary=h.summary(),diagnostic=localK6IterationDiagnostic(summary);
  assert.equal(diagnostic.category,category);assert.equal(diagnostic.stage,'iteration');
  assert.equal(diagnostic.httpStatus,badRead.throwTransport?0:badRead.status??200);
  assert.equal(diagnostic.transportCode,badRead.errorCode??0);
  assert.equal(localK6SetupDiagnostic(summary).category,'marker_validated');
  assert.equal(localK6AbortCategory(summary,108,true),category);
  assert.ok(!JSON.stringify({summary,diagnostic}).includes('DO_NOT_FORWARD'));
  assert.ok(!JSON.stringify({summary,diagnostic}).includes('http://'));
});

test('rechazo de lectura retorna sin dormir o reintentar aunque abort no lance excepción',()=>{
  const h=harness({abortThrows:false,readResponses:[{status:0,errorCode:1050}]});h.load();h.lifecycle();
  assert.equal(h.calls.length,2);assert.deepEqual(h.checks,[false]);assert.deepEqual(h.sleeps,[]);
  assert.deepEqual(h.aborts,['LOCAL_K6_STOP: read_transport_error']);
});

for(const [category,configure,data] of [
  ['setup_validation_required',()=>{},undefined],
  ['vu_identity_invalid',h=>{h.context.exec.vu.idInTest=2;},{localFixtureValidated:true}],
  ['active_vu_limit',h=>{h.context.exec.instance.vusActive=2;},{localFixtureValidated:true}],
  ['execution_window_exceeded',h=>{h.context.exec.scenario.startTime=Date.now()-12000;},{localFixtureValidated:true}],
])test(`guarda ${category}: aborto anterior al GET sin check de respuesta fallido`,()=>{
  const h=harness();h.load();configure(h);assert.throws(()=>h.context.entry.iteration(data),new RegExp(category));
  assert.equal(h.calls.length,0);assert.equal(h.checks.length,0);
  assert.equal(localK6IterationDiagnostic(h.summary()).category,category);
  assert.equal(localK6AbortCategory(h.summary(),108,false),category);
});

test('filtro de lectura rechaza categorías arbitrarias y códigos no numéricos',()=>{
  for(const value of [0,11,'toString','DO_NOT_FORWARD',Infinity])assert.equal(localK6IterationDiagnostic({scope:'local-worker-synthetic-only',metrics:{local_iteration_category:{value}}}),null);
  const result=localK6IterationDiagnostic({scope:'local-worker-synthetic-only',url:'DO_NOT_FORWARD',metrics:{
    local_iteration_category:{value:5},local_iteration_http_status:{value:'DO_NOT_FORWARD'},local_iteration_transport_code:{value:99999}}});
  assert.deepEqual(result,{stage:'iteration',category:'read_transport_error',httpStatus:null,transportCode:null});
  assert.equal(localK6IterationDiagnostic({scope:'remote',metrics:{local_iteration_category:{value:5}}}),null);
});

test('un aborto sin diagnóstico posterior no se etiqueta como marcador validado ni inventa causa',()=>{
  const h=harness();h.load();h.context.entry.setup();
  assert.equal(localK6AbortCategory(h.summary(),108,false),'local_k6_post_setup_aborted');
  assert.equal(localK6AbortCategory(undefined,108,false),'local_k6_setup_aborted');
  assert.equal(localK6AbortCategory(undefined,108,true),'local_k6_run_failed');
  assert.equal(localK6AbortCategory(h.summary(),1,false),'local_k6_run_failed');
});

test('intento 02 histórico: salida 108 tras check fallido; sin reconstruir status desconocido',async()=>{
  const url=new URL('../docs/testing/evidencias/sprint2-k6-local-intento-02.json',import.meta.url);
  const before=await readFile(url),history=JSON.parse(before);
  assert.equal(history.k6ExitCode,108);assert.equal(history.setupDiagnostic.category,'marker_validated');
  assert.equal(history.measuredMetrics.requests,2);assert.equal(history.measuredMetrics.checkPassRate,.5);
  assert.equal(history.measuredFailureStatus,null);assert.equal(history.measuredFailureTransportCode,null);
  assert.deepEqual(await readFile(url),before);
});

test('fixture real construye el marcador esperado usando únicamente el proveedor en memoria',async()=>{
  const providerSource=await readFile(new URL('../deploy/cloudflare/local-supabase-double.mjs',import.meta.url),'utf8');
  const providerContext=vm.createContext({Request,Response,URL});
  new vm.Script(providerSource.replace('export default','globalThis.provider =')).runInContext(providerContext);
  const fixtureSource=await readFile(new URL('../deploy/cloudflare/worker-local-measurement.ts',import.meta.url),'utf8');
  const javascript=transformSync(fixtureSource,{loader:'ts',format:'esm',target:'es2023'}).code;
  const fixtureContext=vm.createContext({Request,Response,URL,provider:providerContext.provider,
    createWorkerHandler:()=>({fetch(){throw new Error('business_handler_unexpected');}}),withWebOriginCors:value=>value});
  const fixtureCode=javascript.replace(/^import .*;\r?$/gm,'').replace(/export \{[\s\S]*?\};?\s*$/,'')+'\nglobalThis.fixture=stdin_default;';
  assert.doesNotMatch(fixtureCode,/\bimport\s/);
  new vm.Script(fixtureCode).runInContext(fixtureContext);
  const response=await fixtureContext.fixture.fetch(new Request('http://127.0.0.1:8787/__local-measurement'),{UNIMARKET_LOCAL_MEASUREMENT:'synthetic-only'},{});
  assert.equal(response.status,200);assert.deepEqual(await response.json(),marker);
  const counts=await (await providerContext.provider.fetch(new Request('https://test-control.example.org/counts'))).json();
  assert.equal(counts.products,1);assert.equal(counts.requests,0);assert.equal(counts.productWrites,1);
  // Request objects are handled directly by the in-memory object; no global fetch.
  assert.equal(vm.runInContext('typeof fetch',fixtureContext),'undefined');
  assert.equal(vm.runInContext('typeof fetch',providerContext),'undefined');
});

test('salida histórica 108 e indicadores no medidos se conservan byte por byte',async()=>{
  const historical=JSON.parse(historicalBytes);
  assert.equal(historical.k6ExitCode,108);assert.equal(historical.httpRequestsTotal,1);
  assert.equal(historical.httpRequestsMeasured,0);assert.equal(historical.timedWindowStarted,false);
  assert.equal(historical.requestStatus,null);assert.equal(historical.transportErrorCode,null);
  assert.deepEqual(await readFile(historicalUrl),historicalBytes);
});
