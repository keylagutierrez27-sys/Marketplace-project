import { describe, test, expect } from '@jest/globals';
import { purchaseRuleCases, purchaseRuleTrace, assertPurchaseRuleExecution, registerPurchaseRuleChecks } from './helpers/purchase-request-rule-contract.mjs';
import { requestActors, createRequestPortDouble } from './fixtures/requests.mjs';
import { createRealRequestFixture } from './helpers/request-real-fixture.mjs';
import { createSendRequest } from '../apps/api/dist/modules/agreements/application/send-request.js';
import { pendingRequest } from './fixtures/requests.mjs';

// Preparatory assertions retained; actual M04 cases are exercised below. No remote transport.
function expectedExecution(item) {
  return {
    outcome: item.outcome,
    calls: item.calls.map(operation => ({
      operation, actorId: item.actorId, jwt: item.bearer,
      ...(operation === 'findOwnAttempt' ? { buyerId: item.actorId, key: item.input.idempotency_key } : {}),
      ...(operation === 'readProduct' ? { productId: item.input.product_id } : {}),
      ...(['readRequest', 'update'].includes(operation) ? { requestId: item.requestId } : {}),
      ...(['insert', 'update'].includes(operation) ? { input: structuredClone(item.input) } : {}),
      ...(operation === 'update' ? { previousStatus: 'pending', sellerId: item.actorId } : {}),
      ...(operation === 'listRequests' ? { direction: item.direction } : {}),
    })),
    before: structuredClone(item.beforeRows), after: structuredClone(item.afterRows), outcomeUnknown: item.write === 'uncertain',
    ...(['created', 'existing', 'resolved', 'read'].includes(item.outcome) ? { request: structuredClone(item.expectedRequest) } : {}),
    ...(item.outcome === 'listed' ? { items: structuredClone(item.expectedItems) } : {}),
  };
}

test('T012 preparación: inventario único, inmutable y trazado a los once ACC de la tarea', () => {
  expect(purchaseRuleCases).toHaveLength(31);
  expect(new Set(purchaseRuleCases.map(item => item.id)).size).toBe(31);
  expect([...new Set(purchaseRuleCases.flatMap(item => item.acceptance))].sort()).toEqual(Object.keys(purchaseRuleTrace).sort());
  for (const item of purchaseRuleCases) {
    expect(Object.isFrozen(item)).toBe(true);
    expect(item.verification).toBe('local-real-use-cases:T021-T024');
    expect(item.trace).toEqual([...new Set(item.acceptance.flatMap(acc => purchaseRuleTrace[acc]))]);
  }
});

test('T012 preparación: reintento y nueva clave son casos distintos sin unicidad comprador/producto', () => {
  const hidden = purchaseRuleCases.find(item => item.id === 'send-retry-hidden');
  expect(hidden.calls).toEqual(['authorize', 'findOwnAttempt']);
  expect(hidden.write).toBe('none');
  const other = purchaseRuleCases.find(item => item.id === 'send-distinct-attempt-same-product');
  expect(other.input.product_id).toBe(other.beforeRows[0].product_id);
  expect(other.input.idempotency_key).not.toBe(other.beforeRows[0].idempotency_key);
  expect(other.afterRows).toHaveLength(2);
  expect(other.outcome).toBe('created');
  const failed = purchaseRuleCases.find(item => item.id === 'send-read-failed');
  expect(failed.calls).toEqual(['authorize', 'findOwnAttempt']);
  expect(failed.write).toBe('none');
});

test('T012 preparación: puertos falsos aislados registran argumentos, no ejecutan reglas', async () => {
  const a = createRequestPortDouble({ findOwnAttempt: null });
  const b = createRequestPortDouble();
  expect(await a.invoke('findOwnAttempt', { buyerId: requestActors.buyer })).toBeNull();
  expect(a.calls).toHaveLength(1);
  expect(b.calls).toEqual([]);
});

test.each(purchaseRuleCases.map(item => [item.id, item]))('T012 preparación: aserciones de %s detectan resultado u orden incorrecto', (_id, item) => {
  const expected = expectedExecution(item);
  expect(() => assertPurchaseRuleExecution(item, expected)).not.toThrow();
  expect(() => assertPurchaseRuleExecution(item, { ...expected, outcome: 'synthetic-incorrect' })).toThrow();
  expect(() => assertPurchaseRuleExecution(item, { ...expected, agreement: 'synthetic-extra' })).toThrow();
  expect(() => assertPurchaseRuleExecution(item, { ...expected, calls: [...expected.calls, { operation: 'insert' }] })).toThrow();
  const wrongActor = item.actorId === requestActors.third ? requestActors.buyer : requestActors.third;
  if (expected.calls.some(call => call.operation !== 'authorize')) {
    expect(() => assertPurchaseRuleExecution(item, { ...expected, calls: expected.calls.map(call => ({ ...call, actorId: wrongActor })) })).toThrow();
  }
  if (item.write === 'uncertain') expect(() => assertPurchaseRuleExecution(item, { ...expected, outcomeUnknown: false })).toThrow();
  else expect(() => assertPurchaseRuleExecution(item, { ...expected, after: [{ synthetic: 'changed-state' }] })).toThrow();
});

test('T012 preparación: casos preservan identidad/habilitación antes de consultar catálogo', () => {
  for (const item of purchaseRuleCases) expect(item.calls[0]).toBe('authorize');
  const conflict = purchaseRuleCases.find(item => item.id === 'send-key-conflict');
  expect(conflict.calls).not.toContain('readProduct');
  const retry = purchaseRuleCases.find(item => item.id === 'send-retry-hidden');
  const execution = expectedExecution(retry);
  expect(() => assertPurchaseRuleExecution(retry, { ...execution, calls: [{ operation: 'readProduct' }, ...execution.calls] })).toThrow();
});

test('T012 preparación: aserciones no convierten excepción inesperada en rechazo ni reproducen su contenido', () => {
  const item = purchaseRuleCases.find(candidate => candidate.outcome === 'forbidden');
  let failure;
  try { assertPurchaseRuleExecution(item, new Error('synthetic-private-detail')); } catch (error) { failure = error; }
  expect(failure).toBeDefined();
  expect(String(failure)).not.toContain('synthetic-private-detail');
});

describe('T012: reglas/casos de uso reales T021–T024 con puertos falsos', () => {
  registerPurchaseRuleChecks(async item => createRealRequestFixture(item).execute());
});

test('T022: UUID en mayúsculas conserva identidad del intento y evita duplicados', async () => {
  const productId = 'aaaaaaaa-0000-4000-8000-000000000010';
  const key = 'bbbbbbbb-0000-4000-8000-000000000020';
  const rows = [];
  const send = createSendRequest({ requireEnabled: async () => ({ user_id: pendingRequest.buyer_id, enabled: true }) },
    { readAvailable: async id => ({ id, owner_id: pendingRequest.seller_id, is_available: true }) }, {
      async findOwnAttempt(_buyer, idempotencyKey) { return rows.find(row => row.idempotency_key === idempotencyKey) ?? null; },
      async insert(input) { const row = { ...pendingRequest, ...input }; rows.push(row); return row; },
    });
  expect((await send({ product_id: productId.toUpperCase(), idempotency_key: key.toUpperCase() }, 'synthetic-b')).created).toBe(true);
  expect((await send({ product_id: productId, idempotency_key: key }, 'synthetic-b')).created).toBe(false);
  expect(rows).toHaveLength(1);
});
