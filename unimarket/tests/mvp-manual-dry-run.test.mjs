import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { runManualPreview, createManualExecutor } from '../scripts/preview-mvp-manual.mjs';
import { dryRunTargetMatches } from '../scripts/preview-mvp.mjs';

const env = {
  UNIMARKET_TARGET: 'development', SUPABASE_PROJECT_ID: 'abcdefghijklmnopqrst',
  SUPABASE_ACCESS_TOKEN: 'synthetic-token-only', SUPABASE_DB_PASSWORD: 'synthetic-password-only',
  SUPABASE_YES: '1', NODE_OPTIONS: 'synthetic-forbidden',
};
const secret = 'synthetic-private-output';
const version = (_command, args) => { assert.deepEqual(args, ['--version']); return { status: 0, stdout: '3.4.0\n' }; };

function fakeTerminal(chunks, observe) {
  return (command, args, options) => {
    observe?.(command, args, options);
    let data;
    let exit;
    let killed = false;
    const child = {
      onData(fn) { data = fn; }, onExit(fn) { exit = fn; },
      write() { assert.fail('No se permite enviar respuestas a la CLI'); },
      kill() { killed = true; queueMicrotask(() => exit({ exitCode: 1 })); },
    };
    queueMicrotask(() => {
      for (const chunk of chunks) { if (killed) break; data(chunk); }
      if (!killed) exit({ exitCode: 0 });
    });
    return child;
  };
}

test('manual reutiliza workspace aislado y argumentos texto exclusivos de dry-run', async context => {
  const spies = ['log', 'info', 'warn', 'error'].map(method => context.mock.method(console, method, () => {}));
  let calls = 0;
  const result = await runManualPreview({ env, terminal: true, version,
    spawnPty: fakeTerminal([secret, env.SUPABASE_ACCESS_TOKEN, env.SUPABASE_DB_PASSWORD], (_command, args, options) => {
      calls++;
      assert.deepEqual(args, ['db', 'push', '--dry-run', '--remote=abcdefghijklmnopqrst', '--workdir', options.cwd]);
      for (const name of ['SUPABASE_YES', 'NODE_OPTIONS', 'CODEX_THREAD_ID']) assert.equal(options.env[name], undefined);
      assert.equal(options.env.SUPABASE_ENV, 'test');
      assert.equal(options.env.HOME, options.cwd);
      assert.equal(existsSync(path.join(options.cwd, '.env')), false);
      assert.equal(existsSync(path.join(options.cwd, '!.env.example')), false);
      assert.equal(existsSync(path.join(options.cwd, 'supabase/migrations/20261125000100_product_purchase_requests.sql')), true);
    }),
  });
  assert.equal(calls, 1);
  assert.equal(result.ok, true);
  assert.equal(result.operatorReviewRequired, true);
  assert.equal(result.code, 'manual_preview');
  assert.equal(result.argumentTargetMatches, true);
  assert.ok(result.message.includes('argumento_destino_coincide=true'));
  for (const value of [secret, env.SUPABASE_ACCESS_TOKEN, env.SUPABASE_DB_PASSWORD, env.SUPABASE_PROJECT_ID]) assert.equal(JSON.stringify(result).includes(value), false);
  for (const spy of spies) assert.equal(spy.mock.callCount(), 0);
});

for (const chunks of [
  ['Do you want to apply changes? [y/N]'],
  ['Do you ', 'want to push migrations?'],
  ['\x1b[31mApply pending migrations?\x1b[0m'],
  ['¿Desea aplicar los cambios?'],
  ['Password:'],
]) {
  test('prompt manual cancela sin enviar sí, Enter o credenciales', async () => {
    const result = await runManualPreview({ env, terminal: true, version, spawnPty: fakeTerminal(chunks) });
    assert.equal(result.ok, false);
    assert.equal(result.category, 'application_prompt_cancelled');
  });
}

test('Ctrl+C cancela el hijo sin reenviar entrada', async () => {
  let dispose = false;
  const spawnPty = () => {
    let exit;
    return { onData() {}, onExit(fn) { exit = fn; }, kill() { queueMicrotask(() => exit({ exitCode: 1 })); }, write() { assert.fail(); } };
  };
  const result = await runManualPreview({ env, terminal: true, version, spawnPty,
    onCancel: stop => { queueMicrotask(stop); return () => { dispose = true; }; },
  });
  assert.equal(result.ok, false);
  assert.equal(result.category, 'application_prompt_cancelled');
  assert.equal(dispose, true);
});

