import { test, expect } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { createPublicProductCases } from '../apps/api/dist/modules/catalog/application/public-products.js';
import { createSupabasePublicProducts, createPublicCatalogClient, publicProductProjection } from '../apps/api/dist/modules/catalog/infrastructure/supabase-public-products.js';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { createProductRouter } from '../apps/api/dist/modules/catalog/presentation/product-routes.js';
import { createAccess } from '../apps/api/dist/modules/users/application/get-session.js';
import { createBusinessGuard } from '../apps/api/dist/modules/users/presentation/session-routes.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';
import { withHttpHarness } from './helpers/http-harness.mjs';
import { publicFields, publicRow } from './helpers/public-product-fixture.mjs';
import { catalogRows } from './fixtures/products.mjs';

test('T069: público sin bearer, proyección exacta, paginación y cero caché/identidad', async () => {
  let identity = 0; let cache = 0; const reads = [];
  const access = createAccess({ async verifyIdentity(jwt) { identity++; if (jwt !== 'synthetic-valid') throw new AccessFailure('unauthorized'); return { user_id: catalogRows[0].owner_id }; }, async readMembership(user_id) { return { user_id, enabled: true }; } });
  const privateCases = createProductCases(access, { async insert() { throw new Error(); }, async list() { throw new Error(); }, async detail() { throw new Error(); } }, { get() { cache++; }, generation() { cache++; return 0; }, set() { cache++; }, invalidate() { cache++; } });
  const publicCases = createPublicProductCases({
    async list(limit, offset) { reads.push([limit, offset]); return catalogRows.slice(offset, offset + limit); },
    async detail(id) { return catalogRows.find(row => row.id === id) ?? null; },
  });
  await withHttpHarness(createProductRouter, { cases: privateCases, publicCases, guard: createBusinessGuard(access) }, async base => {
    for (const authorization of ['', 'Bearer synthetic-invalid', 'Bearer synthetic-disabled']) {
      const response = await fetch(base + '/api/v1/products?limit=1&offset=1', { headers: { authorization } });
      expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');
      const body = await response.json(); expect(body.next_offset).toBe(2); expect(body.items).toEqual([publicRow(catalogRows[1])]);
      expect(Object.keys(body.items[0]).sort()).toEqual([...publicFields].sort());
    }
    for (const suffix of ['000000000090', '000000000091']) {
      const response = await fetch(base + '/api/v1/products/10000000-0000-4000-8000-' + suffix);
      expect(response.status).toBe(404); expect((await response.json()).error).toEqual({ code: 'not_found', message: 'Recurso no encontrado.' });
    }
    expect(identity).toBe(0); expect(cache).toBe(0); expect(reads).toEqual([[2, 1], [2, 1], [2, 1]]);
    const denied = await fetch(base + '/api/v1/products', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    expect(denied.status).toBe(401);
  });
});
test.each(['limit=0', 'limit=51', 'offset=-1', 'limit=1&limit=2', 'offset=1000001', 'search=private', 'limit=1.2'])('T069: paginación inválida %s no consulta fuente', async query => {
  let calls = 0;
  const cases = createPublicProductCases({ async list() { calls++; return []; }, async detail() { return null; } });
  const input = Object.fromEntries(new URLSearchParams(query));
  if (query.includes('limit=1&limit=2')) input.limit = ['1', '2'];
  await expect(cases.list(input)).rejects.toMatchObject({ code: 'bad_request' }); expect(calls).toBe(0);
});
test('T069: adaptador lee únicamente vista y columnas aprobadas con rango finito', async () => {
  const calls = []; const chain = {
    select(value) { calls.push(['select', value]); return this; }, order(...args) { calls.push(['order', ...args]); return this; },
    async range(...args) { calls.push(['range', ...args]); return { data: catalogRows, error: null }; },
    eq(...args) { calls.push(['eq', ...args]); return this; }, async maybeSingle() { return { data: null, error: null }; },
  };
  const repository = createSupabasePublicProducts(() => ({ from(table) { calls.push(['from', table]); return chain; } }));
  expect(await repository.list(3, 0)).toEqual(catalogRows.map(publicRow)); expect(await repository.detail(catalogRows[0].id)).toBeNull();
  expect(calls.filter(call => call[0] === 'from').every(call => call[1] === 'unimarket_public_products')).toBe(true);
  expect(calls).toContainEqual(['range', 0, 2]); expect(publicProductProjection).not.toMatch(/owner_id|image_paths|is_available|\*/);
});
test('T069: cliente público no recibe bearer de usuario ni clave privilegiada', () => {
  let calls = 0;
  const factory = (_url, _key, options) => { calls++; expect(options.auth.persistSession).toBe(false); expect(options.global.headers).toBeUndefined(); return {}; };
  createPublicCatalogClient({ url: 'https://synthetic.invalid', publishableKey: 'sb_publishable_synthetic' }, factory);
  expect(() => createPublicCatalogClient({ url: 'https://synthetic.invalid', publishableKey: 'sb_secret_synthetic' }, factory)).toThrow(); expect(calls).toBe(1);
});
test('T069: páginas acotadas sobre 10000 cuentas sintéticas; no es prueba de capacidad DB', async () => {
  const accounts = Array.from({ length: 10000 }, (_, n) => n);
  const cases = createPublicProductCases({ async list(limit, offset) { return accounts.slice(offset, offset + limit).map(n => ({ ...catalogRows[0], id: `10000000-0000-4000-8000-${String(n).padStart(12, '0')}` })); }, async detail() { return null; } });
  const first = await cases.list({ limit: '50', offset: '0' }); const last = await cases.list({ limit: '50', offset: '9950' });
  expect(first.items).toHaveLength(50); expect(first.next_offset).toBe(50); expect(last.items).toHaveLength(50); expect(last.next_offset).toBeNull();
});
test('T069: candidata preparada conserva RLS base, rol limitado y vista barrera; no ejecuta SQL', () => {
  const sql = readFileSync('supabase/migrations/20261125000100_product_purchase_requests.sql', 'utf8');
  expect(sql).toContain('noinherit noreplication nobypassrls'); expect(sql).toContain('security_barrier = true, security_invoker = false');
  expect(sql).toContain('owner to unimarket_public_reader'); expect(sql).toContain('where p.is_available and m.enabled');
  expect(sql).toContain('for select to unimarket_public_reader'); expect(sql).toContain('grant select on public.unimarket_public_products to anon, authenticated');
  expect(sql).not.toMatch(/grant select[^;]+on public\.unimarket_products to anon/i);
});

import {createPublicCatalogCache} from '../apps/api/dist/modules/catalog/infrastructure/public-catalog-cache.js';
test('Public memory: projection, isolated copies, generation invalidation, TTL and no stale-on-error',async()=>{
 let generation=0,time=0,reads=0,failed=false;const source={async list(){reads++;if(failed)throw Error('synthetic failure');return [catalogRows[0]];},async detail(){return null;}};
 const cached=createPublicCatalogCache(source,()=>generation,()=>time);const first=await cached.list(2,0);first[0].title='mutated caller';const second=await cached.list(2,0);expect(second[0].title).toBe(catalogRows[0].title);expect(reads).toBe(1);expect(Object.keys(second[0]).sort()).toEqual([...publicFields].sort());generation++;await cached.list(2,0);expect(reads).toBe(2);time=3001;failed=true;await expect(cached.list(2,0)).rejects.toThrow('synthetic failure');await expect(cached.list(2,0)).rejects.toThrow('synthetic failure');expect(reads).toBe(4);
});
test('Public HTTP: ETag 304, invalidation changes representation, errors/private remain no-store',async()=>{
 let generation=0,reads=0,title=catalogRows[0].title;
 const source={async list(){reads++;return [{...catalogRows[0],title}];},async detail(){return null;}};
 const publicCases=createPublicProductCases(createPublicCatalogCache(source,()=>generation));
 await withHttpHarness(createProductRouter,{cases:{},publicCases,guard:(_req,res)=>res.status(403).json({error:{code:'forbidden'}})},async base=>{
 const url=base+'/api/v1/products';const first=await fetch(url);const tag=first.headers.get('etag');expect(tag).toBeTruthy();expect(first.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');await first.json();
 const unchanged=await fetch(url,{headers:{'if-none-match':tag,'cache-control':'max-age=0'}});expect(unchanged.status).toBe(304);expect(await unchanged.text()).toBe('');expect(reads).toBe(1);
 generation++;title='Updated synthetic public product';const updated=await fetch(url,{headers:{'if-none-match':tag,'cache-control':'max-age=0'}});expect(updated.status).toBe(200);expect(updated.headers.get('etag')).not.toBe(tag);expect((await updated.json()).items[0].title).toBe(title);
 const missing=await fetch(base+'/api/v1/products/ffffffff-ffff-4fff-8fff-ffffffffffff');expect(missing.status).toBe(404);expect(missing.headers.get('cache-control')).toBe('no-store');
 const denied=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});expect(denied.status).toBe(403);expect(denied.headers.get('cache-control')).toBe('no-store');
 });
});
