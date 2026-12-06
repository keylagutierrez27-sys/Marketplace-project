import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../apps/api/dist/composition/app.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';

test('API arranca en loopback; salud técnica aislada no acredita proveedor', async (context) => {
  const server = createApp().listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const health = await fetch(`${origin}/api/v1/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal(health.headers.get('x-powered-by'), null);

  for (const route of ['auth/login', 'agreements', 'payments', 'reservations']) {
    const response = await fetch(`${origin}/api/v1/${route}`, { method: 'POST' });
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, 'not_found');
  }
});

test('composición única: routers/casos reales, infraestructura doble y no-store', async context => {
  const a = '00000000-0000-4000-8000-000000000001';
  const b = '00000000-0000-4000-8000-000000000002';
  const productId = '10000000-0000-4000-8000-000000000001';
  const requestId = '20000000-0000-4000-8000-000000000001';
  let product; let request; let businessReads = 0;
  const identities = { seller: a, buyer: b, disabled: b };
  const app = createApp({
    access: {
      async verifyIdentity(jwt) { if (!identities[jwt]) throw new AccessFailure('unauthorized'); return { user_id: identities[jwt] }; },
      async readMembership(user_id, jwt) { return { user_id, enabled: jwt !== 'disabled' }; },
    },
    products: {
      async insert(input) { product = { ...input, id: productId, owner_id: a, is_available: true, created_at: '2026-11-26T12:00:00.000Z' }; return product; },
      async list() { businessReads++; return product ? [product] : []; },
      async detail(id) { return product?.id === id ? product : null; },
    },
    publicProducts: { async list() { return product ? [product] : []; }, async detail() { return product ?? null; } },
    requests: {
      async findOwnAttempt(buyer, key) { return request?.buyer_id === buyer && request?.idempotency_key === key ? request : null; },
      async insert(input) { request = { ...input, id: requestId, buyer_id: b, seller_id: a, status: 'pending', created_at: '2026-11-26T12:00:00.000Z', decided_at: null }; return request; },
      async read(id) { return request?.id === id ? request : null; },
      async list() { return request ? [request] : []; },
      async update(_id, status) { request = { ...request, status, decided_at: '2026-11-26T12:01:00.000Z' }; return request; },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}/api/v1`;
  async function call(path, jwt, body) {
    const response = await fetch(origin + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}), 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    assert.equal(response.headers.get('cache-control'), body===undefined&&/^\/products(?:\/[^/?]+)?$/.test(path)&&response.status===200?'public, max-age=0, must-revalidate':'no-store');
    assert.equal(response.headers.get('x-powered-by'), null);
    return { status: response.status, data: await response.json() };
  }
  for (const [jwt, expected] of [[undefined, 401], ['invalid', 401], ['disabled', 403]]) {
    assert.equal((await call('/products', jwt, {})).status, expected);
  }
  assert.equal(businessReads, 0);
  assert.deepEqual((await call('/session', 'seller')).data, { user_id: a, enabled: true });
  assert.equal((await call('/products', 'seller', { title: 'Inválido' })).status, 422);
  assert.equal(product, undefined);
  assert.equal((await call('/products', 'seller', {
    title: '  Producto  ', description: 'Prueba', category: 'Prueba', price_amount: '1.230', condition_description: 'Prueba',
  })).status, 201);
  assert.equal((await call('/products', 'buyer')).data.items[0].title, 'Producto');
  assert.equal((await call(`/products/${productId}`, 'buyer')).status, 200);
  const body = { product_id: productId, idempotency_key: '30000000-0000-4000-8000-000000000001' };
  assert.equal((await call('/requests', 'buyer', body)).status, 201);
  assert.equal((await call('/requests', 'buyer', body)).status, 200);
  assert.equal((await call('/requests?direction=received', 'seller')).data.items.length, 1);
  assert.equal((await call(`/requests/${requestId}/decision`, 'buyer', { status: 'accepted' })).status, 403);
  assert.equal((await call(`/requests/${requestId}/decision`, 'seller', { status: 'accepted' })).data.status, 'accepted');
  assert.equal((await call(`/requests/${requestId}/decision`, 'seller', { status: 'rejected' })).status, 409);
  assert.equal((await call(`/requests/${requestId}`, 'buyer')).data.status, 'accepted');
  const malformed = await fetch(origin + '/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.headers.get('cache-control'), 'no-store');
  assert.equal((await call('/payments', 'seller')).status, 404);
});
