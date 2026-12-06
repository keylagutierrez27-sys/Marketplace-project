export interface TutorSlot {id:string;tutor_id:string;starts_at:string;ends_at:string}
export interface Reservation {id:string;operation_id:string;buyer_id:string;tutor_id:string;slot_id:string;starts_at:string;ends_at:string;status:'requested'|'confirmed'|'conflict'|'confirmation_invalidated';revision:number;location:string|null;proposal_slot_id:string|null;proposer_id:string|null;proposal_status:string|null;history:{action:string;at:string;conflict:boolean}[]}
export interface AdministrationSnapshot {categories:{id:string;name:string;active:boolean;revision:number}[];audit:{id:string;actor_id:string;action:string;target_type:string;target_id:string;reason:string;created_at:string}[];incidents:{id:string;reason:string;status:string;revision:number}[];publications:{id:string;title:string;restricted:boolean;is_available:boolean}[];accounts:{id:string;enabled:boolean}[];metrics:Record<string,number>}
export interface PrivateIncident {id:string;reporter_id:string;target_type:'agreement'|'product'|'profile';target_id:string;reason:string;status:'open'|'reviewing'|'awaiting_information'|'resolved'|'dismissed';revision:number;evidence_paths:string[];created_at:string;history:{id:string;event_type:string;status:string;reason:string;created_at:string}[]}
export interface OwnReview {id:string;agreement_id:string;stars:number;created_at:string}
export interface PublicReputation {count:number;average:number|null}
export interface PersistentOperation {id:string;request_id:string;buyer_id:string;seller_id:string;revision:number;state:{versions:{number:number;terms:string;amount_cents:number}[];approvals:string[];fulfilled:boolean;received:boolean;payment_received:boolean;cancelled:boolean;events:{action:string;actor:string;at:string;reason?:string;receipt_path?:string}[]}}
export interface PersistentNotice {id:string;request_id:string;event:'request_created'|'request_accepted'|'request_rejected';is_read:boolean;created_at:string}
export interface AccountProfile { user_id:string; name:string; school:string; description:string; email_verified:boolean }
export interface ReceiverSettings { method:'Yape'|'Plin'|'Transferencia';holder:string;destination:string }
export interface SessionActor { user_id: string; enabled: boolean }
export interface ProductInput {
  title: string; description: string; category: string; price_amount: string; condition_description: string;
}
export interface Product extends ProductInput {
  id: string; owner_id: string; is_available: boolean; created_at: string;
}
export type PublicProduct = ProductInput & { id: string; created_at: string };
export interface ProductSearch { q?: string; category?: string; min_price?: string; max_price?: string; condition?: string }
export type Decision = 'accepted' | 'rejected';
export interface PurchaseRequest {
  id: string; product_id: string; buyer_id: string; seller_id: string; idempotency_key: string;
  status: 'pending' | Decision; created_at: string; decided_at: string | null;
}
const messages: Record<string, string> = {
  bad_request: 'Solicitud mal formada.', unauthorized: 'La sesión ha caducado. Vuelve a iniciar sesión.',
  forbidden: 'No tienes permiso para esta acción.', not_found: 'Recurso no disponible.',
  conflict: 'El estado cambió. Consulta el resultado actual.', validation_failed: 'Revisa los campos indicados.',
  provider_unavailable: 'Servicio temporalmente no disponible. El resultado puede ser incierto.',
};
const fields = ['title', 'description', 'category', 'price_amount', 'condition_description'];
export class ApiError extends Error {
  constructor(readonly code: string, readonly fields: string[] = []) { super(messages[code] ?? 'No se pudo completar la operación.'); }
}
export function apiBaseUrl(value: string | undefined, development: boolean): string {
  if (development && value === '/api/v1') return value;
  if (!value?.trim()) {
    if (development) return '/api/v1';
    throw new Error('Falta VITE_API_BASE_URL para la API HTTPS aprobada.');
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password || url.search || url.hash || url.pathname.replace(/\/$/, '') !== '/api/v1') throw new Error();
    return `${url.origin}/api/v1`;
  } catch { throw new Error('VITE_API_BASE_URL debe identificar la API HTTPS aprobada con ruta /api/v1.'); }
}
export function createApiClient(options: { base: string; token: () => string | null; fetch?: typeof fetch; unauthorized?: () => void }) {
  const transport = options.fetch ?? globalThis.fetch;
  async function call<T>(path: string, method = 'GET', body?: unknown, publicRead = false): Promise<T> {
    const token = options.token();
    if (!token && !publicRead) throw new ApiError('unauthorized');
    let response: Response;
    try {
      response = await transport(options.base + path, {
        method, cache: publicRead && /^\/products(?:[/?]|$)/.test(path) ? 'no-cache' : 'no-store', credentials: 'omit', redirect: 'error',
        headers: { ...(!publicRead && token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch { throw new ApiError('provider_unavailable'); }
    let payload: unknown;
    try { payload = await response.json(); } catch { throw new ApiError('provider_unavailable'); }
    if (!response.ok) {
      const raw = (payload as { error?: { code?: unknown; fields?: unknown } })?.error;
      const code = response.status === 401 ? 'unauthorized' :
        (typeof raw?.code === 'string' && Object.hasOwn(messages, raw.code) ? raw.code : 'provider_unavailable');
      if (code === 'unauthorized') options.unauthorized?.();
      throw new ApiError(code, Array.isArray(raw?.fields) ? raw.fields.filter((x): x is string => typeof x === 'string' && fields.includes(x)) : []);
    }
    return payload as T;
  }
  return {
    notices:()=>call<{items:PersistentNotice[]}>('/notifications'),
    readNotice:(id:string)=>call<PersistentNotice>(`/notifications/${encodeURIComponent(id)}/read`,'POST',{}),
    session: () => call<SessionActor>('/session'),
    profile: (id:string) => call<AccountProfile>(`/profiles/${encodeURIComponent(id)}`,'GET',undefined,true),
    incidents:()=>call<{items:PrivateIncident[]}>('/incidents'),
    incident:(id:string)=>call<PrivateIncident>(`/incidents/${encodeURIComponent(id)}`),
    reportIncident:(input:{target_type:PrivateIncident['target_type'];target_id:string;reason:string;key:string})=>call<PrivateIncident>('/incidents','POST',input),
    attachIncidentFile:(id:string,path:string)=>call<PrivateIncident>(`/incidents/${encodeURIComponent(id)}/evidence`,'POST',{path}),
    reputation:(id:string)=>call<PublicReputation|null>(`/profiles/${encodeURIComponent(id)}/reputation`,'GET',undefined,true),
    tutorAvailability:(provider_id:string)=>call<{items:TutorSlot[]}>(`/tutoring/availability?provider_id=${encodeURIComponent(provider_id)}`,'GET',undefined,true),
    reservations:()=>call<{items:Reservation[]}>('/tutoring'),
    reservation:(id:string)=>call<Reservation>(`/tutoring/${encodeURIComponent(id)}`),
    tutoringCommand:(input:Record<string,unknown>)=>call<Reservation|{slot_id:string;active:boolean}>('/tutoring/commands','POST',input),
    categories:()=>call<{items:{id:string;name:string}[]}>('/categories','GET',undefined,true),
    adminAccess:()=>call<{authorized:boolean;requires_mfa:boolean}>('/admin/access'),
    administration:()=>call<AdministrationSnapshot>('/admin'),
    adminCommand:(input:Record<string,unknown>)=>call<{audit_id:string;target_id:string;action:string}>('/admin/commands','POST',input),
    async adminReport(){const token=options.token();if(!token)throw new ApiError('unauthorized');let r:Response;try{r=await transport(options.base+'/admin/report.xlsx',{cache:'no-store',credentials:'omit',redirect:'error',headers:{Authorization:`Bearer ${token}`}});}catch{throw new ApiError('provider_unavailable');}if(!r.ok||!r.headers.get('content-type')?.includes('spreadsheetml.sheet'))throw new ApiError(r.status===403?'forbidden':'provider_unavailable');return r.blob();},
    ownReview:(id:string)=>call<OwnReview|null>(`/agreements/${encodeURIComponent(id)}/review`),
    saveReview:(id:string,stars:number)=>call<OwnReview>(`/agreements/${encodeURIComponent(id)}/review`,'POST',{stars}),
    agreements:()=>call<{items:PersistentOperation[]}>('/agreements'),
    agreement:(id:string)=>call<PersistentOperation>(`/agreements/${encodeURIComponent(id)}`),
    operation:(id:string,input:Record<string,unknown>)=>call<PersistentOperation>(`/agreements/${encodeURIComponent(id)}/commands`,'POST',input),
    ownProfile: () => call<AccountProfile|null>('/me/profile'),
    saveProfile: (input:Pick<AccountProfile,'name'|'school'|'description'>) => call<AccountProfile>('/me/profile','PATCH',input),
    receiver: () => call<ReceiverSettings|null>('/me/payment-settings'),
    saveReceiver: (input:ReceiverSettings) => call<ReceiverSettings>('/me/payment-settings','PATCH',input),
    products: (offset = 0, filters: ProductSearch = {}) => {
      const params = new URLSearchParams({ limit:'20', offset:String(offset) });
      for (const key of ['q','category','min_price','max_price','condition'] as const) if (filters[key]) params.set(key,filters[key]);
      return call<{ items: PublicProduct[]; next_offset: number | null }>(`/products?${params}`, 'GET', undefined, true);
    },
    setProductAvailability:(id:string,is_available:boolean)=>call<Product>(`/products/${encodeURIComponent(id)}/availability`,'POST',{is_available}),
    ownedProducts: () => call<{ items: Product[] }>('/my/products'),
    ownedProduct: (id: string) => call<Product>(`/my/products/${encodeURIComponent(id)}`),
    updateProduct: (id: string, input: ProductInput) => call<Product>(`/products/${encodeURIComponent(id)}`, 'PATCH', input),
    product: (id: string) => call<PublicProduct>(`/products/${encodeURIComponent(id)}`, 'GET', undefined, true),
    createProduct: (input: ProductInput) => call<Product>('/products', 'POST', input),
    send: (product_id: string, idempotency_key: string) => call<PurchaseRequest>('/requests', 'POST', { product_id, idempotency_key }),
    requests: (direction: 'sent' | 'received') => call<{ items: PurchaseRequest[] }>(`/requests?direction=${direction}`),
    request: (id: string) => call<PurchaseRequest>(`/requests/${encodeURIComponent(id)}`),
    decide: (id: string, status: Decision) => call<PurchaseRequest>(`/requests/${encodeURIComponent(id)}/decision`, 'POST', { status }),
  };
}
type Client = ReturnType<typeof createApiClient>;
// Read-only/memory fixtures from the previous contract do not acquire editing implicitly.
type OptionalMethods = 'tutorAvailability'|'reservations'|'reservation'|'tutoringCommand'|'categories'|'adminAccess'|'administration'|'adminCommand'|'adminReport'|'incidents'|'incident'|'reportIncident'|'attachIncidentFile'|'reputation'|'ownReview'|'saveReview'|'agreements'|'agreement'|'operation'|'notices'|'readNotice'|'setProductAvailability'|'ownedProducts'|'ownedProduct'|'updateProduct'|'profile'|'ownProfile'|'saveProfile'|'receiver'|'saveReceiver';
export type ApiClient = Omit<Client,OptionalMethods> & Partial<Pick<Client,OptionalMethods>>;
