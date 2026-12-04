import {useState} from 'react';import {BookOpen,CheckCircle2,CreditCard,Search,ExternalLink} from 'lucide-react';import {formatSoles} from './format';
export type AgreementRow={id:string;reservation:boolean;status:'conditions'|'pendiente_pago'|'en_revision'|'confirmado'|'completado';conditions:string;role:'buyer'|'seller';listing_title:string;listing_type:string;amount:string;buyer_name:string;seller_name:string;scheduled_label:string;session_link:string;operation_number:string;review_id:null};
export function AgreementsFrame({agreements,open,report}:{agreements:AgreementRow[];open(id:string):void;report(id:string):void}){const [agrTab,setAgrTab]=useState<'active'|'completed'|'cancelled'>('active');const activeAgreements=agreements.filter(a=>a.status!=='completado'),completedAgreements=agreements.filter(a=>a.status==='completado'),cancelledAgreements:AgreementRow[]=[];const agrCounts={toPay:activeAgreements.filter(a=>a.status==='pendiente_pago').length,inReview:activeAgreements.filter(a=>a.status==='en_revision').length,confirmed:activeAgreements.filter(a=>a.status==='confirmado').length};const visibleAgreements=agrTab==='active'?activeAgreements:agrTab==='completed'?completedAgreements:cancelledAgreements;return (

            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">Mis acuerdos</h1>
                <p className="text-sm text-[#6E5659]">Consulta tus compras, servicios y tutorías aceptadas.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'active' as const, label: `En curso (${activeAgreements.length})` },
                  { id: 'completed' as const, label: `Completados (${completedAgreements.length})` },
                  { id: 'cancelled' as const, label: `Cancelados (${cancelledAgreements.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAgrTab(t.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      agrTab === t.id ? 'bg-[#6B1222] text-white' : 'bg-white border border-[#E0D6C8] text-[#2D161A]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {agrTab === 'active' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#2D161A]">
                      <CreditCard className="w-4 h-4 text-[#6B1222]" /> Por pagar
                    </span>
                    <span className="font-display text-2xl font-extrabold text-[#6B1222] tabular-nums">{agrCounts.toPay}</span>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#2D161A]">
                      <Search className="w-4 h-4 text-[#9A6510]" /> En revisión
                    </span>
                    <span className="font-display text-2xl font-extrabold text-[#9A6510] tabular-nums">{agrCounts.inReview}</span>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E8DFD3] p-4 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#2D161A]">
                      <CheckCircle2 className="w-4 h-4 text-[#1D7A46]" /> Confirmados
                    </span>
                    <span className="font-display text-2xl font-extrabold text-[#1D7A46] tabular-nums">{agrCounts.confirmed}</span>
                  </div>
                </div>
              )}

              {visibleAgreements.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E8DFD3] p-8 text-center text-sm text-[#6E5659]">
                  No tienes acuerdos en esta pestaña.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleAgreements.map((agr) => {
                    const counterpart = agr.role === 'buyer' ? agr.seller_name : agr.buyer_name;
                    return (
                      <div
                        key={agr.id}
                        className="bg-white rounded-2xl border border-[#E8DFD3] p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <BookOpen className="w-24 h-20 text-[#6B1222] shrink-0"/> 
                          <div className="min-w-0 space-y-1">
                            <h3 className="font-display text-base font-bold text-[#2D161A]">{agr.listing_title}</h3>
                            <p className="text-xs text-[#6E5659]">
                              {agr.role === 'buyer' ? 'Proveedor:' : 'Cliente:'} <strong>{counterpart}</strong>
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-[#6B1222] capitalize">{agr.listing_type}</span>
                              <span aria-hidden="true">·</span>
                              <span className="px-2 py-0.5 rounded bg-[#FDF3D7] text-xs font-bold tabular-nums">
                                {formatSoles(agr.amount)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2"><button type="button" className="px-4 py-2 border border-[#E0D6C8] rounded-xl text-xs" onClick={()=>open(agr.id)}>Ver acuerdo</button><p className="text-xs text-[#6E5659]">{agr.conditions}</p>
                          {agr.status === 'pendiente_pago' && (
                            <>
                              <span className="px-3 py-1 rounded-lg bg-[#FDF3D7] text-[#9A6510] text-xs font-bold">
                                Pendiente de pago
                              </span>
                              {agr.role === 'buyer' ? (
                                <button
                                  type="button"
                                  onClick={()=>report(agr.id)}
                                  className="px-4 py-2 rounded-xl bg-[#6B1222] hover:bg-[#520C19] text-white text-xs font-bold cursor-pointer"
                                >
                                  Registrar pago
                                </button>
                              ) : (
                                <span className="text-xs text-[#6E5659]">Esperando comprobante del estudiante</span>
                              )}
                            </>
                          )}

                          {agr.status === 'en_revision' && (
                            <>
                              <span className="px-3 py-1 rounded-lg bg-[#FDF3D7] text-[#9A6510] text-xs font-bold">
                                Pago en revisión · {agr.operation_number}
                              </span>
                              {agr.role === 'seller' ? (
                                <button
                                  type="button"
                                  onClick={()=>open(agr.id)}
                                  className="px-4 py-2 rounded-xl bg-[#6B1222] text-white text-xs font-bold cursor-pointer"
                                >
                                  Revisar reporte P2P
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={()=>open(agr.id)}
                                  className="px-4 py-1.5 rounded-xl border border-[#6B1222] text-[#6B1222] text-xs font-bold cursor-pointer"
                                >
                                  Ver comprobante
                                </button>
                              )}
                            </>
                          )}

                          {agr.status === 'confirmado' && (
                            <>
                              <span className="px-3 py-1 rounded-lg bg-[#E6F4EC] text-[#1D7A46] text-xs font-bold">
                                {agr.reservation?'Reserva confirmada':'Recepción declarada por el receptor'} · Respuesta simulada
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={()=>open(agr.id)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6B1222] text-white text-xs font-bold cursor-pointer"
                                >
                                  <span>Ver enlace / entrega</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={()=>open(agr.id)}
                                  className="px-3 py-2 rounded-xl border border-[#1D7A46] text-[#1D7A46] text-xs font-bold cursor-pointer"
                                >
                                  Revisar condiciones de cierre
                                </button>
                              </div>
                            </>
                          )}

                          {agr.status === 'completado' && (
                            <>
                              <span className="px-3 py-1 rounded-lg bg-[#E6F4EC] text-[#1D7A46] text-xs font-bold">
                                Completado
                              </span>
                              {agr.role === 'buyer' && !agr.review_id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    open(agr.id);
                                    
                                    
                                  }}
                                  className="px-4 py-1.5 rounded-xl bg-[#E3B03B] text-[#2D161A] text-xs font-bold cursor-pointer"
                                >
                                  Calificar experiencia
                                </button>
                              ) : (
                                <span className="text-xs text-[#6E5659]">
                                  {agr.review_id ? 'Ya calificado' : 'Finalizado'}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
);}
