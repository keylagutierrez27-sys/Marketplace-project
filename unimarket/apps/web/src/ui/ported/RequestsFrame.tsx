import {BookOpen,Calendar} from 'lucide-react';import {formatSoles} from './format';
export type RequestRow={id:string;canDecide:boolean;status:'pendiente'|'aceptada'|'rechazada';listing_title:string;listing_price:null;counterpart_name:string;counterpart_school:string;selected_date:string;selected_slot:string;notes:string};
export function RequestsFrame({displayedRequests,reqTab,setReqTab,busy,open,decide}:{displayedRequests:RequestRow[];reqTab:'sent'|'received';setReqTab(d:'sent'|'received'):void;busy:boolean;open(id:string):void;decide(id:string,status:'accepted'|'rejected'):void}){const reqCounts={pending:displayedRequests.filter(x=>x.status==='pendiente').length,accepted:displayedRequests.filter(x=>x.status==='aceptada').length,completed:displayedRequests.filter(x=>x.status==='rechazada').length};return (

            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">Mis solicitudes</h1>
                <p className="text-sm text-[#6E5659]">Revisa tus compras, servicios y tutorías enviadas o recibidas.</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy} aria-pressed={reqTab==='sent'} onClick={() => setReqTab('sent')}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    reqTab === 'sent' ? 'bg-[#6B1222] text-white' : 'bg-white border border-[#E0D6C8] text-[#2D161A]'
                  }`}
                >
                  Enviadas
                </button>
                <button
                  type="button"
                  disabled={busy} aria-pressed={reqTab==='received'} onClick={() => setReqTab('received')}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    reqTab === 'received' ? 'bg-[#6B1222] text-white' : 'bg-white border border-[#E0D6C8] text-[#2D161A]'
                  }`}
                >
                  Recibidas
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#2D161A]">Pendientes</span>
                  <span className="font-display text-2xl font-extrabold text-[#6B1222] tabular-nums">{reqCounts.pending}</span>
                </div>
                <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#2D161A]">Aceptadas</span>
                  <span className="font-display text-2xl font-extrabold text-[#1D7A46] tabular-nums">{reqCounts.accepted}</span>
                </div>
                <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#2D161A]">Rechazadas</span>
                  <span className="font-display text-2xl font-extrabold text-[#2D161A] tabular-nums">{reqCounts.completed}</span>
                </div>
              </div>

              {displayedRequests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E8DFD3] p-8 text-center text-sm text-[#6E5659]">
                  No hay solicitudes en esta bandeja todavía.
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedRequests.map((req) => (
                    <div
                      key={req.id}
                      className="request-row bg-white rounded-2xl border border-[#E8DFD3] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <BookOpen className="w-16 h-16 text-[#6B1222] shrink-0" aria-hidden="true"/>
                        <div className="min-w-0 space-y-1">
                          <h3 className="font-display text-base font-bold text-[#2D161A]">{req.listing_title}</h3>
                          <p className="text-xs text-[#6E5659]">
                            {reqTab === 'sent' ? 'Proveedor:' : 'Solicitante:'} <strong>{req.counterpart_name}</strong> ·{' '}
                            {req.counterpart_school}
                          </p>
                          {(req.selected_date || req.selected_slot) && (
                            <p className="text-xs text-[#2D161A] flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#6B1222]" />
                              {req.selected_date} {req.selected_slot ? `· ${req.selected_slot}` : ''}
                            </p>
                          )}
                          {req.notes && <p className="text-xs text-[#6E5659] italic">"{req.notes}"</p>}
                          <span className="inline-block px-2.5 py-0.5 rounded bg-[#FDF3D7] text-xs font-bold tabular-nums">
                            {req.listing_price===null?'Precio no disponible':formatSoles(req.listing_price)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2"><button type="button" onClick={()=>open(req.id)} className="px-4 py-2 border border-[#E0D6C8] rounded-xl text-xs">Ver solicitud</button>
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-bold ${
                            req.status === 'pendiente'
                              ? 'bg-[#FDF3D7] text-[#9A6510]'
                              : req.status === 'aceptada'
                                ? 'bg-[#E6F4EC] text-[#1D7A46]'
                                : 'bg-[#FEF3F2] text-[#B42318]'
                          }`}
                        >
                          <h2>{req.status==='pendiente'?'Pendiente':req.status==='aceptada'?'Aceptada para continuar':'Rechazada'}</h2>
                        </span>

                        {reqTab === 'sent' && req.status === 'pendiente' && (
                          <button
                            type="button"
                            disabled title="No hay endpoint de cancelación implementado"
                            className="text-xs font-semibold text-[#B42318] hover:underline cursor-pointer"
                          >
                            Cancelar solicitud
                          </button>
                        )}

                        {reqTab === 'sent' && req.status === 'aceptada' && (
                          <button
                            type="button"
                            onClick={()=>open(req.id)}
                            className="px-4 py-2 rounded-xl bg-[#6B1222] text-white text-xs font-bold cursor-pointer"
                          >
                            Ir a Mis acuerdos
                          </button>
                        )}

                        {reqTab === 'received' && req.canDecide && req.status === 'pendiente' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy} aria-label="Rechazar solicitud" onClick={() => decide(req.id,'rejected')}
                              className="px-3 py-1.5 rounded-lg border border-[#E0D6C8] text-xs font-semibold text-[#B42318] cursor-pointer"
                            >
                              Rechazar
                            </button>
                            <button
                              type="button"
                              disabled={busy} aria-label="Aceptar para continuar" onClick={() => decide(req.id,'accepted')}
                              className="px-4 py-1.5 rounded-lg bg-[#6B1222] text-white text-xs font-bold cursor-pointer"
                            >
                              Aceptar solicitud
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
);}
