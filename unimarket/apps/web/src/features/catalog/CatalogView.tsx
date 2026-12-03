import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct } from '../../infrastructure/api-client.js';
import { ProductDetail } from './ProductDetail.js';
export function CatalogView() {
  const { api } = useSession();
  const [items, setItems] = useState<PublicProduct[]>([]); const [selected, setSelected] = useState<string | null>(null);
  const [offset, setOffset] = useState(0); const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(true); const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true; setBusy(true); setError(''); setItems([]);
    api.products(offset).then(result => { if (current) { setItems(result.items); setNextOffset(result.next_offset ?? null); } }).catch(error => {
      if (current) setError(error instanceof ApiError ? error.message : 'No se pudo consultar el catálogo.');
    }).finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [api, revision, offset]);
  if (selected) return <ProductDetail id={selected} back={() => { setSelected(null); setRevision(n => n + 1); }} />;
  return <section><div className="heading-row"><h1>Catálogo</h1><button disabled={busy} onClick={() => setRevision(n => n + 1)}>Actualizar catálogo</button></div>
    {busy && <p role="status">Cargando catálogo…</p>}{error && <p role="alert">{error}</p>}
    {!busy && !error && !items.length && <p>No hay productos disponibles.</p>}
    <div className="catalog-grid">{items.map(product => <article className="card" key={product.id}>
      <p className="category">{product.category}</p><h2>{product.title}</h2><p className="price">Precio: {product.price_amount}</p>
      <p>Conservación: {product.condition_description}</p><button onClick={() => setSelected(product.id)}>Ver producto: {product.title}</button>
    </article>)}</div>
    <div className="heading-row"><button disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))}>Página anterior</button><button disabled={busy || nextOffset === null} onClick={() => { if (nextOffset !== null) setOffset(nextOffset); }}>Página siguiente</button></div>
  </section>;
}
