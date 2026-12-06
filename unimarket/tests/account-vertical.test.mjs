import {createNotices} from '../apps/api/dist/modules/notifications/application/notices.js';
import {noticeDto} from '../apps/api/dist/modules/notifications/domain/notice.js';
import {createNoticeRouter} from '../apps/api/dist/modules/notifications/presentation/notice-routes.js';
import {createSupabaseNotices} from '../apps/api/dist/modules/notifications/infrastructure/supabase-notices.js';
import {test,expect,jest} from '@jest/globals';
import {createAccess} from '../apps/api/dist/modules/users/application/get-session.js';
import {AccessFailure} from '../apps/api/dist/modules/users/application/access-ports.js';
import {profileInput,profileDto} from '../apps/api/dist/modules/users/domain/profile.js';
import {createProfiles} from '../apps/api/dist/modules/users/application/profiles.js';
import {createSupabaseProfiles} from '../apps/api/dist/modules/users/infrastructure/supabase-profiles.js';
import {createProfileRouter} from '../apps/api/dist/modules/users/presentation/profile-routes.js';
import {createBusinessGuard} from '../apps/api/dist/modules/users/presentation/session-routes.js';
import {receiverInput} from '../apps/api/dist/modules/payments/domain/receiver.js';
import {createReceiver} from '../apps/api/dist/modules/payments/application/receiver.js';
import {createSupabaseReceiver} from '../apps/api/dist/modules/payments/infrastructure/supabase-receiver.js';
import {createReceiverRouter} from '../apps/api/dist/modules/payments/presentation/receiver-routes.js';
import {withHttpHarness} from './helpers/http-harness.mjs';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
const profile={user_id:a,name:'Synthetic A',school:'Synthetic',description:'Synthetic profile',email_verified:true};
const input={name:profile.name,school:profile.school,description:profile.description};
const receiver={method:'Yape',holder:'Synthetic A',destination:'Synthetic destination'};
function fixture(){let enabled=true;let p=null,r=null;const writes=[];
 const access=createAccess({async verifyIdentity(jwt){if(!['a','b'].includes(jwt))throw new AccessFailure('unauthorized');return{user_id:jwt==='a'?a:b};},async readMembership(id){return{user_id:id,enabled};}});
 const profiles={async read(id){return p?.user_id===id?p:null;},async save(value,jwt){writes.push(value);p={...value,user_id:jwt==='a'?a:b,email_verified:true};return p;}};
 const settings={async read(){return r;},async save(value){writes.push(value);r=value;return r;}};
 return {access,profiles,settings,writes,disable(){enabled=false;}};
}
test.each([null,[],false,{}, {...input,owner_id:b},{...input,enabled:true},{...input,name:' '},{...input,name:'x'.repeat(161)},{...input,school:'x'.repeat(81)},{...input,description:'x'.repeat(5001)},{...input,description:'bad\u0001'},{...input,name:3}])('Perfil rechaza entrada inválida sin persistencia %#',async raw=>{const f=fixture();await expect(createProfiles(f.access,f.profiles).save(raw,'a')).rejects.toMatchObject({code:'validation_failed'});expect(f.writes).toHaveLength(0);});
test('Perfil cuenta puntos Unicode, recorta ASCII y conserva tabulaciones permitidas',()=>{expect(profileInput({...input,name:' 😀 ',description:' ok\t '})).toMatchObject({name:'😀',description:'ok\t'});expect(profileInput({...input,name:'😀'.repeat(160)}).name).toHaveLength(320);});
test.each([null,{}, {...profile,user_id:'bad'},{...profile,email_verified:1},{...profile,name:''}])('DTO perfil inválido no expone proveedor %#',raw=>expect(()=>profileDto(raw)).toThrow());
test('Casos perfil: solo actor habilitado y correspondencia de identidad',async()=>{const f=fixture(),c=createProfiles(f.access,f.profiles);expect(await c.own('a')).toBeNull();await expect(c.public('bad')).rejects.toMatchObject({code:'not_found'});await expect(c.public(a)).rejects.toMatchObject({code:'not_found'});expect(await c.save(input,'a')).toEqual(profile);expect(await c.own('a')).toEqual(profile);expect(await c.public(a)).toEqual(profile);expect(await c.own('b')).toBeNull();f.disable();await expect(c.save(input,'a')).rejects.toMatchObject({code:'forbidden'});});
test('Rechaza identidad incorrecta del proveedor',async()=>{const f=fixture();const c=createProfiles(f.access,{read:async()=>profile,save:async()=>({...profile,user_id:b})});await expect(c.own('b')).rejects.toMatchObject({code:'provider_unavailable'});await expect(c.public(b)).rejects.toMatchObject({code:'provider_unavailable'});await expect(c.save(input,'a')).rejects.toMatchObject({code:'provider_unavailable'});});
test.each([null,[],{}, {...receiver,pin:'secret_synthetic'},{...receiver,method:'Card'},{...receiver,holder:' '},{...receiver,destination:'x'.repeat(201)},{...receiver,holder:'bad\n'},{...receiver,method:5}])('Receptor rechaza campos extra/secretos y entradas inválidas %#',async raw=>{const f=fixture();await expect(createReceiver(f.access,f.settings).save(raw,'a')).rejects.toMatchObject({code:'validation_failed'});expect(f.writes).toHaveLength(0);});
test('Receptor propio: lectura vacía, guardado explícito; no confirma dinero',async()=>{const f=fixture(),c=createReceiver(f.access,f.settings);expect(await c.read('a')).toBeNull();expect(await c.save({...receiver,holder:' Synthetic A '},'a')).toEqual(receiver);expect(await c.read('a')).toEqual(receiver);f.disable();await expect(c.save(receiver,'a')).rejects.toMatchObject({code:'forbidden'});});
test('Receptor rechaza DTO corrupto en lectura y escritura',async()=>{const f=fixture();const c=createReceiver(f.access,{read:async()=>({}),save:async()=>({})});await expect(c.read('a')).rejects.toMatchObject({code:'provider_unavailable'});await expect(c.save(receiver,'a')).rejects.toMatchObject({code:'provider_unavailable'});});
test('HTTP perfil: público sanitizado, propio privado y overposting rechazado',async()=>{const f=fixture();await withAccountHttp(createProfileRouter(createProfiles(f.access,f.profiles),createBusinessGuard(f.access)),async h=>{
 expect((await h.request({method:'GET',path:'/api/v1/me/profile'})).status).toBe(401);
 expect((await h.request({method:'PATCH',path:'/api/v1/me/profile',headers:{Authorization:'Bearer a'},body:input})).status).toBe(200);
 const pub=await h.request({method:'GET',path:`/api/v1/profiles/${a}`});expect(pub.status).toBe(200);expect(pub.body).toEqual(profile);
 expect((await h.request({method:'PATCH',path:'/api/v1/me/profile',headers:{Authorization:'Bearer a'},body:{...input,enabled:true}})).status).toBe(422);
 expect((await h.request({method:'GET',path:'/api/v1/me/profile',headers:{Authorization:'Bearer a'}})).status).toBe(200);
 });});
