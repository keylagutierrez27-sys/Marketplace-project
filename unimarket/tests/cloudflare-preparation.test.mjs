import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webOrigin, withWebOriginCors } from '../deploy/cloudflare/worker-cors.mjs';

const origin = 'https://unimarket-example.pages.dev';
const bindings = { UNIMARKET_WEB_ORIGIN: origin };
function subject() {
  let calls = 0;
  const worker = withWebOriginCors({ async fetch() { calls++; return Response.json({ ok: true }, { status: 401, headers: { 'Cache-Control': 'public', Vary: 'Accept', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Credentials': 'true' } }); } });
  return { worker, calls: () => calls };
}
test('origen obligatorio exacto HTTPS; nunca muestra valores de bindings', () => {
  assert.equal(webOrigin(bindings), origin);
  for (const value of [undefined, '*', 'null', 'http://localhost:5173', 'https://127.0.0.1', 'https://[::1]', 'https://*.pages.dev', 'https://user:private@example.org', origin + '/private', origin + '?private=1']) {
    assert.throws(() => webOrigin({ UNIMARKET_WEB_ORIGIN: value }), e => e.message === 'Binding inválido: UNIMARKET_WEB_ORIGIN.');
  }
});
test('preflight permite solo origen/métodos/cabeceras aprobados y no llama a negocio', async () => {
  const h = subject();
  const response = await h.worker.fetch(new Request('https://api.example.org/api/v1/products', { method: 'OPTIONS', headers: {
    Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'Authorization, Content-Type',
  } }), bindings);
  assert.equal(response.status, 204); assert.equal(h.calls(), 0);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Access-Control-Allow-Credentials'), null);
});
test('origen ajeno, preview ajeno y null no alcanzan la API ni reciben CORS', async () => {
  for (const value of ['https://other.pages.dev', 'https://preview.unimarket-example.pages.dev', 'null', 'https://unimarket-example.pages.dev.evil.example']) {
    const h = subject();
    const response = await h.worker.fetch(new Request('https://api.example.org/api/v1/products', { headers: { Origin: value } }), bindings);
    assert.equal(response.status, 403); assert.equal(h.calls(), 0); assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
    assert.ok(!(await response.text()).includes(value));
  }
});
test('preflight rechaza métodos/cabeceras adicionales o binding ausente', async () => {
  for (const headers of [{ Origin: origin, 'Access-Control-Request-Method': 'PUT' },
    { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'X-Private' },
    { 'Access-Control-Request-Method': 'GET' }]) {
    const h = subject(); const response = await h.worker.fetch(new Request('https://api.example.org/', { method: 'OPTIONS', headers }), bindings);
    assert.equal(response.status, 403); assert.equal(h.calls(), 0);
  }
  const h = subject(); assert.equal((await h.worker.fetch(new Request('https://api.example.org/'), {})).status, 503); assert.equal(h.calls(), 0);
});
test('CORS no transforma una denegación de autenticación en éxito; toda API no-store', async () => {
  for (const requestOrigin of [origin, null]) {
    const h = subject(); const response = await h.worker.fetch(new Request('https://api.example.org/api/v1/session', { headers: requestOrigin ? { Origin: requestOrigin } : {} }), bindings);
    assert.equal(response.status, 401); assert.equal(h.calls(), 1);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(response.headers.get('Access-Control-Allow-Credentials'), null);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), requestOrigin);
    assert.match(response.headers.get('Vary'), /Origin/); assert.match(response.headers.get('Vary'), /Accept/);
  }
});
test('errores internos no revelan mensajes de proveedor', async () => {
  const worker = withWebOriginCors({ async fetch() { throw new Error('PRIVATE_PROVIDER_DETAILS'); } });
  const response = await worker.fetch(new Request('https://api.example.org/'), bindings);
  assert.equal(response.status, 503); assert.ok(!(await response.text()).includes('PRIVATE_'));
});
test('política Pages separa assets versionados, HTML y API sin directivas de caché contradictorias', async () => {
  const text = await readFile(new URL('../apps/web/public/_headers', import.meta.url), 'utf8');
  assert.match(text, /\/\*\r?\n  Cache-Control: no-cache/);
  assert.match(text, /\/assets\/\*\r?\n  ! Cache-Control\r?\n  Cache-Control: public, max-age=31536000, immutable/);
  assert.match(text, /\/api\/\*\r?\n  ! Cache-Control\r?\n  Cache-Control: no-store/);
});
test('config Worker reutiliza adaptador y no añade almacenes o valores privados', async () => {
  const entry = await readFile(new URL('../deploy/cloudflare/worker.ts', import.meta.url), 'utf8');
  const config = await readFile(new URL('../deploy/cloudflare/wrangler.toml', import.meta.url), 'utf8');
  assert.match(entry, /spikes\/t062-workers\/application.ts/); assert.doesNotMatch(entry, /application-probe|worker\.ts['"]|\.env|process\.env/);
  assert.match(config, /compatibility_date = "2026-11-25"/);
  assert.doesNotMatch(config, /\[\[(?:d1_databases|kv_namespaces)|account_id\s*=|sb_secret_|sb_publishable_/);
});
test('el paquete publicable excluye el proveedor simulado y el lanzador Wrangler no ofrece operaciones remotas', async () => {
  const builder = await readFile(new URL('../scripts/build-worker.mjs', import.meta.url), 'utf8');
  const launcher = await readFile(new URL('../scripts/check-wrangler-local.mjs', import.meta.url), 'utf8');
  assert.match(builder, /local-supabase-double\|worker-smoke/);
  assert.match(launcher, /'dev','--local'/);assert.match(launcher, /'--ip','127\.0\.0\.1'/);
  assert.match(launcher, /agent:false/);
  assert.doesNotMatch(launcher, /['"](?:deploy|login|logout)['"]|SUPABASE_ACCESS_TOKEN|SUPABASE_DB_PASSWORD|F03_PUBLISHABLE_KEY|readFile\([^)]*\.env/);
});
