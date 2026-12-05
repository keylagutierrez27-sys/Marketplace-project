import {ListingDetailFrame} from '../../ui/ported/ListingDetailFrame';
import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct } from '../../infrastructure/api-client.js';
import { RequestAction } from '../requests/RequestAction.js';
import { StorageImages } from './StorageImages.js';
import { LocalImages } from '../experience/LocalImages.js';
export function ProductDetail({ id, back, requireAccess, requestIntent, openRequest, openProfile }: { id: string; back(): void; requireAccess?(): void; requestIntent?: boolean; openRequest?(id: string): void; openProfile?(id:string):void }) {
  const { api, local } = useSession();
  const [product, setProduct] = useState<PublicProduct | null>(null); const [error, setError] = useState('');
  useEffect(() => {
    let current = true; setProduct(null); setError('');
    api.product(id).then(row => { if (current) setProduct(row); }).catch(error => {
      if (current) setError(error instanceof ApiError ? error.message : 'No se pudo consultar el producto.');
    });
    return () => { current = false; };
  }, [id, api]);
  useEffect(() => { if (product && requestIntent) document.getElementById('request-intent')?.focus(); }, [product, requestIntent]);
  if(error)return <section className="card empty-state"><h1>Publicación no disponible</h1><p role="alert">{error}</p><button onClick={back}>Volver al catálogo</button></section>;
  if(!product)return <p role="status">Cargando producto…</p>;
  return <ListingDetailFrame listing={{id:product.id,seller_id:'',type:'producto',title:product.title,description:product.description,category:product.category,condition:product.condition_description,modality:'',session_type:'',price:product.price_amount,price_unit:'',topics:[product.condition_description],images:[],slots:[],status:'disponible',created_at:product.created_at,seller_name:'Perfil no disponible',seller_school:'Sin datos públicos',seller_rating:null,seller_rating_count:0}} onNavigate={back} gallery={<><button className="text-button" onClick={back}>Volver al catálogo</button>{local&&local.pictures(product.id).length?<div className="publication-photos"><LocalImages files={local.pictures(product.id)} cover/></div>:<StorageImages id={product.id} category={product.category} title={product.title}/>}{local&&local.pictures(product.id).length>1&&<LocalImages files={local.pictures(product.id).slice(1)}/>}</>} requestControls={<>{local&&openProfile&&<button className="text-button" onClick={()=>openProfile(local.offer(product.id).owner)}>Ver oferente</button>}<RequestAction key={product.id} product={product} {...(requireAccess?{requireAccess}:{})} {...(openRequest?{openRequest}:{})}/></>}/>;
}
