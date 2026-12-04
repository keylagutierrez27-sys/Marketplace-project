import {useEffect,useState} from 'react';
import {useSession} from '../../app/session.js';
export function OwnerImages({id}:{id:string}) {
  const {storage}=useSession();const [images,setImages]=useState<{path:string;url:string}[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0);
  useEffect(()=>{if(!storage)return;let active=true;const urls:string[]=[];setBusy(true);setError('');
    void storage.entries(id,true).then(items=>{if(active)setImages(items.map(item=>{const url=URL.createObjectURL(item.blob);urls.push(url);return {path:item.path,url};}));}).catch(()=>{if(active)setError('No se pudieron consultar las imágenes propias.');}).finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url));};},[id,storage,revision]);
  async function remove(path:string){if(!storage||busy)return;setBusy(true);setError('');try{await storage.remove(id,path);setRevision(n=>n+1);}catch(e){setError(e instanceof Error?e.message:'No se confirmó el retiro.');}finally{setBusy(false);}}
  return <section className="card"><h2>Imágenes guardadas</h2>{busy&&<p role="status">Consultando Storage…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&!images.length&&<p>Sin imágenes guardadas.</p>}<div className="local-images">{images.map((image,i)=><figure key={image.path}><img src={image.url} alt={`Foto guardada ${i+1}`}/><button className="secondary" disabled={busy} onClick={()=>void remove(image.path)}>Retirar foto guardada {i+1}</button></figure>)}</div><button className="text-button" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Volver a consultar imágenes</button></section>;
}
