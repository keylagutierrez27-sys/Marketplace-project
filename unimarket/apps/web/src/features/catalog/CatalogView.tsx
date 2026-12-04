import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { ProductSearch, PublicProduct } from '../../infrastructure/api-client.js';
import { ProductDetail } from './ProductDetail.js';
import { StorageImages } from './StorageImages.js';
const empty = { q:'', category:'', min_price:'', max_price:'', condition:'' };
export function CatalogView({ openProduct, home=false, all, unavailable }: { openProduct?(id: string): void; home?: boolean; all?():void; unavailable?(kind:'service'|'tutoring'):void } = {}) {
  const { api } = useSession();
  const [items,setItems] = useState<PublicProduct[]>([]), [selected,setSelected] = useState<string|null>(null);
  const [draft,setDraft] = useState(empty), [filters,setFilters] = useState<ProductSearch>({});
  const [offset,setOffset] = useState(0), [nextOffset,setNextOffset] = useState<number|null>(null);
  const [error,setError] = useState(''),[busy,setBusy] = useState(true),[revision,setRevision] = useState(0);
  const filtering = Object.values(filters).some(Boolean);
  useEffect(()=>{
    let current=true; setBusy(true); setError(''); setItems([]);
    api.products(offset,filters).then(result=>{if(current){setItems(result.items);setNextOffset(result.next_offset??null);}}).catch(e=>{
      if(current)setError(e instanceof ApiError?e.message:'No se pudo consultar el catálogo.');
    }).finally(()=>{if(current)setBusy(false);});
    return()=>{current=false;};
  },[api,offset,filters,revision]);
  function search(event?:FormEvent) { event?.preventDefault();setOffset(0);setFilters({...draft}); }
  function clear() {setDraft(empty);setFilters({});setOffset(0);}
  function category(value:string) {const next={...draft,category:value};setDraft(next);setFilters(next);setOffset(0);}
  if(selected)return <ProductDetail id={selected} back={()=>{setSelected(null);setRevision(n=>n+1);}}/>;
  const shown=home&&!filtering?items.slice(0,4):items;
  return <section className={home?'real-home':'real-catalog'} aria-label={home?'Inicio público':'Catálogo público'}>
    <div className="market-hero">
      <div className="market-hero-copy"><p className="eyebrow">COMUNIDAD UNIVERSITARIA</p><h1>{home?<>Compra, vende y<br/>aprende en la <span>UNSCH</span></>:<>Encuentra lo que <span>necesitas</span></>}</h1><p>El mercado estudiantil de la Universidad Nacional de San Cristóbal de Huamanga.</p>
        <form className="market-search" onSubmit={search}><label className="sr-only" htmlFor="catalog-search">Buscar publicaciones</label><span aria-hidden="true">⌕</span><input id="catalog-search" value={draft.q} maxLength={100} onChange={e=>setDraft({...draft,q:e.target.value})} placeholder="¿Qué estás buscando?"/><button>Buscar</button></form>
        <div className="market-shortcuts" aria-label="Accesos por categoría"><button className="secondary" onClick={()=>category('Libros')}>▤ Libros</button><button className="secondary" onClick={()=>category('Materiales')}>✎ Materiales</button><button className="secondary" onClick={()=>unavailable?.('tutoring')}>◇ Tutorías</button><button className="secondary" onClick={()=>unavailable?.('service')}>◉ Diseño</button></div>
      </div>
      <div className="market-campus"><div className="campus-art" aria-hidden="true"><i/><i/><i/><i/><i/></div><p>Fotografía del campus pendiente de un recurso local autorizado.</p></div>
    </div>
    <details className="market-filter-panel" open={!home||filtering}><summary>Filtrar publicaciones</summary><form className="market-filters card" onSubmit={search} aria-label="Filtros del catálogo">
      <div><label htmlFor="filter-category">Categoría</label><input id="filter-category" value={draft.category} maxLength={80} onChange={e=>setDraft({...draft,category:e.target.value})} placeholder="Todas las categorías"/></div>
      <div><label htmlFor="filter-min">Precio mínimo (S/)</label><input id="filter-min" inputMode="decimal" value={draft.min_price} onChange={e=>setDraft({...draft,min_price:e.target.value})} placeholder="0.00"/></div>
      <div><label htmlFor="filter-max">Precio máximo (S/)</label><input id="filter-max" inputMode="decimal" value={draft.max_price} onChange={e=>setDraft({...draft,max_price:e.target.value})} placeholder="Sin máximo"/></div>
      <div><label htmlFor="filter-condition">Condición</label><input id="filter-condition" value={draft.condition} maxLength={200} onChange={e=>setDraft({...draft,condition:e.target.value})} placeholder="Por ejemplo, usado"/></div>
      <button>Aplicar filtros</button><button type="button" className="secondary" onClick={clear}>Limpiar búsqueda y filtros</button>
    </form></details>
    <div className="heading-row"><div><h2 className="section-title">{home&&!filtering?'Publicaciones recientes':home?'Resultados del catálogo':'Catálogo'}</h2><p role="status" aria-live="polite">{busy?'Cargando publicaciones…':error?'Consulta sin resultado confirmado':`${shown.length} publicaciones en esta página`}</p></div>{home&&all?<button className="text-button" onClick={all}>Ver todas ›</button>:<button className="secondary" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Actualizar catálogo</button>}</div>
    {error&&<div className="card empty-state"><p role="alert">{error}</p><button onClick={()=>setRevision(n=>n+1)}>Reintentar consulta</button></div>}
    {!busy&&!error&&!items.length&&<div className="card empty-state"><h2>{filtering?'No encontramos publicaciones':'Aún no hay publicaciones disponibles'}</h2><p>{filtering?'Prueba otras palabras o limpia los filtros.':'Las publicaciones aparecerán cuando la API confirme que están disponibles.'}</p><button className="secondary" onClick={clear}>Limpiar búsqueda</button></div>}
    <div className="catalog-grid recent-grid">{shown.map(product=><article className="card product-card" key={product.id}>
      <StorageImages id={product.id} title={product.title} category={product.category} cover/>
      <div className="product-card-body"><p className="category">{product.category}</p><h2>{product.title}</h2><p className="price">S/ {product.price_amount}</p><p className="muted">{product.condition_description}</p><div className="real-offer-meta"><span>Oferente: perfil no disponible</span><span>☆ Sin calificaciones disponibles</span></div><button className="full-width" aria-label={`Ver producto: ${product.title}`} onClick={()=>openProduct?openProduct(product.id):setSelected(product.id)}>Ver publicación</button></div>
    </article>)}</div>
    {(!home||filtering)&&<div className="pagination"><button className="secondary" disabled={busy||offset===0} onClick={()=>setOffset(Math.max(0,offset-20))}>Página anterior</button><span>Página {Math.floor(offset/20)+1}</span><button className="secondary" disabled={busy||nextOffset===null} onClick={()=>{if(nextOffset!==null)setOffset(nextOffset);}}>Página siguiente</button></div>}
  </section>;
}
