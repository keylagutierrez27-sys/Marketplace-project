import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { textLimits, productFields } from '../fixtures/products.mjs';
import { publicFields } from './public-product-fixture.mjs';

const check = (condition, rule) => assert.equal(Boolean(condition), true, rule);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const keys = (value, names) => record(value) && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
const dtoFields = ['id', 'owner_id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'is_available', 'created_at'];
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

// Lossless comparison in test assertions only, not an exported production rule.
function cents(value) {
  check(typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value), 'DTO debe contener precio decimal en cadena.');
  const [integer, fraction = ''] = value.split('.');
  check(!/[1-9]/.test(fraction.slice(2)), 'DTO no debe contener fracciones de centavo.');
  const amount = BigInt(integer) * 100n + BigInt((fraction + '00').slice(0, 2));
  check(amount <= 999999999999n, 'DTO debe respetar rango decimal del modelo.');
  return amount;
}

export function assertProductDto(value, expected, publicRead = false) {
  if (publicRead) {
    check(keys(value, publicFields), 'DTO público contiene datos excluidos.');
    return assertProductDto({ ...value, owner_id: expected.owner_id, is_available: true }, expected);
  }
  check(keys(value, dtoFields), 'DTO de producto contiene campos inesperados o privados.');
  check(uuid(value.id) && uuid(value.owner_id), 'Referencias de DTO deben ser UUID.');
  check(value.is_available === true, 'Catálogo común no debe exponer producto oculto.');
  check(typeof value.created_at === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value.created_at) &&
    Number.isFinite(Date.parse(value.created_at)), 'Fecha UTC del servidor inválida.');
  for (const [field, limit] of Object.entries(textLimits)) {
    check(typeof value[field] === 'string', 'Campos de texto del DTO deben ser cadenas.');
    check(value[field].replace(/^ +| +$/g, '') === value[field], 'DTO debe conservar recorte ASCII aprobado.');
    check([...value[field]].length >= 1 && [...value[field]].length <= limit, 'Longitud de texto fuera del límite de puntos Unicode.');
    if (expected) check(value[field] === expected[field], 'DTO no conserva el texto esperado.');
  }
  const price = cents(value.price_amount);
  if (expected) {
    check(value.owner_id === expected.owner_id, 'Propietario debe proceder del actor verificado.');
    check(price === cents(expected.price_amount), 'Precio debe conservarse sin redondeo.');
    if (expected.id) check(value.id === expected.id, 'Referencia inesperada en DTO.');
    if (expected.created_at) check(value.created_at === expected.created_at, 'DTO no conserva la fecha del registro.');
  }
}

export function assertNoProductWrite(before, after, insertCalls) {
  check(insertCalls.length === 0, 'Entrada inválida no debe invocar INSERT.');
  // Full state plus IDs, not just counts; detect replacement/mutation of rows.
  // Jest ESM and structuredClone can produce equal values from different realms.
  // Normalize both snapshots; compare data, not realm-specific prototypes.
  check(isDeepStrictEqual(structuredClone(before), structuredClone(after)), 'Entrada inválida no debe cambiar ningún registro.');
}

export function assertProductObservation(item, observation) {
  check(observation.status === item.status, 'Estado HTTP de producto incorrecto.');
  const publicSuccess=['list','detail'].includes(item.kind)&&observation.status===200;
  check(observation.cacheControl === (publicSuccess?'public, max-age=0, must-revalidate':'no-store'), 'Política de caché de producto incorrecta: solo lecturas públicas exitosas permiten revalidación.');
  if (item.kind === 'create') {
    assertProductDto(observation.body, { ...item.expectedInput, owner_id: item.actorId });
    check(observation.insertCalls.length === 1 && keys(observation.insertCalls[0], productFields),
      'Creación válida debe invocar una inserción solo con campos permitidos.');
    const written = observation.insertCalls[0];
    for (const field of Object.keys(textLimits)) {
      check(written[field] === item.expectedInput[field], 'INSERT debe conservar normalización de texto aprobada.');
    }
    check(cents(written.price_amount) === cents(item.expectedInput.price_amount), 'INSERT no debe redondear precio.');
    check(observation.after.length === observation.before.length + 1, 'Creación debe añadir exactamente un registro.');
    const previous = new Set(observation.before.map(row => row.id));
    const added = observation.after.filter(row => !previous.has(row.id));
    check(added.length === 1 && added[0].id === observation.body.id,
      'El DTO debe corresponder al único registro nuevo.');
    check(isDeepStrictEqual(structuredClone(added[0]), structuredClone(observation.body)),
      'El registro nuevo debe coincidir con el DTO confirmado.');
    check(isDeepStrictEqual(structuredClone(observation.before),
      structuredClone(observation.after.filter(row => previous.has(row.id)))),
    'Creación no debe modificar registros previos.');
    return;
  }
  if (item.status >= 400) {
    check(keys(observation.body, ['error']), 'Respuesta debe contener solo error seguro.');
    const error = observation.body.error;
    if (item.kind === 'invalid') {
      check(keys(error, ['code', 'message', 'fields']), 'Error de validación debe identificar campo sin valores.');
      check(error.code === 'validation_failed' && error.message === 'Revisa los campos indicados.', 'Mensaje/código de validación incorrectos.');
      // Fixed fixture field names only. Never echo arbitrary unknown input keys.
      check(Array.isArray(error.fields) && error.fields.length === 1 && error.fields[0] === (item.reason === 'unknown' ? 'body' : item.field),
        'Debe identificarse el campo inválido del caso.');
      assertNoProductWrite(observation.before, observation.after, observation.insertCalls);
    } else {
      check(keys(error, ['code', 'message']), 'Error de lectura no debe revelar datos privados.');
      const expected = item.status === 400
        ? { code: 'bad_request', message: 'Solicitud mal formada.' }
        : { code: 'not_found', message: 'Recurso no encontrado.' };
      check(error.code === expected.code && error.message === expected.message, 'Error debe ser uniforme y seguro.');
    }
    return;
  }
  if (item.kind === 'detail') { assertProductDto(observation.body, item.expectedRows[0], true); return; }
  check(keys(observation.body, ['items', 'next_offset']) && observation.body.next_offset === null && Array.isArray(observation.body.items), 'Listado público paginado inválido.');
  const items = observation.body.items;
  const expectedById = new Map(item.expectedRows.map(row => [row.id, row]));
  check(items.length === expectedById.size && new Set(items.map(row => row.id)).size === items.length, 'Listado incompleto o duplicado.');
  for (const row of items) {
    check(expectedById.has(row.id), 'Listado contiene fila oculta, ajena a proyección o no aprobada.');
    assertProductDto(row, expectedById.get(row.id), true);
  }
  for (let i = 1; i < items.length; i++) {
    check(Date.parse(items[i - 1].created_at) >= Date.parse(items[i].created_at), 'Orden debe ser creación descendente.');
  }
  // The contract specifies id as tie-breaker but not its direction. Accept a
  // monotonic direction, stable across repeated reads; do not invent asc/desc.
  const groups = Map.groupBy(items, row => row.created_at);
  let direction;
  for (const group of groups.values()) {
    for (let i = 1; i < group.length; i++) {
      const next = group[i - 1].id < group[i].id ? 'asc' : 'desc';
      direction ??= next;
      check(direction === next, 'Desempate por id debe ser monótono y consistente.');
    }
  }
  check(Array.isArray(observation.repeatIds) && observation.repeatIds.length === items.length &&
    items.every((row, index) => row.id === observation.repeatIds[index]),
    'Lecturas repetidas sin cambios deben conservar orden estable.');
}
