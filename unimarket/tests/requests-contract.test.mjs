import { describe, test, expect } from '@jest/globals';
import { requestContractCases, requestTrace, requestActors, pendingRequest, createRequestPortDouble } from './fixtures/requests.mjs';
import { assertRequestObservation, requestErrorExpectation } from './helpers/request-assertions.mjs';
import { createRealRequestFixture } from './helpers/request-real-fixture.mjs';
import { createRequestRouter } from '../apps/api/dist/modules/agreements/presentation/request-routes.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';
import { withHttpHarness } from './helpers/http-harness.mjs';

// Preparatory checks retained; T026 below exercises actual router/cases via loopback.
function expectedObservation(item) {
  const calls = item.calls.map(operation => ({
    operation, actorId: item.actorId, jwt: item.bearer,
    ...(operation === 'findOwnAttempt' ? { buyerId: item.actorId, key: item.input.idempotency_key } : {}),
    ...(operation === 'readProduct' ? { productId: item.input.product_id } : {}),
    ...(['readRequest', 'update'].includes(operation) ? { requestId: item.requestId } : {}),
    ...(['insert', 'update'].includes(operation) ? { input: structuredClone(item.input) } : {}),
    ...(operation === 'update' ? { previousStatus: 'pending', sellerId: item.actorId } : {}),
    ...(operation === 'listRequests' ? { direction: item.direction } : {}),
  }));
  return {
    status: item.status, cacheControl: 'no-store', calls,
    before: structuredClone(item.beforeRows), after: structuredClone(item.afterRows),
    outcomeUnknown: item.write === 'uncertain',
    body: item.status >= 400 ? requestErrorExpectation(item.status, item.field)
      : item.action === 'list' ? { items: structuredClone(item.expectedItems) } : structuredClone(item.expectedRequest),
    ...(item.action === 'list' && item.status === 200 ? { repeatIds: item.expectedItems.map(row => row.id) } : {}),
  };
}

test('T010: matriz inmutable y trazada a todos los ACC/RF/HU/CA de la tarea', () => {
  expect(new Set(requestContractCases.map(item => item.id)).size).toBe(requestContractCases.length);
  expect([...new Set(requestContractCases.flatMap(item => item.acceptance))].sort()).toEqual(Object.keys(requestTrace).sort());
  for (const item of requestContractCases) {
    expect(Object.isFrozen(item)).toBe(true);
    expect(item.verification).toBe('local-contract:T026');
    expect(item.trace).toEqual([...new Set(item.acceptance.flatMap(acc => requestTrace[acc]))]);
    expect(item.bearer.startsWith('synthetic-') && !item.bearer.includes('.')).toBe(true);
    if (item.authorization === '') expect(item.calls).toEqual([]);
    else expect(item.calls[0]).toBe('authorize');
  }
});

test('T010: cobertura de reintentos, privacidad, cuerpos mínimos y estados finales', () => {
  for (const id of ['send-new', 'send-retry-hidden', 'send-key-conflict', 'send-read-failed', 'send-uncertain',
    'decide-accepted', 'decide-rejected', 'repeat-accepted', 'repeat-rejected', 'decision-conflict',
    'decision-race-compatible', 'decision-race-conflict',
    'decision-buyer', 'decision-third', 'read-third', 'read-history-hidden', 'list-direction-missing', 'list-direction-all']) {
    expect(requestContractCases.some(item => item.id === id)).toBe(true);
  }
  const hidden = requestContractCases.find(item => item.id === 'send-retry-hidden');
  expect(hidden.calls).toEqual(['authorize', 'findOwnAttempt']);
  expect(hidden.write).toBe('none');
  const uncertain = requestContractCases.find(item => item.id === 'send-uncertain');
  expect(uncertain.afterRows).toBeNull();
  expect(uncertain.write).toBe('uncertain');
  for (const field of ['buyer_id', 'seller_id', 'status', 'created_at', 'decided_at', 'unknown_input']) {
    expect(requestContractCases.some(item => item.id === `send-protected-${field}` && item.status === 422)).toBe(true);
  }
});

test('T010: dobles de puertos independientes registran argumentos sin reglas ni persistencia', async () => {
  const a = createRequestPortDouble({ findOwnAttempt: pendingRequest });
  const b = createRequestPortDouble();
  const result = await a.invoke('findOwnAttempt', { buyerId: requestActors.buyer });
  result.status = 'synthetic-mutation';
  expect(pendingRequest.status).toBe('pending');
  expect(a.calls).toEqual([{ operation: 'findOwnAttempt', buyerId: requestActors.buyer }]);
  expect(b.calls).toEqual([]);
  const failing = createRequestPortDouble({ findOwnAttempt: new Error('synthetic-private-detail') });
  await expect(failing.invoke('findOwnAttempt')).rejects.toThrow('synthetic-private-detail');
  expect(failing.calls).toHaveLength(1);
});

test.each(requestContractCases.map(item => [item.id, item]))('T010: %s tiene aserciones de DTO/error, no-store, orden y efectos', (_id, item) => {
  const observation = expectedObservation(item);
  expect(() => assertRequestObservation(item, observation)).not.toThrow();
  expect(() => assertRequestObservation(item, { ...observation, status: 418 })).toThrow();
  expect(() => assertRequestObservation(item, { ...observation, cacheControl: 'public' })).toThrow();
  expect(() => assertRequestObservation(item, { ...observation, calls: [...observation.calls, { operation: 'insert' }] })).toThrow();
  const otherActor = item.actorId === requestActors.third ? requestActors.buyer : requestActors.third;
  const dataCalls = observation.calls.filter(call => call.operation !== 'authorize');
  if (dataCalls.length) {
    expect(() => assertRequestObservation(item, { ...observation, calls: observation.calls.map(call => ({ ...call, actorId: otherActor })) })).toThrow();
  }
  if (observation.calls.length) {
    expect(() => assertRequestObservation(item, { ...observation, calls: observation.calls.map(call => ({ ...call, jwt: 'synthetic-wrong-bearer' })) })).toThrow();
  }
  if (item.write !== 'uncertain') {
    expect(() => assertRequestObservation(item, { ...observation, after: [...observation.after, { ...pendingRequest, id: 'synthetic-duplicate' }] })).toThrow();
  } else expect(() => assertRequestObservation(item, { ...observation, outcomeUnknown: false })).toThrow();
});

