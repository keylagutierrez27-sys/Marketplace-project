import {useEffect,useRef} from 'react';
import {useSession} from '../app/session.js';
import type {Destination} from '../app/navigation.js';
export function AccountMenu({go}:{go(d:Destination):void}) {
 const {actor,local}=useSession(),menu=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(menu.current&&!menu.current.contains(event.target as Node))menu.current.open=false;};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&menu.current?.open){menu.current.open=false;menu.current.querySelector('summary')?.focus();}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[]);
 if(!actor)return null;
 const name=actor.enabled&&local?local.profile().name:'Mi cuenta';
 return <details className="user-menu" ref={menu}><summary aria-label="Abrir menú de cuenta"><span className="avatar" aria-hidden="true">{name.slice(0,1)}</span><span>{actor.enabled?name:'Sin habilitación'}</span><span aria-hidden="true">⌄</span></summary><div className="user-menu-panel" role="group" aria-label="Menú de cuenta">{([['Mi perfil','profile'],['Mis publicaciones','own'],['Mis solicitudes','requests'],['Mis acuerdos','agreements'],['Configuración de pagos','paymentSettings'],['Notificaciones','notifications']] as const).map(([label,page])=><button key={page} onClick={()=>{if(menu.current)menu.current.open=false;go({page});}}>{label}</button>)}</div></details>;
}
