// Fixed in-memory SDK responses for viability only. No database, seed or storage.
import { createWorkerHandler } from './application.ts';
import { createBoundedTransport } from './bounded-transport.ts';

const A = '00000000-0000-4000-8000-000000000001';
const B = '00000000-0000-4000-8000-000000000002';
const C = '00000000-0000-4000-8000-000000000003';
const P = '10000000-0000-4000-8000-000000000001';
const R = '20000000-0000-4000-8000-000000000001';
const K = '30000000-0000-4000-8000-000000000001';
const time = '2026-11-27T00:00:00.000Z';
let revision = 'before';
let mode = 'normal';
let requestCreated = false;
let decision = 'pending';
const counters = { auth: 0, membership: 0, view: 0, productInsert: 0, requestInsert: 0, requestUpdate: 0, unexpected: 0, aborted: 0 };
const transport: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  const jwt = (headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const actor = jwt === 'probe-b' ? B : jwt === 'probe-c' ? C : A;
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
  const json = (value: unknown, status = 200) => Response.json(value, { status });
  if (url.origin !== 'https://worker-probe.invalid' || headers.get('apikey') !== 'sb_publishable_workerd_probe') {
    counters.unexpected++; throw new Error('Unexpected transport boundary');
  }
  if (mode === 'transport-error') throw new TypeError('private-error-marker');
  if (mode === 'transport-timeout') {
    return new Promise<Response>((_resolve, reject) => {
      const aborted = () => { counters.aborted++; reject(new DOMException('private-error-marker', 'AbortError')); };
      if (init?.signal?.aborted) aborted();
      else init?.signal?.addEventListener('abort', aborted, { once: true });
    });
  }
  if (url.pathname === '/auth/v1/user') {
    counters.auth++;
    if (jwt === 'probe-invalid') return json({ code: 'bad_jwt', message: 'private-error-marker' }, 401);
    return json({ id: actor, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: time });
  }
  if (url.pathname === '/rest/v1/unimarket_demo_members') {
    counters.membership++;
    if (mode === 'provider-denied') return json({ code: '42501', message: 'private-error-marker' }, 403);
    return json({ user_id: actor, enabled: jwt !== 'probe-disabled' });
  }
  const product = { id: P, owner_id: A, title: revision, description: 'Probe response', category: 'Probe',
    price_amount: '1.23', condition_description: 'Probe', is_available: true, created_at: time };
  if (url.pathname === '/rest/v1/unimarket_public_products') {
    counters.view++;
    if (['probe-a', 'probe-b', 'probe-c', 'probe-disabled'].includes(jwt)) {
      counters.unexpected++; throw new Error('User JWT reached public projection');
    }
    if (mode === 'provider-denied') return json({ code: '42501', message: 'private-error-marker' }, 403);
    const { owner_id: _owner, is_available: _available, ...safe } = product;
    return json(url.searchParams.has('id') ? safe : [safe]);
  }
  if (url.pathname === '/rest/v1/unimarket_products') {
    if (method === 'POST') {
      counters.productInsert++;
      const body = JSON.parse(String(init?.body));
      if (Object.keys(body).sort().join(',') !== 'category,condition_description,description,price_amount,title') {
        counters.unexpected++; throw new Error('Protected product columns');
      }
      return json({ ...product, ...body, owner_id: actor }, 201);
    }
    return json(product);
  }
  if (url.pathname === '/rest/v1/unimarket_purchase_requests') {
    if (method === 'POST') {
      counters.requestInsert++;
      const body = JSON.parse(String(init?.body));
      if (Object.keys(body).sort().join(',') !== 'idempotency_key,product_id') {
        counters.unexpected++; throw new Error('Protected request columns');
      }
      requestCreated = true;
    }
    if (!requestCreated) return json(null);
    const row = () => ({ id: R, product_id: P, buyer_id: B, seller_id: A, idempotency_key: K,
      status: decision, created_at: time, decided_at: decision === 'pending' ? null : time });
    if (method === 'PATCH') {
      counters.requestUpdate++;
      const body = JSON.parse(String(init?.body));
      if (Object.keys(body).join(',') !== 'status' || url.searchParams.get('status') !== 'eq.pending') {
        counters.unexpected++; throw new Error('Unconditional request update');
      }
      decision = body.status;
    }
    if (actor === C) return json(url.searchParams.has('id') ? null : []);
    return json(url.searchParams.has('order') ? [row()] : row(), method === 'POST' ? 201 : 200);
  }
  counters.unexpected++; throw new Error('Unexpected mock SDK path');
};
const bounded = createBoundedTransport(transport, 50);
const application = createWorkerHandler(bounded.fetch);
export default {
  async fetch(request: Request, env: Record<string, unknown>, context: unknown) {
    // Probe controls exist only in this isolated test module, not in createApp.
    const url = new URL(request.url);
    if (url.pathname === '/__probe/counters') return Response.json({ ...counters, ...bounded.state() }, { headers: { 'Cache-Control': 'no-store' } });
    revision = request.headers.get('x-probe-revision') === 'after' ? 'after' : 'before';
    mode = request.headers.get('x-probe-mode') ?? 'normal';
    return application.fetch(request, env, context);
  },
};
