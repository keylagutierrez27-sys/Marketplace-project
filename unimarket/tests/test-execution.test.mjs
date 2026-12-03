import test from 'node:test';
import assert from 'node:assert/strict';
import { offlineEnvironment, remoteEnvironment } from '../scripts/test-environment.mjs';
import { syntheticEnvironment } from './fixtures/environment.mjs';
import { withActors } from './e2e/support/actors.ts';

const approved = {
  UNIMARKET_ALLOW_REMOTE_TESTS: 'approved',
  UNIMARKET_TARGET: 'development',
  UNIMARKET_E2E_BASE_URL: 'http://localhost:3000',
};
const gates = '- [X] T005 review\n- [X] T006 review\n- [X] T034 fixture';

test('offline reemplaza configuración heredada y descarta variables ajenas', () => {
  const env = offlineEnvironment({ SUPABASE_URL: 'synthetic-inherited', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-forbidden', EXTRA: 'unused', PATH: 'synthetic-path' });
  for (const [name, value] of Object.entries(syntheticEnvironment)) assert.equal(env[name], value);
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, undefined);
  assert.equal(env.EXTRA, undefined);
  assert.equal(env.UNIMARKET_TEST_MODE, 'offline');
});
test('sin autorización y variables solo informa nombres', () => {
  assert.throws(() => remoteEnvironment({}, ''), { message: 'Pruebas remotas bloqueadas: UNIMARKET_ALLOW_REMOTE_TESTS, UNIMARKET_TARGET, T005, T006, T034, UNIMARKET_E2E_BASE_URL' });
});
test('autorización explícita no elude ninguna puerta', () => {
  for (const id of ['T005', 'T006', 'T034']) {
    assert.throws(() => remoteEnvironment(approved, gates.replace(`[X] ${id}`, `[ ] ${id}`)), { message: `Pruebas remotas bloqueadas: ${id}` });
  }
  assert.throws(() => remoteEnvironment({ ...approved, UNIMARKET_ALLOW_REMOTE_TESTS: '' }, gates), /UNIMARKET_ALLOW_REMOTE_TESTS/);
});
test('URL inválida o con datos privados nunca aparece en el error', () => {
  for (const url of ['invalid-synthetic', 'https://fixture.invalid/?synthetic=private', 'http://fixture.invalid']) {
    assert.throws(() => remoteEnvironment({ ...approved, UNIMARKET_E2E_BASE_URL: url }, gates), { message: 'Pruebas remotas bloqueadas: UNIMARKET_E2E_BASE_URL' });
  }
});
test('preparación remota permitida no conecta ni conserva claves privilegiadas', () => {
  const env = remoteEnvironment({ ...approved, SUPABASE_SERVICE_ROLE_KEY: 'synthetic-forbidden' }, gates);
  assert.equal(env.UNIMARKET_ENV_SOURCE, 'process');
  assert.equal(env.UNIMARKET_TEST_MODE, 'remote');
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, undefined);
});
test('cada actor recibe contexto vacío y se cierra incluso al fallar', async () => {
  const options = [];
  const closed = [];
  const browser = { async newContext(option) {
    const id = options.length;
    options.push(option);
    return { async close() { closed.push(id); } };
  } };
  await assert.rejects(withActors(browser, false, async actors => {
    assert.notEqual(actors.owner, actors.buyer);
    assert.notEqual(actors.buyer, actors.thirdParty);
    throw new Error('synthetic-failure');
  }), /synthetic-failure/);
  assert.equal(options.length, 3);
  for (const option of options) {
    assert.deepEqual(option.storageState, { cookies: [], origins: [] });
    assert.equal(option.offline, true);
    assert.equal(option.recordHar, undefined);
    assert.equal(option.recordVideo, undefined);
  }
  assert.deepEqual(closed, [0, 1, 2]);
});