test('HTTP P2P requiere sesión; no publica datos ni acepta secretos extra',async()=>{const f=fixture();await withAccountHttp(createReceiverRouter(createReceiver(f.access,f.settings),createBusinessGuard(f.access)),async h=>{
 expect((await h.request({method:'GET',path:'/api/v1/me/payment-settings'})).status).toBe(401);
 expect((await h.request({method:'PATCH',path:'/api/v1/me/payment-settings',headers:{Authorization:'Bearer a'},body:receiver})).status).toBe(200);
 expect((await h.request({method:'GET',path:'/api/v1/me/payment-settings',headers:{Authorization:'Bearer a'}})).body).toEqual(receiver);
 });});
test.each(['profiles','receiver'])('Adaptador %s usa solo RPC y JWT solicitante; sanea fallos',async kind=>{
 const calls=[];let data=kind==='profiles'?profile:receiver,error=null,throws=false;
 const client=jwt=>({async rpc(name,args){calls.push({jwt,name,args});if(throws)throw Error('synthetic private provider message');return{data,error};}});
 const repo=kind==='profiles'?createSupabaseProfiles(client):createSupabaseReceiver(client);
 const read=()=>kind==='profiles'?repo.read(a,'jwt-synthetic'):repo.read('jwt-synthetic');
 const save=()=>repo.save(kind==='profiles'?input:receiver,'jwt-synthetic');
 expect(await read()).toEqual(data);expect(await save()).toEqual(data);expect(calls.every(x=>x.jwt==='jwt-synthetic')).toBe(true);
 if(kind==='profiles'){await repo.read(a);expect(calls.at(-1).jwt).toBeUndefined();}
 data=null;expect(await read()).toBeNull();error={message:'synthetic private'};await expect(read()).rejects.toMatchObject({code:'provider_unavailable'});await expect(save()).rejects.toMatchObject({code:'provider_unavailable'});error=null;throws=true;await expect(read()).rejects.toMatchObject({code:'provider_unavailable'});await expect(save()).rejects.toMatchObject({code:'provider_unavailable'});
});

