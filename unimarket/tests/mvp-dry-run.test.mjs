import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { previewMvp, supabaseExecutable } from '../scripts/preview-mvp.mjs';

test('dry-run sin CLI se detiene sin petición ni aplicación', async () => {
  let calls = 0;
  const result = await previewMvp({ env: {}, execute: (_command, args) => {
    calls++;
    assert.deepEqual(args, ['--version']);
    return { error: Object.assign(new Error('synthetic-not-installed'), { code: 'ENOENT' }) };
  } });
  assert.equal(calls, 1);
  assert.equal(result.code, 'cli');
  assert.equal(result.stage, 'cli');
  assert.equal(result.category, 'executable_not_found');
});

test('dry-run exige destino y credenciales del proceso, nunca archivos privados', async () => {
  const result = await previewMvp({ env: {}, execute: () => ({ status: 0, stdout: '3.0.0\n' }) });
  assert.equal(result.code, 'configuration');
  assert.ok(result.message.includes('SUPABASE_PROJECT_ID'));
});

test('única operación remota permitida incluye dry-run, destino explícito y workspace aislado', async () => {
  const env = {
    UNIMARKET_TARGET: 'development',
    SUPABASE_PROJECT_ID: 'abcdefghijklmnopqrst',
    SUPABASE_ACCESS_TOKEN: 'synthetic-cli-token-not-real',
    SUPABASE_DB_PASSWORD: 'synthetic-password-not-real',
  };
  let calls = 0;
  const result = await previewMvp({ env, execute: (command, args, options) => {
    calls++;
    assert.equal(command, supabaseExecutable);
    assert.equal(existsSync(path.join(options.cwd, '.env')), false);
    assert.equal(existsSync(path.join(options.cwd, '!.env.example')), false);
    if (calls === 1) return { status: 0, stdout: '3.0.0\n' };
    assert.deepEqual(args.slice(0, 4), ['db', 'push', '--dry-run', '--remote=abcdefghijklmnopqrst']);
    assert.ok(!args.includes('--yes'));
    assert.ok(!args.includes('--include-seed'));
    assert.equal(args[5], options.cwd);
    assert.deepEqual(args.slice(6), ['--output-format', 'json']);
    assert.ok(!args.includes('--debug'));
    const sql = readFileSync(path.join(options.cwd, 'supabase/migrations/20261125000100_product_purchase_requests.sql'), 'utf8');
    assert.ok(sql.includes('enable row level security'));
    const config = readFileSync(path.join(options.cwd, 'supabase/config.toml'));
    assert.equal(config.equals(readFileSync(new URL('../supabase/config.toml', import.meta.url))), true);
    assert.equal(Buffer.from(sql).equals(readFileSync(new URL('../supabase/migrations/20261125000100_product_purchase_requests.sql', import.meta.url))), true);
    assert.deepEqual(readdirSync(path.join(options.cwd, 'supabase/migrations')), ['20261125000100_product_purchase_requests.sql']);
    assert.match(config.toString('utf8'), /\[local_smtp\]\s+enabled = false/);
    assert.doesNotMatch(config.toString('utf8'), /\[inbucket\]/);
    return { status: 0, stdout: JSON.stringify({ target: { project_ref: env.SUPABASE_PROJECT_ID }, ignored: env.SUPABASE_DB_PASSWORD }) };
  } });
  assert.equal(calls, 2);
  assert.equal(result.ok, true);
  assert.ok(!JSON.stringify(result).includes(env.SUPABASE_DB_PASSWORD));
});

test('configuración de origen compatible con CLI v3 mantiene correo local y seeds deshabilitados', () => {
  const config = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
  assert.match(config, /\[local_smtp\]\s+enabled = false/);
  assert.doesNotMatch(config, /\[inbucket\]/);
  assert.match(config, /\[db\.seed\]\s+enabled = false/);
});

test('destino distinto de development o ref inválida impide toda consulta remota', async () => {
  for (const overrides of [{ UNIMARKET_TARGET: 'production' }, { SUPABASE_PROJECT_ID: 'invalid-synthetic' }]) {
    let calls = 0;
    const result = await previewMvp({ env: {
      UNIMARKET_TARGET: 'development', SUPABASE_PROJECT_ID: 'abcdefghijklmnopqrst',
      SUPABASE_ACCESS_TOKEN: 'synthetic-only', SUPABASE_DB_PASSWORD: 'synthetic-only', ...overrides,
    }, execute: (_command, args) => {
      calls++;
      assert.deepEqual(args, ['--version']);
      return { status: 0, stdout: '3.4.0\n' };
    } });
    assert.equal(calls, 1);
    assert.equal(result.code, 'target');
  }
});

