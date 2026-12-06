import type {PublicProductRepository,PublicProduct,ProductSearch} from '../application/public-products.js';
import {publicProductDto} from '../application/public-products.js';
// Public projection only. Errors and missing details are never cached.
export function createPublicCatalogCache(source:PublicProductRepository,generation:()=>number,now:()=>number=()=>performance.now()):PublicProductRepository {
 const entries=new Map<string,{json:string;bytes:number;expires:number;generation:number}>();let bytes=0;
 function remove(key:string){const old=entries.get(key);if(old)bytes-=old.bytes;entries.delete(key);}
 async function read<T extends PublicProduct|PublicProduct[]|null>(key:string,load:()=>Promise<T>):Promise<T>{
  let stamp:number;try{stamp=generation();}catch{return load();}
  const old=entries.get(key);if(old&&old.generation===stamp&&now()<old.expires)return JSON.parse(old.json) as T;if(old)remove(key);
  const value=await load();if(value===null)return value;const json=JSON.stringify(value),size=new TextEncoder().encode(json).length;
  if(size>1024*1024)return value;
  try{if(generation()!==stamp)return value;}catch{return value;}
  while(entries.size>=100||bytes+size>10*1024*1024){const key=entries.keys().next().value;if(key===undefined)break;remove(key);}
  entries.set(key,{json,bytes:size,expires:now()+3000,generation:stamp});bytes+=size;return JSON.parse(json) as T;
 }
 return {list(limit:number,offset:number,filters?:ProductSearch){return read(JSON.stringify(['list',limit,offset,filters??{}]),async()=>{const rows=await source.list(limit,offset,filters);return rows.map(publicProductDto);});},
 detail(id:string){return read('detail:'+id,async()=>{const row=await source.detail(id);return row===null?null:publicProductDto(row);});}};
}
