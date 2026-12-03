import assert from 'node:assert/strict';
import { test } from '@jest/globals';
import { productContractCases, ownerId, otherOwnerId, validProductInput, productFields } from '../fixtures/products.mjs';

// Test-only projection of the domain contract; no production validator or SDK.
export const productRuleTrace = Object.freeze({
  'ACC-04': ['RF-07/HU-04/CA-07'],
  'ACC-05': ['RF-07/HU-04/CA-07'],
  'ACC-06': ['RF-07/HU-04/CA-07', 'RF-06/HU-03/CA-06'],
});
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function ruleCase(id, input, owner, expectedInput, field) {
  const acceptance = field ? ['ACC-05'] : ['ACC-04', 'ACC-06'];
  return {
    id, input, verifiedOwnerId: owner, expectedInput, field, acceptance,
    trace: [...new Set(acceptance.flatMap(acc => productRuleTrace[acc]))],
    verification: 'local-real-domain-and-case-use',
  };
}
export const productRuleCases = freeze([
  ...productContractCases.filter(item => item.kind === 'create').map(item =>
    ruleCase(item.id, item.input, ownerId, item.expectedInput)),
  ...productContractCases.filter(item => item.kind === 'invalid' && !['protected', 'unknown'].includes(item.reason)).map(item =>
    ruleCase(item.id, item.input, ownerId, undefined, item.field)),
  ruleCase('owner-context-a', validProductInput, ownerId, validProductInput),
  ruleCase('owner-context-b', validProductInput, otherOwnerId, validProductInput),
]);

const check = (condition, message) => assert.equal(Boolean(condition), true, message);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const keys = (value, names) => record(value) && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
function cents(value) {
  check(typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value), 'Proyección de precio debe ser decimal en cadena.');
  const [integer, fraction = ''] = value.split('.');
  check(!/[1-9]/.test(fraction.slice(2)), 'Proyección no debe perder fracciones de centavo.');
  return BigInt(integer) * 100n + BigInt((fraction + '00').slice(0, 2));
}

// The future binding may project a domain value/error to this test vocabulary.
// It must invoke REAL rules, never trim, validate, choose ownership or synthesize
// expected answers itself. Unknown errors/import failures must propagate.
export function assertProductRuleResult(item, result) {
  if (item.field) {
    check(keys(result, ['accepted', 'fields']) && result.accepted === false, 'La regla real debe rechazar la entrada inválida.');
    check(Array.isArray(result.fields) && result.fields.includes(item.field) && result.fields.every(field => productFields.includes(field)),
      'Rechazo de regla debe identificar campos del modelo sin valores.');
    return;
  }
  check(keys(result, ['accepted', 'value']) && result.accepted === true, 'La regla real debe aceptar la entrada válida.');
  check(keys(result.value, [...productFields, 'owner_id']), 'Proyección de dominio contiene campos inesperados.');
  check(result.value.owner_id === item.verifiedOwnerId, 'Propietario debe proceder del contexto verificado.');
  for (const field of productFields.filter(field => field !== 'price_amount')) {
    check(result.value[field] === item.expectedInput[field], 'La regla debe conservar el texto normalizado esperado.');
  }
  check(cents(result.value.price_amount) === cents(item.expectedInput.price_amount), 'La regla no debe redondear el precio.');
}

// Final T011 verification registers these against real domain/application code.
// No catch turns import/runtime failures into a supposed validation rejection.
export function registerProductRuleChecks(exerciseRealDomain) {
  if (typeof exerciseRealDomain !== 'function') throw new Error('Falta el enlace a reglas reales del dominio.');
  test.each(productRuleCases.map(item => [item.id, item]))('Regla real de producto: %s', async (_id, item) => {
    const result = await exerciseRealDomain(structuredClone(item.input), { verifiedOwnerId: item.verifiedOwnerId });
    assertProductRuleResult(item, result);
  });
}
