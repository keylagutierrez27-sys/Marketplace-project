import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

const check = (condition, message) => assert.equal(Boolean(condition), true, message);
const same = (a, b) => isDeepStrictEqual(structuredClone(a), structuredClone(b));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exact = (value, fields) => record(value) && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) && Number.isFinite(Date.parse(value));
const dtoFields = ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'status', 'created_at', 'decided_at'];
const errors = {
  400: ['bad_request', 'Solicitud mal formada.'],
  401: ['unauthorized', 'Sesión ausente o inválida.'],
  403: ['forbidden', 'Operación no permitida.'],
  404: ['not_found', 'Recurso no encontrado.'],
  409: ['conflict', 'La operación entra en conflicto con el estado actual.'],
  422: ['validation_failed', 'Revisa los campos indicados.'],
  503: ['provider_unavailable', 'Servicio temporalmente no disponible.'],
};

export function assertRequestDto(value, expected, actorId) {
  check(exact(value, dtoFields), 'DTO de solicitud contiene campos inesperados/privados.');
  for (const field of ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key']) check(uuid(value[field]), 'Referencia de solicitud inválida.');
  check(value.buyer_id !== value.seller_id, 'Comprador y propietario deben ser distintos.');
  check(value.buyer_id === actorId || value.seller_id === actorId, 'DTO no pertenece al participante verificado.');
  check(['pending', 'accepted', 'rejected'].includes(value.status), 'Estado de solicitud fuera de contrato.');
  check(timestamp(value.created_at), 'Creación debe ser fecha UTC válida.');
  check(value.status === 'pending' ? value.decided_at === null : timestamp(value.decided_at), 'Estado/fecha de decisión incoherentes.');
  if (value.decided_at !== null) check(Date.parse(value.decided_at) >= Date.parse(value.created_at), 'Decisión no puede preceder a creación.');
  check(same(value, expected), 'DTO no conserva las referencias, estado o fechas esperadas.');
}

export function assertRequestEffects(item, observation) {
  const calls = observation.calls;
  check(Array.isArray(calls) && same(calls.map(call => call.operation), item.calls), 'Orden de autorización/lectura/escritura/relectura incorrecto.');
  for (const call of calls) {
    check(call.jwt === item.bearer, 'Puertos deben usar JWT de esta petición.');
    if (call.operation !== 'authorize') check(call.actorId === item.actorId, 'Datos deben usar el actor verificado.');
    if (call.operation === 'readRequest' || call.operation === 'update') {
      check(call.requestId === item.requestId, 'Consultar/modificar solo la solicitud indicada.');
    }
    if (call.operation === 'findOwnAttempt') {
      check(call.buyerId === item.actorId && call.key === item.input.idempotency_key, 'Relectura debe limitarse al comprador y clave propios.');
    }
    if (call.operation === 'readProduct') check(call.productId === item.input.product_id, 'Consultar solo el producto del intento nuevo.');
    if (call.operation === 'insert') {
      check(exact(call.input, ['product_id', 'idempotency_key']) && same(call.input, item.input), 'INSERT solo admite producto y clave de intento.');
    }
    if (call.operation === 'update') {
      check(exact(call.input, ['status']) && same(call.input, item.input), 'Decisión solo puede actualizar status.');
      check(call.previousStatus === 'pending' && call.sellerId === item.actorId, 'UPDATE debe condicionar propietario y estado pendiente.');
    }
    if (call.operation === 'listRequests') check(call.direction === item.direction, 'Lista debe usar direction validado.');
  }
  const insertCount = calls.filter(call => call.operation === 'insert').length;
  const updateCount = calls.filter(call => call.operation === 'update').length;
  check(insertCount === (['insert', 'rejected-insert', 'uncertain'].includes(item.write) ? 1 : 0), 'Cantidad de INSERT incompatible con el intento.');
  check(updateCount === (item.write === 'update' ? 1 : 0), 'Repetición/denegación no debe actualizar estado.');
  check(same(observation.before, item.beforeRows), 'Fixture inicial inesperada.');
  if (item.write !== 'uncertain') {
    check(same(observation.after, item.afterRows), 'Registros cambiados, duplicados o alterados indebidamente.');
    if (item.write === 'none' || item.write === 'rejected-insert') check(same(observation.before, observation.after), 'La operación no debe tener efectos nuevos.');
  } else {
    check(observation.outcomeUnknown === true, 'Una escritura incierta no debe presentarse como libre de efectos.');
  }
}

export function assertRequestObservation(item, observation) {
  check(observation.status === item.status, 'Estado HTTP de solicitud incorrecto.');
  check(observation.cacheControl === 'no-store', 'Solicitud privada debe usar no-store.');
  if (item.status >= 400) {
    check(exact(observation.body, ['error']), 'Respuesta de error solo puede contener error seguro.');
    const error = observation.body.error;
    check(exact(error, item.status === 422 ? ['code', 'message', 'fields'] : ['code', 'message']), 'Error contiene campos inesperados/privados.');
    check(error.code === errors[item.status][0] && error.message === errors[item.status][1], 'Error debe ser estático, seguro y uniforme.');
    if (item.status === 422) check(same(error.fields, [item.field === 'unknown_input' ? 'body' : item.field]), 'Validación debe identificar el campo sin su valor.');
  } else if (item.action === 'list') {
    check(exact(observation.body, ['items']) && Array.isArray(observation.body.items), 'Lista debe contener solo items.');
    const items = observation.body.items;
    const byId = new Map(item.expectedItems.map(row => [row.id, row]));
    check(items.length === byId.size && new Set(items.map(row => row.id)).size === items.length, 'Lista debe conservar conjunto autorizado sin duplicados.');
    for (let i = 0; i < items.length; i++) {
      check(byId.has(items[i].id), 'Lista contiene solicitud no autorizada.');
      assertRequestDto(items[i], byId.get(items[i].id), item.actorId);
      check(item.direction === 'sent' ? items[i].buyer_id === item.actorId : items[i].seller_id === item.actorId, 'Lista mezcla direcciones o participantes.');
      if (i) check(Date.parse(items[i - 1].created_at) >= Date.parse(items[i].created_at), 'Lista debe ordenar creación descendente.');
    }
    let tieDirection;
    for (const group of Map.groupBy(items, row => row.created_at).values()) {
      for (let i = 1; i < group.length; i++) {
        const direction = group[i - 1].id < group[i].id ? 'asc' : 'desc';
        tieDirection ??= direction;
        check(direction === tieDirection, 'Desempate por id debe ser monótono y consistente.');
      }
    }
    check(Array.isArray(observation.repeatIds) && same(items.map(row => row.id), observation.repeatIds), 'Lecturas repetidas deben conservar orden estable.');
  } else assertRequestDto(observation.body, item.expectedRequest, item.actorId);
  assertRequestEffects(item, observation);
}

// Canonical expectations for assertion-unit probes, never a provider/API result.
export function requestErrorExpectation(status, field) {
  const [code, message] = errors[status];
  return { error: { code, message, ...(status === 422 ? { fields: [field === 'unknown_input' ? 'body' : field] } : {}) } };
}