const syntheticCredentials = {
  UNIMARKET_TARGET: 'development', SUPABASE_PROJECT_ID: 'abcdefghijklmnopqrst',
  SUPABASE_ACCESS_TOKEN: 'synthetic-token-marker', SUPABASE_DB_PASSWORD: 'synthetic-password-marker',
};
const privateMarker = 'synthetic-private-output-never-expose';

for (const [name, remote, stage, category, status] of [
  ['timeout', { error: { code: 'ETIMEDOUT', message: privateMarker }, status: null }, 'execution', 'timeout', null],
  ['salida no cero', { status: 7, stdout: privateMarker, stderr: privateMarker }, 'execution', 'nonzero_or_missing_exit', 7],
  ['autenticación estructurada', { status: 1, stderr: JSON.stringify({ error: { category: 'authentication', message: privateMarker } }) }, 'authentication', 'authentication_rejected', 1],
  ['contraseña rechazada', { status: 1, stdout: JSON.stringify({ error: { category: 'password', message: privateMarker } }) }, 'authentication', 'database_password_rejected', 1],
  ['acceso denegado', { status: 3, stdout: JSON.stringify({ error: { category: 'permissions', message: privateMarker } }) }, 'access', 'access_denied', 3],
  ['proyecto no encontrado', { status: 1, stderr: JSON.stringify({ error: { category: 'target', message: privateMarker } }) }, 'target', 'target_unresolved', 1],
  ['señal', { status: null, signal: privateMarker }, 'execution', 'process_terminated', null],
  ['código desconocido', { error: { code: privateMarker, message: privateMarker } }, 'execution', 'process_error', null],
  ['JSON no reconocido', { status: 2, stdout: JSON.stringify({ error: { code: privateMarker, message: privateMarker } }) }, 'execution', 'nonzero_or_missing_exit', 2],
]) {
  test(`diagnóstico seguro de ejecución: ${name}`, async () => {
    const result = await previewMvp({ env: syntheticCredentials, execute: (_command, args) => {
      if (args[0] === '--version') return { status: 0, stdout: '3.4.0\n' };
      assert.ok(args.includes('--dry-run'));
      assert.ok(args.includes('--output-format'));
      return remote;
    } });
    assert.equal(result.stage, stage);
    assert.equal(result.category, category);
    assert.equal(result.exitCode, status);
    const output = JSON.stringify(result);
    for (const value of [privateMarker, syntheticCredentials.SUPABASE_ACCESS_TOKEN, syntheticCredentials.SUPABASE_DB_PASSWORD, syntheticCredentials.SUPABASE_PROJECT_ID]) {
      assert.equal(output.includes(value), false);
    }
  });
}

test('excepción de lanzamiento y versión inválida producen diagnósticos locales', async () => {
  const thrown = await previewMvp({ execute: () => { throw Object.assign(new Error(privateMarker), { code: 'EPERM' }); } });
  assert.equal(thrown.stage, 'cli');
  assert.equal(thrown.category, 'process_permission_denied');
  assert.equal(JSON.stringify(thrown).includes(privateMarker), false);
  const invalid = await previewMvp({ execute: () => ({ status: 0, stdout: privateMarker }) });
  assert.equal(invalid.stage, 'cli');
  assert.equal(invalid.category, 'unsupported_version');
  assert.equal(JSON.stringify(invalid).includes(privateMarker), false);
});

