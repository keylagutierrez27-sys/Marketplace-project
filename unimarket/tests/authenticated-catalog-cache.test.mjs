import { test, expect, jest } from '@jest/globals';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { createCatalogCache } from '../apps/api/dist/modules/catalog/infrastructure/catalog-cache.js';
import { createPublicProductCases } from '../apps/api/dist/modules/catalog/application/public-products.js';
import { catalogRows, validProductInput } from './fixtures/products.mjs';
const makeCache = now => createCatalogCache({ namespace: 'synthetic:development:product-v1', ...(now ? { now } : {}) });
function setup(cache = makeCache()) {
  let rows = structuredClone(catalogRows); let enabled = true; let sourceFails = false;
  const access = { requireEnabled: jest.fn(async jwt => {
    if (!jwt || jwt === 'invalid' || !enabled) throw Object.assign(new Error('Denied'), { safe: true, code: !jwt || jwt === 'invalid' ? 'unauthorized' : 'forbidden' });
    return { user_id: catalogRows[0].owner_id, enabled: true };
  }) };
  const repository = {
    list: jest.fn(async jwt => { if (sourceFails) throw new Error('synthetic-source-unavailable'); return structuredClone(rows); }),
    detail: jest.fn(async id => { if (sourceFails) throw new Error('synthetic-source-unavailable'); return structuredClone(rows.find(row => row.id === id) ?? null); }),
    insert: jest.fn(async input => { const row = { ...catalogRows[0], ...input, id: '10000000-0000-4000-8000-000000000100' }; rows.push(row); return row; }),
  };
  return { cache, access, repository, cases: createProductCases(access, repository, cache),
    disable() { enabled = false; }, failSource() { sourceFails = true; }, replace(value) { rows = structuredClone(value); } };
}
test('T053/054 local: A/B comparten catálogo tras verificación y fuente propia en cada hit', async () => {
  const fixture = setup();
  const a = await fixture.cases.list('synthetic-a');
  const b = await fixture.cases.list('synthetic-b');
  expect(a).toEqual(b);
  expect(fixture.access.requireEnabled).toHaveBeenCalledTimes(2);
  expect(fixture.repository.list.mock.calls).toEqual([['synthetic-a'], ['synthetic-b']]);
  expect(fixture.cache.inspect().candidateHits).toBe(1);
});
test('T053: ListingReader de compra evita por completo la caché de catálogo', async () => {
  const fixture = setup();
  await fixture.cases.detail(catalogRows[0].id, 'synthetic-a');
  const lookup = jest.spyOn(fixture.cache, 'get');
  await expect(fixture.cases.list('')).rejects.toMatchObject({ code: 'unauthorized' });
  await fixture.cases.readAvailable(catalogRows[0].id, 'synthetic-b');
  expect(lookup).not.toHaveBeenCalled();
  expect(fixture.repository.detail).toHaveBeenCalledTimes(2);
});
test('T053/054 local: inválido y deshabilitado con caché caliente generan cero lookups nuevos', async () => {
  const fixture = setup(); await fixture.cases.list('synthetic-a');
  const lookup = jest.spyOn(fixture.cache, 'get');
  await expect(fixture.cases.list('invalid')).rejects.toMatchObject({ code: 'unauthorized' });
  fixture.disable(); await expect(fixture.cases.list('synthetic-a')).rejects.toMatchObject({ code: 'forbidden' });
  expect(lookup).not.toHaveBeenCalled();
});
test('T053/054 local: fuente falla sin stale, caché falla con bypass a fuente autorizada', async () => {
  const fixture = setup(); await fixture.cases.list('synthetic-a'); fixture.failSource();
  await expect(fixture.cases.list('synthetic-b')).rejects.toThrow('synthetic-source-unavailable');
  const broken = { generation() { throw new Error('Cache down'); }, get() {}, set() {}, invalidate() {} };
  expect(await setup(broken).cases.list('synthetic-a')).toHaveLength(3);
});
test('T053/054 local: crear invalida, ocultación/edición/deshabilitación externa se revalida', async () => {
  const fixture = setup(); await fixture.cases.list('synthetic-a'); const before = fixture.cache.generation();
  await fixture.cases.create(validProductInput, 'synthetic-a');
  expect(fixture.cache.generation()).toBe(before + 1);
  expect(fixture.cache.inspect().entries).toBe(0);
  await fixture.cases.list('synthetic-a');
  fixture.replace([{ ...catalogRows[0], title: 'Modificado' }]);
  expect((await fixture.cases.list('synthetic-b'))[0].title).toBe('Modificado');
  fixture.replace([{ ...catalogRows[0], is_available: false }]);
  expect(await fixture.cases.list('synthetic-b')).toEqual([]);
  await expect(fixture.cases.detail(catalogRows[0].id, 'synthetic-b')).rejects.toMatchObject({ code: 'not_found' });
  fixture.cases.invalidateCatalog(); expect(fixture.cache.inspect().entries).toBe(0);
});
test('T053/054 local: TTL 15 s fijo, copia aislada y reinicio sin persistencia', () => {
  let now = 0; const cache = makeCache(() => now); cache.set('list', catalogRows, 0);
  const copy = cache.get('list'); copy[0].title = 'Cambio de cliente';
  expect(cache.get('list')[0].title).toBe(catalogRows[0].title);
  now = 14999; expect(cache.get('list')).toBeDefined();
  now = 15000; expect(cache.get('list')).toBeUndefined();
  expect(makeCache().inspect().entries).toBe(0);
});
test('T053/054 local: proyección estricta y claves excluyen sesiones/solicitudes/enlaces', () => {
  const cache = makeCache();
  for (const key of ['session', 'requests', 'Bearer synthetic', 'payment', 'private-url']) cache.set(key, catalogRows, 0);
  for (const extra of [{ token: 'synthetic' }, { image_paths: ['synthetic-private'] }, { receipt: 'synthetic' }, { is_available: false }]) {
    cache.set('list', [{ ...catalogRows[0], ...extra }], 0);
  }
  expect(cache.inspect().entries).toBe(0);
});
test('T053/054 local: capacidad máxima 100 entradas y 10 MiB serializados', () => {
  const cache = makeCache();
  for (let i = 1; i <= 101; i++) cache.set(`detail:10000000-0000-4000-8000-${String(i).padStart(12, '0')}`, catalogRows[0], 0);
  expect(cache.inspect().entries).toBe(100);
  expect(cache.inspect().bytes).toBeLessThanOrEqual(10 * 1024 * 1024);
  cache.invalidate();
  cache.set('list', Array.from({ length: 50000 }, () => catalogRows[0]), cache.generation());
  expect(cache.inspect().entries).toBe(0);
});
test('T053/054 local: fill invalidado no repuebla generación vieja; se relee fuente', async () => {
  const fixture = setup();
  fixture.repository.list.mockImplementationOnce(async () => {
    fixture.cache.invalidate(); return [{ ...catalogRows[0], title: 'Viejo' }];
  });
  expect((await fixture.cases.list('synthetic-a'))[0].title).toBe(catalogRows[0].title);
  expect(fixture.repository.list).toHaveBeenCalledTimes(2);
});

