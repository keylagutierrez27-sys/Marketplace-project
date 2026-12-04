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
        method, cache: 'no-store', credentials: 'omit', redirect: 'error',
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
    session: () => call<SessionActor>('/session'),
    products: (offset = 0, filters: ProductSearch = {}) => {
      const params = new URLSearchParams({ limit:'20', offset:String(offset) });
      for (const key of ['q','category','min_price','max_price','condition'] as const) if (filters[key]) params.set(key,filters[key]);
      return call<{ items: PublicProduct[]; next_offset: number | null }>(`/products?${params}`, 'GET', undefined, true);
    },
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
export type ApiClient = Omit<Client,'ownedProducts'|'ownedProduct'|'updateProduct'> & Partial<Pick<Client,'ownedProducts'|'ownedProduct'|'updateProduct'>>;
