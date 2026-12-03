import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newManifest, privateProjection, classifyDiagnostic, safeDiagnostic, fingerprint } from '../scripts/t034/journal.mjs';
import { createDriver, readInputs } from '../scripts/t034/transport.mjs';
import { executePreflight } from '../scripts/t034-rls-preflight.mjs';

let nativeFetch;
before(() => { nativeFetch = globalThis.fetch; globalThis.fetch = () => { throw new Error('NETWORK_FORBIDDEN'); }; });
after(() => { globalThis.fetch = nativeFetch; });
const cfg = () => readInputs({ SUPABASE_URL: `https://${'a'.repeat(20)}.supabase.co`, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_LOCAL_TEST',
  SUPABASE_ACCESS_TOKEN: 'PRIVATE_DIAGNOSTIC_MARKER', UNIMARKET_CONFIRMED_PROJECT_REF: 'a'.repeat(20),
  UNIMARKET_TARGET: 'development', UNIMARKET_ENV_SOURCE: 'process' });

for (const [step, error, status, category, code] of [
  ['target_project', new TypeError('PRIVATE_DIAGNOSTIC_MARKER', { cause: { code: 'ENOTFOUND' } }), null, 'dns', 'ENOTFOUND'],
  ['target_project', new TypeError('PRIVATE_DIAGNOSTIC_MARKER', { cause: { code: 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY' } }), null, 'tls', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY'],
  ['initial_counts', { category: 'execution_failed', message: 'PRIVATE_DIAGNOSTIC_MARKER' }, 403, 'permissions', 'HTTP_403'],
  ['admin_keys', { category: 'execution_failed' }, 401, 'authentication', 'HTTP_401'],
  ['public_head', { category: 'execution_failed' }, 404, 'endpoint_missing', 'HTTP_404'],
  ['admin_keys', { category: 'execution_failed' }, 429, 'rate_limit', 'HTTP_429'],
  ['initial_counts', { category: 'execution_failed' }, 503, 'provider_error', 'HTTP_503'],
  ['target_project', { name: 'TimeoutError', message: 'PRIVATE_DIAGNOSTIC_MARKER' }, null, 'timeout', null],
  ['api_bundle', { code: 'EPERM', message: 'PRIVATE_DIAGNOSTIC_MARKER' }, null, 'local_permissions', 'EPERM'],
  ['api_bundle', new Error('PRIVATE_DIAGNOSTIC_MARKER'), null, 'build_failure', null],
  ['api_import', new Error('PRIVATE_DIAGNOSTIC_MARKER'), null, 'module_import_failure', null],
  ['target_project', { category: 'execution_failed', diagnosticCategory: 'malformed_response', code: 'INVALID_JSON' }, 200, 'malformed_response', 'INVALID_JSON'],
]) test(`T034 diagnóstico puro: ${step}/${category}`, () => {
  const value = classifyDiagnostic(error, { step, httpStatus: status, fetchCalls: 1, responses: status ? 1 : 0 });
  assert.equal(value.step, step); assert.equal(value.category, category); assert.equal(value.code, code);
  assert.ok(!JSON.stringify(value).includes('PRIVATE_DIAGNOSTIC_MARKER'));
});

for (const scenario of ['target_tls', 'target_bad_json', 'counts_forbidden', 'head_forbidden', 'keys_forbidden', 'probe_forbidden', 'bundle_permission']) {
  test(`T034 diagnóstico con dobles: ${scenario} identifica paso sin escribir datos ni abrir sockets`, async () => {
    const config = cfg(); const manifest = newManifest(config.origin); const saved = []; const requests = [];
    const fetcher = async (input, init = {}) => {
      const url = new URL(String(input)); requests.push({ path: url.pathname, method: init.method ?? 'GET' });
      if (scenario === 'target_tls') throw new TypeError('PRIVATE_DIAGNOSTIC_MARKER', { cause: { code: 'CERT_HAS_EXPIRED' } });
      if (scenario === 'target_bad_json') return new Response('PRIVATE_DIAGNOSTIC_MARKER', { status: 200 });
      if (url.origin === 'https://api.supabase.com') {
        if (url.pathname.endsWith('/database/query')) return scenario === 'counts_forbidden'
          ? Response.json({ message: 'PRIVATE_DIAGNOSTIC_MARKER' }, { status: 403 }) : Response.json([{ members: 0, products: 0, requests: 0 }]);
        if (url.pathname.endsWith('/api-keys')) return scenario === 'keys_forbidden'
          ? Response.json({ message: 'PRIVATE_DIAGNOSTIC_MARKER' }, { status: 403 }) : Response.json([{ type: 'secret', api_key: 'sb_secret_LOCAL_TEST' }]);
        return Response.json({ ref: config.ref, name: 'UniMarket Desarrollo', status: 'ACTIVE_HEALTHY' });
      }
      if (url.pathname === '/rest/v1/unimarket_public_products') return new Response(null, {
        status: scenario === 'head_forbidden' ? 403 : 200, headers: { 'Content-Range': '*/0' },
      });
      assert.ok(url.pathname.startsWith('/auth/v1/admin/users/'));
      return scenario === 'probe_forbidden' ? Response.json({ msg: 'PRIVATE_DIAGNOSTIC_MARKER' }, { status: 403 })
        : Response.json({ code: 'user_not_found', msg: 'User not found' }, { status: 404 });
    };
    const journal = { async save() { saved.push(privateProjection(manifest)); } };
    const driver = createDriver(config, { manifest, fetcher, root: 'unused-local-test', directory: 'unused-local-test',
      bundleBuilder: async () => { throw Object.assign(new Error('PRIVATE_DIAGNOSTIC_MARKER'), { code: 'EPERM' }); },
      onDiagnostic: async value => { manifest.diagnostic = value; await journal.save(); } });
    const result = await executePreflight({ driver, manifest, journal });
    const expected = { target_tls: ['target_project', 'tls'], target_bad_json: ['target_project', 'malformed_response'], counts_forbidden: ['initial_counts', 'permissions'],
      head_forbidden: ['public_head', 'permissions'], keys_forbidden: ['admin_keys', 'permissions'],
      probe_forbidden: ['admin_auth_probe', 'permissions'], bundle_permission: ['api_bundle', 'local_permissions'] }[scenario];
    assert.equal(result.diagnostic.step, expected[0]); assert.equal(result.diagnostic.category, expected[1]);
    assert.ok(result.diagnostic.fetchCalls > 0);
    assert.ok(Object.values(manifest.users).every(row => row.state === 'planned'));
    assert.ok(Object.values(manifest.cases).every(value => value === 'not_run'));
    assert.ok(!requests.some(row => row.path === '/auth/v1/admin/users' && row.method === 'POST'));
    assert.ok(!JSON.stringify(saved).includes('PRIVATE_DIAGNOSTIC_MARKER'));
    assert.ok(saved.some(m => m.diagnostic?.step === 'target_project' && m.diagnostic.category === 'in_progress'));
  });
}

test('T034 diagnóstico: rechaza campos/códigos privados y conserva solo allowlist', () => {
  const safe = safeDiagnostic({ step: 'PRIVATE_DIAGNOSTIC_MARKER', category: 'PRIVATE_DIAGNOSTIC_MARKER',
    code: 'PRIVATE_DIAGNOSTIC_MARKER', httpStatus: 'PRIVATE_DIAGNOSTIC_MARKER', fetchCalls: -1, responses: Infinity,
    headers: { authorization: 'PRIVATE_DIAGNOSTIC_MARKER' }, stdout: 'PRIVATE_DIAGNOSTIC_MARKER' });
  assert.deepEqual(safe, { step: 'local_inputs', category: 'execution_failed', code: null, httpStatus: null, fetchCalls: 0, responses: 0 });
});

test('T034 diagnóstico: SDK no borra una causa de red más precisa', () => {
  const previous = { step: 'admin_auth_probe', category: 'tls', code: 'CERT_HAS_EXPIRED', fetchCalls: 5, responses: 4, httpStatus: null };
  assert.deepEqual(classifyDiagnostic({ category: 'count_mismatch' }, previous), previous);
});

test('T034 diagnóstico: contrato actualizado corresponde al código, sin ejecutar el lanzador', async () => {
  const contract = JSON.parse(await readFile(new URL('../scripts/t034-rls-preflight.contract.json', import.meta.url), 'utf8'));
  assert.equal(contract.sha256, fingerprint(await readFile(new URL('../scripts/t034-rls-preflight.mjs', import.meta.url))));
  for (const entry of contract.files) {
    assert.match(entry.path, /^(scripts\/t034\/(journal|sql|transport)\.mjs|scripts\/t034-manual\.ps1|apps\/api\/src\/[A-Za-z0-9/_-]+\.ts|package-lock\.json|supabase\/migrations\/20261125000100_product_purchase_requests\.sql)$/);
    assert.equal(fingerprint(await readFile(new URL('../' + entry.path, import.meta.url))), entry.sha256);
  }
});
