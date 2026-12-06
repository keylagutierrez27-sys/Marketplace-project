import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct } from '../../infrastructure/api-client.js';
import { ProductDetail } from './ProductDetail.js';
import { PublicationArt } from './PublicationArt.js';
export function CatalogView({ openProduct, openExplore }: { openProduct?(id: string): void; openExplore?(kind: 'service' | 'tutoring'): void } = {}) {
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
  return <section aria-label="Catálogo público"><div className="catalog-hero"><div><span className="eyebrow">EXPLORA TU COMUNIDAD</span><p className="hero-title">Encuentra lo que<br /><span>necesitas.</span></p><p>Libros, materiales y artículos para tu vida universitaria.</p><span className="hero-tag">Consulta pública · Sin iniciar sesión</span>{openExplore && <div className="account-links"><button className="secondary" onClick={() => openExplore('service')}>Servicios</button><button className="secondary" onClick={() => openExplore('tutoring')}>Tutorías</button></div>}</div><div className="hero-illustration" aria-hidden="true"><div className="hero-circle" /><div className="hero-book one">Aprende.</div><div className="hero-book two">Comparte.</div><div className="hero-book three">Conecta.</div></div></div>
    <div className="heading-row"><div><p className="breadcrumb">Inicio / Productos</p><h1>Catálogo</h1><p className="muted">{busy ? 'Buscando publicaciones disponibles' : `${items.length} publicaciones en esta página`} · Detalles abiertos a la comunidad</p></div><button className="secondary" disabled={busy} onClick={() => setRevision(n => n + 1)}>Actualizar catálogo</button></div>
    {busy && <p role="status">Cargando catálogo…</p>}{error && <p role="alert">{error}</p>}
    {!busy && !error && !items.length && <p>No hay productos disponibles.</p>}
    <div className="catalog-grid">{items.map(product => <article className="card product-card" key={product.id}>
      <PublicationArt category={product.category} title={product.title} /><div className="product-card-body"><p className="category">{product.category}</p><h2>{product.title}</h2><p className="price">Precio: {product.price_amount}</p>
      <p className="muted">Conservación: {product.condition_description}</p><button className="full-width" aria-label={`Ver producto: ${product.title}`} onClick={() => openProduct ? openProduct(product.id) : setSelected(product.id)}>Ver publicación <span aria-hidden="true">↗</span></button></div>
    </article>)}</div>
    <div className="pagination"><button className="secondary" disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))}>Página anterior</button><span>Página {Math.floor(offset / 20) + 1}</span><button className="secondary" disabled={busy || nextOffset === null} onClick={() => { if (nextOffset !== null) setOffset(nextOffset); }}>Página siguiente</button></div>
  </section>;
}