test('T054 local: habilitación, lookup y revalidación ocurren en ese orden para cada solicitante', async () => {
  const local = setup(); await local.cases.list('synthetic-a');
  const order = [];
  const get = local.cache.get.bind(local.cache);
  local.access.requireEnabled.mockImplementation(async jwt => {
    order.push(['authorize', jwt]); return { user_id: catalogRows[0].owner_id, enabled: true };
  });
  jest.spyOn(local.cache, 'get').mockImplementation(key => { order.push(['lookup', key]); return get(key); });
  local.repository.list.mockImplementation(async jwt => { order.push(['source', jwt]); return structuredClone(catalogRows); });
  await local.cases.list('synthetic-b');
  expect(order).toEqual([['authorize', 'synthetic-b'], ['lookup', 'list'], ['source', 'synthetic-b']]);
});

test('T054 local: fallo de identidad/habilitación no consulta caché caliente ni fuente', async () => {
  const local = setup(); await local.cases.list('synthetic-a');
  const lookup = jest.spyOn(local.cache, 'get'); local.repository.list.mockClear();
  local.access.requireEnabled.mockRejectedValueOnce(Object.assign(new Error('Provider down'), { safe: true, code: 'provider_unavailable' }));
  await expect(local.cases.list('synthetic-b')).rejects.toMatchObject({ code: 'provider_unavailable' });
  expect(lookup).not.toHaveBeenCalled(); expect(local.repository.list).not.toHaveBeenCalled();
});

test('T054 local: la fuente propia de B vacía no reutiliza filas que A calentó', async () => {
  const local = setup(); await local.cases.list('synthetic-a');
  await local.cases.detail(catalogRows[0].id, 'synthetic-a');
  local.repository.list.mockResolvedValueOnce([]);
  local.repository.detail.mockResolvedValueOnce(null);
  await expect(local.cases.list('synthetic-b')).resolves.toEqual([]);
  await expect(local.cases.detail(catalogRows[0].id, 'synthetic-b')).rejects.toMatchObject({ code: 'not_found' });
  expect(local.repository.list).toHaveBeenLastCalledWith('synthetic-b');
  expect(local.repository.detail).toHaveBeenLastCalledWith(catalogRows[0].id, 'synthetic-b');
});

