import type {ReactNode} from 'react';import {BookOpen,Trash2} from 'lucide-react';import {formatSoles} from './format';
export type OwnRow={id:string;image?:ReactNode;title:string;price:string|null;status:string;category:string;type:string};
export function OwnPublicationsFrame({myListings,create,open,edit,pause}:{myListings:OwnRow[];create():void;open(id:string):void;edit(id:string):void;pause?:(id:string)=>void}){return (

            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">Mis publicaciones</h1>
                  <p className="text-sm text-[#6E5659]">Administra los productos, servicios y tutorías que ofreces.</p>
                </div>
                <button
                  type="button"
                  onClick={create}
                  className="px-4 py-2 rounded-xl bg-[#6B1222] text-white text-sm font-bold cursor-pointer"
                >
                  + Nueva publicación
                </button>
              </div>

              {myListings.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E8DFD3] p-8 text-center">
                  <p className="font-bold text-[#2D161A]">No tienes publicaciones activas aún.</p>
                  <button
                    type="button"
                    onClick={create}
                    className="mt-3 px-4 py-2 rounded-lg bg-[#E3B03B] text-[#2D161A] text-sm font-bold cursor-pointer"
                  >
                    Publicar ahora
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myListings.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-[#E8DFD3] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-24 h-16 rounded-xl overflow-hidden shrink-0">{item.image??<BookOpen className="w-8 h-8 text-[#6B1222]"/>}</div>
                        <div className="min-w-0">
                          <p className="text-xs text-[#6E5659]">
                            {item.type} · {item.category}
                          </p>
                          <h3 className="font-display text-base font-bold text-[#2D161A] truncate">{item.title}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 rounded bg-[#FDF3D7] text-xs font-bold tabular-nums">
                              {formatSoles(item.price)}
                            </span>
                            <span className="text-xs font-semibold text-[#1D7A46]">{item.status}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={()=>open(item.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#E0D6C8] text-xs font-semibold hover:bg-[#F9F6F1] cursor-pointer"
                        >
                          Ver
                        </button><button type="button" onClick={()=>edit(item.id)} aria-label={`Editar ${item.title}`} className="px-3 py-1.5 rounded-lg border border-[#E0D6C8] text-xs font-semibold">Editar</button>
                        <button
                          type="button"
                          disabled={!pause} title={pause?'':'Pausar por API todavía no está integrado'} aria-label={`${item.status==='disponible'?'Pausar':'Reactivar'} ${item.title}`} onClick={()=>pause?.(item.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#E0D6C8] text-xs font-semibold hover:bg-[#F9F6F1] cursor-pointer"
                        >
                          {item.status === 'disponible' ? 'Pausar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          disabled title="No hay contrato de borrado integrado; no se eliminará la publicación"
                          aria-label="Eliminar publicación"
                          className="p-2 rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
);}
