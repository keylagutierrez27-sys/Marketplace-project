import {OwnPublicationsFrame} from '../../ui/ported/OwnPublicationsFrame';
import {StorageImages} from './StorageImages';
import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import type { Product } from '../../infrastructure/api-client.js';
import type { Route } from '../../app/navigation.js';
export function OwnedProducts({go}:{go(route:Route):void}) {
  const {api}=useSession();const [items,setItems]=useState<Product[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
  useEffect(()=>{let active=true;if(!api.ownedProducts){setError('El contrato de edición no está disponible.');setBusy(false);return;}
    void api.ownedProducts().then(result=>{if(active)setItems(result.items);}).catch(()=>{if(active)setError('No se pudieron consultar tus publicaciones.');}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[api]);
  return <section>{busy&&<p role="status">Cargando publicaciones propias…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&<OwnPublicationsFrame myListings={items.map(row=>({id:row.id,title:row.title,price:row.price_amount,status:row.is_available?'disponible':'pausado',category:row.category,type:'producto',image:<StorageImages id={row.id} title={row.title} category={row.category} cover owned/>}))} create={()=>go({page:'publish'})} open={id=>go({page:'product',id})} edit={id=>go({page:'editProduct',id})}/>}<p className="text-xs text-[#6E5659]">Solo productos de tu cuenta. Pausar/borrar por API no está integrado en este contrato.</p></section>;
}
