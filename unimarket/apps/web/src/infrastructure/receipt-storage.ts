import {createClient} from '@supabase/supabase-js';
import {getSupabaseConfiguration} from './supabase-configuration.js';
import {preparePublicationImage} from './publication-storage.js';
export function createReceiptStorage(token:()=>string|null){
 const client=()=>{const c=getSupabaseConfiguration();return createClient(c.url,c.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},accessToken:async()=>token()});};
 const saved=new Map<File,string>();
 return {async upload(id:string,user:string,source:File){if(!token())throw Error('Se requiere sesión.');const file=await preparePublicationImage(source);let path=saved.get(source);if(path&&!path.startsWith(`${id}/${user}/`))throw Error('Archivo asociado a otra operación.');
 if(!path){path=`${id}/${user}/${crypto.randomUUID()}.${file.type==='image/png'?'png':'jpg'}`;saved.set(source,path);}
 const bucket=client().storage.from('unimarket-receipts');const probe=await bucket.download(path);
 if(probe.data){const a=new Uint8Array(await file.arrayBuffer()),b=new Uint8Array(await probe.data.arrayBuffer());if(a.length!==b.length||a.some((x,i)=>x!==b[i]))throw Error('Contenido distinto.');return path;}
 if(String(probe.error?.status)!=='404'&&String((probe.error as unknown as {statusCode?:string})?.statusCode)!=='404')throw Error('No se pudo comprobar el archivo privado.');
 const {error}=await bucket.upload(path,file,{upsert:false,contentType:file.type});if(error)throw Error('No se confirmó la subida; conserva el archivo para reintentar.');return path;},
 async open(path:string){const {data,error}=await client().storage.from('unimarket-receipts').download(path);if(error||!data)throw Error('Comprobante no autorizado o no disponible.');return URL.createObjectURL(data);},
 async receiver(id:string){const {data,error}=await client().rpc('unimarket_agreement_receiver',{p_id:id});if(error)throw Error('No se pudo consultar el receptor.');return data as {method:string;holder:string;destination:string}|null;}
 };
}
