import assert from 'node:assert/strict';
import { mkdtemp, writeFile, unlink, rmdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { resolveConfig } from 'vite';
import { readSupabaseConfiguration, publicEnvironmentDefinitions } from '../config/environment.mjs';
import { syntheticEnvironment } from './fixtures/environment.mjs';

test('cada variable obligatoria ausente o vacía genera un error por nombre', () => {
  for (const [target, keys] of [
    ['web', ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']],
    ['api', ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']],
  ]) {
    for (const key of keys) {
      for (const empty of [undefined, '', '   ']) {
        const env = { ...syntheticEnvironment, [key]: empty };
        assert.throws(() => readSupabaseConfiguration(target, { env }), (error) => {
          assert.equal(error.message, `Faltan variables requeridas: ${key}.`);
          return true;
        });
      }
    }
  }
});

test('modo process nunca lee un archivo; cada destino recibe solo su configuración', () => {
  const readFile = () => { throw new Error('No debe ejecutarse el lector.'); };
  const web = readSupabaseConfiguration('web', { env: syntheticEnvironment, readFile });
  const api = readSupabaseConfiguration('api', { env: syntheticEnvironment, readFile });
  assert.equal(web.url, syntheticEnvironment.VITE_SUPABASE_URL);
  assert.equal(api.publishableKey, syntheticEnvironment.SUPABASE_PUBLISHABLE_KEY);
  assert.deepEqual(Object.keys(web), ['url', 'publishableKey']);
  assert.ok(Object.isFrozen(api));
});

test('carga desde archivo temporal sintético y respeta precedencia de proceso', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'unimarket-environment-test-'));
  const envFile = path.join(directory, 'configuration.fixture');
  try {
    const text = Object.entries(syntheticEnvironment)
      .filter(([name]) => name !== 'UNIMARKET_ENV_SOURCE')
      .map(([name, value]) => `${name}=${value}`).join('\n');
    await writeFile(envFile, text);
    const env = { UNIMARKET_ENV_SOURCE: 'file', SUPABASE_PUBLISHABLE_KEY: 'synthetic-process-override' };
    const result = readSupabaseConfiguration('api', { env, envFile });
    assert.equal(result.url, syntheticEnvironment.SUPABASE_URL);
    assert.equal(result.publishableKey, env.SUPABASE_PUBLISHABLE_KEY);
  } finally {
    await unlink(envFile);
    await rmdir(directory);
  }
});

test('archivo inexistente permite variables de proceso; errores del lector se sanitizan', () => {
  const env = { ...syntheticEnvironment, UNIMARKET_ENV_SOURCE: 'file' };
  const missingReader = () => { const error = new Error('synthetic-file-not-found'); error.code = 'ENOENT'; throw error; };
  assert.ok(readSupabaseConfiguration('web', { env, readFile: missingReader }));
  assert.throws(() => readSupabaseConfiguration('web', {
    env,
    readFile: () => { throw new Error('synthetic-sensitive-reader-detail'); },
  }), { message: 'No se pudo cargar el archivo de configuración de entorno.' });
});

test('rechaza URL inválida, credenciales en URL y clave privilegiada sin revelar valores', () => {
  for (const target of ['web', 'api']) {
    const urlName = target === 'web' ? 'VITE_SUPABASE_URL' : 'SUPABASE_URL';
    const keyName = target === 'web' ? 'VITE_SUPABASE_PUBLISHABLE_KEY' : 'SUPABASE_PUBLISHABLE_KEY';
    for (const url of ['not-a-project-url', 'http://example.invalid', 'https://synthetic-user:synthetic-password@example.invalid', 'https://example.invalid?synthetic=1']) {
      assert.throws(() => readSupabaseConfiguration(target, { env: { ...syntheticEnvironment, [urlName]: url } }), (error) => {
        assert.ok(error.message.includes(urlName));
        assert.ok(!error.message.includes(url));
        return true;
      });
    }
    assert.throws(() => readSupabaseConfiguration(target, { env: { ...syntheticEnvironment, [keyName]: 'sb_secret_synthetic-not-a-credential' } }), {
      message: `Configuración inválida: ${keyName} requiere una clave publicable.`,
    });
  }
});

