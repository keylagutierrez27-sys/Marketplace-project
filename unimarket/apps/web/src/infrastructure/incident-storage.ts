import {createClient} from '@supabase/supabase-js';
import {getSupabaseConfiguration} from './supabase-configuration.js';
import {preparePublicationImage} from './publication-storage.js';
export interface IncidentStorageTransport {upload(path:string,file:File,type:string):Promise<{error:unknown}>;download(path:string):Promise<{data:Blob|null;error:unknown}>;prepare?(file:File):Promise<File>}
export function createIncidentStorage(token:()=>string|null,transport?:IncidentStorageTransport){
 const client=()=>{const c=getSupabaseConfiguration();return createClient(c.url,c.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},accessToken:async()=>token()});};
 const remote=transport??{upload:(path:string,file:File,type:string)=>client().storage.from('unimarket-incidents').upload(path,file,{upsert:false,contentType:type}),download:(path:string)=>client().storage.from('unimarket-incidents').download(path)};
 const journal=new WeakMap<File,{path:string;attempted:boolean;uploaded:boolean}>(),uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 return {async upload(id:string,user:string,source:File){if(!token()||!uuid.test(id)||!uuid.test(user))throw Error('Se requiere sesión válida.');const file=await (transport?.prepare??preparePublicationImage)(source);let entry=journal.get(source);if(entry&&!entry.path.startsWith(id+'/'+user+'/'))throw Error('El archivo corresponde a otro reporte o cuenta.');if(!entry){entry={path:`${id}/${user}/${crypto.randomUUID()}.${file.type==='image/png'?'png':'jpg'}`,attempted:false,uploaded:false};journal.set(source,entry);}
 if(entry.attempted&&!entry.uploaded){const probe=await remote.download(entry.path);if(probe.data&&!probe.error){const a=new Uint8Array(await file.arrayBuffer()),b=new Uint8Array(await probe.data.arrayBuffer());if(a.length!==b.length||a.some((v,i)=>v!==b[i]))throw Error('El objeto remoto no coincide con la selección.');entry.uploaded=true;}else if(String((probe.error as {statusCode?:unknown;status?:unknown})?.statusCode??(probe.error as {status?:unknown})?.status)!=='404')throw Error('No se pudo comprobar la subida anterior. No se creará otro objeto.');}
 if(!entry.uploaded){entry.attempted=true;const result=await remote.upload(entry.path,file,file.type);if(result.error)throw Error('No se confirmó la subida de evidencia. Conserva la selección para reintentar.');entry.uploaded=true;}return entry.path;},
 async download(path:string){if(!token())throw Error('Se requiere sesión.');const result=await remote.download(path);if(result.error||!result.data)throw Error('Evidencia no autorizada o no disponible.');return result.data;}
 };
}
export type IncidentStorage=ReturnType<typeof createIncidentStorage>;
