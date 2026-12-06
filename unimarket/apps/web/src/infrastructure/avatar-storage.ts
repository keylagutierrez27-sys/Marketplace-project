import {createClient} from '@supabase/supabase-js';
import {getSupabaseConfiguration} from './supabase-configuration.js';
import {preparePublicationImage} from './publication-storage.js';
export const avatarBucket='unimarket-avatars';
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const failure=()=>new Error('No se confirmó el guardado de la foto. El perfil de texto puede estar guardado; conserva la imagen y reintenta explícitamente.');
export interface AvatarTransport {
 upload(path:string,file:File,type:string):Promise<{error:unknown}>;
 attach(path:string|null):Promise<{error:unknown}>;
 paths(user:string):Promise<{data:unknown;error:unknown}>;
 download(path:string):Promise<{data:Blob|null;error:unknown}>;
 prepare?(file:File):Promise<File>;
}
export function createAvatarStorage(token:()=>string|null,transport?:AvatarTransport) {
 const client=()=>{const config=getSupabaseConfiguration();return createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},accessToken:async()=>token()});};
 const remote=transport??{
  upload:(path:string,file:File,type:string)=>client().storage.from(avatarBucket).upload(path,file,{upsert:false,contentType:type}),
  attach:(path:string|null)=>client().rpc('unimarket_set_profile_avatar',{p_path:path}),
  paths:(user:string)=>client().rpc('unimarket_profile_avatar',{p_user_id:user}),
  download:(path:string)=>client().storage.from(avatarBucket).download(path),
 };
 const journals=new Map<string,Map<File,{path:string;attempted:boolean;uploaded:boolean}>>(),busy=new Set<string>();
 async function paths(user:string):Promise<string[]> {
  if(!uuid.test(user))throw new Error('Perfil inválido.');
  let result;try{result=await remote.paths(user);}catch{throw failure();}
  if(result.error||!Array.isArray(result.data)||result.data.length>1||result.data.some((v:unknown)=>typeof v!=='string'||!new RegExp(`^${user}/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\\.(jpg|png)$`,'i').test(v)))throw failure();
  return result.data;
 }
 return {
  async read(user:string):Promise<Blob|null>{const list=await paths(user);if(!list.length)return null;let result;try{result=await remote.download(list[0]!);}catch{throw failure();}if(result.error||!result.data)throw failure();return result.data;},
  async upload(user:string,original:File) {
   if(!token()||!uuid.test(user))throw new Error('Se requiere sesión válida.');
   if(busy.has(user))throw new Error('Ya se está guardando la foto.');busy.add(user);
   try{
    const file=await (transport?.prepare??preparePublicationImage)(original);
    let journal=journals.get(user);if(!journal){journal=new Map();journals.set(user,journal);}
    let item=journal.get(original);if(!item){item={path:`${user}/${crypto.randomUUID()}.${file.type==='image/jpeg'?'jpg':'png'}`,attempted:false,uploaded:false};journal.set(original,item);}
    if(!item.uploaded&&item.attempted){
     let result;try{result=await remote.download(item.path);}catch{throw failure();}
     if(result.data&&!result.error){const a=new Uint8Array(await file.arrayBuffer()),b=new Uint8Array(await result.data.arrayBuffer());if(a.length!==b.length||a.some((v,i)=>v!==b[i]))throw failure();item.uploaded=true;}
     else if(String((result.error as {statusCode?:unknown;status?:unknown}|null)?.statusCode??(result.error as {status?:unknown}|null)?.status)!=='404')throw failure();
    }
    if(!item.uploaded){item.attempted=true;let result;try{result=await remote.upload(item.path,file,file.type);}catch{throw failure();}if(result.error)throw failure();item.uploaded=true;}
    let attached;try{attached=await remote.attach(item.path);}catch{throw failure();}if(attached.error)throw failure();
    if(!(await paths(user)).includes(item.path))throw failure();
   }finally{busy.delete(user);}
  },
  async detach(user:string){if(!token()||!uuid.test(user))throw new Error('Se requiere sesión válida.');if(busy.has(user))throw new Error('Ya se está guardando la foto.');busy.add(user);try{let result;try{result=await remote.attach(null);}catch{throw failure();}if(result.error||(await paths(user)).length)throw failure();}finally{busy.delete(user);}},
 };
}
export type AvatarStorage=ReturnType<typeof createAvatarStorage>;
