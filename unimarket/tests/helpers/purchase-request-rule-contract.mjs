import assert from 'node:assert/strict';
import { test } from '@jest/globals';
import { requestContractCases, requestTrace, pendingRequest } from '../fixtures/requests.mjs';
import { assertRequestEffects, assertRequestDto } from './request-assertions.mjs';

const selectedIds = [
  'send-new', 'send-retry', 'send-retry-hidden', 'send-retry-resolved',
  'send-key-conflict', 'send-own-product', 'send-new-hidden', 'send-unavailable-at-insert',
  'send-read-failed', 'send-recovered', 'send-uncertain', 'send-disabled',
  'decide-accepted', 'decide-rejected', 'repeat-accepted', 'repeat-rejected',
  'decision-conflict', 'decision-race-compatible', 'decision-race-conflict',
  'decision-buyer', 'decision-third', 'decision-missing',
  'read-buyer', 'read-seller', 'read-history-hidden', 'read-third',
  'list-sent', 'list-received', 'list-empty',
];
export const purchaseRuleTrace = Object.freeze({
  'ACC-08': ['RF-10/HU-06/CA-10', 'RF-22/HU-13/CA-22', 'RF-06/HU-03/CA-06'],
  ...Object.fromEntries(Object.entries(requestTrace).filter(([acc]) => acc !== 'ACC-20')),
});
const outcomes = { 201: 'created', 403: 'forbidden', 404: 'not_found', 409: 'conflict', 503: 'unavailable' };
function projectCase(source) {
  const acceptance = source.acceptance.filter(acc => acc !== 'ACC-20');
  if (['send-new-hidden', 'send-unavailable-at-insert', 'send-seller-disabled'].includes(source.id)) acceptance.push('ACC-08');
  return {
    ...structuredClone(source), acceptance: [...new Set(acceptance)],
    outcome: outcomes[source.status] ?? (source.action === 'send' ? 'existing'
      : source.action === 'decision' ? 'resolved' : source.action === 'list' ? 'listed' : 'read'),
    trace: [...new Set(acceptance.flatMap(acc => purchaseRuleTrace[acc]))],
    verification: 'local-real-use-cases:T021-T024',
  };
}
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
const sources = selectedIds.map(id => {
  const item = requestContractCases.find(candidate => candidate.id === id);
  if (!item) throw new Error('Falta fixture de contrato para preparación de reglas.');
  return item;
});
const newAttempt = {
  ...pendingRequest, id: '20000000-0000-4000-8000-000000000050',
  idempotency_key: '20000000-0000-4000-8000-000000000051',
};
sources.push({
  ...requestContractCases.find(item => item.id === 'send-new'),
  id: 'send-distinct-attempt-same-product', title: 'Otra clave permite otro intento para el mismo comprador/producto',
  input: { product_id: pendingRequest.product_id, idempotency_key: newAttempt.idempotency_key },
  beforeRows: [pendingRequest], afterRows: [pendingRequest, newAttempt], expectedRequest: newAttempt,
  acceptance: ['ACC-09', 'ACC-12', 'ACC-19'],
});
sources.push({
  ...requestContractCases.find(item => item.id === 'send-new-hidden'),
  id: 'send-seller-disabled', title: 'Oferente deshabilitado no permite un intento nuevo',
  productHidden: false, sellerDisabled: true, acceptance: ['ACC-08', 'ACC-11'],
});
export const purchaseRuleCases = freeze(sources.map(projectCase));

const check = (condition, message) => assert.equal(Boolean(condition), true, message);
export function assertPurchaseRuleExecution(item, execution) {
  const fields = ['outcome', 'calls', 'before', 'after', 'outcomeUnknown'];
  if (['created', 'existing', 'resolved', 'read'].includes(item.outcome)) fields.push('request');
  if (item.outcome === 'listed') fields.push('items');
  check(execution !== null && typeof execution === 'object' && Object.keys(execution).length === fields.length &&
    fields.every(field => Object.hasOwn(execution, field)), 'Resultado no debe incluir acuerdos, pagos o datos ajenos al contrato.');
  check(execution.outcome === item.outcome, 'Resultado de caso de uso incorrecto.');
  // Reuse only state/port assertions, never HTTP status/no-store as domain proof.
  assertRequestEffects(item, execution);
  if (['created', 'existing', 'resolved', 'read'].includes(item.outcome)) {
    assertRequestDto(execution.request, item.expectedRequest, item.actorId);
  } else if (item.outcome === 'listed') {
    check(Array.isArray(execution.items) && execution.items.length === item.expectedItems.length,
      'Consulta debe conservar conjunto autorizado.');
    const expected = new Map(item.expectedItems.map(row => [row.id, row]));
    check(new Set(execution.items.map(row => row.id)).size === execution.items.length, 'Consulta no debe duplicar solicitudes.');
    for (const row of execution.items) {
      check(expected.has(row.id), 'Consulta no debe incluir filas ajenas.');
      assertRequestDto(row, expected.get(row.id), item.actorId);
      check(item.direction === 'sent' ? row.buyer_id === item.actorId : row.seller_id === item.actorId,
        'Consulta debe respetar participante y dirección.');
    }
  } else {
    check(!Object.hasOwn(execution, 'request') && !Object.hasOwn(execution, 'items'),
      'Rechazo no debe incluir registros privados.');
  }
}

// Future test binding must call actual M04 rules/use cases with external ports
// doubled, and only project known results/errors. It must not implement rules,
// catch import failures as denials, or synthesize the expected business result.
export function registerPurchaseRuleChecks(exerciseRealUseCase) {
  if (typeof exerciseRealUseCase !== 'function') throw new Error('Falta enlace a reglas/casos de uso reales.');
  test.each(purchaseRuleCases.map(item => [item.id, item]))('Regla real de solicitud: %s', async (_id, item) => {
    assertPurchaseRuleExecution(item, await exerciseRealUseCase(item));
  });
}
