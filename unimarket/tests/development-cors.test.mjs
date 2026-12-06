import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {createApp} from '../apps/api/dist/composition/app.js';
import {readDevelopmentCors,developmentCors} from '../apps/api/dist/composition/development-cors.js';
const local='http://127.0.0.1:5173';
const env={UNIMARKET_DEPLOYMENT_ENV:'development',UNIMARKET_DEV_CORS_ORIGINS:local};
async function start(t,options={}){let calls=0;const unexpected=()=>{calls++;throw Error('Provider must not be called');};const app=createApp({access:{verifyIdentity:unexpected,readMembership:unexpected},products:{},publicProducts:{},requests:{}},undefined,options);const server=app.listen(0,'127.0.0.1');t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));await once(server,'listening');return {url:`http://127.0.0.1:${server.address().port}`,calls:()=>calls};}
test('lista exacta, sin wildcard ni origen remoto; configuración inválida nunca imprime valores',()=>{
 assert.deepEqual(readDevelopmentCors(env),[local]);assert.deepEqual(readDevelopmentCors({}),[]);
 for(const origin of ['http://localhost:5173','http://127.0.0.1:5174','http://127.0.0.1:5173,http://localhost:5173','*','null','http://127.0.0.1:5173/','http://127.0.0.1:5173/path','http://127.0.0.1:5173?private=sentinel','https://remote.example','http://user:PRIVATE@localhost:5173','http://127.0.0.1:5173,'])assert.throws(()=>readDevelopmentCors({...env,UNIMARKET_DEV_CORS_ORIGINS:origin}),e=>!e.message.includes(origin)&&!e.message.includes('PRIVATE'));
 assert.throws(()=>developmentCors(['*']));
});
test('orígenes de desarrollo requieren opt-in explícito; no se habilitan en producción',()=>{
 for(const mode of [undefined,'production','staging'])assert.throws(()=>readDevelopmentCors({UNIMARKET_DEV_CORS_ORIGINS:local,UNIMARKET_DEPLOYMENT_ENV:mode}),/requiere/);
 assert.deepEqual(readDevelopmentCors({NODE_ENV:'production'}),[]);
 assert.deepEqual(readDevelopmentCors({UNIMARKET_DEPLOYMENT_ENV:'development'}),[]);
});
test('preflight real de session permite origen local exacto, sin Auth ni datos',async t=>{
 const s=await start(t,{developmentOrigins:readDevelopmentCors(env)});
 const r=await fetch(s.url+'/api/v1/session',{method:'OPTIONS',headers:{Origin:local,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization,content-type'}});
 assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),local);assert.equal(r.headers.get('access-control-allow-credentials'),null);assert.match(r.headers.get('access-control-allow-headers'),/Authorization/);assert.match(r.headers.get('vary'),/Origin/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(s.calls(),0);
});
test('GET session sin credenciales conserva 401 legible desde origen autorizado; CORS no autentica',async t=>{
 const s=await start(t,{developmentOrigins:[local]});const r=await fetch(s.url+'/api/v1/session',{headers:{Origin:local}});assert.equal(r.status,401);assert.equal(r.headers.get('access-control-allow-origin'),local);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(s.calls(),0);
});
test('origen desconocido y localhost distinto no reciben acceso ni invocan proveedor',async t=>{
 const s=await start(t,{developmentOrigins:[local]});
 for(const origin of ['https://unknown.example','http://localhost:5173','http://127.0.0.1:5174','null'])for(const method of ['GET','OPTIONS']){
 const r=await fetch(s.url+'/api/v1/session',{method,headers:{Origin:origin,'Access-Control-Request-Method':'GET'}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);assert.equal(s.calls(),0);}
});
test('preflight rechaza cabeceras y métodos no previstos',async t=>{
 const s=await start(t,{developmentOrigins:[local]});for(const [method,headers]of [['DELETE','authorization'],['GET','x-unapproved'],['','authorization']]){const r=await fetch(s.url+'/api/v1/session',{method:'OPTIONS',headers:{Origin:local,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':headers}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);}assert.equal(s.calls(),0);
});
test('sin configuración se conserva mismo origen y no se añade CORS global',async t=>{
 const s=await start(t);const r=await fetch(s.url+'/api/v1/health',{headers:{Origin:local}});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('aplicación del mismo host detrás de TLS no se rompe ni recibe un permiso CORS',async t=>{
 const s=await start(t,{developmentOrigins:[local]});const origin=s.url.replace('http:','https:');const r=await fetch(s.url+'/api/v1/health',{headers:{Origin:origin}});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('no afecta assets ni aplica CORS fuera del prefijo API',async t=>{
 const s=await start(t,{developmentOrigins:[local]});const r=await fetch(s.url+'/assets/absent.css',{headers:{Origin:local}});assert.equal(r.status,404);assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('entrada Docker y servidor local conectan la misma configuración de proceso',()=>{
 for(const path of ['../docker/server.mjs','../apps/api/src/composition/server.ts']){const text=readFileSync(new URL(path,import.meta.url),'utf8');assert.match(text,/developmentOrigins:readDevelopmentCors\(process.env\)/);}
});
