import type {ReactNode} from 'react';
import {Calendar,CheckCircle2,Monitor,Star,Users} from 'lucide-react';
import type {ActiveView,Listing,ReviewItem} from './types';
import {getInitials,formatSoles} from './format';
/** Original ListingDetailView JSX with controller-owned gallery/request slots. */
export function ListingDetailFrame({listing,gallery,requestControls,reviews=[],onNavigate}:{listing:Listing;gallery:ReactNode;requestControls:ReactNode;reviews?:ReviewItem[];onNavigate(view:ActiveView):void}){
 const parentSection=listing.type==='producto'?'productos':listing.type==='servicio'?'servicios':'tutorias';const parentLabel=listing.type==='producto'?'Productos':listing.type==='servicio'?'Servicios':'Tutorías';return (

    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <nav className="text-xs text-[#6E5659] flex items-center gap-2" aria-label="Breadcrumb">
        <button type="button" onClick={() => onNavigate('inicio')} className="hover:text-[#6B1222] cursor-pointer">
          Inicio
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => onNavigate(parentSection)}
          className="hover:text-[#6B1222] cursor-pointer"
        >
          {parentLabel}
        </button>
        <span>/</span>
        <span className="font-semibold text-[#6B1222] truncate max-w-[260px]">{listing.title}</span>
      </nav>

      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A] tracking-tight">
        {listing.title}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-7 items-start">
        <div className="space-y-3">{gallery}</div>
        {/* Módulo de solicitud derecha */}
        <aside className="bg-white rounded-2xl border border-[#E8DFD3] p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#6B1222]">
              {listing.category} · {listing.modality || listing.condition}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#2D161A]">
              {listing.type === 'tutoria' ? 'Reserva tu sesión académica' : 'Coordina tu acuerdo en UNSCH'}
            </h2>
            <div className="mt-3 flex items-baseline gap-2">
              {listing.price_unit === 'Desde' && <span className="text-sm text-[#6E5659]">Desde</span>}
              <span className="px-3 py-1 rounded-lg bg-[#FDF3D7] text-[#2D161A] text-xl font-extrabold tabular-nums">
                {formatSoles(listing.price)}
              </span>
              {listing.price_unit && listing.price_unit !== 'Desde' && (
                <span className="text-sm text-[#6E5659]">{listing.price_unit}</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#F2ECE3] text-xs text-[#2D161A]">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#6B1222]" />
              <span>Modalidad {listing.modality || 'Presencial'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#6B1222]" />
              <span>{listing.session_type || listing.condition || 'Estudiante UNSCH'}</span>
            </div>
          </div>

          {/* Proveedor */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-[#6B1222] text-white text-sm font-bold flex items-center justify-center">
                {getInitials(listing.seller_name)}
              </span>
              <div>
                <p className="text-sm font-bold text-[#2D161A]">{listing.seller_name}</p>
                <p className="text-xs text-[#6E5659]">{listing.seller_school}</p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="flex items-center justify-end gap-1 text-sm font-bold text-[#2D161A]">
                <Star className="w-4 h-4 fill-[#E3B03B] text-[#E3B03B]" />
                <span>{listing.seller_rating===null?'Sin valoraciones':listing.seller_rating.toFixed(1)}</span>
              </div>
              <p className="text-[11px] text-[#6E5659]">({listing.seller_rating_count} reseñas)</p>
            </div>
          </div>

          {requestControls}
          <p className="text-xs text-[#6E5659]">Solicitar no confirma reserva, entrega ni dinero recibido.</p>
        </aside>
      </div>

      {/* Sobre la publicación + Reseñas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-[#E8DFD3] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#2D161A]">
            {listing.type === 'tutoria' ? 'Sobre la tutoría' : 'Detalles de la publicación'}
          </h3>
          <p className="text-sm text-[#2D161A]/85 leading-relaxed">{listing.description}</p>

          {listing.topics.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-bold text-[#6B1222] mb-2">
                {listing.type === 'tutoria' ? 'Temas que cubrimos:' : 'Características incluidas:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {listing.topics.map((topic) => (
                  <span
                    key={topic}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF3D7] text-[#2D161A] text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#6B1222]" />
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-[#FDF3D7]/70 px-4 py-3 text-xs font-medium text-[#2D161A] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#6B1222] shrink-0" />
            <span>El acceso requiere las condiciones y permisos vigentes; esta pantalla no confirma pagos.</span>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#E8DFD3] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#2D161A]">Reseñas de estudiantes</h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#6E5659]">
              Aún no hay reseñas en esta publicación. Sé el primero en calificar tras completar tu acuerdo.
            </p>
          ) : (
            <div className="divide-y divide-[#F2ECE3]">
              {reviews.map((rev) => (
                <div key={rev.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-[#6B1222] text-white text-xs font-bold flex items-center justify-center">
                        {getInitials(rev.reviewer_name)}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#2D161A]">{rev.reviewer_name}</p>
                        <p className="text-[11px] text-[#6E5659]">{rev.reviewer_school}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold tabular-nums">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#E3B03B] text-[#E3B03B]" />
                      ))}
                      <span className="ml-1">{rev.rating.toFixed(1)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#2D161A]/85 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
);}
