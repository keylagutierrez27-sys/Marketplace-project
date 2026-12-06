import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination } from '../../app/navigation.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct } from '../../infrastructure/api-client.js';
import { PublicationArt } from '../catalog/PublicationArt.js';
import { filterOffers } from './local-market.js';
import type { Filters, OfferKind } from './local-market.js';
import { LocalImages } from './LocalImages.js';
export const localOnly = <p className="callout" role="note">Esta ventana ampliada requiere la demo sintética. Integración de API/Auth/PostgreSQL/Storage pendiente; no se enviarán datos.</p>;
export function Home({ go }: {
    go(d: Destination): void;
}) {
    return <section><div className="catalog-hero"><div><span className="eyebrow">COMUNIDAD UNIVERSITARIA</span><h1 className="hero-title">Tu comunidad.<br />Tu <span>mercado.</span></h1><p>Explora productos, servicios y tutorías sin crear una cuenta.</p><button onClick={() => go({ page: 'catalog' })}>Explorar publicaciones</button></div><div className="hero-illustration" aria-hidden="true"><div className="hero-book one">Aprende.</div><div className="hero-book two">Comparte.</div></div></div><div className="portal-grid">{([['Productos', 'catalog'], ['Servicios', 'service'], ['Tutorías', 'tutoring']] as const).map(([label, kind]) => <article className="card" key={kind}><PublicationArt title={label} category={label}/><h2>{label}</h2><p>Consulta detalles y compara opciones de la comunidad.</p><button onClick={() => go(kind === 'catalog' ? { page: 'catalog' } : { page: 'explore', kind })}>Explorar {label.toLowerCase()}</button></article>)}</div><p className="callout">Para comprar, reservar, solicitar o publicar necesitas una cuenta habilitada. Los pagos ocurren fuera de UniMarket.</p></section>;
}
const blank: Filters = { query: '', category: '', modality: '', faculty: '', min: '', max: '', rating: '' };
export function Explorer({ kind, go }: {
    kind: OfferKind;
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [form, setForm] = useState(blank), [applied, setApplied] = useState(blank), [error, setError] = useState('');
    if (!local && kind !== 'product')
        return <CatalogExplorer kind={kind} go={go} />;
    if (!local) return <section><h1>Catálogo</h1>{localOnly}</section>;
    const source = local.offers().filter(o => o.kind === kind);
    let items = source;
    try {
        items = filterOffers(source, applied);
    }
    catch {
        items = [];
    }
    const title = kind === 'product' ? 'Catálogo' : kind === 'service' ? 'Servicios' : 'Tutorías';
    function apply(e: FormEvent) { e.preventDefault(); try {
        filterOffers(source, form);
        setApplied({ ...form });
        setError('');
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Filtros inválidos.');
    } }
    const select = (field: 'category' | 'modality' | 'faculty', label: string) => <div><label htmlFor={`filter-${field}`}>{label}</label><select id={`filter-${field}`} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })}><option value="">Todas</option>{[...new Set(source.map(o => o[field]).filter(Boolean))].sort().map(x => <option key={x}>{x}</option>)}</select></div>;
    return <section><div className="catalog-hero"><div><span className="eyebrow">EXPLORA SIN INICIAR SESIÓN</span><h1>{title}</h1><p>{kind === 'tutoring' ? 'Aprende con tu comunidad.' : kind === 'service' ? 'Talento universitario a tu alcance.' : 'Encuentra lo que necesitas.'}</p><form onSubmit={apply} className="search-bar"><label htmlFor="public-search">Buscar publicaciones</label><div><input id="public-search" placeholder="¿Qué estás buscando?" value={form.query} onChange={e => setForm({ ...form, query: e.target.value })}/><button>Buscar</button><button type="button" className="secondary" onClick={()=>{setForm({...form,query:''});setApplied({...applied,query:''});setError('');}}>Limpiar búsqueda</button></div></form></div></div>
 <div className="explore-layout"><form className="card filters" onSubmit={apply}><h2>Filtros</h2>{select('category', 'Categoría')}{select('modality', 'Modalidad')}{select('faculty', 'Facultad / escuela')}<div className="form-pair"><label>Precio mínimo<input inputMode="decimal" value={form.min} onChange={e => setForm({ ...form, min: e.target.value })}/></label><label>Precio máximo<input inputMode="decimal" value={form.max} onChange={e => setForm({ ...form, max: e.target.value })}/></label></div><label>Valoración mínima<select value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })}><option value="">Cualquiera</option><option value="4">4 o más</option><option value="4.5">4.5 o más</option></select></label><p className="muted">Un precio por cotizar no se trata como cero. Las valoraciones de las ofertas iniciales son ilustrativas.</p><button className="full-width">Aplicar filtros</button><button className="text-button" type="button" onClick={() => { setForm(blank); setApplied(blank); setError(''); }}>Limpiar filtros</button></form>
 <div>{error && <p role="alert">{error}</p>}<div className="heading-row"><p aria-live="polite" aria-label="Cantidad de resultados">{items.length} publicaciones en esta página</p><button className="secondary" onClick={() => setApplied({ ...applied })}>Actualizar catálogo</button></div>{!items.length && <p role="status">No hay publicaciones que cumplan estos filtros.</p>}<div className="catalog-grid">{items.map(o => <article className="card product-card" key={o.id}>{local.pictures(o.id).length?<LocalImages files={local.pictures(o.id)} cover/>:<PublicationArt title={o.title} category={o.category}/>}<div className="product-card-body"><p className="category">{o.category}</p><h2>{o.title}</h2><p className="price">{o.price === null ? 'Por cotizar' : `Precio: ${o.price}`}{o.kind === 'tutoring' ? ' por sesión' : ''}</p><p>{o.modality} · {o.faculty}</p><button aria-label={kind === 'product' ? `Ver producto: ${o.title}` : `Ver ${kind === 'service' ? 'servicio' : 'tutoría'}: ${o.title}`} onClick={() => go(kind === 'product' ? { page: 'product', id: o.id } : { page: 'offer', id: o.id })}>Ver publicación</button></div></article>)}</div></div></div></section>;
}