test('definiciones web exponen exactamente las dos variables públicas', () => {
  const definitions = publicEnvironmentDefinitions(readSupabaseConfiguration('web', { env: syntheticEnvironment }));
  assert.deepEqual(Object.keys(definitions), [
    'import.meta.env.VITE_SUPABASE_URL',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY',
  ]);
  assert.ok(!JSON.stringify(definitions).includes(syntheticEnvironment.SUPABASE_PUBLISHABLE_KEY));
});
test('frontend no incrusta claves secretas modernas ni JWT legacy privilegiados', () => {
  for (const key of ['sb_secret_synthetic-not-a-credential', 'synthetic.jwt.signature']) {
    assert.throws(() => publicEnvironmentDefinitions({ url: 'https://synthetic.invalid', publishableKey: key }), error =>
      error.message.includes('VITE_SUPABASE_PUBLISHABLE_KEY') && !error.message.includes(key));
  }
});

test('Vite real valida sin leer archivos y no expone variables backend o VITE ajenas', async () => {
  const overrides = { ...syntheticEnvironment, VITE_UNRELATED: 'synthetic-unrelated' };
  const previous = Object.fromEntries(Object.keys(overrides).map((name) => [name, process.env[name]]));
  Object.assign(process.env, overrides);
  try {
    const root = fileURLToPath(new URL('../apps/web/', import.meta.url));
    const config = await resolveConfig({ root, logLevel: 'silent' }, 'build');
    assert.equal(config.envDir, false);
    assert.deepEqual(config.envPrefix, []);
    assert.equal(config.define['import.meta.env.VITE_SUPABASE_URL'], JSON.stringify(syntheticEnvironment.VITE_SUPABASE_URL));
    assert.ok(!Object.keys(config.env).some((name) => name.includes('SUPABASE') || name === 'VITE_UNRELATED'));
    assert.ok(!JSON.stringify(config.define).includes(syntheticEnvironment.SUPABASE_PUBLISHABLE_KEY));
    delete process.env.VITE_SUPABASE_URL;
    await assert.rejects(resolveConfig({ root, logLevel: 'silent' }, 'build'), (error) => {
      assert.ok(error.message.includes('Faltan variables requeridas: VITE_SUPABASE_URL.'));
      return true;
    });
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('entrada real API falla antes de escuchar si falta configuración; sin datos en error', () => {
  const env = { ...process.env, ...syntheticEnvironment };
  delete env.SUPABASE_PUBLISHABLE_KEY;
  const result = spawnSync(process.execPath, ['apps/api/dist/composition/server.js'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), env, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('Faltan variables requeridas: SUPABASE_PUBLISHABLE_KEY.'));
  assert.ok(!result.stderr.includes(syntheticEnvironment.SUPABASE_URL));
  assert.ok(!result.stdout.includes('API local'));
});

test('plantilla registrable contiene solo configuración pública/API permitida y valores vacíos', async () => {
  const text = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
  const assignments = text.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith('#'));
  const names = assignments.map((line) => {
    const separator = line.indexOf('=');
    assert.ok(separator > 0, 'Cada línea debe ser una asignación.');
    assert.ok(!line.slice(separator + 1).trim(), 'La plantilla debe mantener valores vacíos.');
    return line.slice(0, separator);
  });
  assert.deepEqual(names, ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_API_BASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']);
});

test('Git ignora archivos privados y permite solo la plantilla raíz', () => {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  for (const file of ['.env', '!.env.example', 'apps/web/.env.local', 'apps/api/.env']) {
    const result = spawnSync('git', ['check-ignore', '--quiet', '--', file], { cwd });
    assert.equal(result.status, 0, 'Los archivos privados deben estar ignorados.');
  }
  const template = spawnSync('git', ['check-ignore', '--quiet', '--', '.env.example'], { cwd });
  assert.equal(template.status, 1, 'La plantilla raíz debe poder registrarse.');
});
