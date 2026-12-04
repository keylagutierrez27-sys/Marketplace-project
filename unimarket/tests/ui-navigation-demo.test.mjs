import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoute,routePath,destination,isPrivate} from '../test-results/web/app/navigation.js';
import {createSyntheticRuntime,demoActors,demoProductId} from '../test-results/web/infrastructure/synthetic-runtime.js';
let originalFetch;
before(()=>{originalFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('NETWORK_FORBIDDEN_UI_DEMO');};});
after(()=>{globalThis.fetch=originalFetch;});
const id=demoProductId;
for(const route of [{page:'catalog'},{page:'publish'},{page:'product',id,request:true},{page:'requests',direction:'received'},{page:'request',id}])test(`safe round trip and return: ${route.page}`,()=>{
 const parsed=parseRoute('#'+routePath(route));assert.equal(routePath(parsed),routePath(route));
 const access=parseRoute('#'+routePath({page:'access',returnTo:route}));assert.equal(access.page,'access');assert.equal(routePath(access.returnTo),routePath(route));
});
for(const value of ['https://evil.invalid','//evil.invalid/path','javascript:alert(1)','/acceso?volver=/publicar','/productos/not-an-id','/publicar?token=private','/solicitudes?direccion=all','/solicitudes?direccion=sent&direccion=received','/productos/'+id+'?next=https://evil.invalid','/\\evil.invalid','/catalogo#secret'])test(`reject unsafe destination ${value.split('?')[0]}`,()=>{assert.equal(destination(value),null);const r=parseRoute('#/acceso?volver='+encodeURIComponent(value));assert.deepEqual(r,{page:'access',returnTo:{page:'catalog'}});});
test('private classification and skip anchor do not manufacture a private route',()=>{assert.equal(isPrivate({page:'catalog'}),false);assert.equal(isPrivate({page:'product',id}),false);for(const page of ['publish','requests','request'])assert.equal(isPrivate({page,id}),true);assert.deepEqual(parseRoute('#main'),{page:'catalog'});});
test('anonymous demo catalogue has exactly seven fields and cannot call private APIs',async()=>{
 const r=createSyntheticRuntime(),rows=(await r.api.products()).items;assert.equal(rows.length,6);
 for(const p of rows)assert.deepEqual(Object.keys(p).sort(),['id','title','description','category','price_amount','condition_description','created_at'].sort());
 for(const action of [()=>r.api.session(),()=>r.api.requests('sent'),()=>r.api.send(id,crypto.randomUUID()),()=>r.api.createProduct({})])await assert.rejects(action(),e=>e.code==='unauthorized');
});
test('invalid and disabled synthetic access never enables transactions',async()=>{
 const r=createSyntheticRuntime();await assert.rejects(r.auth.login('comprador@demo.invalid','wrong'),/Credenciales inválidas/);assert.equal(r.auth.token(),null);
 await r.auth.login('deshabilitado@demo.invalid','demo-local');assert.equal((await r.api.session()).enabled,false);
 await assert.rejects(r.api.requests('sent'),e=>e.code==='forbidden');await assert.rejects(r.api.send(id,crypto.randomUUID()),e=>e.code==='forbidden');
});
test('buyer sends one intent; self-purchase denied; seller decides; participants read and logout removes private access',async()=>{
 const r=createSyntheticRuntime();await r.auth.login('comprador@demo.invalid','demo-local');const key=crypto.randomUUID();
 const first=await r.api.send(id,key),second=await r.api.send(id,key);assert.equal(first.id,second.id);assert.equal(first.buyer_id,demoActors.buyer);
 await assert.rejects(r.api.send('10000000-0000-4000-8000-000000000002',key),e=>e.code==='conflict');
 await assert.rejects(r.api.send('10000000-0000-4000-8000-000000000006',crypto.randomUUID()),e=>e.code==='forbidden');
 await assert.rejects(r.api.decide(first.id,'accepted'),e=>e.code==='not_found');
 await r.auth.logout();await assert.rejects(r.api.request(first.id),e=>e.code==='unauthorized');
 await r.auth.login('vendedor@demo.invalid','demo-local');const decided=await r.api.decide(first.id,'accepted');assert.equal(decided.status,'accepted');
 assert.deepEqual(await r.api.decide(first.id,'accepted'),decided);await assert.rejects(r.api.decide(first.id,'rejected'),e=>e.code==='conflict');
 await r.auth.login('comprador@demo.invalid','demo-local');assert.equal((await r.api.request(first.id)).status,'accepted');
});
test('synthetic creation validates cents, derives identity and resets on new runtime',async()=>{
 const r=createSyntheticRuntime();await r.auth.login('vendedor@demo.invalid','demo-local');
 const input={title:'  Ejemplo  ',description:'Descripción',category:'Prueba',price_amount:'1.230',condition_description:'Bueno'};
 const before=(await r.api.products()).items.length;await assert.rejects(r.api.createProduct({...input,price_amount:'1.231'}),e=>e.code==='validation_failed');assert.equal((await r.api.products()).items.length,before);
 const product=await r.api.createProduct(input);assert.equal(product.title,'Ejemplo');assert.equal(product.price_amount,'1.23');assert.equal(product.owner_id,demoActors.seller);assert.equal((await r.api.product(product.id)).title,'Ejemplo');
 assert.equal((await createSyntheticRuntime().api.products()).items.length,6);
});
test('demo module has no network/storage/admin imports and is dev-only without a proxy fallback',()=>{
 const src=readFileSync('apps/web/src/infrastructure/synthetic-runtime.ts','utf8');assert.doesNotMatch(src,/\bfetch\(|localStorage|sessionStorage|createClient|service_role|sb_secret_/);
 const config=readFileSync('apps/web/vite.config.ts','utf8');assert.match(config,/command !== 'serve'/);assert.match(config,/demo \? \{\} : \{ proxy:/);assert.match(config,/envDir: false/);
 const launcher=readFileSync('scripts/demo-ui-local.mjs','utf8');assert.match(launcher,/offlineEnvironment\(\)/);assert.match(launcher,/UNIMARKET_ENV_SOURCE:'process'/);assert.match(launcher,/127\.0\.0\.1/);assert.doesNotMatch(launcher,/readFile|dotenv|npx|npm install|t034/);
});
