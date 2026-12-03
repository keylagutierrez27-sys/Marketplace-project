// Test-only vocabulary. T014 defines production ports; T016/T066 adapt injection.
// These are synthetic opaque bearers, not signed JWTs or usable credentials.
const actors = Object.freeze({
  a: '00000000-0000-4000-8000-000000000001',
  b: '00000000-0000-4000-8000-000000000002',
});

export const accessTrace = Object.freeze({
  'ACC-01': ['RF-03/HU-02/CA-03'],
  'ACC-02': ['RF-03/HU-02/CA-03', 'RF-06/HU-03/CA-06'],
  'ACC-03': ['RF-06/HU-03/CA-06'],
  'ACC-20': ['RF-06/HU-03/CA-06', 'RF-10/HU-06/CA-10', 'RF-32/HU-17/CA-32'],
});

const errors = {
  401: { code: 'unauthorized', message: 'Sesión ausente o inválida.' },
  403: { code: 'forbidden', message: 'Operación no permitida.' },
  503: { code: 'provider_unavailable', message: 'Servicio temporalmente no disponible.' },
  500: { code: 'internal_error', message: 'Error interno.' },
};

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function scenario(id, target, title, overrides = {}) {
  const item = {
    id, target, title,
    acceptance: ['ACC-02', 'ACC-20'],
    identity: 'valid', membership: 'enabled', actorId: actors.a,
    bearer: 'synthetic-bearer-a-not-a-jwt', authorization: undefined,
    untrusted: {}, status: target === 'session' ? 200 : 204,
    ...overrides,
    verification: 'local-contract:T066',
  };
  item.authorization ??= `Bearer ${item.bearer}`;
  item.trace = [...new Set(item.acceptance.flatMap(acc => accessTrace[acc]))];
  item.expected = item.status === 200
    ? { user_id: item.actorId, enabled: item.membership === 'enabled' }
    : errors[item.status] ? { error: errors[item.status] } : null;
  item.expectedBusinessCalls = target === 'guard' && item.status === 204 ? 1 : 0;
  return freeze(item);
}

export const sessionContractCases = freeze([
  scenario('S01', 'session', 'sesión propia A habilitada', { acceptance: ['ACC-01', 'ACC-20'] }),
  scenario('S02', 'session', 'sesión propia B aislada', {
    actorId: actors.b, bearer: 'synthetic-bearer-b-not-a-jwt', acceptance: ['ACC-01', 'ACC-20'],
  }),
  scenario('S03', 'session', 'miembro no habilitado puede consultar solo su estado', {
    membership: 'not-enabled', acceptance: ['ACC-03', 'ACC-20'],
  }),
  scenario('S04', 'session', 'cuenta deshabilitada conserva enabled=false', {
    membership: 'disabled', acceptance: ['ACC-03', 'ACC-20'],
  }),
  scenario('S05', 'session', 'identidad procede de Auth y no del contenido aparente del bearer', {
    actorId: actors.b, bearer: 'synthetic-claims-a-provider-identifies-b',
  }),
  scenario('S06', 'session', 'sin bearer', { authorization: '', status: 401, identity: 'not-called' }),
  scenario('S07', 'session', 'esquema de autorización inválido', { authorization: 'Basic synthetic', status: 401, identity: 'not-called' }),
  scenario('S08', 'session', 'bearer inválido', { identity: 'invalid', status: 401 }),
  scenario('S09', 'session', 'bearer expirado', { identity: 'expired', status: 401 }),
  scenario('S10', 'session', 'Auth inaccesible no se presenta como credenciales inválidas', { identity: 'unavailable', status: 503 }),
  scenario('S11', 'session', 'fallo de lectura de membresía no se interpreta como no habilitado', { membership: 'unavailable', status: 503 }),
  scenario('S12', 'session', 'excepción inesperada con mensaje privado', { identity: 'unexpected', status: 500 }),
  scenario('G01', 'guard', 'A habilitado llega al puerto técnico', { acceptance: ['ACC-01', 'ACC-20'] }),
  scenario('G02', 'guard', 'B habilitado mantiene su identidad', {
    actorId: actors.b, bearer: 'synthetic-bearer-b-not-a-jwt', acceptance: ['ACC-01', 'ACC-20'],
  }),
  scenario('G03', 'guard', 'anónimo no invoca negocio', { authorization: '', status: 401, identity: 'not-called' }),
  scenario('G04', 'guard', 'bearer inválido no invoca negocio', { identity: 'invalid', status: 401 }),
  scenario('G05', 'guard', 'bearer expirado no invoca negocio', { identity: 'expired', status: 401 }),
  scenario('G06', 'guard', 'miembro no habilitado no invoca negocio', {
    membership: 'not-enabled', status: 403, acceptance: ['ACC-03', 'ACC-20'],
  }),
  scenario('G07', 'guard', 'cuenta deshabilitada no invoca negocio', {
    membership: 'disabled', status: 403, after: 'G01', acceptance: ['ACC-03', 'ACC-20'],
  }),
  scenario('G08', 'guard', 'identidad o enabled falsos no habilitan cuenta', {
    membership: 'not-enabled', status: 403, untrusted: { user_id: actors.b, enabled: true, role: 'admin' },
    acceptance: ['ACC-02', 'ACC-03', 'ACC-20'],
  }),
  scenario('G09', 'guard', 'Auth inaccesible deniega sin ejecutar negocio', { identity: 'unavailable', status: 503 }),
  scenario('G10', 'guard', 'membresía inaccesible deniega sin ejecutar negocio', { membership: 'unavailable', status: 503 }),
  scenario('G11', 'guard', 'excepción inesperada deniega sin detalles privados', { identity: 'unexpected', status: 500 }),
]);

export class FixtureAccessFailure extends Error {
  constructor(kind) {
    super('synthetic-private-provider-detail');
    this.kind = kind;
  }
}

// Pure dependency doubles, never an HTTP router or fabricated commercial response.
export function createAccessDoubles(item) {
  const calls = [];
  const ports = {
    async verifyIdentity(jwt) {
      calls.push({ operation: 'identity', jwt });
      if (item.identity !== 'valid') throw new FixtureAccessFailure(item.identity);
      return { user_id: item.actorId };
    },
    async readMembership(userId, jwt) {
      calls.push({ operation: 'membership', userId, jwt });
      if (item.membership === 'unavailable') throw new FixtureAccessFailure('unavailable');
      return { user_id: item.actorId, enabled: item.membership === 'enabled' };
    },
    async executeBusiness(actor) {
      calls.push({ operation: 'business', userId: actor.user_id });
    },
  };
  return { ports, calls };
}
