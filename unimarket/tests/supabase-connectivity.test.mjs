import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkSupabase } from '../scripts/check-supabase.mjs';

// Synthetic inputs: every request in these tests is mocked, never sent remotely.
const env = Object.freeze({
  SUPABASE_URL: 'https://synthetic-development.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_not_a_credential',
  UNIMARKET_ENV_SOURCE: 'process',
});

function redacted(result) {
  const output = JSON.stringify(result);
  assert.ok(!output.includes(env.SUPABASE_URL));
  assert.ok(!output.includes(env.SUPABASE_PUBLISHABLE_KEY));
}

test('salud Auth correcta: GET, apikey, sin redirecciones ni escrituras', async () => {
  let calls = 0;
  const result = await checkSupabase({ env, fetchImpl: async (url, options) => {
    calls++;
    assert.equal(url.pathname, '/auth/v1/health');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY);
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.body, undefined);
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ version: 'synthetic', name: 'GoTrue' });
  } });
  assert.equal(result.ok, true);
  assert.equal(calls, 1);
  redacted(result);
});

test('variables ausentes/vacías: mensaje por nombre y ninguna petición', async () => {
  for (const name of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
    for (const value of [undefined, '', '  ']) {
      const result = await checkSupabase({ env: { ...env, [name]: value }, fetchImpl: () => assert.fail('No debe haber petición.') });
      assert.equal(result.code, 'configuration');
      assert.ok(result.message.includes(name));
      redacted(result);
    }
  }
});

test('rechaza claves no publicables y destinos ajenos antes de enviar datos', async () => {
  for (const changes of [
    { SUPABASE_PUBLISHABLE_KEY: 'sb_secret_synthetic_not_a_credential' },
    { SUPABASE_PUBLISHABLE_KEY: 'synthetic-legacy-jwt' },
    { SUPABASE_URL: 'https://example.invalid' },
    { SUPABASE_URL: 'http://synthetic-development.supabase.co' },
  ]) {
    const result = await checkSupabase({ env: { ...env, ...changes }, fetchImpl: () => assert.fail('No debe haber petición.') });
    assert.equal(result.code, 'configuration');
    redacted(result);
  }
});

test('credenciales rechazadas, redirección, límite y caída tienen errores útiles y sin contenido remoto', async () => {
  for (const [status, code] of [[401, 'credentials'], [403, 'credentials'], [302, 'redirect'], [429, 'rate_limit'], [503, 'service'], [404, 'http']]) {
    const result = await checkSupabase({ env, fetchImpl: async () => new Response('synthetic-sensitive-body', { status }) });
    assert.equal(result.code, code);
    assert.ok(!result.message.includes('synthetic-sensitive-body'));
    redacted(result);
  }
});

test('error de conexión y timeout no filtran excepciones ni URL', async () => {
  for (const [name, code] of [['TypeError', 'connection'], ['TimeoutError', 'timeout'], ['AbortError', 'timeout']]) {
    const result = await checkSupabase({ env, fetchImpl: async () => {
      const error = new Error(env.SUPABASE_PUBLISHABLE_KEY);
      error.name = name;
      throw error;
    } });
    assert.equal(result.code, code);
    redacted(result);
  }
});

test('HTTP 200 con HTML o JSON inesperado no acredita conectividad Auth', async () => {
  for (const response of [new Response('<html>synthetic</html>'), Response.json({}), Response.json({ version: '' })]) {
    const result = await checkSupabase({ env, fetchImpl: async () => response });
    assert.equal(result.code, 'response');
    redacted(result);
  }
});

test('CLI real sin variables retorna 2 en modo process sin leer archivos', () => {
  const childEnv = { ...process.env, UNIMARKET_ENV_SOURCE: 'process' };
  delete childEnv.SUPABASE_URL;
  delete childEnv.SUPABASE_PUBLISHABLE_KEY;
  const result = spawnSync(process.execPath, ['scripts/check-supabase.mjs'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), env: childEnv, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 2);
  assert.ok(result.stdout.includes('Faltan variables requeridas: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.'));
  assert.equal(result.stderr, '');
});

test('carga .env temporal sintético por el mecanismo compartido y respeta terminal', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'unimarket-auth-config-'));
  const envFile = path.join(directory, '.env');
  try {
    await writeFile(envFile, `SUPABASE_URL=${env.SUPABASE_URL}\nSUPABASE_PUBLISHABLE_KEY=${env.SUPABASE_PUBLISHABLE_KEY}\n`);
    for (const overrides of [{}, { SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_terminal_override' }]) {
      const result = await checkSupabase({ env: overrides, envFile, fetchImpl: async (url, options) => {
        assert.equal(url.origin, env.SUPABASE_URL);
        assert.equal(options.headers.apikey, overrides.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_PUBLISHABLE_KEY);
        return Response.json({ version: 'synthetic' });
      } });
      assert.equal(result.ok, true);
      redacted(result);
    }
    await writeFile(envFile, 'SUPABASE_URL=\nSUPABASE_PUBLISHABLE_KEY=\n');
    const missing = await checkSupabase({ env: {}, envFile, fetchImpl: () => assert.fail('No debe haber petición.') });
    assert.equal(missing.message, 'Faltan variables requeridas: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.');
  } finally {
    await unlink(envFile);
    await rmdir(directory);
  }
});

test('ruta por defecto es .env raíz, sin depender del directorio de la terminal', async () => {
  const rootFile = fileURLToPath(new URL('../.env', import.meta.url));
  let reads = 0;
  const result = await checkSupabase({ env: {}, readFile: (file, encoding) => {
    reads++;
    assert.equal(file, rootFile);
    assert.equal(encoding, 'utf8');
    return `SUPABASE_URL=${env.SUPABASE_URL}\nSUPABASE_PUBLISHABLE_KEY=${env.SUPABASE_PUBLISHABLE_KEY}`;
  }, fetchImpl: async () => Response.json({ version: 'synthetic' }) });
  assert.equal(reads, 1);
  assert.equal(result.ok, true);
  redacted(result);
});
