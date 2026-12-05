import {useSession} from '../../app/session.js';
// JSX/classes ported from supplied ZIP. Network calls are replaced by the existing session/API port.
import { useEffect, useRef, useState } from 'react';
import { BookOpen, GraduationCap, Search, SlidersHorizontal, Wrench } from 'lucide-react';
import type { ActiveView, Listing, ListingType } from './types';
import {useCatalogPort} from './catalog-port';
import { ListingCard } from './ListingCard';

interface CatalogViewProps {
  mode: 'inicio' | 'productos' | 'servicios' | 'tutorias';
  onNavigate: (view: ActiveView) => void;
  onSelectListing: (listing: Listing) => void;
}

const FILTER_CONFIG: Record<
  'productos' | 'servicios' | 'tutorias',
  {
    type: ListingType;
    heroTitle: string;
    heroHighlight: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    breadcrumb: string;
    countNoun: string;
    categories: string[];
    categoryLabel: string;
    showCondition?: boolean;
    showModality?: boolean;
    showSessionType?: boolean;
  }
> = {
  productos: {
    type: 'producto',
    heroTitle: 'Encuentra lo que',
    heroHighlight: 'necesitas',
    heroSubtitle: 'Libros, separatas, materiales y tecnología para tu vida universitaria en la UNSCH.',
    searchPlaceholder: '¿Qué producto estás buscando?',
    breadcrumb: 'Productos',
    countNoun: 'productos disponibles',
    categories: ['Libros', 'Separatas', 'Materiales', 'Tecnología'],
    categoryLabel: 'Categoría',
    showCondition: true,
  },
  servicios: {
    type: 'servicio',
    heroTitle: 'Talento universitario',
    heroHighlight: 'a tu alcance',
    heroSubtitle: 'Encuentra servicios académicos y digitales de estudiantes de la UNSCH.',
    searchPlaceholder: '¿Qué servicio necesitas?',
    breadcrumb: 'Servicios',
    countNoun: 'servicios disponibles',
    categories: ['Diseño gráfico', 'Programación', 'Impresiones', 'Edición y redacción'],
    categoryLabel: 'Categoría',
    showModality: true,
  },
  tutorias: {
    type: 'tutoria',
    heroTitle: 'Aprende con tu',
    heroHighlight: 'comunidad',
    heroSubtitle: 'Encuentra tutorías personalizadas de estudiantes destacados de la UNSCH.',
    searchPlaceholder: '¿Qué curso necesitas reforzar?',
    breadcrumb: 'Tutorías',
    countNoun: 'tutorías disponibles',
    categories: ['Matemática', 'Programación', 'Física', 'Estadística'],
    categoryLabel: 'Curso',
    showModality: true,
    showSessionType: true,
  },
};

