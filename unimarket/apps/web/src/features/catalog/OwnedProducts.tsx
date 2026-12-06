import {OwnPublicationsFrame} from '../../ui/ported/OwnPublicationsFrame';
import {StorageImages} from './StorageImages';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import type { Product } from '../../infrastructure/api-client.js';
import type { Route } from '../../app/navigation.js';
export function OwnedProducts({go}:{go(route:Route):void}) {
  const {api}=useSession();const locked=useRef(false);const [revision,setRevision]=useState(0),[saving,setSaving]=useState(false),[notice,setNotice]=useState('');const [items,setItems]=useState<Product[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
  useEffect(()=>{let active=true;setBusy(true);setError('');if(!api.ownedProducts){setError('El contrato de edición no está disponible.');setBusy(false);return;}
    void api.ownedProducts().then(result=>{if(active)setItems(result.items);}).catch(()=>{if(active)setError('No se pudieron consultar tus publicaciones.');}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[api,revision]);
  async function availability(id:string) {
    if(locked.current||!api.setProductAvailability)return;
    const row=items.find(x=>x.id===id);if(!row)return;
    locked.current=true;setSaving(true);setError('');setNotice('');
    try{const next=await api.setProductAvailability(id,!row.is_available);setItems(old=>old.map(x=>x.id===id?next:x));setNotice(next.is_available?'Disponibilidad confirmada por la API.':'Publicación retirada del catálogo; se conserva el historial.');}
    catch{setError('No se confirmó el cambio. Actualiza tus publicaciones antes de volver a intentarlo.');}
    finally{locked.current=false;setSaving(false);}
  }
  return <section>{busy&&<p role="status">Cargando publicaciones propias…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&<OwnPublicationsFrame busy={saving} {...(api.setProductAvailability?{pause:(id:string)=>{void availability(id);}}:{})} myListings={items.map(row=>({id:row.id,title:row.title,price:row.price_amount,status:row.is_available?'disponible':'pausado',category:row.category,type:'producto',image:<StorageImages id={row.id} title={row.title} category={row.category} cover owned/>}))} create={()=>go({page:'publish'})} open={id=>go({page:'product',id})} edit={id=>go({page:'editProduct',id})}/>}<p className="text-xs text-[#6E5659]">Solo productos de tu cuenta. Retirar oculta del catálogo sin borrar solicitudes ni historial; reactivar requiere confirmación de servidor.</p>{notice&&<p role="status">{notice}</p>}<button className="secondary" disabled={saving||busy} onClick={()=>setRevision(n=>n+1)}>Actualizar publicaciones propias</button></section>;
}
