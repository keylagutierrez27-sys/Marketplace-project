// Test-only expectations and port vocabulary; no request use case or router.
export const requestActors = Object.freeze({
  seller: '00000000-0000-4000-8000-000000000001',
  buyer: '00000000-0000-4000-8000-000000000002',
  third: '00000000-0000-4000-8000-000000000003',
});
const uuid = n => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const pendingRequest = Object.freeze({
  id: uuid(1), product_id: uuid(10), buyer_id: requestActors.buyer,
  seller_id: requestActors.seller, idempotency_key: uuid(20), status: 'pending',
  created_at: '2026-11-26T12:00:00.000Z', decided_at: null,
});
export const acceptedRequest = Object.freeze({ ...pendingRequest, status: 'accepted', decided_at: '2026-11-26T12:01:00.000Z' });
export const rejectedRequest = Object.freeze({ ...pendingRequest, status: 'rejected', decided_at: '2026-11-26T12:01:00.000Z' });
export const sendRequestInput = Object.freeze({ product_id: pendingRequest.product_id, idempotency_key: pendingRequest.idempotency_key });
export const requestTrace = Object.freeze({
  'ACC-09': ['RF-22/HU-13/CA-22'],
  'ACC-10': ['RF-22/HU-13/CA-22', 'RF-06/HU-03/CA-06'],
  'ACC-11': ['RF-22/HU-13/CA-22', 'RF-06/HU-03/CA-06'],
  'ACC-12': ['RF-22/HU-13/CA-22'],
  'ACC-13': ['RF-23/HU-14/CA-23'],
  'ACC-14': ['RF-23/HU-14/CA-23'],
  'ACC-15': ['RF-23/HU-14/CA-23', 'RF-06/HU-03/CA-06'],
  'ACC-16': ['RF-23/HU-14/CA-23'],
  'ACC-17': ['RF-32/HU-17/CA-32', 'RF-06/HU-03/CA-06'],
  'ACC-19': ['RF-22/HU-13/CA-22', 'RF-23/HU-14/CA-23', 'RF-06/HU-03/CA-06'],
  'ACC-20': ['RF-06/HU-03/CA-06', 'RF-10/HU-06/CA-10', 'RF-32/HU-17/CA-32'],
});
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function scenario(id, action, title, overrides = {}) {
  const item = {
    id, action, title, actorId: requestActors.buyer, bearer: 'synthetic-requests-bearer-not-a-jwt',
    input: { ...sendRequestInput }, requestId: pendingRequest.id, status: 200, beforeRows: [pendingRequest],
    afterRows: [pendingRequest], expectedRequest: pendingRequest,
    calls: ['authorize', 'readRequest'], write: 'none',
    acceptance: ['ACC-17', 'ACC-20'], ...overrides,
    verification: 'local-contract:T026',
  };
  item.trace = [...new Set(item.acceptance.flatMap(acc => requestTrace[acc]))];
  return freeze(item);
}

