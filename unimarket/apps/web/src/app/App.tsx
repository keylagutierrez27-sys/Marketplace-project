import { SessionProvider, useSession } from './session.js';
import { AccessView } from '../features/access/AccessView.js';
import { ProductForm } from '../features/catalog/ProductForm.js';
import { CatalogView } from '../features/catalog/CatalogView.js';
import { RequestsView } from '../features/requests/RequestsView.js';
import { useState } from 'react';
function Workspace() {
  const [view, setView] = useState('home');
  return <><nav aria-label="Principal"><button aria-current={view === 'home' ? 'page' : undefined} onClick={() => setView('home')}>Catálogo</button><button aria-current={view === 'create' ? 'page' : undefined} onClick={() => setView('create')}>Crear producto</button><button aria-current={view === 'requests' ? 'page' : undefined} onClick={() => setView('requests')}>Mis solicitudes</button></nav>
    {view === 'create' ? <ProductForm /> : view === 'requests' ? <RequestsView /> : <CatalogView />}</>;
}
function Content() {
  const { actor, logout } = useSession();
  return <><a className="skip-link" href="#main">Saltar al contenido</a><header><p className="brand">Uni<span>Market</span></p>{actor?.enabled && <button onClick={() => void logout()}>Cerrar sesión</button>}</header>
    <main id="main" tabIndex={-1}>{actor?.enabled ? <Workspace key={actor.user_id} /> : <><AccessView /><section aria-label="Catálogo público"><CatalogView key={actor?.user_id ?? 'visitor'} /></section></>}</main></>;
}
export function App() { return <SessionProvider><Content /></SessionProvider>; }