async function withAccountHttp(router,run){return withHttpHarness(()=>router,undefined,async base=>run({async request({method,path,headers={},body}){const res=await fetch(base+path,{method,headers:{...headers,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return{status:res.status,body:await res.json(),cache:res.headers.get('cache-control')};}}));}

const notice={id:'40000000-0000-4000-8000-000000000001',request_id:'50000000-0000-4000-8000-000000000001',event:'request_created',is_read:false,created_at:'2026-12-05T00:00:00Z'};
test.each([null,{}, {...notice,id:'bad'},{...notice,request_id:'bad'},{...notice,event:'payment_confirmed'},{...notice,is_read:1},{...notice,created_at:'bad'},{...notice,created_at:1}])('Avisos rechazan DTO inválido sin filtrar datos %#',raw=>expect(()=>noticeDto(raw)).toThrow());
test('Avisos: habilitación antes de repositorio, lectura por ID, sin payload de destinatario',async()=>{const f=fixture(),reads=jest.fn(async()=>({...notice,is_read:true})),list=jest.fn(async()=>[notice]);const c=createNotices(f.access,{list,read:reads});expect(await c.list('a')).toEqual({items:[notice]});expect((await c.read(notice.id,{},'a')).is_read).toBe(true);for(const body of [{recipient_id:b},[],null])await expect(c.read(notice.id,body,'a')).rejects.toMatchObject({code:'bad_request'});await expect(c.read('bad',{},'a')).rejects.toMatchObject({code:'bad_request'});f.disable();await expect(c.list('a')).rejects.toMatchObject({code:'forbidden'});expect(list).toHaveBeenCalledTimes(1);});
test('Avisos propios inexistentes o proveedor corrupto no simulan lectura',async()=>{const f=fixture();await expect(createNotices(f.access,{list:async()=>Array(101).fill(notice),read:async()=>null}).list('a')).rejects.toMatchObject({code:'provider_unavailable'});await expect(createNotices(f.access,{read:async()=>null}).read(notice.id,{},'a')).rejects.toMatchObject({code:'not_found'});await expect(createNotices(f.access,{read:async()=>notice}).read(notice.id,{},'a')).rejects.toMatchObject({code:'provider_unavailable'});});
test('HTTP avisos requiere sesión, responde no-store y marca de forma explícita',async()=>{const f=fixture();await withAccountHttp(createNoticeRouter(createNotices(f.access,{list:async()=>[notice],read:async()=>({...notice,is_read:true})}),createBusinessGuard(f.access)),async h=>{expect((await h.request({method:'GET',path:'/api/v1/notifications'})).status).toBe(401);const response=await h.request({method:'GET',path:'/api/v1/notifications',headers:{Authorization:'Bearer a'}});expect(response.body.items).toEqual([notice]);expect(response.cache).toBe('no-store');expect((await h.request({method:'POST',path:'/api/v1/notifications/'+notice.id+'/read',headers:{Authorization:'Bearer a'},body:{}})).body.is_read).toBe(true);});});
test('Adaptador avisos usa RPC con JWT y sanea errores',async()=>{let error=null,data=[notice];const calls=[];const repo=createSupabaseNotices(jwt=>({async rpc(name,args){calls.push({jwt,name,args});return{data,error};}}));expect(await repo.list('synthetic')).toEqual([notice]);data={...notice,is_read:true};expect((await repo.read(notice.id,'synthetic')).is_read).toBe(true);expect(calls.map(x=>x.name)).toEqual(['unimarket_own_notices','unimarket_read_notice']);expect(calls.every(x=>x.jwt==='synthetic')).toBe(true);error={message:'synthetic_private'};await expect(repo.list('synthetic')).rejects.toMatchObject({code:'provider_unavailable'});await expect(repo.read(notice.id,'synthetic')).rejects.toMatchObject({code:'provider_unavailable'});});
