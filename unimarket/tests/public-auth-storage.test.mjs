import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPublicAuth, browserAuthOptions, authReturnUrl } from '../test-results/web/infrastructure/public-auth.js';
import { preparePublicationImage, imageContentType, createPublicationStorage, imageLimit } from '../test-results/web/infrastructure/publication-storage.js';
const user = '10000000-0000-4000-8000-000000000001', product = '20000000-0000-4000-8000-000000000001';
const confirmed = { access_token: 'synthetic-token', user: { id: user, email_confirmed_at: '2026-12-04T00:00:00Z' } };
function provider(overrides = {}) {
  let callback; const calls = [];
  return { calls, emit: (event, session) => callback?.(event, session),
    async signInWithPassword(input) { calls.push(['login',input]); return { data: { session: confirmed }, error: null }; },
    async signOut() { calls.push(['logout']); callback?.('SIGNED_OUT', null); return { error: null }; },
    async signUp(input) { calls.push(['signup',input]); return { error: null }; },
    async resetPasswordForEmail(...input) { calls.push(['recover',...input]); return { error: null }; },
    async resend(input) { calls.push(['resend',input]); return { error: null }; },
    async updateUser(input) { calls.push(['update',input]); return { error: null }; },
    async getSession() { return { data: { session: confirmed }, error: null }; },
    async getUser() { return { data: { user: confirmed.user }, error: null }; },
    onAuthStateChange(cb) { callback=cb; return { data: { subscription: { unsubscribe() { callback=undefined; } } } }; }, ...overrides };
}
test('Registro público acepta distintos dominios sin auto-habilitar o enviar metadata', async () => {
  const p=provider(), auth=createPublicAuth(p);
  for(const email of ['synthetic@example.invalid','alumno@university.invalid']) await auth.register(email,'synthetic-password','https://app.invalid');
  assert.equal(p.calls.length,2); assert.equal(auth.token(),null);
  assert.deepEqual(Object.keys(p.calls[0][1]).sort(),['email','options','password']);
  assert.equal(p.calls[0][1].options.emailRedirectTo,'https://app.invalid/auth/callback');
  await assert.rejects(auth.register('invalid','synthetic-password','https://app.invalid'));
  await assert.rejects(auth.register('s@example.invalid','short','https://app.invalid'));
});
test('Confirmación requerida; el cliente no acepta sesión sin email_confirmed_at', async () => {
  const auth=createPublicAuth(provider({ async signInWithPassword() { return {data:{session:{...confirmed,user:{id:user}}},error:null}; } }));
  await assert.rejects(auth.login('s@example.invalid','synthetic-password'),/Confirma/); assert.equal(auth.token(),null);
});
test('Login, sesión validada persistente y logout local', async () => {
  const p=provider(),auth=createPublicAuth(p); const stop=auth.watch(()=>{});
  await auth.login('s@example.invalid','synthetic-password'); assert.equal(auth.token(),confirmed.access_token);
  const restored=createPublicAuth(p); assert.equal(await restored.initialize(),true); assert.equal(restored.token(),confirmed.access_token);
  assert.deepEqual(browserAuthOptions,{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'});
  p.emit('TOKEN_REFRESHED',{...confirmed,access_token:'synthetic-refreshed'}); assert.equal(auth.token(),'synthetic-refreshed');
  await auth.logout(); assert.equal(auth.token(),null); stop();
});
test('Persistencia no acepta otro usuario ni identidad sin confirmar', async () => {
  for(const returned of [{...confirmed.user,id:product},{id:user}]) {
    const auth=createPublicAuth(provider({async getUser(){return {data:{user:returned},error:null};}}));
    assert.equal(await auth.initialize(),false); assert.equal(auth.token(),null);
  }
});
test('Login pendiente no revive una sesión después de cerrar', async () => {
  let done; const auth=createPublicAuth(provider({signInWithPassword:()=>new Promise(r=>done=r)}));
  const pending=auth.login('s@example.invalid','synthetic-password'); await auth.logout();
  done({data:{session:confirmed},error:null}); await assert.rejects(pending); assert.equal(auth.token(),null);
});
test('Logout fallido no revive el bearer al recibir renovación tardía del SDK', async () => {
  const p=provider({async signOut(){return {error:{message:'PRIVATE'}};}}),auth=createPublicAuth(p);auth.watch(()=>{});
  await auth.login('s@example.invalid','synthetic-password');
  assert.deepEqual(await auth.logout(),{confirmed:false});
  p.emit('TOKEN_REFRESHED',confirmed);
  assert.equal(auth.token(),null);assert.equal(await auth.initialize(),false);
});
test('Recuperación usa retorno fijo y requiere evento PASSWORD_RECOVERY', async () => {
  const p=provider(),auth=createPublicAuth(p); auth.watch(()=>{});
  await auth.recover('s@example.invalid','https://app.invalid');
  assert.equal(p.calls[0][2].redirectTo,'https://app.invalid/auth/callback?flow=recovery');
  await auth.login('s@example.invalid','synthetic-password');
  await assert.rejects(auth.resetPassword('synthetic-new-password'),/recuperación/);
  p.emit('PASSWORD_RECOVERY',confirmed); await auth.resetPassword('synthetic-new-password');
  assert.equal(auth.isRecovery(),false); assert.equal(auth.token(),null); assert.equal(p.calls.at(-1)[0],'logout');
});
test('Enlace inválido/vencido y errores no exponen mensajes del proveedor', async () => {
  const p=provider({async updateUser(){return {error:{message:'PRIVATE_ERROR'}};},async signUp(){throw Error('PRIVATE_ERROR');}}),auth=createPublicAuth(p);
  auth.watch(()=>{}); p.emit('PASSWORD_RECOVERY',confirmed);
  for(const call of [()=>auth.register('s@example.invalid','synthetic-password','https://app.invalid'),()=>auth.resetPassword('synthetic-new-password')]) {
    await assert.rejects(call,e=>!e.message.includes('PRIVATE_ERROR')&&e.message==='Acceso temporalmente no disponible.');
  }
});
test('Retornos fijos rechazan redirección externa incorporada, HTTP remoto y credenciales', () => {
  for(const value of ['http://app.invalid','https://app.invalid/path','https://u:p@app.invalid','https://app.invalid?next=evil']) assert.throws(()=>authReturnUrl(value));
  assert.equal(authReturnUrl('http://127.0.0.1:5173'),'http://127.0.0.1:5173/auth/callback');
});
test('Reenvío de confirmación usa solo email y URL aprobada', async () => {
  const p=provider(); await createPublicAuth(p).resend('s@example.invalid','https://app.invalid');
  assert.equal(p.calls[0][1].type,'signup');
});
// Structural JPEG plus a decoder double: no browser or remote storage is claimed here.
const jpeg=new Uint8Array([255,216,255,192,0,11,8,0,1,0,1,1,1,17,0,255,218,0,8,1,1,0,0,63,0,1,255,217]);
for(const extension of ['jfif','jpg','jpeg']) test(`${extension}: contenido JPEG validado y normalizado image/jpeg`,async()=>{
  let decoded=false;
  const result=await preparePublicationImage(new File([jpeg],`synthetic.${extension}`,{type:extension==='jfif'?'image/jfif':'image/jpeg'}),async()=>{decoded=true;});
  assert.equal(decoded,true); assert.equal(result.type,'image/jpeg'); assert.equal(result.name,'synthetic.jpg');
  assert.deepEqual(new Uint8Array(await result.arrayBuffer()),jpeg);
});
test('Extensión falsa, JPEG truncado, archivo vacío, sobredimensionado y fallo de decodificación se rechazan',async()=>{
  const decode=async()=>{};
  for(const file of [new File(['not-jpeg'],'x.jfif'),new File([jpeg.slice(0,-2)],'x.jpg'),new File([],'x.jpg'),new File([new Uint8Array(imageLimit+1)],'x.jpg'),new File([jpeg],'x.png'),new File([jpeg],'x.svg')]) await assert.rejects(preparePublicationImage(file,decode));
  await assert.rejects(preparePublicationImage(new File([jpeg],'x.jpg'),async()=>{throw Error('PRIVATE');}),/decodificar/);
  assert.throws(()=>imageContentType(new Uint8Array([255,216,255,217])));
});
test('Upload autenticado usa prefijo propio, MIME JPEG, no upsert y adjunta por RPC',async()=>{
  const calls=[],linked=[]; const transport={upload:async(...x)=>{calls.push(['upload',...x]);return {error:null};},attach:async(...x)=>{calls.push(['attach',...x]);linked.push(x[1]);return {error:null};},paths:async()=>({data:linked,error:null})};
  const api=createPublicationStorage(()=> 'synthetic',transport, f=>preparePublicationImage(f,async()=>{}));
  await api.upload(user,product,[new File([jpeg],'x.jfif')]);
  assert.ok(calls[0][1].startsWith(`${product}/`)); assert.ok(calls[0][1].endsWith('.jpg')); assert.equal(calls[0][3],'image/jpeg'); assert.equal(calls[1][1],product);
});
test('Upload sin sesión o más de cinco fotos no realiza llamadas; fallo attach no recrea producto',async()=>{
  let calls=0; const transport={upload:async()=>{calls++;return {error:null};},attach:async()=>({error:{message:'PRIVATE'}})};
  const noauth=createPublicationStorage(()=>null,transport); await assert.rejects(noauth.upload(user,product,[new File([jpeg],'x.jpg')])); assert.equal(calls,0);
  const api=createPublicationStorage(()=> 'synthetic',transport,f=>preparePublicationImage(f,async()=>{}));
  await assert.rejects(api.upload(user,product,Array(6).fill(new File([jpeg],'x.jpg')))); assert.equal(calls,0);
  await assert.rejects(api.upload(user,product,[new File([jpeg],'x.jpg')]),e=>!e.message.includes('PRIVATE')&&e.message.includes('producto existe')); assert.equal(calls,1);
});
test('Lectura rechaza paths ajenos/malformados antes de descargar',async()=>{
  let calls=0; const api=createPublicationStorage(()=>null,{paths:async()=>({data:[`${user}/${user}/bad.jpg`],error:null}),download:async()=>{calls++;return {data:null,error:null};}});
  await assert.rejects(api.read(product)); assert.equal(calls,0);
});


test('Registro clasifica signup deshabilitado y límite de correo sin mostrar detalles privados', async()=>{
 for(const [code,expected] of [['signup_disabled',/registro.*deshabilitado/i],['over_email_send_rate_limit',/Espera.*reenviar/],['email_address_invalid',/correo válido/],['unexpected_failure',/configuración.*registro/i]]){
  const auth=createPublicAuth(provider({async signUp(){return {error:{code,message:'PRIVATE_PROVIDER_DETAIL'}};}}));
  await assert.rejects(auth.register('synthetic@example.invalid','synthetic-password','https://app.invalid'),e=>expected.test(e.message)&&!e.message.includes('PRIVATE_PROVIDER_DETAIL'));
 }
});

test('Reintento de fotos: conserva objetos ya subidos y adjunta el mismo path sin duplicar',async()=>{
 const calls=[],linked=[];let fail=true;
 const transport={upload:async(path)=>{calls.push(path);return {error:null};},attach:async(_product,path)=>{if(fail){fail=false;return {error:{code:'42501'}};}if(!linked.includes(path))linked.push(path);return {error:null};},paths:async()=>({data:linked,error:null})};
 const storage=createPublicationStorage(()=> 'synthetic',transport,f=>preparePublicationImage(f,async()=>{}));const file=new File([jpeg],'retry.jfif');
 await assert.rejects(storage.upload(user,product,[file]));await storage.upload(user,product,[file]);
 assert.equal(calls.length,1,'no vuelve a subir un objeto confirmado');assert.deepEqual(linked,calls);
});


test('Recuperación después de logout admite un nuevo enlace, sin reutilizar la sesión cerrada',async()=>{
 const p=provider(),auth=createPublicAuth(p);auth.watch(()=>{});await auth.logout();
 await auth.recover('s@example.invalid','https://app.invalid');p.emit('PASSWORD_RECOVERY',confirmed);
 assert.equal(auth.isRecovery(),true);await auth.resetPassword('synthetic-new-password');assert.equal(auth.token(),null);
});
test('Referencia no guardada impide éxito; reintento verifica sin duplicar upload ni attach',async()=>{
 let uploaded=0,attached=0,visible=false,path;
 const storage=createPublicationStorage(()=> 'synthetic',{upload:async(p)=>{path=p;uploaded++;return {error:null};},attach:async()=>{attached++;return {error:null};},paths:async()=>({data:visible?[path]:[],error:null})},f=>preparePublicationImage(f,async()=>{}));
 const file=new File([jpeg],'a.jpg');await assert.rejects(storage.upload(user,product,[file]));visible=true;await storage.upload(user,product,[file]);assert.equal(uploaded,1);assert.equal(attached,1);
});
test('Upload incierto consulta objeto exacto en reintento; mismo contenido, sin segundo objeto',async()=>{
 let uploads=0,downloads=0,path;const linked=[];const file=new File([jpeg],'a.jpg');
 const storage=createPublicationStorage(()=> 'synthetic',{upload:async(p)=>{path=p;uploads++;throw Error('PRIVATE');},download:async(p)=>{assert.equal(p,path);downloads++;return {data:file,error:null};},attach:async(_p,path)=>{linked.push(path);return {error:null};},paths:async()=>({data:linked,error:null})},f=>preparePublicationImage(f,async()=>{}));
 await assert.rejects(storage.upload(user,product,[file]));await storage.upload(user,product,[file]);assert.equal(uploads,1);assert.equal(downloads,1);
 assert.deepEqual((await storage.entries(product,true)).map(x=>x.path),linked);
});
test('Objeto incierto con contenido diferente o lectura denegada no se sobrescribe',async()=>{
 for(const probe of [{data:new Blob(['other']),error:null},{data:null,error:{statusCode:'403',message:'PRIVATE'}}]){
  let uploads=0,attaches=0;const storage=createPublicationStorage(()=> 'synthetic',{upload:async()=>{uploads++;throw Error('PRIVATE');},download:async()=>probe,attach:async()=>{attaches++;return {error:null};}},f=>preparePublicationImage(f,async()=>{}));const file=new File([jpeg],'a.jpg');
  await assert.rejects(storage.upload(user,product,[file]));await assert.rejects(storage.upload(user,product,[file]),e=>!e.message.includes('PRIVATE'));assert.equal(uploads,1);assert.equal(attaches,0);
 }
});


test('MFA reuses Auth, exposes no raw secret, refreshes the same confirmed identity and cannot revive logout',async()=>{let done;let current=confirmed;const p=provider({getSession:async()=>({data:{session:current},error:null}),mfa:{listFactors:async()=>({data:{totp:[{id:'verified',status:'verified'},{id:'pending',status:'unverified'}]},error:null}),enroll:async()=>({data:{id:'factor',totp:{qr_code:'data:image/svg+xml,synthetic',secret:'DO_NOT_EXPOSE'}},error:null}),challengeAndVerify:async()=>({error:null})}});const auth=createPublicAuth(p);await assert.rejects(auth.mfaFactors());await auth.login('s@example.invalid','synthetic-password');assert.deepEqual(await auth.mfaFactors(),[{id:'verified'}]);assert.deepEqual(await auth.mfaEnroll(),{id:'factor',qr:'data:image/svg+xml,synthetic'});await assert.rejects(auth.mfaVerify('factor','bad'));current={...confirmed,access_token:'synthetic-aal2'};await auth.mfaVerify('factor','123456');assert.equal(auth.token(),'synthetic-aal2');p.mfa.challengeAndVerify=()=>new Promise(resolve=>{done=resolve;});const pending=auth.mfaVerify('factor','123456');await auth.logout();done({error:null});await assert.rejects(pending);assert.equal(auth.token(),null);});
