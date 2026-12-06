import {useState} from 'react';import {Check} from 'lucide-react';import type {NotificationItem} from './types';
export function NotificationsFrame({notifications,read,readAll,open,busy=false}:{notifications:NotificationItem[];read(id:string):void;readAll():void;open(id:string):void;busy?:boolean}){const [notifFilter,setNotifFilter]=useState<'all'|'unread'|'solicitud'|'pago'>('all');const unreadCount=notifications.filter(x=>!x.is_read).length;const filteredNotifs=notifications.filter(n=>notifFilter==='unread'?!n.is_read:notifFilter==='solicitud'?n.category==='solicitud':notifFilter==='pago'?n.category==='pago'||n.category==='acuerdo':true);return (

            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">Notificaciones</h1>
                  <p className="text-sm text-[#6E5659]">Mantente al día con tus solicitudes, pagos y reseñas.</p>
                </div>
                <button
                  type="button"
                  disabled={busy||!unreadCount} onClick={readAll}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B1222] hover:underline cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Marcar todas como leídas
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all' as const, label: 'Todas' },
                  { id: 'unread' as const, label: `Sin leer (${unreadCount})` },
                  { id: 'solicitud' as const, label: 'Solicitudes' },
                  { id: 'pago' as const, label: 'Pagos y acuerdos' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNotifFilter(f.id)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      notifFilter === f.id
                        ? 'bg-[#6B1222] text-white'
                        : 'bg-white border border-[#E0D6C8] text-[#2D161A]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-[#E8DFD3] divide-y divide-[#F2ECE3]">
                {filteredNotifs.length === 0 ? (
                  <p className="p-6 text-sm text-[#6E5659] text-center">No hay notificaciones en esta categoría.</p>
                ) : (
                  filteredNotifs.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 flex flex-wrap items-center justify-between gap-4 ${
                        n.is_read === 0 ? 'bg-[#FDF3D7]/35' : ''
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#2D161A]">{n.title}</p>
                        <p className="text-xs text-[#6E5659]">{n.message}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busy} onClick={()=>open(n.id)}
                        className="px-4 py-1.5 rounded-xl bg-[#6B1222] text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        {n.action_label}
                      </button><button type="button" disabled={busy||!!n.is_read} onClick={()=>read(n.id)} className="text-xs text-[#6B1222] underline">Marcar como leída</button>
                    </div>
                  ))
                )}
              </div>
            </div>
);}