test('sin terminal o dentro de agente/CI no inicia CLI', async () => {
  const forbidden = () => assert.fail('No se debe iniciar CLI');
  for (const option of [{ terminal: false }, { terminal: true, env: { ...env, CODEX_THREAD_ID: 'synthetic' } }, { terminal: true, env: { ...env, CI: 'true' } }]) {
    const result = await runManualPreview({ env, ...option, spawnPty: forbidden, version: forbidden });
    assert.equal(result.ok, false);
  }
});

test('variables ausentes y destino inválido impiden operación manual', async () => {
  const forbidden = () => assert.fail('No se debe iniciar la operación');
  for (const input of [{}, { ...env, UNIMARKET_TARGET: 'production' }]) {
    const result = await runManualPreview({ env: input, terminal: true, version, spawnPty: forbidden });
    assert.equal(result.ok, false);
    assert.ok(['configuration', 'target'].includes(result.stage));
  }
});

test('transportador rechaza flags extra y no puede omitir dry-run', () => {
  const execute = createManualExecutor({ expectedRef: env.SUPABASE_PROJECT_ID, spawnPty: () => assert.fail() });
  for (const args of [
    ['db', 'push', '--remote=abcdefghijklmnopqrst'],
    ['db', 'push', '--dry-run', '--remote=abcdefghijklmnopqrst', '--workdir', 'synthetic', '--yes'],
    ['db', 'push', '--dry-run', '--remote=abcdefghijklmnopqrst', '--workdir', 'synthetic', '--output-format', 'json'],
  ]) assert.throws(() => execute('synthetic', args, { cwd: 'synthetic' }), /arguments rejected/);
});

test('comparación local rechaza destino cambiado, implícito o duplicado antes de ConPTY', () => {
  const expected = env.SUPABASE_PROJECT_ID;
  assert.equal(dryRunTargetMatches(['db', 'push', '--dry-run', `--remote=${expected}`], expected), true);
  const wrong = 'zyxwvutsrqponmlkjihgf';
  for (const args of [
    ['db', 'push', '--dry-run', `--remote=${wrong}`, '--workdir', 'synthetic'],
    ['db', 'push', '--dry-run', '--remote', '--workdir', 'synthetic'],
    ['db', 'push', '--dry-run', `--remote=${expected}`, `--remote=${wrong}`],
  ]) {
    assert.equal(dryRunTargetMatches(args, expected), false);
    const execute = createManualExecutor({ expectedRef: expected, spawnPty: () => assert.fail('No iniciar CLI con destino diferente') });
    assert.throws(() => execute('synthetic', args, { cwd: 'synthetic' }), /arguments rejected/);
  }
});

for (const [name, text, category, stage] of [
  ['configuración', 'failed to parse config: synthetic-private-detail', 'cli_configuration_invalid', 'configuration'],
  ['consentimiento', 'HostedMutationConsentRequiredError', 'hosted_consent_required', 'consent'],
  ['permisos', 'You do not have permission to access this project', 'access_denied', 'access'],
  ['certificado', 'unable to get local issuer certificate', 'connectivity_failure', 'execution'],
  ['contraseña', 'password authentication failed', 'database_password_rejected', 'authentication'],
  ['historial', 'Remote migration versions not found', 'migration_history_conflict', 'execution'],
  ['desconocido', 'synthetic-private-detail', 'nonzero_or_missing_exit', 'execution'],
]) {
  test(`manual salida 1 con argumento confirmado localmente: ${name}`, async () => {
    const spawnPty = (_command, args, options) => {
      assert.equal(dryRunTargetMatches(args, env.SUPABASE_PROJECT_ID), true);
      assert.equal(options.env.SUPABASE_YES, undefined);
      let data;
      let exit;
      const child = { onData(fn) { data = fn; }, onExit(fn) { exit = fn; }, kill() { exit({ exitCode: 1 }); }, write() { assert.fail(); } };
      queueMicrotask(() => { data(`${text}\n${secret}\n${env.SUPABASE_ACCESS_TOKEN}`); exit({ exitCode: 1 }); });
      return child;
    };
    const result = await runManualPreview({ env, terminal: true, version, spawnPty });
    assert.equal(result.ok, false);
    assert.equal(result.exitCode, 1);
    assert.equal(result.argumentTargetMatches, true);
    assert.equal(result.category, category);
    assert.equal(result.stage, stage);
    assert.ok(result.message.includes('argumento_destino_coincide=true'));
    assert.equal(result.message.includes(' destino_coincide=unknown'), false);
    for (const value of [secret, 'synthetic-private-detail', env.SUPABASE_ACCESS_TOKEN, env.SUPABASE_DB_PASSWORD, env.SUPABASE_PROJECT_ID]) assert.equal(JSON.stringify(result).includes(value), false);
  });
}
