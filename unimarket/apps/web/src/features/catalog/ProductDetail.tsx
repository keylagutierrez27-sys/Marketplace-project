import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct } from '../../infrastructure/api-client.js';
import { RequestAction } from '../requests/RequestAction.js';
export function ProductDetail({ id, back }: { id: string; back(): void }) {
  const { api } = useSession();
  const [product, setProduct] = useState<PublicProduct | null>(null); const [error, setError] = useState('');
  useEffect(() => {
    let current = true; setProduct(null); setError('');
    api.product(id).then(row => { if (current) setProduct(row); }).catch(error => {
      if (current) setError(error instanceof ApiError ? error.message : 'No se pudo consultar el producto.');
    });
    return () => { current = false; };
  }, [id, api]);
  return <section><button onClick={back}>Volver al catálogo</button>
    {error ? <p role="alert">{error}</p> : !product ? <p role="status">Cargando producto…</p> : <article className="card detail">
      <p className="category">{product.category}</p><h1>{product.title}</h1><p className="price">Precio: {product.price_amount}</p>
      <p className="description">{product.description}</p><p>Conservación: {product.condition_description}</p>
      <RequestAction key={product.id} product={product} />
    </article>}
  </section>;
}
