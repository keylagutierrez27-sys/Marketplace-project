import {RemoteTutoring} from '../features/experience/RemoteTutoring.js';
import {RemoteAdministration} from '../features/experience/RemoteAdministration.js';
import {AuthLayout} from '../ui/ported/AuthLayout';
import {PaymentReport} from '../features/experience/PaymentReport';
import {NavigationBridge} from '../ui/ported/NavigationBridge';
import {CatalogBridge} from '../ui/ported/CatalogBridge';
import { AccountNavigation } from '../shared/AccountNavigation.js';
import { SddPortal } from '../features/experience/SddPortal.js';
import { PaymentSettings } from '../features/experience/PaymentSettings.js';
import { useEffect, useRef, useState } from 'react';
import { SessionProvider, useSession } from './session.js';
import { AccessView } from '../features/access/AccessView.js';
import { PublicAccountFlow } from '../features/access/PublicAccountFlow.js';
import { ProductForm } from '../features/catalog/ProductForm.js';
import { OwnedProducts } from '../features/catalog/OwnedProducts.js';
import { ProductDetail } from '../features/catalog/ProductDetail.js';
import { RequestsView } from '../features/requests/RequestsView.js';
import { RequestDetail } from '../features/requests/RequestDetail.js';
import { isPrivate, parseRoute, routePath } from './navigation.js';
import type { Destination, Route } from './navigation.js';
import { OfferDetail } from '../features/experience/ExperiencePublic.js';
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
    if (previousPath.current !== path) {document.getElementById('main')?.focus({preventScroll:true});window.scrollTo(0,0);}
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
  else if(route.page==='reservations')screen=<RemoteTutoring/>;
  else if(route.page==='administration')screen=<RemoteAdministration/>;
  else if(route.page==='home')screen=<CatalogBridge mode="inicio" go={go}/>;
  else if(route.page==='explore')screen=<CatalogBridge mode={route.kind==='service'?'servicios':'tutorias'} go={go}/>;
  else if(route.page==='offer')screen=<OfferDetail key={route.id} id={route.id} go={go} enter={requireAccess}/>;
  else if(route.page==='register'||route.page==='verify'||route.page==='recover'||route.page==='reset')screen=mode==='synthetic'&&route.page!=='reset'?<AuthLayout mode={route.page==='register'?'registro':'login'}><AccountFlow key={route.page} kind={route.page} go={go}/></AuthLayout>:<PublicAccountFlow key={route.page} kind={route.page} go={go}/>;
  else if(route.page==='sdd')screen=<SddPortal/>;
  else if(route.page==='paymentReport')screen=<PaymentReport id={route.id} back={()=>go({page:'agreement',id:route.id})}/>;
  else if(route.page==='paymentSettings')screen=<PaymentSettings/>;
  else if(route.page==='profile')screen=<ProfileView onOwn={()=>go({page:'own'})}/>;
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
  else if (route.page === 'publish') screen = <ProductForm choose={kind=>kind==='product'?undefined:requireAccess({page:'publishOffer',kind})}/>;
  else if (route.page === 'request') screen = <RequestDetail key={route.id} id={route.id} back={() => go({ page: 'requests' })} />;
  else if (route.page === 'requests') screen = <><RequestsView direction={route.direction ?? 'sent'} changeDirection={direction => go({ page: 'requests', direction })} open={id => go({ page: 'request', id })} /><ExtendedRequests direction={route.direction??'sent'} go={go}/>{local&&<button className="text-button" onClick={()=>go({page:'agreements'})}>Continuar a mis acuerdos</button>}</>;
  else screen = <CatalogBridge mode="productos" go={go}/>;
  return <div className="ported-ui">
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Saltar al contenido</a>
    {!(access&&!actor||['register','verify','recover','reset'].includes(route.page))&&<NavigationBridge route={route} navigate={go} enter={requireAccess} onLogout={()=>{go({page:'access',returnTo:{page:'catalog'}});void logout();}}/>}
    {mode !== 'development' && <div className="demo-ribbon" role="note"><strong>{mode === 'synthetic' ? 'Demostración local' : 'Prueba local'}</strong><span>{mode === 'synthetic' ? 'Datos y acceso sintéticos · guardado en memoria · se restablece al recargar' : 'Auth y API sustituidos para esta prueba · sin persistencia Supabase acreditada'}</span></div>}
    <div className={actor?.enabled&&privatePage&&!access?'max-w-[1320px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-7 items-start':'w-full'}>
    <AccountNavigation route={route} go={requireAccess} sidebar={!!actor?.enabled&&privatePage&&!access}/>
    <main id="main" tabIndex={-1} className={access?'w-full':'min-w-0 w-full'}><div key={actor?.user_id ?? 'visitor'}>{screen}</div></main></div>
    <footer className="border-t border-[#E8DFD3] bg-white mt-12"><div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E5659]"><p><strong className="text-[#6B1222]">UniMarket</strong> · Comunidad universitaria UNSCH · Ayacucho, Perú</p><div className="flex flex-wrap items-center gap-5"><button onClick={()=>go({page:'catalog'})} className="hover:text-[#6B1222]">Productos</button><button onClick={()=>go({page:'explore',kind:'service'})} className="hover:text-[#6B1222]">Servicios</button><button onClick={()=>go({page:'explore',kind:'tutoring'})} className="hover:text-[#6B1222]">Tutorías</button><button className="font-bold text-[#6B1222] hover:underline" onClick={()=>go({page:'sdd'})}>Documentación SDD · 16 criterios</button></div><p className="w-full text-[11px]">Aceptar una solicitud no confirma venta, dinero ni reserva. P2P no procesa pagos.</p></div></footer>
  </div>;
}
export function App() { return <SessionProvider><Content /></SessionProvider>; }