export function CatalogView({ mode, onNavigate, onSelectListing }: CatalogViewProps) {
  const apiRequest=useCatalogPort();const {local}=useSession();const [faculty,setFaculty]=useState(''),[rating,setRating]=useState('');
  const serial=useRef(0);useEffect(()=>()=>{serial.current++;},[]);
  const [offset,setOffset]=useState(0),[nextOffset,setNextOffset]=useState<number|null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cacheHeader, setCacheHeader] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedModalities, setSelectedModalities] = useState<string[]>([]);
  const [selectedSessionType, setSelectedSessionType] = useState<string>('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('recent');

  // Reset filters when switching main catalog tab
  useEffect(() => {
    setSearchInput('');setFaculty('');setRating('');
    setAppliedSearch('');
    setSelectedCategories([]);
    setSelectedConditions([]);
    setSelectedModalities([]);
    setSelectedSessionType('');
    setMinPrice('');
    setMaxPrice('');
    setSort('recent');
  }, [mode]);

  const fetchCatalog = async (overrides?: {
    search?: string;faculty?:string;rating?:string;
    categories?: string[];
    conditions?: string[];
    modalities?: string[];
    sessionType?: string;
    minP?: string;
    maxP?: string;
    sortVal?: string;
  }) => {
    const revision=++serial.current;setLoading(true);setListings([]);
    setError('');
    try {
      const params = new URLSearchParams();params.set('offset',String(offset));params.set('faculty',overrides?.faculty??faculty);params.set('rating',overrides?.rating??rating);
      if (mode !== 'inicio') {
        params.set('type', FILTER_CONFIG[mode].type);
      }
      const qSearch = overrides?.search !== undefined ? overrides.search : appliedSearch;
      const qCats = overrides?.categories !== undefined ? overrides.categories : selectedCategories;
      const qConds = overrides?.conditions !== undefined ? overrides.conditions : selectedConditions;
      const qMods = overrides?.modalities !== undefined ? overrides.modalities : selectedModalities;
      const qSess = overrides?.sessionType !== undefined ? overrides.sessionType : selectedSessionType;
      const qMin = overrides?.minP !== undefined ? overrides.minP : minPrice;
      const qMax = overrides?.maxP !== undefined ? overrides.maxP : maxPrice;
      const qSort = overrides?.sortVal !== undefined ? overrides.sortVal : sort;

      if (qSearch) params.set('search', qSearch);
      if (qCats.length > 0) params.set('category', qCats.join(','));
      if (qConds.length > 0) params.set('condition', qConds.join(','));
      if (qMods.length > 0) params.set('modality', qMods.join(','));
      if (qSess) params.set('sessionType', qSess);
      if (qMin) params.set('minPrice', qMin);
      if (qMax) params.set('maxPrice', qMax);
      if (qSort) params.set('sort', qSort);

      const { data, headers } = await apiRequest<{ items: Listing[]; total: number;nextOffset?:number|null }>(
        `/api/listings?${params.toString()}`
      );
      if(revision!==serial.current)return;setListings(data.items);
      setTotal(data.total);setNextOffset(data.nextOffset??null);
      setCacheHeader(headers.get('X-Cache') || '');
    } catch (err) {
      if(revision===serial.current)setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
    } finally {
      if(revision===serial.current)setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, sort,offset]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    fetchCatalog({ search: searchInput.trim() });
  };

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [value]);
  };

  const handleClearFilters = () => {
    setSearchInput('');setFaculty('');setRating('');
    setAppliedSearch('');
    setSelectedCategories([]);
    setSelectedConditions([]);
    setSelectedModalities([]);
    setSelectedSessionType('');
    setMinPrice('');
    setMaxPrice('');
    fetchCatalog({
      search: '',faculty:'',rating:'',
      categories: [],
      conditions: [],
      modalities: [],
      sessionType: '',
      minP: '',
      maxP: '',
    });
  };

  const config = mode === 'inicio' ? null : FILTER_CONFIG[mode];

  return (
    <div className="w-full">
      {/* Hero Campus UNSCH */}
      <section className="relative bg-[#520C19] text-white overflow-hidden">
        <img
          src="/reference-unimarket/hero_unsch_campus_1796402114549.jpg"
          alt="Campus de la Universidad Nacional de San Cristóbal de Huamanga"
          referrerPolicy="no-referrer"
          className="zip-campus absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(82,12,25,0.92) 0%, rgba(107,18,34,0.78) 55%, rgba(45,22,26,0.45) 100%)',
          }}
        />
        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-balance">
              {config ? (
                <>
                  {config.heroTitle} <span className="text-[#E3B03B]">{config.heroHighlight}</span>
                </>
              ) : (
                <>
                  Tu comunidad. <span className="text-[#E3B03B]">Tu mercado.</span>
                </>
              )}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-white/90 max-w-xl">
              {config
                ? config.heroSubtitle
                : 'Compra libros y materiales, contrata servicios estudiantiles y reserva tutorías entre integrantes de la comunidad de la UNSCH.'}
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-6 flex items-center bg-white rounded-xl p-1.5 shadow-lg max-w-xl"
            >
              <Search className="w-5 h-5 text-[#6E5659] ml-3 shrink-0" />
              <input
                aria-label="Buscar publicaciones" type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={config ? config.searchPlaceholder : '¿Qué libro, servicio o tutoría buscas?'}
                className="flex-1 bg-transparent px-3 py-2 text-sm text-[#2D161A] placeholder:text-[#6E5659] focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#E3B03B] hover:bg-[#D29E26] text-[#2D161A] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buscar
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Accesos rápidos en Inicio */}
      {mode === 'inicio' && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                view: 'productos' as ActiveView,
                icon: BookOpen,
                title: 'Productos universitarios',
                desc: 'Libros, separatas, calculadoras e instrumentos académicos.',
              },
              {
                view: 'servicios' as ActiveView,
                icon: Wrench,
                title: 'Servicios estudiantiles',
                desc: 'Diseño de presentaciones, programación, impresiones y edición.',
              },
              {
                view: 'tutorias' as ActiveView,
                icon: GraduationCap,
                title: 'Tutorías UNSCH',
                desc: 'Sesiones virtuales y presenciales de Matemática, Física y más.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.view}
                  type="button"
                  onClick={() => onNavigate(card.view)}
                  className="text-left bg-white rounded-xl border border-[#E8DFD3] p-5 flex items-start gap-4 hover:border-[#6B1222]/40 hover:shadow-sm transition-all cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-xl bg-[#FDF3D7] text-[#6B1222] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#2D161A]">{card.title}</h2>
                    <p className="mt-1 text-sm text-[#6E5659] leading-relaxed">{card.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

{mode==='inicio'&&<details open={!!appliedSearch||selectedCategories.length>0} className="mb-6 bg-white rounded-xl border border-[#E8DFD3] p-5"><summary>Filtrar publicaciones</summary><div className="grid grid-cols-1 sm:grid-cols-4 gap-4"><label>Categoría<input aria-label="Categoría" value={selectedCategories[0]??''} onChange={e=>setSelectedCategories(e.target.value?[e.target.value]:[])}/></label><label>Precio mínimo<input value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label>Precio máximo<input value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label><label>Condición<input value={selectedConditions[0]??''} onChange={e=>setSelectedConditions(e.target.value?[e.target.value]:[])}/></label><button type="button" onClick={()=>fetchCatalog()} className="bg-[#E3B03B] rounded-lg px-4 py-2">Aplicar filtros</button><button type="button" onClick={handleClearFilters} className="text-[#6B1222] underline">Limpiar búsqueda y filtros</button></div></details>}
      {/* Cuerpo principal: Filtros + Resultados */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">
        {config && (
          <nav className="text-xs text-[#6E5659] mb-5 flex items-center gap-2" aria-label="Breadcrumb">
            <button type="button" onClick={() => onNavigate('inicio')} className="hover:text-[#6B1222] cursor-pointer">
              Inicio
            </button>
            <span>/</span>
            <span className="font-semibold text-[#6B1222]">{config.breadcrumb}</span>
          </nav>
        )}

        <div className={config ? 'grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-7 items-start' : 'space-y-6'}>
          {/* Sidebar Filtros */}
          {config && (
            <aside className="bg-white rounded-xl border border-[#E8DFD3] p-5 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-[#F2ECE3]">
                <SlidersHorizontal className="w-4 h-4 text-[#6B1222]" />
                <h2 className="font-display text-lg font-bold text-[#2D161A]">Filtros</h2>
              </div>

<div><label>Categoría<input aria-label="Categoría" value={selectedCategories[0]??''} onChange={e=>setSelectedCategories(e.target.value?[e.target.value]:[])} /></label>
                <h3 className="text-sm font-bold text-[#6B1222] mb-2.5">{config.categoryLabel}</h3>
                <div className="space-y-2">
                  {config.categories.map((cat) => (
                    <label key={cat} className="flex items-center gap-2.5 text-sm text-[#2D161A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(cat)}
                        onChange={() => toggleItem(selectedCategories, setSelectedCategories, cat)}
                        className="w-4 h-4 rounded accent-[#6B1222]"
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              {config.showModality && (
                <div className="pt-4 border-t border-[#F2ECE3]">
                  <h3 className="text-sm font-bold text-[#6B1222] mb-2.5">Modalidad</h3>
                  <div className="space-y-2">
                    {['Virtual', 'Presencial'].map((mod) => (
                      <label key={mod} className="flex items-center gap-2.5 text-sm text-[#2D161A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedModalities.includes(mod)}
                          onChange={() => toggleItem(selectedModalities, setSelectedModalities, mod)}
                          className="w-4 h-4 rounded accent-[#6B1222]"
                        />
                        <span>{mod}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {config.showSessionType && (
                <div className="pt-4 border-t border-[#F2ECE3]">
                  <h3 className="text-sm font-bold text-[#6B1222] mb-2.5">Tipo de sesión</h3>
                  <div className="space-y-2">
                    {['Individual', 'Grupal'].map((st) => (
                      <label key={st} className="flex items-center gap-2.5 text-sm text-[#2D161A] cursor-pointer">
                        <input
                          type="radio"
                          name="sessionType"
                          checked={selectedSessionType === st}
                          onChange={() => setSelectedSessionType(selectedSessionType === st ? '' : st)}
                          className="w-4 h-4 accent-[#6B1222]"
                        />
                        <span>{st}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {config.showCondition && (
                <div className="pt-4 border-t border-[#F2ECE3]">
                  <h3 className="text-sm font-bold text-[#6B1222] mb-2.5">Estado</h3>
                  <div className="space-y-2">
                    {['Nuevo', 'Usado'].map((cond) => (
                      <label key={cond} className="flex items-center gap-2.5 text-sm text-[#2D161A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedConditions.includes(cond)}
                          onChange={() => toggleItem(selectedConditions, setSelectedConditions, cond)}
                          className="w-4 h-4 rounded accent-[#6B1222]"
                        />
                        <span>{cond}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#F2ECE3]">
                <h3 className="text-sm font-bold text-[#6B1222] mb-2.5">Rango de precio (S/)</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    min="0"
                    aria-label="Precio mínimo" placeholder="Mín."
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E0D6C8] bg-[#F9F6F1] focus:outline-none focus:border-[#6B1222]"
                  />
                  <input
                    type="number"
                    min="0"
                    aria-label="Precio máximo" placeholder="Máx."
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E0D6C8] bg-[#F9F6F1] focus:outline-none focus:border-[#6B1222]"
                  />
                </div>
              </div>

{local&&<details className="pt-4 border-t border-[#F2ECE3]"><summary className="text-sm font-bold text-[#6B1222]">Más filtros disponibles</summary><label>Facultad / escuela<select value={faculty} onChange={e=>setFaculty(e.target.value)}><option value="">Todas</option>{[...new Set(local.offers().map(o=>o.faculty))].map(f=><option key={f}>{f}</option>)}</select></label><label>Valoración mínima<select value={rating} onChange={e=>setRating(e.target.value)}><option value="">Cualquiera</option><option value="4">4 o más</option><option value="4.5">4.5 o más</option></select></label><p className="text-[11px] text-[#6E5659]">Filtros del simulador conservados. No son reputación o integración real acreditadas.</p></details>}
              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => fetchCatalog()}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#E3B03B] hover:bg-[#D29E26] text-[#2D161A] text-sm font-bold transition-colors cursor-pointer"
                >
                  Aplicar filtros
                </button>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="w-full py-1.5 text-xs font-semibold text-[#6B1222] hover:underline cursor-pointer"
                >
                  Limpiar filtros
                </button>
              </div>
            </aside>
          )}

          {/* Grid de resultados */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D161A] tabular-nums">
                  {config ? mode==='productos'?'Catálogo':mode==='servicios'?'Servicios':'Tutorías' : `Publicaciones recientes (${total})`}
                </h2>
                {cacheHeader && (
                  <span className="text-xs font-mono text-[#6E5659]" title="Cabecera de caché HTTP del servidor">
                    Cache: {cacheHeader}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <label htmlFor="catalog-sort" className="text-sm text-[#6E5659]">
                  Ordenar por:
                </label>
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-[#E0D6C8] bg-white text-[#2D161A] focus:outline-none focus:border-[#6B1222]"
                >
                  <option value="recent">Más recientes</option>
                  <option value="price_asc">Menor precio</option>
                  <option value="price_desc">Mayor precio</option>
                  <option value="rating">Mejor calificación</option>
                </select>
              </div>
            </div>

            <p role="status" aria-live="polite" aria-label="Cantidad de resultados" className="text-xs text-[#6E5659] mb-4">{loading?'Cargando publicaciones…':error?'Consulta sin resultado confirmado':`${total} publicaciones en esta página`}</p>
            <p className="text-xs text-[#6E5659] mb-4">El orden se aplica a esta página; no acredita orden global ni calificaciones ausentes.</p>
            {error && (
              <div className="rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] p-4 text-sm">
                <p role="alert">{error}</p><button type="button" onClick={()=>fetchCatalog()} className="mt-3 underline">Reintentar consulta</button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-80 rounded-xl bg-white border border-[#E8DFD3] animate-pulse"
                  />
                ))}
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-xl bg-white border border-[#E8DFD3] p-10 text-center">
                <h2 className="font-display text-lg font-bold text-[#2D161A]">
                  No encontramos publicaciones
                </h2>
                <p className="mt-1 text-sm text-[#6E5659]">
                  Prueba ampliando el rango de precios o limpiando los filtros seleccionados.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 px-5 py-2 rounded-lg bg-[#6B1222] text-white text-sm font-semibold cursor-pointer"
                >
                  Ver todas las publicaciones
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {listings.map((item) => (
                  <ListingCard key={item.id} listing={item} onSelect={onSelectListing} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section><div className="max-w-[1320px] mx-auto px-6 pb-8 flex flex-wrap gap-4"><button type="button" disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-20))} className="px-4 py-2 rounded-lg border border-[#E0D6C8]">Página anterior</button><span>Página {Math.floor(offset/20)+1}</span><button type="button" disabled={nextOffset===null} onClick={()=>{if(nextOffset!==null)setOffset(nextOffset);}} className="px-4 py-2 rounded-lg border border-[#E0D6C8]">Página siguiente</button><button type="button" onClick={()=>fetchCatalog()} className="px-4 py-2 rounded-lg border border-[#E0D6C8]">Actualizar catálogo</button><button type="button" onClick={()=>{setSearchInput('');setAppliedSearch('');fetchCatalog({search:''});}} className="text-[#6B1222] underline">Limpiar búsqueda</button></div>
    </div>
  );
}
