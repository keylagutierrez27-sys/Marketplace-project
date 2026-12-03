import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { releaseConfiguration, inspectRelease, checkRelease } from '../scripts/pages-release.mjs';

// Fabricated public configuration; no actual credentials or provider connections.
const env = { UNIMARKET_ENV_SOURCE: 'process', UNIMARKET_RELEASE_APPROVED: 'approved', GITHUB_SHA: 'a'.repeat(40),
  VITE_SUPABASE_URL: 'https://database.example.org', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_only',
  VITE_API_BASE_URL: 'https://api.example.org/api/v1', UNIMARKET_WEB_ORIGIN: 'https://web.example.org' };

test('condiciones reales del workflow bloquean PR/fork, rama ajena, aprobación ausente, fallo y cancelación', async () => {
  const workflow = await readFile(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const expression = workflow.split('  deploy-pages:')[1].match(/if: \$\{\{ (.+) \}\}/)[1];
  // Only this trusted, local job expression is evaluated; no workflow is run.
  const evaluate = new Function('needs', 'github', 'vars', 'cancelled', `return (${expression});`);
  const gate = ({ event, ref, enabled, verify, release = 'success', cancelled = false, fork = false }) => evaluate(
    { verify: { result: verify }, 'release-pages': { result: release } },
    { event_name: event, ref, event: { repository: { fork } } }, { UNIMARKET_PAGES_DEPLOY_ENABLED: enabled }, () => cancelled);
  const allowed = { event: 'push', ref: 'refs/heads/main', enabled: 'approved', verify: 'success' };
  assert.equal(gate(allowed), true);
  for (const changed of [{ event: 'pull_request' }, { event: 'pull_request_target' }, { ref: 'refs/heads/other' },
    { enabled: '' }, { fork: true }, { verify: 'failure' }, { verify: 'cancelled' }, { verify: 'skipped' }, { release: 'failure' }, { release: 'cancelled' }, { cancelled: true }]) {
    assert.equal(gate({ ...allowed, ...changed }), false);
  }
});

test('release exige configuración pública aprobada, process, SHA y destinos HTTPS exactos; errores sin valores', () => {
  assert.equal(releaseConfiguration(env).apiBaseUrl, env.VITE_API_BASE_URL);
  for (const name of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_API_BASE_URL', 'UNIMARKET_WEB_ORIGIN', 'GITHUB_SHA']) {
    assert.throws(() => releaseConfiguration({ ...env, [name]: '' }), error => error.message.includes(name));
  }
  for (const changed of [{ UNIMARKET_ENV_SOURCE: 'file' }, { UNIMARKET_RELEASE_APPROVED: '' }, { UNIMARKET_TEST_MODE: 'offline' },
    { GITHUB_SHA: 'bad' }, { VITE_API_BASE_URL: '/api/v1' }, { VITE_API_BASE_URL: 'http://api.example.org/api/v1' },
    { VITE_API_BASE_URL: 'https://localhost/api/v1' }, { VITE_API_BASE_URL: 'https://127.0.0.1/api/v1' },
    { VITE_API_BASE_URL: 'https://api.example.org/api/v1?private=value' }, { UNIMARKET_WEB_ORIGIN: 'https://web.example.org/path' },
    { VITE_SUPABASE_URL: 'https://unimarket-development.invalid' }, { VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example_only' },
    { VITE_SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-web-not-a-credential' }]) {
    assert.throws(() => releaseConfiguration({ ...env, ...changed }), error => !Object.values(changed).filter(Boolean).some(value => error.message.includes(value)));
  }
});

test('artefacto identificado: smoke sin HTTP, integridad, rechazo de fixtures/privados/recursos externos', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'unimarket-pages-unit-'));
  const config = releaseConfiguration(env);
  const script = JSON.stringify([config.apiBaseUrl, config.supabaseUrl, config.publishableKey]);
  const html = '<html lang="es"><div id="root"></div><script src="/assets/index-12345678.js"></script></html>';
  try {
    await mkdir(path.join(directory, 'assets'));
    await writeFile(path.join(directory, '_headers'), await readFile(new URL('../apps/web/public/_headers', import.meta.url)));
    await writeFile(path.join(directory, 'index.html'), html);
    await writeFile(path.join(directory, 'assets/index-12345678.js'), script);
    const manifest = await inspectRelease(directory, config);
    await writeFile(path.join(directory, '_unimarket-release.json'), JSON.stringify(manifest));
    assert.match(await checkRelease(directory, config), /^[a-f0-9]{64}$/);
    await writeFile(path.join(directory, '_headers'), '/*\n  Cache-Control: public\n');
    await assert.rejects(checkRelease(directory, config), /cabeceras/);
    await writeFile(path.join(directory, '_headers'), await readFile(new URL('../apps/web/public/_headers', import.meta.url)));
    await assert.rejects(checkRelease(directory, { ...config, sha: 'b'.repeat(40) }));
    await writeFile(path.join(directory, 'assets/index-12345678.js'), script + ' changed');
    await assert.rejects(checkRelease(directory, config));
    await writeFile(path.join(directory, 'assets/index-12345678.js'), script + ' sb_secret_example_only');
    await assert.rejects(inspectRelease(directory, config), /contenido privado/);
    await writeFile(path.join(directory, 'assets/index-12345678.js'), script + ' synthetic-public');
    await assert.rejects(inspectRelease(directory, config), /contenido privado/);
    await writeFile(path.join(directory, 'assets/index-12345678.js'), script);
    await writeFile(path.join(directory, 'private.fixture'), 'not private data');
    await assert.rejects(inspectRelease(directory, config), /archivo no aprobado/);
    await rm(path.join(directory, 'private.fixture'));
    await writeFile(path.join(directory, 'index.html'), html.replace('/assets/index-12345678.js', 'https://cdn.example.org/app.js'));
    await assert.rejects(inspectRelease(directory, config), /recursos ausentes o externos/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('workflow usa gates, artefacto del mismo SHA y deploy sin reconstrucción', async () => {
  const workflow = await readFile(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(workflow, /release-pages:[\s\S]*needs: verify/);
  assert.match(workflow, /deploy-pages:[\s\S]*needs: \[verify, release-pages\]/);
  const deploy = workflow.split('  deploy-pages:')[1];
  assert.ok(deploy);
  assert.match(deploy, /needs\.verify\.result == 'success'/);
  assert.match(deploy, /needs\['release-pages'\]\.result == 'success'/);
  assert.match(deploy, /github\.event_name == 'push'/);
  assert.match(deploy, /github\.ref == 'refs\/heads\/main'/);
  assert.match(deploy, /!cancelled\(\)/);
  assert.match(deploy, /actions\/download-artifact@v4/);
  assert.match(deploy, /name: unimarket-pages-\$\{\{ github.sha \}\}/);
  assert.match(deploy, /node scripts\/pages-release.mjs check/);
  assert.doesNotMatch(deploy, /npm run build|pages-release\.mjs build|workflow_run|--branch=\$\{\{/);
  assert.match(deploy, /environment: pages-development/);
  assert.match(workflow, /UNIMARKET_ENV_SOURCE: process/);
});
