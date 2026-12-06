import {SlotsSelector} from '../../ui/ported/SlotsSelector';
import {ListingDetailFrame} from '../../ui/ported/ListingDetailFrame';
import {viewDestination} from '../../ui/ported/NavigationBridge';
import {CampusHero,ReferenceImage} from '../../shared/ReferenceVisuals.js';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination } from '../../app/navigation.js';
import { PublicationArt } from '../catalog/PublicationArt.js';
import { filterOffers } from './local-market.js';
import type { Filters, OfferKind } from './local-market.js';
import { LocalImages } from './LocalImages.js';
export const localOnly = <p className="callout" role="note">Esta ventana ampliada requiere la demo sintética. Integración de API/Auth/PostgreSQL/Storage pendiente; no se enviarán datos.</p>;
let homeQuery='';
export function Home({go}:{go(d:Destination):void}) {
 const {local}=useSession();const [query,setQuery]=useState('');
 const items=local?.offers().slice(0,4)??[];
 return <section className="synthetic-home"><CampusHero title={<>Tu comunidad.<br/>Tu <span>mercado.</span></>} description="Compra, vende y aprende en la comunidad UNSCH."><form className="market-search" onSubmit={e=>{e.preventDefault();homeQuery=query;go({page:'catalog'});}}><label className="sr-only" htmlFor="home-search">Buscar publicaciones</label><input id="home-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="¿Qué estás buscando?"/><button>Buscar</button></form><div className="market-shortcuts"><button className="secondary" onClick={()=>go({page:'catalog'})}>Productos</button><button className="secondary" aria-label="Explorar servicios" onClick={()=>go({page:'explore',kind:'service'})}>Servicios</button><button className="secondary" onClick={()=>go({page:'explore',kind:'tutoring'})}>Tutorías</button></div></CampusHero><div className="heading-row"><h2>Publicaciones recientes</h2><button className="text-button" onClick={()=>go({page:'catalog'})}>Ver todas</button></div><div className="catalog-grid recent-grid">{items.map(o=><article key={o.id} className="card product-card"><ReferenceImage kind={o.kind==='tutoring'?'tutoring':o.kind==='service'?'design':o.category==='Libros'?'calculus':o.category==='Tecnología'?'technology':'notes'}/><div className="product-card-body"><span className="category">{o.category}</span><h2>{o.title}</h2><p className="price">{o.price===null?'Por cotizar':`S/ ${o.price}`}</p><p className="muted">Oferta sintética · imagen ilustrativa</p><button onClick={()=>go(o.kind==='product'?{page:'product',id:o.id}:{page:'offer',id:o.id})}>Ver publicación</button></div></article>)}</div><p className="callout">Datos sintéticos de demostración. Para comprar, reservar, solicitar o publicar necesitas una cuenta habilitada. No se procesa dinero.</p></section>;
}
const blank: Filters = { query: '', category: '', modality: '', faculty: '', min: '', max: '', rating: '' };
export function Explorer({ kind, go }: {
    kind: OfferKind;
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [form, setForm] = useState(()=>({...blank,query:kind==='product'?homeQuery:''})), [applied, setApplied] = useState(()=>({...blank,query:kind==='product'?homeQuery:''})), [error, setError] = useState('');
    if (!local)
        return <section><h1>{kind === 'service' ? 'Servicios' : 'Tutorías'}</h1>{localOnly}</section>;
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
    return <section><CampusHero title={title} description={kind==='tutoring'?'Aprende con tu comunidad.':kind==='service'?'Talento universitario a tu alcance.':'Encuentra lo que necesitas.'}><form onSubmit={apply} className="search-bar"><label htmlFor="public-search">Buscar publicaciones</label><div><input id="public-search" placeholder="¿Qué estás buscando?" value={form.query} onChange={e => setForm({ ...form, query: e.target.value })}/><button>Buscar</button><button type="button" className="secondary" onClick={()=>{setForm({...form,query:''});setApplied({...applied,query:''});setError('');}}>Limpiar búsqueda</button></div></form></CampusHero>
 <div className="explore-layout"><form className="card filters" onSubmit={apply}><h2>Filtros</h2>{select('category', 'Categoría')}{select('modality', 'Modalidad')}{select('faculty', 'Facultad / escuela')}<div className="form-pair"><label>Precio mínimo<input inputMode="decimal" value={form.min} onChange={e => setForm({ ...form, min: e.target.value })}/></label><label>Precio máximo<input inputMode="decimal" value={form.max} onChange={e => setForm({ ...form, max: e.target.value })}/></label></div><label>Valoración mínima<select value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })}><option value="">Cualquiera</option><option value="4">4 o más</option><option value="4.5">4.5 o más</option></select></label><p className="muted">Un precio por cotizar no se trata como cero. Las valoraciones de las ofertas iniciales son ilustrativas.</p><button className="full-width">Aplicar filtros</button><button className="text-button" type="button" onClick={() => { setForm(blank); setApplied(blank); setError(''); }}>Limpiar filtros</button></form>
 <div>{error && <p role="alert">{error}</p>}<div className="heading-row"><p aria-live="polite" aria-label="Cantidad de resultados">{items.length} publicaciones en esta página</p><button className="secondary" onClick={() => setApplied({ ...applied })}>Actualizar catálogo</button></div>{!items.length && <p role="status">No hay publicaciones que cumplan estos filtros.</p>}<div className="catalog-grid">{items.map(o => <article className="card product-card" key={o.id}>{local.pictures(o.id).length?<LocalImages files={local.pictures(o.id)} cover/>:o.kind==='product'?<PublicationArt title={o.title} category={o.category}/>:<ReferenceImage kind={o.kind==='tutoring'?'tutoring':'design'}/>}<div className="product-card-body"><p className="category">{o.category}</p><h2>{o.title}</h2><p className="price">{o.price === null ? 'Por cotizar' : `Precio: ${o.price}`}{o.kind === 'tutoring' ? ' por sesión' : ''}</p><p>{o.modality} · {o.faculty}</p><button aria-label={kind === 'product' ? `Ver producto: ${o.title}` : `Ver ${kind === 'service' ? 'servicio' : 'tutoría'}: ${o.title}`} onClick={() => go(kind === 'product' ? { page: 'product', id: o.id } : { page: 'offer', id: o.id })}>Ver publicación</button></div></article>)}</div></div></div></section>;
}
export function OfferDetail({ id, go, enter }: {
    id: string;
    go(d: Destination): void;
    enter(d: Destination): void;
}) {
    const { local, actor, attempt } = useSession();
    const [activeImage,setActiveImage]=useState(0);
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
    const tutor=local.publicProfile(offer.owner), pictures=local.pictures(id);
    return <><p className="callout" role="note">Oferta, horarios y perfiles sintéticos de demostración. No existe endpoint de reservas ni persistencia de tutorías en Supabase.</p><ListingDetailFrame listing={{id:offer.id,seller_id:offer.owner,type:reserve?'tutoria':'servicio',title:offer.title,description:offer.description,category:offer.category,condition:offer.condition,modality:offer.modality,session_type:offer.condition,price:offer.price,price_unit:reserve?`por sesión de ${offer.duration} minutos`:'',topics:[offer.course||offer.category,offer.condition],images:[],slots:[],status:'disponible',created_at:'',seller_name:tutor.name,seller_school:tutor.school,seller_rating:tutor.average,seller_rating_count:tutor.reviews.length}} reviews={tutor.reviews.map(r=>({id:r.id,rating:r.stars,comment:r.comment,created_at:'',reviewer_name:'Participante de demo',reviewer_school:''}))} onNavigate={view=>go(viewDestination(view))} gallery={<><div className="tutoring-main-image">{pictures.length?<LocalImages files={[pictures[Math.min(activeImage,pictures.length-1)]!]} cover/>:<ReferenceImage kind={reserve?'tutoring':'design'}/>}</div><div className="gallery-thumbs flex gap-3" role="group" aria-label="Galería de la publicación">{pictures.map((file,index)=><button type="button" key={index} aria-label={`Ver imagen ${index+1}`} aria-pressed={activeImage===index} onClick={()=>setActiveImage(index)} className="w-24 rounded-xl border-2 border-[#E8DFD3] overflow-hidden"><LocalImages files={[file]} cover/></button>)}</div></>} requestControls={<>{reserve&&<SlotsSelector slots={offer.slots} value={slot} onChange={value=>{setSlot(value);local.saveSessionDraft(id,value);}}/>}<button className="w-full py-3 px-5 rounded-xl bg-[#6B1222] text-white text-sm font-bold" onClick={send}>{actor?.enabled?reserve?'Enviar solicitud de reserva':'Enviar solicitud de servicio':reserve?'Iniciar sesión para reservar':'Iniciar sesión para solicitar'}</button><p className="text-xs text-[#6E5659]">Solo solicitud sintética en memoria; no confirma reserva ni pago.</p>{message&&<p role="status">{message}</p>}<button className="text-button" onClick={()=>enter({page:'requests'})}>Ver mis solicitudes</button><button className="text-button" onClick={()=>go({page:'publicProfile',id:offer.owner})}>Ver oferente</button></>}/></>;
}