const sends = [
  scenario('send-new', 'send', 'Nuevo intento: una solicitud pendiente auténtica', {
    status: 201, beforeRows: [], write: 'insert', calls: ['authorize', 'findOwnAttempt', 'readProduct', 'insert'],
    acceptance: ['ACC-09', 'ACC-11', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-retry', 'send', 'Misma clave/producto devuelve registro existente sin INSERT', {
    calls: ['authorize', 'findOwnAttempt'], acceptance: ['ACC-12', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-retry-hidden', 'send', 'Producto ocultado tras primer envío: devolver intento antes de disponibilidad', {
    productHidden: true, calls: ['authorize', 'findOwnAttempt'], acceptance: ['ACC-12', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-retry-resolved', 'send', 'Reintento conserva estado y fecha ya resueltos', {
    beforeRows: [acceptedRequest], afterRows: [acceptedRequest], expectedRequest: acceptedRequest,
    calls: ['authorize', 'findOwnAttempt'], acceptance: ['ACC-12', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-key-conflict', 'send', 'Misma clave/otro producto no sustituye ni consulta ese producto', {
    input: { ...sendRequestInput, product_id: uuid(11) }, status: 409,
    calls: ['authorize', 'findOwnAttempt'], acceptance: ['ACC-12', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-own-product', 'send', 'Autocompra denegada', {
    actorId: requestActors.seller, status: 403, beforeRows: [], afterRows: [],
    calls: ['authorize', 'findOwnAttempt', 'readProduct'], acceptance: ['ACC-10', 'ACC-11', 'ACC-20'],
  }),
  scenario('send-new-hidden', 'send', 'Clave nueva no contrata producto ya oculto', {
    input: { ...sendRequestInput, idempotency_key: uuid(21) }, status: 404, productHidden: true,
    calls: ['authorize', 'findOwnAttempt', 'readProduct'], acceptance: ['ACC-12', 'ACC-20'],
  }),
  scenario('send-unavailable-at-insert', 'send', 'Producto deja de estar disponible durante la escritura', {
    status: 409, beforeRows: [], afterRows: [], write: 'rejected-insert',
    calls: ['authorize', 'findOwnAttempt', 'readProduct', 'insert', 'findOwnAttempt'],
    acceptance: ['ACC-09', 'ACC-12', 'ACC-20'],
  }),
  scenario('send-read-failed', 'send', 'Error de lectura previa no autoriza INSERT', {
    status: 503, calls: ['authorize', 'findOwnAttempt'], acceptance: ['ACC-12', 'ACC-20'],
  }),
  scenario('send-recovered', 'send', 'Respuesta incierta: releer intento propio sin segundo INSERT', {
    beforeRows: [], write: 'insert', calls: ['authorize', 'findOwnAttempt', 'readProduct', 'insert', 'findOwnAttempt'],
    acceptance: ['ACC-12', 'ACC-19', 'ACC-20'],
  }),
  scenario('send-uncertain', 'send', 'Sin confirmación después de escribir: 503 no promete cero efectos', {
    status: 503, beforeRows: [], afterRows: null, write: 'uncertain',
    calls: ['authorize', 'findOwnAttempt', 'readProduct', 'insert', 'findOwnAttempt'],
    acceptance: ['ACC-12', 'ACC-20'],
  }),
  scenario('send-anonymous', 'send', 'Anónimo no consulta intentos/productos', {
    authorization: '', status: 401, calls: [], acceptance: ['ACC-11', 'ACC-20'],
  }),
  scenario('send-disabled', 'send', 'Cuenta deshabilitada no recupera intentos privados', {
    status: 403, calls: ['authorize'], acceptance: ['ACC-11', 'ACC-20'],
  }),
];
for (const field of ['product_id', 'idempotency_key']) {
  const input = { ...sendRequestInput }; delete input[field];
  sends.push(scenario(`send-missing-${field}`, 'send', `Obligatorio omitido: ${field}`, {
    input, field, status: 422, calls: ['authorize'], acceptance: ['ACC-09', 'ACC-11', 'ACC-20'],
  }));
  sends.push(scenario(`send-invalid-${field}`, 'send', `UUID inválido: ${field}`, {
    input: { ...sendRequestInput, [field]: 'synthetic-invalid-uuid' }, status: 400,
    calls: ['authorize'], acceptance: ['ACC-09', 'ACC-11', 'ACC-20'],
  }));
}
for (const [field, value] of Object.entries({
  id: uuid(99), buyer_id: requestActors.third, seller_id: requestActors.third,
  status: 'accepted', created_at: '2000-01-01T00:00:00.000Z', decided_at: '2000-01-01T00:00:00.000Z', unknown_input: 'synthetic',
})) sends.push(scenario(`send-protected-${field}`, 'send', `Cuerpo mínimo rechaza: ${field}`, {
  input: { ...sendRequestInput, [field]: value }, field, status: 422, calls: ['authorize'],
  acceptance: ['ACC-11', 'ACC-19', 'ACC-20'],
}));

const decisions = [];
for (const [status, result, acc] of [['accepted', acceptedRequest, 'ACC-13'], ['rejected', rejectedRequest, 'ACC-14']]) {
  decisions.push(scenario(`decide-${status}`, 'decision', `Propietario resuelve: ${status}`, {
    actorId: requestActors.seller, input: { status }, expectedRequest: result, afterRows: [result],
    write: 'update', calls: ['authorize', 'readRequest', 'update'], acceptance: [acc, 'ACC-15', 'ACC-16', 'ACC-19', 'ACC-20'],
  }));
  decisions.push(scenario(`repeat-${status}`, 'decision', `Repetición compatible no reescribe fecha: ${status}`, {
    actorId: requestActors.seller, input: { status }, expectedRequest: result, beforeRows: [result], afterRows: [result],
    acceptance: [acc, 'ACC-16', 'ACC-19', 'ACC-20'],
  }));
}
decisions.push(
  scenario('decision-conflict', 'decision', 'Decisión incompatible no sobrescribe la primera', {
    actorId: requestActors.seller, input: { status: 'rejected' }, beforeRows: [acceptedRequest], afterRows: [acceptedRequest],
    status: 409, acceptance: ['ACC-16', 'ACC-19', 'ACC-20'],
  }),
  scenario('decision-race-compatible', 'decision', 'UPDATE sin filas: relectura compatible conserva primera decisión', {
    actorId: requestActors.seller, input: { status: 'accepted' }, expectedRequest: acceptedRequest,
    afterRows: [acceptedRequest], write: 'update', updateReturnsNoRows: true,
    calls: ['authorize', 'readRequest', 'update', 'readRequest'],
    acceptance: ['ACC-13', 'ACC-16', 'ACC-19', 'ACC-20'],
  }),
  scenario('decision-race-conflict', 'decision', 'UPDATE sin filas: relectura incompatible devuelve conflicto', {
    actorId: requestActors.seller, input: { status: 'rejected' }, status: 409,
    afterRows: [acceptedRequest], write: 'update', updateReturnsNoRows: true,
    calls: ['authorize', 'readRequest', 'update', 'readRequest'],
    acceptance: ['ACC-16', 'ACC-19', 'ACC-20'],
  }),
  scenario('decision-buyer', 'decision', 'Comprador participante no decide', {
    input: { status: 'accepted' }, status: 403, acceptance: ['ACC-15', 'ACC-19', 'ACC-20'],
  }),
  scenario('decision-third', 'decision', 'Tercero recibe 404 uniforme', {
    actorId: requestActors.third, input: { status: 'accepted' }, status: 404, acceptance: ['ACC-15', 'ACC-17', 'ACC-20'],
  }),
  scenario('decision-missing', 'decision', 'Solicitud inexistente recibe el mismo 404', {
    actorId: requestActors.seller, input: { status: 'accepted' }, status: 404,
    beforeRows: [], afterRows: [], acceptance: ['ACC-17', 'ACC-20'],
  }),
  scenario('decision-invalid-id', 'decision', 'UUID de decisión inválido', {
    actorId: requestActors.seller, requestId: 'synthetic-invalid', input: { status: 'accepted' }, status: 400,
    calls: ['authorize'], acceptance: ['ACC-15', 'ACC-19', 'ACC-20'],
  }),
);
for (const status of ['pending', 'cancelled', null]) decisions.push(scenario(`decision-invalid-${status}`, 'decision', 'Estado de decisión fuera de contrato', {
  actorId: requestActors.seller, input: { status }, field: 'status', status: 422,
  calls: ['authorize'], acceptance: ['ACC-16', 'ACC-19', 'ACC-20'],
}));
decisions.push(scenario('decision-missing-status', 'decision', 'Decisión requiere status', {
  actorId: requestActors.seller, input: {}, field: 'status', status: 422,
  calls: ['authorize'], acceptance: ['ACC-16', 'ACC-19', 'ACC-20'],
}));
for (const field of ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'created_at', 'decided_at', 'unknown_input']) {
  decisions.push(scenario(`decision-protected-${field}`, 'decision', `Decisión rechaza campo adicional: ${field}`, {
    actorId: requestActors.seller, input: { status: 'accepted', [field]: 'synthetic-forged' }, field, status: 422,
    calls: ['authorize'], acceptance: ['ACC-15', 'ACC-19', 'ACC-20'],
  }));
}

const olderRequest = { ...pendingRequest, id: uuid(2), idempotency_key: uuid(22), created_at: '2026-11-25T12:00:00.000Z' };
const tiedRequest = { ...pendingRequest, id: uuid(3), idempotency_key: uuid(23) };
const reads = [
  scenario('read-buyer', 'detail', 'Comprador habilitado consulta'),
  scenario('read-seller', 'detail', 'Propietario habilitado consulta', { actorId: requestActors.seller }),
  scenario('read-history-hidden', 'detail', 'Solicitud histórica no consulta producto oculto', { productHidden: true }),
  scenario('read-third', 'detail', 'Tercero no obtiene existencia o datos', { actorId: requestActors.third, status: 404 }),
  scenario('read-missing', 'detail', 'Inexistente tiene mismo 404', { status: 404, beforeRows: [], afterRows: [] }),
  scenario('read-invalid-id', 'detail', 'UUID de solicitud inválido', { requestId: 'synthetic-invalid', status: 400, calls: ['authorize'] }),
  scenario('list-sent', 'list', 'Solo enviadas del comprador, orden estable', {
    direction: 'sent', expectedItems: [pendingRequest, tiedRequest, olderRequest], calls: ['authorize', 'listRequests'],
  }),
  scenario('list-received', 'list', 'Solo recibidas del propietario, orden estable', {
    actorId: requestActors.seller, direction: 'received', expectedItems: [pendingRequest, tiedRequest, olderRequest], calls: ['authorize', 'listRequests'],
  }),
  scenario('list-empty', 'list', 'Lista propia vacía válida', {
    direction: 'sent', expectedItems: [], calls: ['authorize', 'listRequests'],
  }),
  ...[undefined, 'all'].map(direction => scenario(`list-direction-${direction ?? 'missing'}`, 'list', 'direction obligatorio y limitado', {
    direction, status: 400, calls: ['authorize'],
  })),
];
export const requestContractCases = freeze([...sends, ...decisions, ...reads]);

// A journal with fixed injected answers only: no idempotency, authorization,
// decision state machine, conditional update or data persistence is implemented.
export function createRequestPortDouble(answers = {}) {
  const calls = [];
  return {
    calls,
    async invoke(operation, args = {}) {
      calls.push({ operation, ...structuredClone(args) });
      const answer = answers[operation];
      if (answer instanceof Error) throw answer;
      return structuredClone(answer);
    },
  };
}
