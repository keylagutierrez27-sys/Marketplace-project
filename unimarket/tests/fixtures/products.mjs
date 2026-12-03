// Synthetic expectations only. No product validator, router, SDK, SQL or env loader.
export const productFields = Object.freeze(['title', 'description', 'category', 'price_amount', 'condition_description']);
export const textLimits = Object.freeze({ title: 160, description: 5000, category: 80, condition_description: 200 });
export const productTrace = Object.freeze({
  'ACC-04': ['RF-07/HU-04/CA-07'],
  'ACC-05': ['RF-07/HU-04/CA-07'],
  'ACC-06': ['RF-07/HU-04/CA-07', 'RF-06/HU-03/CA-06'],
  'ACC-07': ['RF-10/HU-06/CA-10', 'RF-06/HU-03/CA-06'],
  'ACC-08': ['RF-10/HU-06/CA-10', 'RF-22/HU-13/CA-22', 'RF-06/HU-03/CA-06'],
  'ACC-20': ['RF-06/HU-03/CA-06', 'RF-10/HU-06/CA-10', 'RF-32/HU-17/CA-32'],
});
export const ownerId = '00000000-0000-4000-8000-000000000001';
export const otherOwnerId = '00000000-0000-4000-8000-000000000002';
const id = n => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const validProductInput = Object.freeze({
  title: 'Cuaderno sintético', description: 'Descripción de prueba sin datos personales.',
  category: 'Prueba', price_amount: '12.30', condition_description: 'Conservación de prueba',
});

function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}

export const catalogRows = freeze([
  { id: id(1), owner_id: ownerId, ...validProductInput, is_available: true, created_at: '2026-11-26T12:00:00.000Z' },
  { id: id(2), owner_id: otherOwnerId, ...validProductInput, title: 'Otro producto sintético', is_available: true, created_at: '2026-11-26T12:00:00.000Z' },
  { id: id(3), owner_id: ownerId, ...validProductInput, title: 'Producto anterior sintético', is_available: true, created_at: '2026-11-25T12:00:00.000Z' },
]);

function scenario(id, kind, title, overrides = {}) {
  const item = {
    id, kind, title, input: { ...validProductInput },
    actorId: ownerId, bearer: 'synthetic-products-bearer-not-a-jwt',
    acceptance: kind === 'invalid' ? ['ACC-05', 'ACC-20'] : ['ACC-04', 'ACC-06', 'ACC-20'],
    status: kind === 'invalid' ? 422 : 201,
    expectedInput: { ...validProductInput }, ...overrides,
    verification: 'local-contract:T020',
  };
  item.trace = [...new Set(item.acceptance.flatMap(acc => productTrace[acc]))];
  return freeze(item);
}

const invalid = [];
function reject(id, title, field, input, reason, acceptance) {
  invalid.push(scenario(id, 'invalid', title, { field, input, reason, ...(acceptance ? { acceptance } : {}) }));
}
for (const field of productFields) {
  const absent = { ...validProductInput }; delete absent[field];
  reject(`missing-${field}`, `Obligatorio omitido: ${field}`, field, absent, 'missing');
  reject(`empty-${field}`, `Vacío: ${field}`, field, { ...validProductInput, [field]: '' }, 'empty');
  reject(`spaces-${field}`, `Solo U+0020: ${field}`, field, { ...validProductInput, [field]: '   ' }, 'blank');
  reject(`null-${field}`, `Tipo nulo: ${field}`, field, { ...validProductInput, [field]: null }, 'type');
}
for (const [field, limit] of Object.entries(textLimits)) {
  reject(`overflow-ascii-${field}`, `Límite +1 ASCII: ${field}`, field,
    { ...validProductInput, [field]: 'x'.repeat(limit + 1) }, 'length');
  reject(`overflow-unicode-${field}`, `Límite +1 puntos Unicode: ${field}`, field,
    { ...validProductInput, [field]: '📘'.repeat(limit + 1) }, 'length');
  reject(`number-${field}`, `Número en texto: ${field}`, field, { ...validProductInput, [field]: 123 }, 'type');
  reject(`array-${field}`, `Arreglo en texto: ${field}`, field, { ...validProductInput, [field]: ['prueba'] }, 'type');
}
for (const [name, value, reason] of [
  ['negative', '-1.00', 'negative'], ['tiny-negative', '-0.001', 'negative'],
  ['fractional-cent', '1.231', 'precision'], ['tiny-fraction', '0.001', 'precision'],
  ['rounded-overflow', '9999999999.999', 'precision'], ['overflow', '10000000000.00', 'range'],
  ['nan', 'NaN', 'format'], ['infinity', 'Infinity', 'format'], ['not-decimal', 'abc', 'format'],
  ['comma', '12,30', 'format'], ['currency', 'S/ 12.30', 'format'], ['number', 12.3, 'type'],
]) reject(`price-${name}`, `Precio inválido: ${name}`, 'price_amount', { ...validProductInput, price_amount: value }, reason);
export const protectedProductFields = freeze({
  id: id(99), owner_id: otherOwnerId, image_paths: ['synthetic-private-image-path'],
  is_available: false, created_at: '2000-01-01T00:00:00.000Z',
});
for (const [field, value] of Object.entries(protectedProductFields)) {
  reject(`protected-${field}`, `Campo de servidor: ${field}`, field,
    { ...validProductInput, [field]: value }, 'protected', ['ACC-05', 'ACC-06', 'ACC-20']);
}
reject('unknown-input', 'Campo desconocido', 'unknown_input', { ...validProductInput, unknown_input: 'synthetic' }, 'unknown');

