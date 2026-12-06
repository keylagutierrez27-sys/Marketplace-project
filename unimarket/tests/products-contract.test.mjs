import { describe, test, expect } from '@jest/globals';
import {
  productContractCases, productFields, textLimits, productTrace,
  catalogRows, createProductRepositoryDouble, protectedProductFields,
} from './fixtures/products.mjs';
import { assertProductObservation, assertNoProductWrite } from './helpers/product-assertions.mjs';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { createProductRouter } from '../apps/api/dist/modules/catalog/presentation/product-routes.js';
import { withHttpHarness } from './helpers/http-harness.mjs';
import { publicRow } from './helpers/public-product-fixture.mjs';
import { createPublicProductCases } from '../apps/api/dist/modules/catalog/application/public-products.js';

// T009 preparation checks retained; T020 below invokes actual router/cases.
// No private configuration or real provider connection.
const invalid = productContractCases.filter(item => item.kind === 'invalid');
const creates = productContractCases.filter(item => item.kind === 'create');

function expectedObservation(item) {
  if (item.kind === 'invalid') return {
    status: 422, cacheControl: 'no-store', before: structuredClone(catalogRows), after: structuredClone(catalogRows), insertCalls: [],
    body: { error: { code: 'validation_failed', message: 'Revisa los campos indicados.', fields: [item.reason === 'unknown' ? 'body' : item.field] } },
  };
  if (item.kind === 'create') {
    const body = { ...catalogRows[0], ...item.expectedInput, owner_id: item.actorId, id: '10000000-0000-4000-8000-000000000100' };
    return {
      status: 201, cacheControl: 'no-store', body,
      before: structuredClone(catalogRows), after: [...structuredClone(catalogRows), structuredClone(body)],
      insertCalls: [structuredClone(item.expectedInput)],
    };
  }
  if (item.status >= 400) return {
    status: item.status, cacheControl: 'no-store', body: { error: item.status === 400
      ? { code: 'bad_request', message: 'Solicitud mal formada.' } : { code: 'not_found', message: 'Recurso no encontrado.' } },
  };
  return {
    status: 200, cacheControl: 'public, max-age=0, must-revalidate', body: item.kind === 'detail' ? publicRow(item.expectedRows[0]) : { items: item.expectedRows.map(publicRow), next_offset: null },
    repeatIds: item.expectedRows.map(row => row.id),
  };
}

test('T009: matriz única, inmutable y trazada a contratos T020', () => {
  expect(new Set(productContractCases.map(item => item.id)).size).toBe(productContractCases.length);
  expect([...new Set(productContractCases.flatMap(item => item.acceptance))].sort()).toEqual(Object.keys(productTrace).sort());
  for (const item of productContractCases) {
    expect(Object.isFrozen(item)).toBe(true);
    expect(item.verification).toBe('local-contract:T020');
    expect(item.trace).toEqual([...new Set(item.acceptance.flatMap(acc => productTrace[acc]))]);
    expect(item.bearer.startsWith('synthetic-') && !item.bearer.includes('.')).toBe(true);
  }
});

test('T009: cada obligatorio, límite y campo protegido tiene rechazo preparado', () => {
  for (const field of productFields) {
    for (const reason of ['missing', 'empty', 'blank', 'type']) {
      expect(invalid.some(item => item.field === field && item.reason === reason)).toBe(true);
    }
  }
  for (const [field, limit] of Object.entries(textLimits)) {
    const max = creates.find(item => item.id === `boundary-${field}`);
    expect([...max.input[field]]).toHaveLength(limit);
    expect(max.input[field].length).toBe(limit * 2); // Non-BMP, not UTF-16 length.
    const over = invalid.find(item => item.id === `overflow-unicode-${field}`);
    expect([...over.input[field]]).toHaveLength(limit + 1);
  }
  for (const field of Object.keys(protectedProductFields)) {
    expect(invalid.some(item => item.field === field && item.reason === 'protected')).toBe(true);
  }
  expect(invalid.some(item => item.reason === 'unknown')).toBe(true);
  expect(creates.some(item => item.id === 'price-trailing-zero' && item.input.price_amount === '1.230' && item.expectedInput.price_amount === '1.23')).toBe(true);
  expect(invalid.some(item => item.input.price_amount === '1.231')).toBe(true);
  expect(invalid.some(item => item.input.price_amount === '-0.001')).toBe(true);
});

test('T009: repositorio doble aislado registra intentos y snapshots por valor', async () => {
  const a = createProductRepositoryDouble(); const b = createProductRepositoryDouble();
  const before = a.snapshot(); const clone = a.snapshot(); clone[0].title = 'Cambio sintético';
  expect(a.snapshot()).toEqual(before);
  await a.insert({ title: 'Entrada deliberadamente sin validar' });
  expect(a.inserts).toHaveLength(1);
  expect(a.snapshot()).toHaveLength(before.length + 1);
  expect(b.inserts).toHaveLength(0);
  expect(b.snapshot()).toEqual(before);
  const fixed = createProductRepositoryDouble([], { insertResult: catalogRows[0] });
  expect(await fixed.insert({ synthetic: 'raw-input' })).toEqual(catalogRows[0]);
  expect(fixed.inserts).toEqual([{ synthetic: 'raw-input' }]);
});

