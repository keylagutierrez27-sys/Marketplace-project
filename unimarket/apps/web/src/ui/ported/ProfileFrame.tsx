import type {ReactNode} from 'react';
import {BookOpen,Pencil,Star} from 'lucide-react';
import {getInitials,formatSoles} from './format';
import type {ReviewItem} from './types';
export function ProfileFrame({user,publicationCount,myListings,reviews,editor,onEdit,onOwn,editable=true,title='Mi perfil',reviewsAvailable=true,listingsAvailable=true,avatar}:{user:{first_name:string;last_name:string;school:string;email:string;rating_avg:number|null;completed_agreements:number|null};publicationCount:number|null;myListings:{id:string;title:string;price:string|null;status:string;image?:ReactNode}[];reviews:ReviewItem[];editor:ReactNode;onEdit():void;onOwn():void;editable?:boolean;title?:string;reviewsAvailable?:boolean;listingsAvailable?:boolean;avatar?:ReactNode}){return (

            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">{title}</h1>
                <p className="text-sm text-[#6E5659]">Gestiona tu información y tu actividad en UniMarket.</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8DFD3] p-6">
                <div className="flex flex-wrap items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <span className="w-16 h-16 rounded-full bg-[#6B1222] text-white font-display text-2xl font-bold flex items-center justify-center">
                      {avatar??getInitials(`${user.first_name} ${user.last_name}`)}
                    </span>
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#2D161A]">
                        {user.first_name} {user.last_name}
                      </h2>
                      <p className="text-sm text-[#6E5659]">{user.school}</p>
                      <p className="text-xs text-[#6E5659] mt-0.5">{user.email}</p>
                      {editable&&<button
                        type="button"
                        onClick={onEdit}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#E0D6C8] text-xs font-semibold text-[#6B1222] hover:bg-[#F9F6F1] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Editar perfil
                      </button>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6 text-center tabular-nums">
                    <div>
                      <p className="font-display text-2xl font-extrabold text-[#2D161A] flex items-center justify-center gap-1">
                        <Star className="w-5 h-5 fill-[#E3B03B] text-[#E3B03B]" />
                        {user.rating_avg===null?'—':user.rating_avg.toFixed(1)}
                      </p>
                      <p className="text-xs text-[#6E5659]">Calificación</p>
                    </div>
                    <div>
                      <p className="font-display text-2xl font-extrabold text-[#2D161A]">{publicationCount??'—'}</p>
                      <p className="text-xs text-[#6E5659]">Publicaciones</p>
                    </div>
                    <div>
                      <p className="font-display text-2xl font-extrabold text-[#2D161A]">
                        {user.completed_agreements??'—'}
                      </p>
                      <p className="text-xs text-[#6E5659]">Acuerdos</p>
                    </div>
                  </div>
                </div>

                {editor}

              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#2D161A]">{editable?'Mis publicaciones recientes':'Publicaciones'}</h3>
                    {editable&&<button
                      type="button"
                      onClick={onOwn}
                      className="text-xs font-bold text-[#6B1222] hover:underline cursor-pointer"
                    >
                      Ver todas
                    </button>}
                  </div>
                  {!listingsAvailable&&<p className="text-sm text-[#6E5659]">No se consultó una lista de publicaciones en esta ventana. {editable?'Usa Ver todas para consultar tus productos.':'Consulta el catálogo para explorar publicaciones disponibles.'}</p>}
                  {myListings.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#F2ECE3] hover:border-[#6B1222]/30"
                    >
                      <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0">{item.image??<BookOpen className="w-8 h-8 text-[#6B1222]"/>}</div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#2D161A] truncate">{item.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-0.5 rounded bg-[#FDF3D7] text-xs font-bold tabular-nums">
                            {formatSoles(item.price)}
                          </span>
                          <span className="text-xs text-[#1D7A46] font-semibold">{item.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </section>

                <section className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-3">
                  <h3 className="font-display text-lg font-bold text-[#2D161A]">Reseñas recibidas</h3>
                  {reviews.length === 0 ? (
                    <p className="text-sm text-[#6E5659]">{reviewsAvailable?'Aún no has recibido reseñas.':'Reputación no integrada; sin datos confirmados.'}</p>
                  ) : (
                    reviews.slice(0, 3).map((rev) => (
                      <div key={rev.id} className="p-3 rounded-xl border border-[#F2ECE3] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#2D161A]">{rev.reviewer_name}</span>
                          <span className="flex items-center gap-0.5 text-xs font-bold">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-[#E3B03B] text-[#E3B03B]" />
                            ))}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E5659] italic">"{rev.comment}"</p>
                      </div>
                    ))
                  )}
                </section>
              </div>
            </div>
);}
