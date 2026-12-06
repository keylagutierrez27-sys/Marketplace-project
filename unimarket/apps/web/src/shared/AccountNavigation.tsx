import {Bell,BookOpen,Handshake,Wallet,User as UserIcon} from 'lucide-react';
import {getInitials} from '../ui/ported/format';
import type {Destination,Route} from '../app/navigation.js';
import {useSession} from '../app/session.js';
export function AccountNavigation({route,go,sidebar}:{route:Route;go(d:Destination):void;sidebar:boolean}){
 const {actor,local}=useSession();
 if(!actor?.enabled)return local?<nav aria-label="Área personal" className="flex flex-wrap gap-4 px-6 py-4 text-xs text-[#6B1222]"><button onClick={()=>go({page:'register'})}>Crear cuenta</button><button onClick={()=>go({page:'verify'})}>Verificar cuenta</button><button onClick={()=>go({page:'recover'})}>Recuperar acceso</button></nav>:null;
 const profile=local?.profile();const user={first_name:profile?.name??'Mi cuenta',last_name:'',school:profile?.school??'Perfil no integrado'};
 const sidebarLinks=[{id:'reservations' as const,label:'Horarios y reservas',icon:BookOpen},{id:'administration' as const,label:'Administración',icon:UserIcon},{id:'incidents' as const,label:'Incidencias',icon:UserIcon},{id:'profile' as const,label:'Mi perfil',icon:UserIcon},{id:'own' as const,label:'Mis publicaciones',icon:BookOpen},{id:'agreements' as const,label:'Mis acuerdos',icon:Handshake},{id:'paymentSettings' as const,label:'Configuración de pagos',icon:Wallet},{id:'notifications' as const,label:'Notificaciones',icon:Bell}].map(item=>({...item,badge:undefined as number|undefined}));
 if(!sidebar)return <nav aria-label="Área personal" className="flex flex-wrap gap-4 px-6 py-4 text-xs text-[#6B1222]">{sidebarLinks.filter(x=>x.id!=='own').map(x=><button key={x.id} onClick={()=>go({page:x.id})}>{x.label}</button>)}</nav>;
 return (
        <aside className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-5">
          <div className="flex flex-col items-center text-center pb-4 border-b border-[#F2ECE3]">
            <span className="w-16 h-16 rounded-full bg-[#6B1222] text-white font-display text-xl font-bold flex items-center justify-center">
              {getInitials(`${user.first_name} ${user.last_name}`)}
            </span>
            <p className="mt-3 font-display text-base font-bold text-[#2D161A]">
              {user.first_name} {user.last_name}
            </p>
            <p className="text-xs text-[#6E5659] mt-0.5">{local?'Cuenta sintética':'Mi cuenta'} · {user.school}</p>
          </div>

          <nav aria-label="Área personal" className="space-y-1">
            {sidebarLinks.map((item) => {
              const Icon = item.icon;
              const active = route.page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active?'page':undefined} onClick={() => go({page:item.id})}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#6B1222] text-white' : 'text-[#2D161A] hover:bg-[#F9F6F1]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                        active ? 'bg-[#E3B03B] text-[#2D161A]' : 'bg-[#FDF3D7] text-[#6B1222]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

        </aside>);}
