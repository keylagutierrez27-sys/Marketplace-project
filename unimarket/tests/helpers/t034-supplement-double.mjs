// Independent provider oracle: synthetic rows only, no network or historical files.
import {randomUUID} from 'node:crypto';
import {digest,CASES} from '../../scripts/t034-supplement/guards.mjs';
import {initialSupplement,createOfflineExecutor} from '../../scripts/t034-supplement/runner.mjs';
import {createMemoryJournal} from '../../scripts/t034-supplement/journal.mjs';
const clone=x=>structuredClone(x),uuid=()=>randomUUID();
const error=(status,code)=>({status,data:{error:{code}}});
export function fixture(){
 const ids={users:Object.fromEntries(['A','B','C','D','E'].map(a=>[a,uuid()])),products:Object.fromEntries(['P_A','P_B','P_H','P_D'].map(a=>[a,uuid()])),requests:Object.fromEntries(['R_A','R_R','R_H'].map(a=>[a,uuid()]))};
 const names=['R_A','R_R','R_H','R_N','F11_hidden','A.self','B.self','B.hidden','B.disabled_owner','D.create','E.create',...['api','data'].flatMap(c=>['id','buyer_id','seller_id','status','created_at','decided_at'].map(f=>`${c}.${f}`))];
 const keys=Object.fromEntries(names.map(n=>[n,uuid()]));
 const identities=['A','B','C','D','E'].map(alias=>({alias,id:ids.users[alias],identityHash:digest('synthetic_identity_'+alias),synthetic:true,enabled:alias==='D'?false:alias==='E'?null:true}));
 const initial={complete:true,unfiltered:true,visibility:'full',identities,members:['A','B','C','D'].map(a=>({user_id:ids.users[a],enabled:a!=='D'})),
  products:['P_A','P_B','P_H','P_D'].map(a=>({id:ids.products[a],owner_id:ids.users[a==='P_B'?'B':a==='P_D'?'D':'A'],title:`T034 ${a}`,description:'Publicación sintética de comprobación',category:'Prueba',price_amount:'1.23',condition_description:'Prueba sintética',is_available:a!=='P_H',created_at:'2026-11-28T15:00:00Z'})),
  requests:['R_A','R_R','R_H'].map(a=>({id:ids.requests[a],product_id:ids.products[a==='R_H'?'P_H':'P_A'],buyer_id:ids.users.B,seller_id:ids.users.A,idempotency_key:keys[a],status:'pending',created_at:'2026-11-28T15:01:00Z',decided_at:null}))};
 const expectedParent=Object.fromEntries(['checkpoint','manifest_projection','origin','target_lock','contract'].map(k=>[k,digest('synthetic_'+k)]));
 const parent={...expectedParent,stage:'blocked',F03:'failed',lockMatches:true},control={exclusiveOperatorWindow:true,parentControllerActive:false,supplementControllers:1};
 const config={mode:'offline',doubleOnly:true,remote:false,profile:'partial_current_sessions',offlineScopeReviewed:true,cases:[...CASES],parentRunId:uuid(),
  target:{marker:'development',confirmedHash:digest('synthetic_target'),actualHash:digest('synthetic_target'),sqlHash:digest('synthetic_target'),apiHash:digest('synthetic_target'),authHash:digest('synthetic_target'),tlsMode:'verify-full',caApproved:true,caVerified:true,hostnameVerified:true,fallback:false},expectedParent,parent,control,ids,keys,initial};
 let data=clone(initial),calls=[],reads=0;
 const enabled=a=>['A','B','C'].includes(a),user=a=>ids.users[a];
 function perform(s){
  calls.push(clone(s));const actor=s.actor,body=s.body??{};
  switch(s.route){
   case 'members.own':return {status:200,data:data.members.filter(m=>m.user_id===user(actor))};
   case 'members.other':return {status:200,data:[]};
   case 'members.insert':return error(403,'42501');
   case 'members.enable':return {status:200,data:[]};
   case 'products.base':return {status:200,data:enabled(actor)?data.products.filter(p=>p.owner_id===user(actor)||p.is_available&&p.owner_id!==user('D')):[]};
   case 'products.hidden':return {status:200,data:actor==='A'?data.products.filter(p=>p.id===ids.products.P_H):[]};
   case 'products.public_hidden':return error(404,'not_found');
   case 'products.update':case 'products.delete':return {status:200,data:[]};
   case 'products.create':{
    if(s.channel==='data')return error(403,'42501');if(!enabled(actor))return error(403,'forbidden');
    const fields=['title','description','category','price_amount','condition_description'];
    if(Object.keys(body).length!==5||!Object.keys(body).every(k=>fields.includes(k)))return error(422,'validation_failed');
    if(['title','description','category','condition_description'].some(k=>typeof body[k]!=='string'||!body[k].replace(/^ +| +$/g,'')))return error(422,'validation_failed');
    if(!/^\d+(?:\.\d+)?$/.test(body.price_amount)||/[1-9]/.test((body.price_amount.split('.')[1]??'').slice(2)))return error(422,'validation_failed');
    const p={id:uuid(),owner_id:user(actor),...body,price_amount:Number(body.price_amount).toFixed(2),is_available:true,created_at:'2026-12-03T12:00:00Z'};data.products.push(p);return {status:201,data:p};
   }
   case 'requests.create':{
    if(s.channel==='data')return error(403,'42501');if(!enabled(actor))return error(403,'forbidden');
    if(Object.keys(body).length!==2||!Object.keys(body).every(k=>['product_id','idempotency_key'].includes(k)))return error(422,'validation_failed');
    const previous=data.requests.find(r=>r.buyer_id===user(actor)&&r.idempotency_key===body.idempotency_key);
    if(previous)return previous.product_id===body.product_id?{status:200,data:previous}:error(409,'conflict');
    const p=data.products.find(p=>p.id===body.product_id&&p.is_available&&p.owner_id!==user('D'));
    if(!p)return error(404,'not_found');if(p.owner_id===user(actor))return error(403,'forbidden');
    const r={id:uuid(),product_id:p.id,buyer_id:user(actor),seller_id:p.owner_id,idempotency_key:body.idempotency_key,status:'pending',created_at:'2026-12-03T12:01:00Z',decided_at:null};data.requests.push(r);return {status:201,data:r};
   }
   case 'requests.list':return {status:200,data:enabled(actor)?data.requests.filter(r=>[r.buyer_id,r.seller_id].includes(user(actor))):[]};
   case 'requests.detail':{
    if(!enabled(actor))return error(403,'forbidden');const r=data.requests.find(r=>r.id===ids.requests[s.alias]);
    return r&&[r.buyer_id,r.seller_id].includes(user(actor))?{status:200,data:r}:error(404,'not_found');
   }
   case 'requests.missing':return error(404,'not_found');
   case 'requests.update':case 'requests.delete':return {status:200,data:[]};
   case 'requests.decide':{
    if(!enabled(actor))return error(403,'forbidden');const r=data.requests.find(r=>r.id===ids.requests[s.alias]);
    if(!r||![r.buyer_id,r.seller_id].includes(user(actor)))return error(404,'not_found');if(r.seller_id!==user(actor))return error(403,'forbidden');
    if(r.status!=='pending')return r.status===body.status?{status:200,data:r}:error(409,'conflict');
    r.status=body.status;r.decided_at='2026-12-03T12:02:00Z';return {status:200,data:r};
   }
   default:throw Error('Synthetic route not implemented');
  }
 }
 const journal=createMemoryJournal(initialSupplement(config));
 const ports={kind:'offline_doubles',journal,
  inventory:{kind:'synthetic_read_only_inventory',read:async()=>{reads++;return clone(data);}},
  business:{kind:'synthetic_business',context:a=>({kind:'synthetic_user',actor:a,publicKeyKind:'publishable',role:'authenticated',jwtOrigin:'offline_double'}),attempt:async s=>clone(perform(s))},
  parentFingerprint:async()=>clone(config.parent),exclusivity:async()=>clone(config.control)};
 return {config,ports,journal,perform:s=>clone(perform(s)),inventory:()=>clone(data),mutate:fn=>fn(data),calls:()=>clone(calls),reads:()=>reads,
  executor:()=>createOfflineExecutor(config,ports)};
}
export async function through(executor,last){const results=[];for(const c of CASES){const r=await executor.runCase(c);results.push(r);if(r.category!=='case_observed'&&r.category!=='partial_observed')break;if(c===last)break;}return results;}