for (const [name, text, stage, category] of [
  ['token inválido', 'Invalid access token.', 'authentication', 'authentication_rejected'],
  ['token ausente', 'Access token not provided.', 'authentication', 'authentication_rejected'],
  ['contraseña PostgreSQL', 'FATAL: password authentication failed for user synthetic-user', 'authentication', 'database_password_rejected'],
  ['permisos SQL', 'ERROR: permission denied for schema synthetic_schema', 'access', 'access_denied'],
  ['destino inexistente', 'Project reference not found', 'target', 'target_unresolved'],
  ['DNS', 'getaddrinfo ENOTFOUND synthetic.invalid', 'execution', 'connectivity_failure'],
  ['TLS', 'certificate verify failed for synthetic.invalid', 'execution', 'connectivity_failure'],
  ['conexión', 'dial tcp: connection refused', 'execution', 'connectivity_failure'],
  ['historial remoto', 'Remote migration versions not found in local migrations directory.', 'execution', 'migration_history_conflict'],
  ['orden local', 'Found local migration files to be inserted before last migration on remote database.', 'execution', 'migration_history_conflict'],
  ['opción incompatible', 'unknown flag: --output-format', 'cli', 'arguments_rejected'],
  ['causas contradictorias', 'Invalid access token. ECONNREFUSED', 'execution', 'ambiguous_remote_failure'],
  ['desconocido', 'Unclassified synthetic failure', 'execution', 'nonzero_or_missing_exit'],
]) {
  test(`salida CLI clasificada en memoria y sin filtraciones: ${name}`, async (context) => {
    const spies = ['log', 'info', 'error', 'warn'].map(method => context.mock.method(console, method, () => {}));
    const secrets = Object.values(syntheticCredentials).concat(privateMarker);
    const raw = '\x1b[31m' + text + '\x1b[0m\n' + secrets.join('\n');
    let calls = 0;
    const result = await previewMvp({ env: syntheticCredentials, execute: (_command, args, options) => {
      calls++;
      assert.equal(options.stdio, undefined); // spawnSync captures, never inherits streams.
      if (args[0] === '--version') return { status: 0, stdout: '3.4.0\n' };
      assert.ok(args.includes('--dry-run'));
      assert.ok(args.includes('--remote=abcdefghijklmnopqrst'));
      assert.ok(!args.includes('--debug'));
      return { status: 1, stderr: raw, stdout: privateMarker };
    } });
    assert.equal(calls, 2);
    assert.equal(result.stage, stage);
    assert.equal(result.category, category);
    assert.equal(result.exitCode, 1);
    assert.equal(result.ok, false);
    const safe = JSON.stringify(result);
    for (const value of [privateMarker, syntheticCredentials.SUPABASE_PROJECT_ID, syntheticCredentials.SUPABASE_ACCESS_TOKEN, syntheticCredentials.SUPABASE_DB_PASSWORD]) assert.equal(safe.includes(value), false);
    for (const spy of spies) assert.equal(spy.mock.callCount(), 0);
    assert.equal('stdout' in result, false);
    assert.equal('stderr' in result, false);
  });
}

const otherRef = 'zyxwvutsrqponmlkjihgf';
for (const [name, response, stderr, status, expectedCategory, targetMatches, ok] of [
  ['coincide y falla red', { error: { category: 'network' }, target: { project_ref: syntheticCredentials.SUPABASE_PROJECT_ID } }, '', 1, 'connectivity_failure', true, false],
  ['no coincide', { error: { category: 'authentication' }, target: { project_ref: otherRef } }, '', 1, 'target_mismatch', false, false],
  ['destino ausente', { error: { category: 'permissions' } }, '', 1, 'access_denied', null, false],
  ['ref no textual', { error: { category: 'migration_conflict' }, target: { project_ref: { privateMarker } } }, '', 1, 'migration_history_conflict', null, false],
  ['solo categoría, no mensaje/status/code', { error: { category: 'unknown', status: 401, code: '28P01', message: 'permission denied' } }, '', 1, 'nonzero_or_missing_exit', null, false],
  ['categoría no permitida', { error: { category: privateMarker } }, '', 1, 'nonzero_or_missing_exit', null, false],
  ['categoría de prototipo no se acepta', { error: { category: 'constructor' } }, '', 1, 'nonzero_or_missing_exit', null, false],
  ['JSON prima sobre stderr libre', { error: { category: 'network' } }, 'Invalid access token', 1, 'connectivity_failure', null, false],
  ['JSON desconocido no activa patrones', { error: { message: 'password authentication failed' } }, 'Invalid access token', 1, 'nonzero_or_missing_exit', null, false],
  ['salida cero con destino distinto', { target: { project_ref: otherRef } }, '', 0, 'target_mismatch', false, false],
  ['salida cero sin destino', { ignored: privateMarker }, '', 0, 'target_unconfirmed', null, false],
  ['salida cero con error declarado', { error: { category: 'authentication' }, target: { project_ref: syntheticCredentials.SUPABASE_PROJECT_ID } }, '', 0, 'authentication_rejected', true, false],
  ['éxito con destino confirmado', { target: { project_ref: syntheticCredentials.SUPABASE_PROJECT_ID } }, '', 0, undefined, true, true],
]) {
  test(`JSON restringido y comparación de destino: ${name}`, async (context) => {
    const spies = ['log', 'info', 'error', 'warn'].map(method => context.mock.method(console, method, () => {}));
    const payload = JSON.stringify({ ...response, details: {
      token: syntheticCredentials.SUPABASE_ACCESS_TOKEN,
      password: syntheticCredentials.SUPABASE_DB_PASSWORD,
      privateMarker,
    } });
    const result = await previewMvp({ env: syntheticCredentials, execute: (_command, args) => {
      if (args[0] === '--version') return { status: 0, stdout: '3.4.0\n' };
      assert.ok(args.includes('--dry-run'));
      assert.ok(args.includes(`--remote=${syntheticCredentials.SUPABASE_PROJECT_ID}`));
      assert.ok(!args.includes('--yes'));
      assert.ok(!args.includes('--debug'));
      return { status, stdout: payload, stderr };
    } });
    assert.equal(result.ok, ok);
    assert.equal(result.category, expectedCategory);
    assert.equal(result.targetMatches, targetMatches);
    assert.ok(result.message.includes(`destino_coincide=${targetMatches === null ? 'unknown' : targetMatches}`));
    const safe = JSON.stringify(result);
    for (const secret of [privateMarker, otherRef, syntheticCredentials.SUPABASE_PROJECT_ID, syntheticCredentials.SUPABASE_ACCESS_TOKEN, syntheticCredentials.SUPABASE_DB_PASSWORD]) assert.equal(safe.includes(secret), false);
    assert.equal(safe.includes('project_ref'), false);
    assert.equal('stdout' in result, false);
    assert.equal('stderr' in result, false);
    for (const spy of spies) assert.equal(spy.mock.callCount(), 0);
  });
}

