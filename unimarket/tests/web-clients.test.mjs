import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, apiBaseUrl } from '../test-results/web/infrastructure/api-client.js';
import { createWebAuth } from '../test-results/web/infrastructure/supabase-auth.js';
import { validateProduct, textLimits } from '../test-results/web/features/catalog/product-validation.js';

test('T028: base local/proxy y API HTTPS remota; sin localhost en producción', () => {
  assert.equal(apiBaseUrl(undefined, true), '/api/v1');
  assert.equal(apiBaseUrl('https://api.unimarket.invalid/api/v1/', false), 'https://api.unimarket.invalid/api/v1');
  for (const value of [undefined, 'http://localhost:3000/api/v1', 'https://localhost/api/v1', '/api/v1', 'https://api.invalid/api/v1?token=synthetic']) assert.throws(() => apiBaseUrl(value, false));
});

const validProduct = { title: 'Prueba', description: 'Prueba', category: 'Prueba', price_amount: '1.23', condition_description: 'Prueba' };
for (const [field, limit] of Object.entries(textLimits)) test(`T030: ${field}, vacío/ASCII/Unicode/límites`, () => {
  for (const value of ['', '   ', '📘'.repeat(limit + 1)]) assert.ok(validateProduct({ ...validProduct, [field]: value }).errors[field]);
  const normalized = validateProduct({ ...validProduct, [field]: '  ' + '📘'.repeat(limit) + '  ' });
  assert.deepEqual(normalized.errors, {}); assert.equal([...normalized.input[field]].length, limit);
  assert.equal(validateProduct({ ...validProduct, [field]: '\tTexto\u00a0' }).input[field], '\tTexto\u00a0');
});
test('T030: exactitud de centavos sin floats ni negativos', () => {
  for (const price of ['1.23', '1.230', '0', '9999999999.99']) assert.deepEqual(validateProduct({ ...validProduct, price_amount: price }).errors, {});
  for (const price of ['1.231', '-1', '-0.001', 'NaN', '1e2', '10000000000', 'Infinity']) assert.ok(validateProduct({ ...validProduct, price_amount: price }).errors.price_amount);
  assert.equal(validateProduct({ ...validProduct, price_amount: '1.230' }).input.price_amount, '1.23');
});
test('T028: bearer actual/no-store, DTO mínimo y errores sanitizados', async () => {
  let token = 'synthetic-test-only'; let calls = 0;
  const api = createApiClient({ base: '/api/v1', token: () => token, fetch: async (url, init) => {
    calls++; assert.equal(url, '/api/v1/requests');
    assert.equal(init.headers.Authorization, 'Bearer synthetic-test-only');
    assert.equal(init.cache, 'no-store'); assert.equal(init.credentials, 'omit');
    assert.deepEqual(JSON.parse(init.body), { product_id: 'product', idempotency_key: 'key' });
    return Response.json({ error: { code: 'validation_failed', message: 'DO_NOT_ECHO', fields: ['title', 'DO_NOT_ECHO'] } }, { status: 422 });
  } });
  await assert.rejects(api.send('product', 'key'), error => error.code === 'validation_failed' && error.fields.join() === 'title' && !error.message.includes('DO_NOT_ECHO'));
  token = null; await assert.rejects(api.requests('sent'), { code: 'unauthorized' }); assert.equal(calls, 1);
});
test('T028: red/JSON/401 seguros y cancelación local', async () => {
  let cleared = false;
  for (const transport of [async () => { throw new Error('DO_NOT_ECHO'); }, async () => new Response('private')]) {
    const api = createApiClient({ base: '/api/v1', token: () => 'synthetic', fetch: transport });
    await assert.rejects(api.session(), error => error.code === 'provider_unavailable' && !error.message.includes('DO_NOT_ECHO'));
  }
  const api = createApiClient({ base: '/api/v1', token: () => 'synthetic', unauthorized: () => { cleared = true; }, fetch: async () => Response.json({}, { status: 401 }) });
  await assert.rejects(api.session(), { code: 'unauthorized' }); assert.equal(cleared, true);
});
test('T028: Auth inyectado; logout fallido elimina bearer sin prometer revocación', async () => {
  const auth = createWebAuth({
    async signInWithPassword() { return { data: { session: { access_token: 'synthetic', user: { id: 'synthetic' } } }, error: null }; },
    async signOut(options) { assert.deepEqual(options, { scope: 'local' }); throw new Error('DO_NOT_ECHO'); },
  });
  assert.equal(auth.token(), null); await auth.login('synthetic@invalid', 'synthetic'); assert.equal(auth.token(), 'synthetic');
  assert.deepEqual(await auth.logout(), { confirmed: false }); assert.equal(auth.token(), null);
  await auth.login('synthetic@invalid', 'synthetic'); auth.clear(); assert.equal(auth.token(), null);
});
test('T028: no entrega credenciales en error ni acepta login completado después de cancelar', async () => {
  let resolve;
  const auth = createWebAuth({ signInWithPassword: () => new Promise(r => { resolve = r; }), async signOut() { return { error: null }; } });
  const pending = auth.login('synthetic@invalid', 'synthetic'); auth.clear();
  resolve({ data: { session: { access_token: 'synthetic', user: { id: 'synthetic' } } }, error: null });
  await assert.rejects(pending); assert.equal(auth.token(), null);
  const invalid = createWebAuth({ async signInWithPassword() { return { data: { session: null }, error: { code: 'invalid_credentials', message: 'DO_NOT_ECHO' } }; }, async signOut() { return { error: null }; } });
  await assert.rejects(invalid.login('synthetic@invalid', 'synthetic'), { message: 'Credenciales inválidas.' });
});

test('Public catalog revalidates HTTP without bearer; private requests remain no-store',async()=>{
 const seen=[];const api=createApiClient({base:'/api/v1',token:()=> 'synthetic-only',fetch:async(url,init)=>{seen.push({url,cache:init.cache,bearer:init.headers.Authorization});return Response.json({items:[],next_offset:null});}});
 await api.products();await api.requests('sent');assert.equal(seen[0].cache,'no-cache');assert.equal(seen[0].bearer,undefined);assert.equal(seen[1].cache,'no-store');assert.equal(seen[1].bearer,'Bearer synthetic-only');
});
