import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { localWorkerBase,localProductId,syntheticCatalogPayload } from './load/worker-local-policy.mjs';
import { locateK6 } from '../scripts/check-k6-worker-local.mjs';
import { presentationPlan } from '../scripts/present-sprint2.mjs';
import { localK6Metrics,localK6BudgetConfirmed } from '../scripts/local-k6-summary.mjs';
test('solo loopback literal, puerto válido y raíz API fija',()=>{
  assert.equal(localWorkerBase('http://127.0.0.1:8787/api/v1'),'http://127.0.0.1:8787/api/v1');
  for(const value of [undefined,'https://example.org/api/v1','http://localhost:8787/api/v1','http://127.0.0.1.evil:8787/api/v1',
    'http://user:private@127.0.0.1:8787/api/v1','http://127.0.0.1:80/api/v1','http://127.0.0.1:65536/api/v1',
    'http://127.0.0.1:8787/api/v1?target=remote','http://127.0.0.1:8787/api/v1#private','http://127.0.0.1:8787/api/v1/']){
    assert.throws(()=>localWorkerBase(value),e=>e.message==='LOCAL_K6_BLOCKED: loopback_target_required');
  }
});
test('DTO sintético de siete campos; filas privadas/otro dataset rechazados',()=>{
  const row={id:localProductId,title:'Producto sintético de medición local',description:'Local',category:'Prueba',price_amount:'1.23',condition_description:'Sintético',created_at:'2026-12-02T12:00:00Z'};
  assert.equal(syntheticCatalogPayload(row,true),true);assert.equal(syntheticCatalogPayload({items:[row]},false),true);
  for(const bad of [{...row,owner_id:'private'},{...row,title:'Otro dataset'},{...row,price_amount:1.23},null])assert.equal(syntheticCatalogPayload(bad,true),false);
  assert.equal(syntheticCatalogPayload({items:[]},false),false);
});
test('detección de binario no descarga ni ejecuta; ausencia y archivo local',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'unimarket-k6-detection-'));
  try{
    assert.equal(await locateK6({PATH:directory},{knownLocations:false,projectPin:false}),null);
    const file=path.join(directory,process.platform==='win32'?'k6.exe':'k6');await writeFile(file,'NOT_AN_EXECUTABLE_SYNTHETIC_ONLY');
    assert.equal(await locateK6({PATH:directory},{knownLocations:false,projectPin:false}),file);
  }finally{assert.equal(path.dirname(path.resolve(directory)),path.resolve(tmpdir()));await rm(directory,{recursive:true,force:true});}
});
test('perfil separado de Supabase, solo GET y sin identidades o archivos privados',async()=>{
  const source=await readFile(new URL('./load/worker-local.k6.js',import.meta.url),'utf8');
  assert.match(source,/vus:1,duration:'10s'/);assert.match(source,/sent>=19/);assert.match(source,/maxTotalRequests:20/);assert.match(source,/sleep\(\.5\)/);
  assert.match(source,/exec\.instance\.vusActive>1/);assert.match(source,/__local-measurement/);
  assert.doesNotMatch(source,/http\.(?:post|patch|del|put|batch)|Authorization|JWT|https:\/\/|\bopen\(/);
  assert.match(source,/external_output_or_proxy/);
  const builder=await readFile(new URL('../scripts/build-worker.mjs',import.meta.url),'utf8');assert.match(builder,/worker-local-measurement/);
});
test('demo visible fija offline y elimina secretos heredados',()=>{
  const plan=presentationPlan({PATH:'synthetic',PLAYWRIGHT_CHANNEL:'msedge',UNIMARKET_TEST_MODE:'remote',
    SUPABASE_ACCESS_TOKEN:'DO_NOT_FORWARD',CLOUDFLARE_API_TOKEN:'DO_NOT_FORWARD',NODE_OPTIONS:'DO_NOT_FORWARD',VITE_SUPABASE_PUBLISHABLE_KEY:'DO_NOT_FORWARD'});
  assert.ok(plan.args.includes('--headed')&&plan.args.includes('--debug'));
  assert.ok(plan.args.includes('tests/e2e/offline/first-delivery-ui.spec.ts'));
  assert.equal(plan.env.UNIMARKET_TEST_MODE,'offline');assert.equal(plan.env.UNIMARKET_ENV_SOURCE,'process');
  assert.ok(!JSON.stringify(plan).includes('DO_NOT_FORWARD'));
});
test('resumen rechaza campos ajenos y números no finitos sin revelar su contenido',()=>{
  assert.equal(localK6Metrics({scope:'remote'}),null);
  const metrics=localK6Metrics({scope:'local-worker-synthetic-only',secret:'DO_NOT_FORWARD',metrics:{
    http_reqs:{count:20,rate:Infinity,private:'DO_NOT_FORWARD'},unknown:{count:1},vus_max:{max:1}}});
  assert.deepEqual(metrics,{http_reqs:{count:20},vus_max:{max:1}});
  assert.ok(!JSON.stringify(metrics).includes('DO_NOT_FORWARD'));
});
test('presupuesto global incluye setup y exige un solo VU, checks y cero fallos',()=>{
  const good={http_reqs:{count:20},'http_reqs{scope:local-worker}':{count:19},vus_max:{max:1},
    'checks{scope:local-worker}':{rate:1},'http_req_failed{scope:local-worker}':{rate:0}};
  assert.equal(localK6BudgetConfirmed(good),true);
  for(const bad of [null,{...good,http_reqs:{count:21}},{...good,vus_max:{max:2}},
    {...good,'http_reqs{scope:local-worker}':{count:20}}, {...good,'checks{scope:local-worker}':{rate:.9}},
    {...good,http_reqs:{count:1},'http_reqs{scope:local-worker}':{count:0}}])assert.equal(localK6BudgetConfirmed(bad),false);
});
