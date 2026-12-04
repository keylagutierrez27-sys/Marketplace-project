import { test, expect, jest } from '@jest/globals';
import { createSupabaseAccess } from '../apps/api/dist/modules/users/infrastructure/supabase-access.js';
import { createAccess } from '../apps/api/dist/modules/users/application/get-session.js';
import { actor } from '../apps/api/dist/modules/users/domain/actor.js';
import * as publicAccess from '../apps/api/dist/modules/users/public.js';
const a = '00000000-0000-4000-8000-000000000001';
const b = '00000000-0000-4000-8000-000000000002';

test('T014: actor inmutable, identificador válido y contrato público sin repositorio', () => {
  expect(Object.isFrozen(actor(a, true))).toBe(true);
  expect(() => actor('invalid', true)).toThrow();
  expect(Object.keys(publicAccess)).toEqual(['createAccess']);
});

function fixture({ authError = null, membershipError = null, enabled = true, row = undefined, confirmed = true } = {}) {
  const observed = [];
  const factory = jwt => ({
    auth: { getUser: async explicit => {
      observed.push(['auth', jwt, explicit]);
      return { data: { user: { id: jwt === 'synthetic-a' ? a : b, email_confirmed_at: confirmed ? '2026-12-04T00:00:00Z' : null } }, error: authError };
    } },
    from: table => ({ select: columns => ({ eq: (column, userId) => ({ maybeSingle: async () => {
      observed.push(['membership', jwt, table, columns, column, userId]);
      return { data: row === undefined ? { user_id: userId, enabled } : row, error: membershipError };
    } }) }) }),
  });
  return { ports: createSupabaseAccess(factory), observed };
}
test('T015: getUser JWT explícito, membresía propia y aislamiento concurrente', async () => {
  const { ports, observed } = fixture(); const access = createAccess(ports);
  const [first, second] = await Promise.all([access.getSession('synthetic-a'), access.getSession('synthetic-b')]);
  expect(first).toEqual({ user_id: a, enabled: true });
  expect(second).toEqual({ user_id: b, enabled: true });
  expect(observed).toContainEqual(['auth', 'synthetic-a', 'synthetic-a']);
  expect(observed).toContainEqual(['membership', 'synthetic-b', 'unimarket_demo_members', 'user_id,enabled', 'user_id', b]);
});
test('Registro público: API rechaza identidad sin correo confirmado antes de consultar membresía', async () => {
  const { ports, observed } = fixture({ confirmed: false });
  await expect(createAccess(ports).getSession('synthetic-a')).rejects.toMatchObject({ code: 'unauthorized' });
  expect(observed.filter(row => row[0] === 'membership')).toHaveLength(0);
});
test.each([
  [{ status: 401 }, 'unauthorized'], [{ status: 400, code: 'invalid_jwt' }, 'unauthorized'],
  [{ status: 503, message: 'synthetic-private' }, 'provider_unavailable'],
  [{ status: 401, name: 'AuthRetryableFetchError' }, 'provider_unavailable'],
])('T015: errores Auth seguros (%#)', async (authError, code) => {
  await expect(fixture({ authError }).ports.verifyIdentity('synthetic-a')).rejects.toMatchObject({ code });
});
test('T015: sin membresía, disabled, fallo de lectura o fila ajena', async () => {
  expect(await createAccess(fixture({ row: null }).ports).getSession('synthetic-a')).toEqual({ user_id: a, enabled: false });
  await expect(createAccess(fixture({ enabled: false }).ports).requireEnabled('synthetic-a')).rejects.toMatchObject({ code: 'forbidden' });
  await expect(fixture({ membershipError: new Error('synthetic-private') }).ports.readMembership(a, 'synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
  await expect(fixture({ row: { user_id: b, enabled: true } }).ports.readMembership(a, 'synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
});
test('T015: transporte caído y falta de bearer no consultan credenciales alternativas', async () => {
  const factory = jest.fn(() => { throw new TypeError('synthetic-private'); });
  await expect(createSupabaseAccess(factory).verifyIdentity('synthetic-a')).rejects.toMatchObject({ code: 'provider_unavailable' });
  factory.mockClear();
  await expect(createAccess(createSupabaseAccess(factory)).getSession('')).rejects.toMatchObject({ code: 'unauthorized' });
  expect(factory).not.toHaveBeenCalled();
});
