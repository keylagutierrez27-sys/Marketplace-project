import assert from 'node:assert/strict';

// Safe failures only: never include an observed response, bearer or provider error.
const check = (condition, rule) => assert.equal(Boolean(condition), true, rule);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactKeys = (value, keys) => isRecord(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

// T066 collects this observation from the REAL router/guard via the HTTP
// harness. Retained T008 checks exercise assertion sensitivity only.
export function assertSessionObservation(item, observation) {
  check(observation.status === item.status, 'Estado HTTP de contrato incorrecto.');
  check(observation.cacheControl === 'no-store', 'Respuesta privada debe usar no-store.');
  if (item.status === 200) {
    check(exactKeys(observation.body, ['user_id', 'enabled']), 'DTO de sesión contiene campos incorrectos.');
    check(observation.body.user_id === item.expected.user_id, 'Identidad debe proceder del proveedor verificado.');
    check(observation.body.enabled === item.expected.enabled, 'Habilitación debe proceder de membresía.');
  } else if (item.status === 204) {
    check(observation.body === null, 'La ruta técnica del guard no debe devolver datos privados.');
  } else {
    check(exactKeys(observation.body, ['error']), 'Respuesta de error contiene campos incorrectos.');
    check(exactKeys(observation.body.error, ['code', 'message']), 'Error contiene campos privados o inesperados.');
    check(observation.body.error.code === item.expected.error.code, 'Código seguro incorrecto.');
    check(observation.body.error.message === item.expected.error.message, 'Mensaje seguro incorrecto.');
  }
}

export function assertSessionEffects(item, calls) {
  check(calls.every(call => ['identity', 'membership', 'business'].includes(call.operation)),
    'El contrato no permite operaciones externas adicionales.');
  const identity = calls.filter(call => call.operation === 'identity');
  const membership = calls.filter(call => call.operation === 'membership');
  const business = calls.filter(call => call.operation === 'business');
  check(business.length === item.expectedBusinessCalls, 'Denegación no debe invocar el puerto comercial.');
  if (item.identity === 'not-called') {
    check(calls.length === 0, 'Autorización ausente/malformada debe detener el acceso.');
    return;
  }
  check(identity.length === 1 && calls[0]?.operation === 'identity', 'Verificar identidad antes de membresía/negocio.');
  check(identity[0].jwt === item.bearer, 'Verificación debe recibir el bearer de esta petición.');
  if (item.identity !== 'valid') {
    check(membership.length === 0 && business.length === 0, 'Fallo de identidad no habilita consultas posteriores.');
    return;
  }
  check(membership.length === 1 && calls[1]?.operation === 'membership', 'Consultar membresía después de identidad.');
  check(calls.length === 2 + item.expectedBusinessCalls, 'El contrato no permite consultas o efectos duplicados.');
  check(membership[0].userId === item.actorId && membership[0].jwt === item.bearer,
    'Membresía debe usar identidad verificada y JWT del solicitante.');
  if (business.length) {
    check(calls[2]?.operation === 'business' && business[0].userId === item.actorId,
      'Negocio debe recibir actor verificado tras habilitación.');
  }
}