test.each([
  ['title', 'Texto actualizado'], ['description', 'Descripción actualizada'],
  ['category', 'Categoría actualizada'], ['price_amount', '2.34'],
  ['condition_description', 'Estado actualizado'], ['created_at', '2026-11-27T01:00:00.000Z'],
])('T054 local: revalidar %s impide devolver un DTO viejo con el mismo id', async (field, value) => {
  const local = setup(); await local.cases.detail(catalogRows[0].id, 'synthetic-a');
  local.replace([{ ...catalogRows[0], [field]: value }]);
  const current = await local.cases.detail(catalogRows[0].id, 'synthetic-b');
  expect(current[field]).toBe(value);
  expect(local.cache.get(`detail:${catalogRows[0].id}`)[field]).toBe(value);
});

test('T054 local: invalidaciones en ambas lecturas terminan en error seguro sin fill', async () => {
  const local = setup();
  local.repository.list.mockImplementation(async () => {
    local.cache.invalidate(); return structuredClone(catalogRows);
  });
  await expect(local.cases.list('synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
  expect(local.repository.list).toHaveBeenCalledTimes(2);
  expect(local.cache.inspect().entries).toBe(0);
});

test('T054 local: un fill pendiente invalidado descarta su resultado y relee fuente actual', async () => {
  const local = setup();
  let finish; let began;
  const pending = new Promise(resolve => { finish = resolve; });
  const started = new Promise(resolve => { began = resolve; });
  local.repository.list.mockImplementationOnce(() => { began(); return pending; });
  const reading = local.cases.list('synthetic-a'); await started;
  local.replace([{ ...catalogRows[0], title: 'Relectura vigente' }]);
  local.cache.invalidate();
  finish(structuredClone(catalogRows));
  const result = await reading;
  expect(result.map(row => row.title)).toEqual(['Relectura vigente']);
  expect(local.cache.get('list')).toEqual(result);
  expect(local.repository.list).toHaveBeenCalledTimes(2);
});

test('T054 local: fallo de escritura en caché devuelve fuente vigente y nunca el candidato viejo', async () => {
  const local = setup(); await local.cases.list('synthetic-a');
  local.replace([{ ...catalogRows[0], title: 'Fuente vigente sin caché' }]);
  jest.spyOn(local.cache, 'set').mockImplementation(() => { throw new Error('Cache write failed'); });
  expect((await local.cases.list('synthetic-b'))[0].title).toBe('Fuente vigente sin caché');
  expect((await local.cases.list('synthetic-a'))[0].title).toBe('Fuente vigente sin caché');
});

test('T054 local: el hit revalidado no extiende TTL al recorrer los casos reales', async () => {
  let now = 0; const local = setup(makeCache(() => now));
  const lookup = jest.spyOn(local.cache, 'get');
  await local.cases.list('synthetic-a');
  now = 14999; await local.cases.list('synthetic-b');
  now = 15000; await local.cases.list('synthetic-a');
  expect(lookup.mock.results[0].value).toBeUndefined();
  expect(lookup.mock.results[1].value).toEqual(catalogRows);
  expect(lookup.mock.results[2].value).toBeUndefined();
  expect(local.repository.list).toHaveBeenCalledTimes(3);
});

test('T054 local: casos públicos omiten caché autenticada caliente y devuelven solo siete campos', async () => {
  const local = setup(); await local.cases.list('synthetic-a');
  const spies = ['generation', 'get', 'set', 'invalidate'].map(method => jest.spyOn(local.cache, method));
  const publicRepository = {
    list: jest.fn(async () => structuredClone(catalogRows.slice(0, 2))),
    detail: jest.fn(async () => structuredClone(catalogRows[0])),
  };
  const cases = createPublicProductCases(publicRepository);
  const page = await cases.list({ limit: '1' }); const detail = await cases.detail(catalogRows[0].id);
  const keys = ['id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'created_at'].sort();
  expect(Object.keys(page.items[0]).sort()).toEqual(keys); expect(Object.keys(detail).sort()).toEqual(keys);
  for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  expect(publicRepository.list).toHaveBeenCalledWith(2, 0);
  expect(publicRepository.detail).toHaveBeenCalledWith(catalogRows[0].id);
});
