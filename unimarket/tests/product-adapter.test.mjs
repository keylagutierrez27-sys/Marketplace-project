import { test, expect } from '@jest/globals';
import { createSupabaseProducts } from '../apps/api/dist/modules/catalog/infrastructure/supabase-products.js';
import { createRequestSupabaseClient } from '../apps/api/dist/shared/infrastructure/supabase-client.js';
import { catalogRows, validProductInput } from './fixtures/products.mjs';
const config = { url: 'https://adapter.invalid', publishableKey: 'sb_publishable_synthetic_not_a_credential' };
test('T019: SDK real/fetch doble, JWT por petición, selección explícita y orden estable', async () => {
  const calls = [];
  const factory = jwt => createRequestSupabaseClient(config, jwt, { fetch: async (url, init) => {
    calls.push({ url: new URL(String(url)), headers: new Headers(init.headers), body: init.body });
    return new Response(JSON.stringify(catalogRows), { status: 200, headers: { 'content-type': 'application/json' } });
  } });
  const repository = createSupabaseProducts(factory);
  await Promise.all([repository.list('synthetic-a'), repository.list('synthetic-b')]);
  expect(calls.map(call => call.headers.get('authorization'))).toEqual(['Bearer synthetic-a', 'Bearer synthetic-b']);
  expect(calls[0].url.searchParams.get('select')).toContain('price_amount::text');
  expect(calls[0].url.searchParams.get('select')).not.toContain('image_paths');
  expect(calls[0].url.searchParams.get('is_available')).toBe('eq.true');
  expect(calls[0].url.searchParams.get('order')).toBe('created_at.desc,id.asc');
});
test('T019: INSERT solo cinco campos; detalle disponible y DTO sin reservados', async () => {
  const writes = [];
  const repository = createSupabaseProducts(jwt => createRequestSupabaseClient(config, jwt, { fetch: async (_url, init) => {
    if (init.method === 'POST') writes.push(JSON.parse(init.body));
    return new Response(JSON.stringify(init.method === 'POST' ? catalogRows[0] : [catalogRows[0]]), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  } }));
  expect((await repository.insert({ ...validProductInput, owner_id: 'synthetic-forged' }, 'synthetic-a')).owner_id).toBe(catalogRows[0].owner_id);
  expect(writes).toEqual([validProductInput]);
  expect((await repository.detail(catalogRows[0].id, 'synthetic-a')).price_amount).toBe('12.30');
});
test('T019: fallo de fábrica o precio no textual produce error seguro', async () => {
  await expect(createSupabaseProducts(() => { throw new Error('synthetic-private'); }).list('synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
  const repo = createSupabaseProducts(jwt => createRequestSupabaseClient(config, jwt, { fetch: async () =>
    new Response(JSON.stringify([{ ...catalogRows[0], price_amount: 12.3 }]), { status: 200, headers: { 'content-type': 'application/json' } }),
  }));
  await expect(repo.list('synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
});
