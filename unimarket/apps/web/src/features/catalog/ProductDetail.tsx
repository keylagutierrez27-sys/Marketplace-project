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
  return <section><button className="text-button back-button" onClick={back}>Volver al catálogo</button>
    {error ? <div className="card empty-state"><h1>Publicación no disponible</h1><p role="alert">{error}</p></div> : !product ? <p role="status">Cargando producto…</p> : <article className="detail-layout">
      <div>{local&&local.pictures(product.id).length?<div className="publication-photos"><LocalImages files={local.pictures(product.id)} cover/></div>:<StorageImages id={product.id} category={product.category} title={product.title} />}{local&&local.pictures(product.id).length>1&&<LocalImages files={local.pictures(product.id).slice(1)}/>}<section className="card description-card"><h2>Sobre esta publicación</h2><p className="description">{product.description}</p><p>Conservación: {product.condition_description}</p><p className="muted">Las ilustraciones son decorativas.</p></section></div>
      <div className="card detail-summary"><p className="category">{product.category}</p><h1>{product.title}</h1><p className="price large-price">Precio: {product.price_amount}</p><p className="muted">Consulta pública. Para participar necesitas una cuenta habilitada.</p>
      {local&&openProfile&&<button className="text-button" onClick={()=>openProfile(local.offer(product.id).owner)}>Ver oferente</button>}
      <RequestAction key={product.id} product={product} {...(requireAccess ? { requireAccess } : {})} {...(openRequest ? { openRequest } : {})} /></div>
    </article>}
  </section>;
}