test('T010: aserciones detectan disponibilidad antes de reintento, clave ajena y lectura fallida que escribe', () => {
  const retry = requestContractCases.find(item => item.id === 'send-retry-hidden');
  const observation = expectedObservation(retry);
  expect(() => assertRequestObservation(retry, { ...observation, calls: [observation.calls[0], { operation: 'readProduct' }, observation.calls[1]] })).toThrow();
  expect(() => assertRequestObservation(retry, { ...observation, calls: observation.calls.map(call => call.operation === 'findOwnAttempt' ? { ...call, buyerId: requestActors.third } : call) })).toThrow();
  expect(() => assertRequestObservation(retry, { ...observation, calls: observation.calls.map(call => ({ ...call, jwt: 'synthetic-other-bearer' })) })).toThrow();
  const failed = requestContractCases.find(item => item.id === 'send-read-failed');
  const failedObservation = expectedObservation(failed);
  expect(() => assertRequestObservation(failed, { ...failedObservation, calls: [...failedObservation.calls, { operation: 'insert' }] })).toThrow();
});

test('T010: decisiones repetidas no reescriben fechas ni referencias', () => {
  const repeat = requestContractCases.find(item => item.id === 'repeat-accepted');
  const observation = expectedObservation(repeat);
  for (const addition of [
    { decided_at: '2026-11-26T13:00:00.000Z' }, { seller_id: requestActors.third },
    { status: 'rejected' }, { created_at: '2026-11-26T11:00:00.000Z' }, { token: 'synthetic-private-detail' },
  ]) expect(() => assertRequestObservation(repeat, { ...observation, body: { ...observation.body, ...addition } })).toThrow();
  const decision = requestContractCases.find(item => item.id === 'decide-accepted');
  const decided = expectedObservation(decision);
  expect(() => assertRequestObservation(decision, { ...decided, calls: decided.calls.map(call => call.operation === 'update' ? { ...call, previousStatus: 'accepted' } : call) })).toThrow();
  expect(() => assertRequestObservation(decision, { ...decided, calls: decided.calls.map(call => call.operation === 'update' ? { ...call, input: { status: 'accepted', buyer_id: requestActors.third } } : call) })).toThrow();
});

test('T010: 404 ajeno/inexistente uniforme y errores sin detalle privado', () => {
  const third = requestContractCases.find(item => item.id === 'read-third');
  const missing = requestContractCases.find(item => item.id === 'read-missing');
  expect(expectedObservation(third).body).toEqual(expectedObservation(missing).body);
  const observation = expectedObservation(third);
  let error;
  try { assertRequestObservation(third, { ...observation, body: { error: { code: 'not_found', message: 'synthetic-private-detail' } } }); } catch (failure) { error = failure; }
  expect(error).toBeDefined();
  expect(String(error)).not.toContain('synthetic-private-detail');
});

test('T010: listas rechazan duplicación, participante ajeno, orden cambiado y dirección mezclada', () => {
  const sent = requestContractCases.find(item => item.id === 'list-sent');
  const observation = expectedObservation(sent);
  for (const items of [
    [...observation.body.items].reverse(),
    [observation.body.items[0], observation.body.items[0]],
    observation.body.items.map(row => ({ ...row, buyer_id: requestActors.third })),
  ]) expect(() => assertRequestObservation(sent, { ...observation, body: { items } })).toThrow();
  expect(() => assertRequestObservation(sent, { ...observation, repeatIds: [...observation.repeatIds].reverse() })).toThrow();
});

describe('T026: contratos con router y casos de uso M04 reales', () => {
  test.each(requestContractCases.map(item => [item.id, item]))('%s: HTTP real con puertos dobles', async (_id, item) => {
    const fixture = createRealRequestFixture(item);
    const guard = (_request, response, next) => {
      if (item.authorization === '') throw new AccessFailure('unauthorized');
      response.locals.jwt = item.bearer; next();
    };
    await withHttpHarness(createRequestRouter, { ...fixture, guard }, async base => {
      const path = item.action === 'send' ? '/requests' : item.action === 'decision'
        ? `/requests/${item.requestId}/decision` : item.action === 'detail' ? `/requests/${item.requestId}`
          : `/requests${item.direction === undefined ? '' : `?direction=${item.direction}`}`;
      const writing = item.action === 'send' || item.action === 'decision';
      const response = await fetch(`${base}/api/v1${path}`, { method: writing ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json' }, ...(writing ? { body: JSON.stringify(item.input) } : {}),
      });
      const calls = structuredClone(fixture.calls);
      const body = await response.json(); let repeatIds;
      if (item.action === 'list' && response.status === 200) {
        repeatIds = (await (await fetch(`${base}/api/v1${path}`)).json()).items.map(row => row.id);
      }
      assertRequestObservation(item, {
        status: response.status, cacheControl: response.headers.get('cache-control'), body,
        calls, before: item.beforeRows, after: fixture.snapshot(), outcomeUnknown: item.write === 'uncertain', repeatIds,
      });
    });
  });
});