function categoryMatches(product: PublicProduct, kind: 'service' | 'tutoring') {
    const category = product.category.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');
    return category.startsWith(kind === 'service' ? 'servicio' : 'tutoria');
}

function CatalogExplorer({ kind, go }: { kind: 'service' | 'tutoring'; go(d: Destination): void }) {
    const { api } = useSession();
    const [items, setItems] = useState<PublicProduct[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(true);
    const [revision, setRevision] = useState(0);
    const title = kind === 'service' ? 'Servicios' : 'Tutorías';

    useEffect(() => {
        let current = true;
        async function load() {
            setBusy(true);
            setError('');
            try {
                const products: PublicProduct[] = [];
                let offset = 0;
                while (true) {
                    const page = await api.products(offset);
                    if (!current) return;
                    products.push(...page.items);
                    if (page.next_offset === null) break;
                    if (page.next_offset <= offset) throw new ApiError('provider_unavailable');
                    offset = page.next_offset;
                }
                if (current) setItems(products.filter(product => categoryMatches(product, kind)));
            } catch (cause) {
                if (current) setError(cause instanceof ApiError ? cause.message : 'No se pudo consultar el catálogo.');
            } finally {
                if (current) setBusy(false);
            }
        }
        void load();
        return () => { current = false; };
    }, [api, kind, revision]);

    return <section aria-label={`Catálogo público de ${title.toLocaleLowerCase('es')}`}>
        <div className="heading-row"><div><p className="breadcrumb">Inicio / {title}</p><h1>{title}</h1><p className="muted">{busy ? 'Buscando publicaciones disponibles' : `${items.length} publicaciones disponibles`}</p></div><button className="secondary" disabled={busy} onClick={() => setRevision(value => value + 1)}>Actualizar catálogo</button></div>
        {busy && <p role="status">Cargando catálogo…</p>}
        {error && <p role="alert">{error}</p>}
        {!busy && !error && items.length === 0 && <div className="card"><p role="status">Aún no hay publicaciones registradas en esta categoría</p><button onClick={() => go({ page: 'publish' })}>+ Publicar</button></div>}
        {!busy && !error && items.length > 0 && <div className="catalog-grid">{items.map(product => <article className="card product-card" key={product.id}>
            <PublicationArt category={product.category} title={product.title} />
            <div className="product-card-body"><p className="category">{product.category}</p><h2>{product.title}</h2><p className="price">Precio: {product.price_amount}</p><p>{product.description}</p>
            </div>
        </article>)}</div>}
    </section>;
}

export function OfferDetail({ id, go, enter }: {
    id: string;
    go(d: Destination): void;
    enter(d: Destination): void;
}) {
    const { local, actor, attempt } = useSession();
    const [slot, setSlot] = useState(() => local?.sessionDraft(id) ?? ''), [message, setMessage] = useState('');
    if (!local)
        return localOnly;
    let offer;
    try {
        offer = local.offer(id);
    }
    catch {
        return <section><h1>Publicación no disponible</h1><p role="alert">No se puede consultar esta oferta.</p></section>;
    }
    const reserve = offer.kind === 'tutoring', target: Destination = { page: 'offer', id, action: reserve ? 'reserve' : 'request' };
    function send() { if (!actor?.enabled) {
        enter(target);
        return;
    } try {
        const o = local!.offer(id), s = slot === '' ? undefined : o.slots[Number(slot)];
        if (reserve && !s)
            throw new Error('Selecciona una sesión.');
        local!.request(id, attempt(id), s?.start ?? '', s?.end ?? '', o.modality);
        setMessage('Solicitud sintética registrada. No confirma reserva ni pago.');
    }
    catch (e) {
        setMessage(e instanceof Error ? e.message : 'No se pudo registrar.');
    } }
    return <section><button className="text-button" onClick={() => go({ page: 'explore', kind: reserve ? 'tutoring' : 'service' })}>Volver al listado</button><div className="detail-layout"><div>{local.pictures(id).length?<div className="publication-photos"><LocalImages files={local.pictures(id)} cover/></div>:<PublicationArt large title={offer.title} category={offer.category}/>}<LocalImages files={local.pictures(id).slice(1)}/><article className="card description-card"><h2>Sobre esta publicación</h2><p>{offer.description}</p><p>Curso: {offer.course || 'No corresponde'} · {offer.duration ? `${offer.duration} minutos` : 'Por encargo'}</p></article></div><article className="card"><span className="category">{reserve ? 'Tutoría' : 'Servicio'}</span><h1>{offer.title}</h1><p className="price">{offer.price === null ? 'Por cotizar' : `Precio: ${offer.price}`}</p><p>{offer.modality}</p><button className="text-button" onClick={() => go({ page: 'publicProfile', id: offer!.owner })}>Ver oferente</button>{reserve && <label>Sesión disponible<select value={slot} onChange={e => { setSlot(e.target.value); local.saveSessionDraft(id, e.target.value); }}><option value="">Selecciona una sesión</option>{offer.slots.map((s, i) => <option key={s.start} value={String(i)}>{s.start.replace('T', ' ')} — {s.end.slice(11)}</option>)}</select></label>}<p>Solicitar no bloquea automáticamente un horario. La reserva se confirma después de recibir el pago y validar disponibilidad.</p><button className="full-width" onClick={send}>{actor?.enabled ? reserve ? 'Enviar solicitud de reserva' : 'Enviar solicitud de servicio' : reserve ? 'Iniciar sesión para reservar' : 'Iniciar sesión para solicitar'}</button>{message && <p role="status">{message}</p>}<button className="text-button" onClick={() => enter({ page: 'requests' })}>Ver mis solicitudes</button></article></div></section>;
}
