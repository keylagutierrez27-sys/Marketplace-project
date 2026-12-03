import { describe, test, expect } from '@jest/globals';
import { productRuleCases, productRuleTrace, assertProductRuleResult, registerProductRuleChecks } from './helpers/product-rule-contract.mjs';
import { productFields, textLimits } from './fixtures/products.mjs';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { ProductValidation } from '../apps/api/dist/modules/catalog/domain/product.js';

// Preparation checks retained; actual rules and creation case are exercised below.
function expectedRuleProjection(item) {
  return item.field ? { accepted: false, fields: [item.field] }
    : { accepted: true, value: { ...item.expectedInput, owner_id: item.verifiedOwnerId } };
}

test('T011 preparación: inventario y traza de 61 casos sin proveedor', () => {
  expect(productRuleCases).toHaveLength(61);
  expect(productRuleCases.filter(item => item.field)).toHaveLength(48);
  expect(productRuleCases.filter(item => !item.field)).toHaveLength(13);
  expect(new Set(productRuleCases.map(item => item.id)).size).toBe(61);
  expect([...new Set(productRuleCases.flatMap(item => item.acceptance))].sort()).toEqual(Object.keys(productRuleTrace));
  for (const item of productRuleCases) {
    expect(Object.isFrozen(item)).toBe(true);
    expect(item.verification).toBe('local-real-domain-and-case-use');
    expect(item.trace).toEqual([...new Set(item.acceptance.flatMap(acc => productRuleTrace[acc]))]);
  }
});

test('T011 preparación: cada obligatorio omitido/blanco y límites Unicode conservados', () => {
  for (const field of productFields) {
    expect(productRuleCases.some(item => item.id === `missing-${field}`)).toBe(true);
    expect(productRuleCases.some(item => item.id === `spaces-${field}`)).toBe(true);
  }
  for (const [field, limit] of Object.entries(textLimits)) {
    expect([...productRuleCases.find(item => item.id === `boundary-${field}`).input[field]]).toHaveLength(limit);
    expect([...productRuleCases.find(item => item.id === `overflow-unicode-${field}`).input[field]]).toHaveLength(limit + 1);
  }
  expect(productRuleCases.some(item => item.input.price_amount === '1.231' && item.field === 'price_amount')).toBe(true);
  expect(productRuleCases.some(item => item.input.price_amount === '-0.001' && item.field === 'price_amount')).toBe(true);
  expect(productRuleCases.some(item => item.input.price_amount === '1.230' && !item.field)).toBe(true);
});

test.each(productRuleCases.map(item => [item.id, item]))('T011 preparación: aserción preparada para %s detecta resultado contrario', (_id, item) => {
  const expected = expectedRuleProjection(item);
  expect(() => assertProductRuleResult(item, expected)).not.toThrow();
  expect(() => assertProductRuleResult(item, { ...expected, accepted: !expected.accepted })).toThrow();
  if (item.field) expect(() => assertProductRuleResult(item, { accepted: false, fields: [] })).toThrow();
  else expect(() => assertProductRuleResult(item, { ...expected, value: { ...expected.value, owner_id: 'synthetic-forged-owner' } })).toThrow();
});

test('T011 preparación: error inesperado no se acepta como rechazo de regla ni se reproduce su contenido', () => {
  const item = productRuleCases.find(candidate => candidate.field);
  let failure;
  try { assertProductRuleResult(item, new Error('synthetic-private-error')); } catch (error) { failure = error; }
  expect(failure).toBeDefined();
  expect(String(failure)).not.toContain('synthetic-private-error');
});

describe('T011: rechazo/aceptación contra dominio y creación reales T017/T018', () => {
  registerProductRuleChecks(async (input, context) => {
    const inserts = [];
    const cases = createProductCases({ requireEnabled: async () => ({ user_id: context.verifiedOwnerId, enabled: true }) }, {
      async insert(values) {
        inserts.push(values);
        return { ...values, owner_id: context.verifiedOwnerId, id: '10000000-0000-4000-8000-000000000100', is_available: true, created_at: '2026-11-26T13:00:00.000Z' };
      }, async list() { return []; }, async detail() { return null; },
    });
    try {
      const row = await cases.create(input, 'synthetic-domain-test');
      expect(inserts).toHaveLength(1);
      return { accepted: true, value: { ...Object.fromEntries(productFields.map(field => [field, row[field]])), owner_id: row.owner_id } };
    } catch (error) {
      if (!(error instanceof ProductValidation)) throw error;
      expect(inserts).toHaveLength(0);
      return { accepted: false, fields: error.fields };
    }
  });
});
