import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import type { Product } from '../../infrastructure/api-client.js';
import type { Route } from '../../app/navigation.js';
export function OwnedProducts({go}:{go(route:Route):void}) {
  const {api}=useSession();const [items,setItems]=useState<Product[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
  useEffect(()=>{let active=true;if(!api.ownedProducts){setError('El contrato de edición no está disponible.');setBusy(false);return;}
    void api.ownedProducts().then(result=>{if(active)setItems(result.items);}).catch(()=>{if(active)setError('No se pudieron consultar tus publicaciones.');}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[api]);
  return <section><h1>Mis publicaciones</h1><p>Solo se consultan los productos de tu cuenta autenticada.</p>{busy&&<p role="status">Cargando publicaciones propias…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&!items.length&&<p>Aún no tienes productos publicados.</p>}
    <div className="catalog-grid">{items.map(row=><article className="card" key={row.id}><h2>{row.title}</h2><p>S/ {row.price_amount}</p><p>{row.is_available?'Disponible':'No disponible'}</p><button onClick={()=>go({page:'editProduct',id:row.id})}>Editar {row.title}</button><button className="secondary" onClick={()=>go({page:'product',id:row.id})}>Ver publicación</button></article>)}</div></section>;
}
