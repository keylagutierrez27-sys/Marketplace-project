import {useEffect,useRef} from 'react';
import {useSession} from '../../app/session.js';
import {filterOffers} from '../../features/experience/local-market.js';
import type {Listing} from './types';
export function useCatalogPort(){
 const session=useSession(),allocated=useRef<string[]>([]),serial=useRef(0);
 useEffect(()=>()=>{serial.current++;allocated.current.forEach(URL.revokeObjectURL);},[]);
 return async function request<T>(path:string):Promise<{data:T;headers:Headers}>{
  const revision=++serial.current;const url=new URL(path,'https://view.invalid');if(url.pathname!=='/api/listings')throw new Error('Operación de presentación no disponible.');
  const q=url.searchParams,type=q.get('type'),offset=Number(q.get('offset')??'0');
  const category=q.get('category')??'',condition=q.get('condition')??'';
  let rows:Listing[]=[],next:number|null=null;const fresh:string[]=[];
  const files=(blobs:Blob[])=>blobs.map(b=>{const u=URL.createObjectURL(b);fresh.push(u);return u;});
  if(session.local){
   const offers=filterOffers(session.local.offers().filter(o=>!type||o.kind===({producto:'product',servicio:'service',tutoria:'tutoring'} as const)[type as 'producto']),{query:q.get('search')??'',category,modality:q.get('modality')??'',min:q.get('minPrice')??'',max:q.get('maxPrice')??'',faculty:q.get('faculty')??'',rating:q.get('rating')??''}).filter(o=>(!condition||o.condition.toLocaleLowerCase().includes(condition.toLocaleLowerCase()))&&(!q.get('sessionType')||o.condition.toLocaleLowerCase().includes(q.get('sessionType')!.toLocaleLowerCase())));
   rows=offers.map(o=>{const profile=session.local!.publicProfile(o.owner);return {id:o.id,seller_id:o.owner,type:o.kind==='product'?'producto':o.kind==='tutoring'?'tutoria':'servicio',title:o.title,category:o.category,condition:o.condition,modality:o.modality,session_type:o.condition,price:o.price,price_unit:o.kind==='tutoring'?`por sesión (${o.duration} min)`:'',description:o.description,topics:o.course?[o.course]:[],images:files(session.local!.pictures(o.id)),slots:o.slots.map(s=>s.start+'|'+s.end),status:o.available?'disponible':'pausado',created_at:'',seller_name:profile.name,seller_school:profile.school,seller_rating:profile.average,seller_rating_count:profile.reviews.length};});
  }else{
   if(type&&type!=='producto')throw new Error('No hay tablas ni endpoints reales de este módulo todavía. No se presentan ejemplos como ofertas disponibles.');
   const result=await session.api.products(offset,{q:q.get('search')??'',category,min_price:q.get('minPrice')??'',max_price:q.get('maxPrice')??'',condition});next=result.next_offset??null;
   rows=await Promise.all(result.items.map(async p=>{let images:string[]=[];try{if(session.storage)images=files(await session.storage.read(p.id));}catch{/* An absent photo is never replaced by a stock product photo. */}
    return {id:p.id,seller_id:'',type:'producto' as const,title:p.title,category:p.category,condition:p.condition_description,modality:'',session_type:'',price:p.price_amount,price_unit:'',description:p.description,topics:[],images,slots:[],status:'disponible' as const,created_at:p.created_at,seller_name:'Perfil no disponible',seller_school:'Sin datos públicos',seller_rating:null,seller_rating_count:0};}));
  }
  const sort=q.get('sort');if(sort==='price_asc'||sort==='price_desc')rows.sort((a,b)=>a.price===null?1:b.price===null?-1:(Number(a.price)-Number(b.price))*(sort==='price_asc'?1:-1));
  if(sort==='rating')rows.sort((a,b)=>(b.seller_rating??-1)-(a.seller_rating??-1));
  if(revision!==serial.current){fresh.forEach(URL.revokeObjectURL);throw new Error('Consulta sustituida.');}allocated.current.forEach(URL.revokeObjectURL);allocated.current=fresh;
  return {data:{items:rows,total:rows.length,nextOffset:next} as T,headers:new Headers()};
 };
}