const valid = [
  scenario('create-basic', 'create', 'Cinco campos válidos, propietario derivado'),
  scenario('price-zero', 'create', 'Cero no negativo', { input: { ...validProductInput, price_amount: '0' }, expectedInput: { ...validProductInput, price_amount: '0.00' } }),
  scenario('price-trailing-zero', 'create', '1.230 representa exactamente 1.23', { input: { ...validProductInput, price_amount: '1.230' }, expectedInput: { ...validProductInput, price_amount: '1.23' } }),
  scenario('price-max', 'create', 'Máximo representable por numeric(12,2)', { input: { ...validProductInput, price_amount: '9999999999.99' }, expectedInput: { ...validProductInput, price_amount: '9999999999.99' } }),
  scenario('trim-ascii', 'create', 'Recortar únicamente espacios U+0020 de textos', {
    input: { ...validProductInput, ...Object.fromEntries(Object.keys(textLimits).map(field => [field, `  ${validProductInput[field]}  `])) },
  }),
  scenario('preserve-tab', 'create', 'No ampliar recorte a tabulaciones', {
    input: { ...validProductInput, title: '\tTexto\t' }, expectedInput: { ...validProductInput, title: '\tTexto\t' },
  }),
  scenario('preserve-nbsp', 'create', 'No ampliar recorte a espacios no ASCII', {
    input: { ...validProductInput, title: '\u00a0Texto\u00a0' }, expectedInput: { ...validProductInput, title: '\u00a0Texto\u00a0' },
  }),
];
for (const [field, limit] of Object.entries(textLimits)) {
  valid.push(scenario(`boundary-${field}`, 'create', `Límite exacto de puntos Unicode: ${field}`, {
    input: { ...validProductInput, [field]: '📘'.repeat(limit) }, expectedInput: { ...validProductInput, [field]: '📘'.repeat(limit) },
  }));
}

const reads = [
  scenario('list-available', 'list', 'Catálogo disponible común con orden estable', { status: 200, acceptance: ['ACC-07', 'ACC-08', 'ACC-20'], expectedRows: catalogRows }),
  scenario('list-empty', 'list', 'Catálogo vacío válido', { status: 200, acceptance: ['ACC-07', 'ACC-20'], expectedRows: [] }),
  scenario('detail-available', 'detail', 'Detalle disponible', { status: 200, acceptance: ['ACC-07', 'ACC-20'], expectedRows: [catalogRows[0]], productId: id(1) }),
  ...['hidden', 'seller-disabled', 'missing'].map(visibility => scenario(`detail-${visibility}`, 'detail', `Detalle no visible: ${visibility}`, {
    status: 404, visibility, acceptance: ['ACC-07', 'ACC-08', 'ACC-20'], productId: id(90), expectedRows: [],
  })),
  scenario('list-filter-hidden', 'list', 'Excluir ocultos incluso propios y oferente deshabilitado', {
    status: 200, acceptance: ['ACC-07', 'ACC-08', 'ACC-20'], expectedRows: catalogRows,
    excludedRows: [
      { ...catalogRows[0], id: id(91), is_available: false, sellerEnabled: true },
      { ...catalogRows[1], id: id(92), sellerEnabled: false },
    ],
  }),
  scenario('detail-invalid-id', 'detail', 'UUID mal formado', { status: 400, productId: 'synthetic-not-a-uuid', acceptance: ['ACC-07', 'ACC-20'] }),
];

export const productContractCases = freeze([...valid, ...invalid, ...reads]);

// Observer/double only: it stores exactly the supplied input; no validation,
// visibility filtering, sorting, rounding or other product rule is implemented.
export function createProductRepositoryDouble(initial = catalogRows, { insertResult } = {}) {
  let records = structuredClone(initial);
  const inserts = [];
  return {
    inserts,
    snapshot: () => structuredClone(records),
    async insert(input) {
      inserts.push(structuredClone(input));
      const row = insertResult ?? input; // Optional fixed provider result, no rules.
      records.push(structuredClone(row));
      return structuredClone(row);
    },
  };
}