test.each(invalid.map(item => [item.id, item]))('T009: %s exige mensaje/campo, cero INSERT y estado idéntico', (_id, item) => {
  const expected = expectedObservation(item);
  expect(() => assertProductObservation(item, expected)).not.toThrow();
  for (const mutation of [
    { ...expected, insertCalls: [item.input] },
    { ...expected, after: [...expected.after, { ...catalogRows[0], id: 'synthetic-extra' }] },
    { ...expected, after: expected.after.map((row, index) => index ? row : { ...row, title: 'Mutado' }) },
    { ...expected, body: { error: { ...expected.body.error, fields: [] } } },
    { ...expected, body: { error: { ...expected.body.error, message: '' } } },
  ]) expect(() => assertProductObservation(item, mutation)).toThrow();
});

test.each(creates.map(item => [item.id, item]))('T009: %s conserva datos, propietario y precio exacto esperado', (_id, item) => {
  const observation = expectedObservation(item);
  expect(() => assertProductObservation(item, observation)).not.toThrow();
  expect(() => assertProductObservation(item, { ...observation, body: { ...observation.body, owner_id: catalogRows[1].owner_id } })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, body: { ...observation.body, price_amount: '1.231' } })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, body: { ...observation.body, image_paths: [] } })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, insertCalls: [] })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, insertCalls: [...observation.insertCalls, ...observation.insertCalls] })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, after: observation.before })).toThrow();
  expect(() => assertProductObservation(item, { ...observation, insertCalls: [{ ...item.expectedInput, owner_id: item.actorId }] })).toThrow();
});

test.each(productContractCases.filter(item => ['list', 'detail'].includes(item.kind)).map(item => [item.id, item]))(
  'T009: %s tiene aserción de lectura/visibilidad/error seguro', (_id, item) => {
    expect(() => assertProductObservation(item, expectedObservation(item))).not.toThrow();
  },
);

test('T009: aserciones detectan orden inestable, ocultos, DTO privado y error revelador', () => {
  const item = productContractCases.find(candidate => candidate.id === 'list-available');
  const expected = expectedObservation(item);
  expect(() => assertProductObservation(item, { ...expected, repeatIds: [...expected.repeatIds].reverse() })).toThrow();
  expect(() => assertProductObservation(item, { ...expected, body: { items: [...expected.body.items].reverse() } })).toThrow();
  for (const addition of [{ is_available: false }, { email: 'synthetic@example.invalid' }, { token: 'synthetic-private-detail' }]) {
    expect(() => assertProductObservation(item, { ...expected, body: { items: expected.body.items.map(row => ({ ...row, ...addition })) } })).toThrow();
  }
  const hidden = productContractCases.find(candidate => candidate.id === 'detail-hidden');
  const observed = expectedObservation(hidden);
  let error;
  try { assertProductObservation(hidden, { ...observed, body: { error: { ...observed.body.error, message: 'synthetic-private-detail' } } }); } catch (failure) { error = failure; }
  expect(error).toBeDefined();
  expect(String(error)).not.toContain('synthetic-private-detail');
  expect(() => assertNoProductWrite(catalogRows, [...catalogRows].reverse(), [])).toThrow();
});

test.each(productContractCases.map(item => [item.id, item]))('T009: %s exige no-store y estado correcto', (_id, item) => {
  const expected = expectedObservation(item);
  expect(() => assertProductObservation(item, { ...expected, status: 418 })).toThrow();
  expect(() => assertProductObservation(item, { ...expected, cacheControl: 'public' })).toThrow();
});

describe('T020: contratos con router y casos de uso de productos reales', () => {
  test.each(productContractCases.map(item => [item.id, item]))('%s: API de producto real con puertos dobles', async (_id, item) => {
    const stored = createProductRepositoryDouble(catalogRows);
    const before = stored.snapshot();
    const access = { requireEnabled: async () => ({ user_id: item.actorId, enabled: true }) };
    const repository = {
      async insert(input) {
        const row = { ...input, id: '10000000-0000-4000-8000-000000000100', owner_id: item.actorId, is_available: true, created_at: '2026-11-26T13:00:00.000Z' };
        await stored.insert(row);
        // Journal records DB input, separately from fixed server defaults.
        stored.inserts[stored.inserts.length - 1] = structuredClone(input);
        return row;
      },
      async list() {
        // The source models RLS exclusion of disabled sellers; own hidden rows
        // can still be returned by RLS and must be filtered by the real case.
        return [...(item.expectedRows ?? []), ...(item.excludedRows ?? []).filter(row => !row.is_available)];
      },
      async detail() { return item.expectedRows?.[0] ?? null; },
    };
    const cases = createProductCases(access, repository);
    const guard = (_request, response, next) => { response.locals.jwt = item.bearer; next(); };
    const publicCases = createPublicProductCases({ async list() { return item.expectedRows ?? []; }, async detail() { return item.expectedRows?.[0] ?? null; } });
    await withHttpHarness(createProductRouter, { cases, publicCases, guard }, async base => {
      const path = item.kind === 'detail' ? `/products/${item.productId}` : '/products';
      const create = item.kind === 'create' || item.kind === 'invalid';
      const response = await fetch(`${base}/api/v1${path}`, {
        method: create ? 'POST' : 'GET', headers: { 'content-type': 'application/json' },
        ...(create ? { body: JSON.stringify(item.input) } : {}),
      });
      let repeatIds;
      if (item.kind === 'list' && response.status === 200) {
        const repeat = await fetch(`${base}/api/v1${path}`);
        repeatIds = (await repeat.json()).items.map(row => row.id);
      }
      assertProductObservation(item, {
        status: response.status, cacheControl: response.headers.get('cache-control'), body: await response.json(),
        before, after: stored.snapshot(), insertCalls: stored.inserts, repeatIds,
      });
    });
  });
});