for (const [field, name, category, stage] of [
  ['name', 'HostedMutationConsentRequiredError', 'hosted_consent_required', 'consent'],
  ['code', 'HostedMutationConsentRequiredError', 'hosted_consent_required', 'consent'],
  ['_tag', 'HostedMutationConsentRequiredError', 'hosted_consent_required', 'consent'],
  ['name', 'HostedMutationDeclinedError', 'hosted_consent_declined', 'consent'],
  ['name', 'CliConfigValueError', 'cli_configuration_invalid', 'configuration'],
  ['name', privateMarker, 'nonzero_or_missing_exit', 'execution'],
]) {
  test(`nombre CLI permitido sin consentimiento automático: ${field}/${category}`, async () => {
    let calls = 0;
    const result = await previewMvp({ env: { ...syntheticCredentials, SUPABASE_YES: '1' }, execute: (_command, args, options) => {
      calls++;
      assert.equal(options.env.SUPABASE_YES, undefined);
      if (args[0] === '--version') return { status: 0, stdout: '3.4.0\n' };
      assert.ok(args.includes('--dry-run'));
      assert.ok(args.includes(`--remote=${syntheticCredentials.SUPABASE_PROJECT_ID}`));
      assert.ok(!args.includes('--yes'));
      assert.ok(!args.includes('--debug'));
      return { status: 1, stdout: JSON.stringify({
        error: { [field]: name, message: privateMarker, token: syntheticCredentials.SUPABASE_ACCESS_TOKEN },
        target: { project_ref: syntheticCredentials.SUPABASE_PROJECT_ID },
      }) };
    } });
    assert.equal(calls, 2); // No automatic text/interactive retry or confirmation.
    assert.equal(result.ok, false);
    assert.equal(result.stage, stage);
    assert.equal(result.category, category);
    assert.equal(result.targetMatches, true);
    assert.equal(JSON.stringify(result).includes(privateMarker), false);
    assert.equal(JSON.stringify(result).includes(syntheticCredentials.SUPABASE_ACCESS_TOKEN), false);
    assert.equal(JSON.stringify(result).includes(syntheticCredentials.SUPABASE_PROJECT_ID), false);
  });
}

test('consentimiento en texto se clasifica sin responder al prompt', async () => {
  let calls = 0;
  const result = await previewMvp({ env: syntheticCredentials, execute: (_command, args, options) => {
    calls++;
    assert.equal(options.input, undefined);
    if (args[0] === '--version') return { status: 0, stdout: '3.4.0\n' };
    assert.ok(args.includes('--dry-run'));
    assert.ok(!args.includes('--yes'));
    return { status: 1, stderr: `HostedMutationConsentRequiredError ${privateMarker}` };
  } });
  assert.equal(calls, 2);
  assert.equal(result.category, 'hosted_consent_required');
  assert.equal(result.ok, false);
  assert.equal(JSON.stringify(result).includes(privateMarker), false);
});
