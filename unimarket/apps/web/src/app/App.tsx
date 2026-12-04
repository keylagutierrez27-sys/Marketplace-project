import { useEffect, useRef, useState } from 'react';
import { SessionProvider, useSession } from './session.js';
import { AccessView } from '../features/access/AccessView.js';
import { PublicAccountFlow } from '../features/access/PublicAccountFlow.js';
import { ProductForm } from '../features/catalog/ProductForm.js';
import { OwnedProducts } from '../features/catalog/OwnedProducts.js';
import { CatalogView } from '../features/catalog/CatalogView.js';
import { ProductDetail } from '../features/catalog/ProductDetail.js';
import { RequestsView } from '../features/requests/RequestsView.js';
import { RequestDetail } from '../features/requests/RequestDetail.js';
import { isPrivate, parseRoute, routePath } from './navigation.js';
import type { Destination, Route } from './navigation.js';
import { Home, Explorer, OfferDetail } from '../features/experience/ExperiencePublic.js';
import { AccountFlow, ProfileView, OwnPublications, OfferEditor } from '../features/experience/ExperienceAccount.js';
import { Agreements, AgreementDetail, Notifications, ExtendedRequests, Incidents } from '../features/experience/ExperienceOperations.js';
function Content() {
  const { actor, logout, mode, local, recovery } = useSession();
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash || (mode==='synthetic'?'':'#/inicio')));
  const pendingAccess = useRef<Destination | null>(null);
  const previousPath = useRef(routePath(route));
  function go(next: Route) {
    if(next.page==='access'){
      if (['register','verify','recover','reset'].includes(route.page) && !pendingAccess.current) {
        try { const stored = sessionStorage.getItem('unimarket:return'); const parsed = stored ? parseRoute(stored) : null; if (parsed?.page === 'access') pendingAccess.current = parsed.returnTo; } catch { /* Public fallback. */ }
      }
      if(['register','verify','recover'].includes(route.page)&&pendingAccess.current)next={page:'access',returnTo:pendingAccess.current};
      pendingAccess.current=next.returnTo;
    }
    setRoute(next); location.hash = routePath(next);
    if (mode === 'development' && next.page === 'access') { try { sessionStorage.setItem('unimarket:return', routePath(next)); } catch { /* Navigation remains in memory if storage is unavailable. */ } }
  }
  function requireAccess(next: Destination) { go(actor?.enabled ? next : { page: 'access', returnTo: next }); }
  useEffect(() => {
    if (location.pathname === '/auth/callback') {
      try { const saved = sessionStorage.getItem('unimarket:return'); go(saved ? parseRoute(saved) : { page: 'access', returnTo: { page: 'catalog' } }); } catch { go({ page: 'access', returnTo: { page: 'catalog' } }); }
    }
  }, []);
  useEffect(() => { if (recovery) go({ page: 'reset' }); }, [recovery]);
  useEffect(() => { const update = () => setRoute(parseRoute(location.hash || (mode==='synthetic'?'':'#/inicio'))); addEventListener('hashchange', update); return () => removeEventListener('hashchange', update); }, []);
  const path = routePath(route);
  useEffect(() => {
    if (previousPath.current !== path) document.getElementById('main')?.focus();
    previousPath.current = path;
  }, [path]);
  useEffect(() => {
    if (route.page === 'access' && actor?.enabled) go(route.returnTo);
    else if (isPrivate(route) && !actor?.enabled) go({ page: 'access', returnTo: route as Destination });
  }, [actor?.enabled, path]);
  const privatePage = isPrivate(route), denied = privatePage && !actor?.enabled;
  const access = route.page === 'access' || denied;
  const returnTo = route.page === 'access' ? route.returnTo : { page: 'catalog' } as Destination;
  let screen;
  if (access) screen = <AccessView returnTo={returnTo} go={go} back={() => go(returnTo.page === 'product' ? { page: 'product', id: returnTo.id } : returnTo.page==='offer'?{page:'offer',id:returnTo.id}:{ page: 'catalog' })} />;
  else if(route.page==='home')screen=local?<Home go={go}/>:<CatalogView home openProduct={id=>go({page:'product',id})} all={()=>go({page:'catalog'})} unavailable={kind=>go({page:'explore',kind})}/>;
  else if(route.page==='explore')screen=local?<Explorer key={route.kind} kind={route.kind} go={go}/>:<section className="card"><h1>{route.kind==='service'?'Servicios':'Tutorías'}</h1><p>No hay tablas ni endpoints reales de este módulo todavía. No se presentan ejemplos como ofertas disponibles.</p><button onClick={()=>go({page:'catalog'})}>Explorar productos reales</button></section>;
  else if(route.page==='offer')screen=<OfferDetail key={route.id} id={route.id} go={go} enter={requireAccess}/>;
  else if(route.page==='register'||route.page==='verify'||route.page==='recover'||route.page==='reset')screen=mode==='synthetic'&&route.page!=='reset'?<AccountFlow key={route.page} kind={route.page} go={go}/>:<PublicAccountFlow key={route.page} kind={route.page} go={go}/>;
  else if(route.page==='profile')screen=<ProfileView/>;
  else if(route.page==='publicProfile')screen=<ProfileView key={route.id} id={route.id}/>;
  else if(route.page==='own')screen=local?<OwnPublications go={go}/>:<OwnedProducts go={go}/>;
  else if(route.page==='editProduct')screen=<ProductForm key={route.id} id={route.id}/>;
  else if(route.page==='publishOffer')screen=<OfferEditor key={route.kind} kind={route.kind} go={go}/>;
  else if(route.page==='editOffer')screen=<OfferEditor key={route.id} id={route.id} go={go}/>;
  else if(route.page==='agreements')screen=<Agreements go={go}/>;
  else if(route.page==='agreement')screen=<AgreementDetail key={route.id} id={route.id}/>;
  else if(route.page==='notifications')screen=<Notifications go={go}/>;
  else if(route.page==='incidents')screen=<Incidents/>;
  else if (route.page === 'product') screen = <ProductDetail key={route.id} id={route.id} back={() => go({ page: 'catalog' })} requestIntent={route.request ?? false} requireAccess={() => requireAccess({ page: 'product', id: route.id, request: true })} openRequest={id => go({ page: 'request', id })} openProfile={id=>go({page:'publicProfile',id})} />;
  else if (route.page === 'publish') screen = <>{local&&<div className="account-links"><button aria-current="page">Producto</button><button onClick={()=>requireAccess({page:'publishOffer',kind:'service'})}>Servicio</button><button onClick={()=>requireAccess({page:'publishOffer',kind:'tutoring'})}>Tutoría</button></div>}<ProductForm /></>;
  else if (route.page === 'request') screen = <RequestDetail key={route.id} id={route.id} back={() => go({ page: 'requests' })} />;
  else if (route.page === 'requests') screen = <><RequestsView direction={route.direction ?? 'sent'} changeDirection={direction => go({ page: 'requests', direction })} open={id => go({ page: 'request', id })} /><ExtendedRequests direction={route.direction??'sent'} go={go}/>{local&&<button className="text-button" onClick={()=>go({page:'agreements'})}>Continuar a mis acuerdos</button>}</>;
  else screen = local?<Explorer kind="product" go={go}/>:<CatalogView openProduct={id => go({ page: 'product', id })} />;
  return <>
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Saltar al contenido</a>
    <header className="site-header"><a className="brand" href="#/inicio" aria-label="UniMarket, ir al inicio">Uni<span>Market</span></a>
      <nav aria-label="Principal">
        <button aria-current={route.page==='home'?'page':undefined} onClick={()=>go({page:'home'})}>Inicio</button>
        <button aria-current={route.page === 'catalog' || route.page === 'product' ? 'page' : undefined} onClick={() => go({ page: 'catalog' })}>Productos</button>
        {<><button aria-current={route.page==='explore'&&route.kind==='service'?'page':undefined} onClick={()=>go({page:'explore',kind:'service'})}>Servicios</button><button aria-current={route.page==='explore'&&route.kind==='tutoring'?'page':undefined} onClick={()=>go({page:'explore',kind:'tutoring'})}>Tutorías</button></>}
        <button className="publish-link" aria-label="Crear producto" aria-current={route.page === 'publish' ? 'page' : undefined} onClick={() => requireAccess({ page: 'publish' })}><span aria-hidden="true">＋ </span>Publicar</button>
        <button aria-current={route.page === 'requests' || route.page === 'request' ? 'page' : undefined} onClick={() => requireAccess({ page: 'requests' })}>Mis solicitudes</button>
      </nav>
      <div className="session-control">{actor ? <>{!local&&<button className="quiet-on-dark" onClick={()=>requireAccess({page:'own'})}>Mis publicaciones</button>}<span className="session-indicator"><span className="avatar" aria-hidden="true">U</span>{actor.enabled ? 'Mi cuenta' : 'Sin habilitación'}</span><button className="quiet-on-dark" onClick={() => { go({ page: 'access', returnTo: { page: 'catalog' } }); void logout(); }}>Cerrar sesión</button></> : <button className="quiet-on-dark" onClick={() => go({ page: 'access', returnTo: route.page === 'product' ? route : { page: 'catalog' } })}>Iniciar sesión</button>}</div>
    </header>
    {mode !== 'development' && <div className="demo-ribbon" role="note"><strong>{mode === 'synthetic' ? 'Demostración local' : 'Prueba local'}</strong><span>{mode === 'synthetic' ? 'Datos y acceso sintéticos · guardado en memoria · se restablece al recargar' : 'Auth y API sustituidos para esta prueba · sin persistencia Supabase acreditada'}</span></div>}
    {mode==='synthetic'&&<nav className="account-bar" aria-label="Área personal">{actor?.enabled?([['Mi perfil','profile'],['Mis publicaciones','own'],['Mis acuerdos','agreements'],['Notificaciones','notifications'],['Mis incidencias','incidents']] as const).map(([label,page])=><button key={page} aria-current={route.page===page?'page':undefined} onClick={()=>requireAccess({page})}>{label}</button>):<><button onClick={()=>go({page:'register'})}>Crear cuenta</button><button onClick={()=>go({page:'verify'})}>Verificar cuenta</button><button onClick={()=>go({page:'recover'})}>Recuperar acceso</button></>}</nav>}
    <main id="main" tabIndex={-1} className={access ? 'access-main' : 'content-main'}><div key={actor?.user_id ?? 'visitor'}>{screen}</div></main>
    <footer className="site-footer"><span className="brand small">Uni<span>Market</span></span><p>Comunidad universitaria · Publicaciones y solicitudes</p><p className="footer-note">Aceptar una solicitud permite continuar el acuerdo. No confirma una venta, un pago ni una reserva.</p></footer>
  </>;
}
export function App() { return <SessionProvider><Content /></SessionProvider>; }
