export type Destination = { page: 'catalog' } | { page: 'publish' } |
  { page: 'administration' | 'reservations' | 'administration' | 'home' | 'register' | 'verify' | 'recover' | 'reset' | 'profile' | 'own' | 'agreements' | 'notifications' | 'incidents' | 'paymentSettings' | 'sdd' } |
  { page: 'explore'; kind: 'service' | 'tutoring' } | { page: 'offer'; id: string; action?: 'request' | 'reserve' } |
  { page: 'paymentReport' | 'agreement' | 'editOffer' | 'editProduct' | 'publicProfile'; id: string } | { page: 'publishOffer'; kind: 'service' | 'tutoring' } |
  { page: 'product'; id: string; request?: boolean } | { page: 'requests'; direction?: 'sent' | 'received' } |
  { page: 'request'; id: string };
export type Route = Destination | { page: 'access'; returnTo: Destination };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function destination(value: string): Destination | null {
  if (value === '/nueva-contrasena') return { page: 'reset' };
  if (!value.startsWith('/') || value.startsWith('//') || value.length > 350 || /[\\\r\n#]/.test(value)) return null;
  let url: URL; try { url = new URL(value, 'https://navigation.invalid'); } catch { return null; }
  if (url.origin !== 'https://navigation.invalid') return null;
  const staticRoutes: Record<string, Destination> = {'/reservas':{page:'reservations'},'/administracion':{page:'administration'},'/inicio':{page:'home'},'/sdd':{page:'sdd'},'/configuracion-pagos':{page:'paymentSettings'},'/registro':{page:'register'},'/verificar':{page:'verify'},'/recuperar':{page:'recover'},'/perfil':{page:'profile'},'/mis-publicaciones':{page:'own'},'/acuerdos':{page:'agreements'},'/notificaciones':{page:'notifications'},'/incidencias':{page:'incidents'},'/servicios':{page:'explore',kind:'service'},'/tutorias':{page:'explore',kind:'tutoring'},'/publicar-servicio':{page:'publishOffer',kind:'service'},'/publicar-tutoria':{page:'publishOffer',kind:'tutoring'}};
  if(!url.search && Object.hasOwn(staticRoutes,url.pathname))return staticRoutes[url.pathname]!;
  if ((url.pathname === '/' || url.pathname === '/catalogo') && !url.search) return { page: 'catalog' };
  if (url.pathname === '/publicar' && !url.search) return { page: 'publish' };
  if (url.pathname === '/solicitudes' && [...url.searchParams.keys()].every(k => k === 'direccion') && url.searchParams.getAll('direccion').length <= 1) {
    const d = url.searchParams.get('direccion');
    return d === null || d === 'sent' || d === 'received' ? { page: 'requests', direction: d ?? 'sent' } : null;
  }
  const parts = url.pathname.split('/');
  if (parts.length === 3 && uuid.test(parts[2]!)) {
    if(parts[1]==='ofertas'&&(!url.search||url.search==='?accion=solicitar'||url.search==='?accion=reservar'))return {page:'offer',id:parts[2]!,...(url.search?{action:url.search.endsWith('reservar')?'reserve' as const:'request' as const}:{})};
    if(!url.search&&parts[1]==='registrar-pago')return {page:'paymentReport',id:parts[2]!};
    if(!url.search&&parts[1]==='acuerdos')return {page:'agreement',id:parts[2]!};
    if(!url.search&&parts[1]==='editar-producto')return {page:'editProduct',id:parts[2]!};
    if(!url.search&&parts[1]==='editar-publicacion')return {page:'editOffer',id:parts[2]!};
    if(!url.search&&parts[1]==='oferentes')return {page:'publicProfile',id:parts[2]!};
    if (parts[1] === 'productos' && (!url.search || url.search === '?accion=solicitar')) return { page: 'product', id: parts[2]!, request: !!url.search };
    if (parts[1] === 'solicitudes' && !url.search) return { page: 'request', id: parts[2]! };
  }
  return null;
}
export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/catalogo';
  if (raw.length > 650) return { page: 'catalog' };
  if (raw.startsWith('/acceso?')) {
    try {
      const url = new URL(raw, 'https://navigation.invalid');
      if (url.pathname === '/acceso' && [...url.searchParams.keys()].every(k => k === 'volver') && url.searchParams.getAll('volver').length === 1)
        return { page: 'access', returnTo: destination(url.searchParams.get('volver') ?? '') ?? { page: 'catalog' } };
    } catch { /* Invalid navigation is always public catalogue. */ }
  }
  return destination(raw) ?? { page: 'catalog' };
}
export function routePath(route: Route): string {
  switch (route.page) {
    case 'reservations': return '/reservas';
    case 'administration': return '/administracion';
    case 'home': return '/inicio';
    case 'sdd': return '/sdd';
    case 'paymentSettings': return '/configuracion-pagos';
    case 'register': return '/registro';
    case 'verify': return '/verificar';
    case 'recover': return '/recuperar';
    case 'reset': return '/nueva-contrasena';
    case 'profile': return '/perfil';
    case 'own': return '/mis-publicaciones';
    case 'agreements': return '/acuerdos';
    case 'notifications': return '/notificaciones';
    case 'incidents': return '/incidencias';
    case 'explore': return route.kind==='service'?'/servicios':'/tutorias';
    case 'offer': return `/ofertas/${route.id}${route.action?'?accion='+ (route.action==='reserve'?'reservar':'solicitar'):''}`;
    case 'paymentReport':return '/registrar-pago/'+route.id;
    case 'agreement': return '/acuerdos/'+route.id;
    case 'editProduct': return '/editar-producto/'+route.id;
    case 'editOffer': return '/editar-publicacion/'+route.id;
    case 'publicProfile': return '/oferentes/'+route.id;
    case 'publishOffer': return route.kind==='service'?'/publicar-servicio':'/publicar-tutoria';
    case 'catalog': return '/catalogo';
    case 'publish': return '/publicar';
    case 'product': return `/productos/${route.id}${route.request ? '?accion=solicitar' : ''}`;
    case 'requests': return `/solicitudes?direccion=${route.direction ?? 'sent'}`;
    case 'request': return `/solicitudes/${route.id}`;
    case 'access': return `/acceso?volver=${encodeURIComponent(routePath(route.returnTo))}`;
  }
}
export const isPrivate = (route: Route) => ['reservations','administration','paymentReport','paymentSettings','publish', 'requests', 'request','profile','own','agreements','agreement','notifications','incidents','editOffer','editProduct','publishOffer'].includes(route.page);
