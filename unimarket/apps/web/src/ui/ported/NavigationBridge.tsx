import {isPrivate} from '../../app/navigation.js';
import {useEffect,useState} from 'react';
import {Navbar} from './Navbar';
import type {ActiveView,User} from './types';
import {useSession} from '../../app/session.js';
import type {Destination,Route} from '../../app/navigation.js';
export const viewDestination=(view:ActiveView):Destination=>({inicio:{page:'home'},productos:{page:'catalog'},servicios:{page:'explore',kind:'service'},tutorias:{page:'explore',kind:'tutoring'},publicar:{page:'publish'},perfil:{page:'profile'},publicaciones:{page:'own'},solicitudes:{page:'requests'},acuerdos:{page:'agreements'},pagos:{page:'paymentSettings'},notificaciones:{page:'notifications'},registro:{page:'register'},'sdd-portal':{page:'sdd'}} as Record<string,Destination>)[view]??{page:'catalog'};
export function NavigationBridge({route,navigate,enter,onLogout}:{route:Route;navigate(r:Route):void;enter(d:Destination):void;onLogout():void}){
 const {actor,local}=useSession();const [,refresh]=useState(0);useEffect(()=>{const update=()=>refresh(x=>x+1);window.addEventListener('unimarket-notices-changed',update);return()=>window.removeEventListener('unimarket-notices-changed',update);},[]);const profile=actor?.enabled&&local?local.profile():null;
 const user:User|null=actor?{id:actor.user_id,first_name:profile?.name??'Mi cuenta',last_name:'',email:'',school:profile?.school??'Perfil no integrado',avatar_url:'',rating_avg:0,rating_count:0,completed_agreements:0,created_at:''}:null;
 const active=route.page==='home'?'inicio':route.page==='catalog'||route.page==='product'?'productos':route.page==='explore'?route.kind==='service'?'servicios':'tutorias':route.page==='publish'?'publicar':route.page==='profile'?'perfil':route.page==='own'?'publicaciones':route.page==='requests'||route.page==='request'?'solicitudes':route.page==='paymentSettings'?'pagos':route.page==='notifications'?'notificaciones':'inicio';
 return <Navbar activeView={active} user={user} unreadCount={actor?.enabled&&local?local.notices().filter(n=>!n.read).length:0} onNavigate={view=>{if(view==='login'){navigate({page:'access',returnTo:route.page==='product'||route.page==='offer'?route:{page:'catalog'}});return;}const destination=viewDestination(view);if(isPrivate(destination))enter(destination);else navigate(destination);}} onLogout={onLogout} extraActions={<><button aria-label="Mis solicitudes" onClick={()=>enter({page:'requests'})} className="text-xs text-white px-2">Mis solicitudes</button>{actor&&<><button onClick={onLogout} className="text-xs text-white px-2">Cerrar sesión</button></>}</>}/>;
}
