import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { prepareProfile, selectRead, stageAt, validReadPayload } from './load/profile.mjs';

// In-memory test inputs only. Not real credentials, accounts, datasets or fixtures.
const now = 1900000000;
const project = 'abcdefghijklmnopqrst';
const subject = '00000000-0000-4000-8000-000000000001';
const productId = '00000000-0000-4000-8000-000000000002';
const taskIds = ['T034', 'T035', 'T036', 'T037', 'T038', 'T051', 'T057'];
const checkedTasks = taskIds.map(id => `- [X] ${id} approved in-memory input`).join('\n');
const decode = part => Buffer.from(part, 'base64url').toString('utf8');
function token(changes = {}) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: subject, role: 'authenticated',
    iss: `https://${project}.supabase.co/auth/v1`, exp: now + 7200, ...changes })}.not-a-real-signature`;
}
function environment(overrides = {}) {
  return { UNIMARKET_TARGET: 'development', UNIMARKET_K6_GENERATORS: '1', UNIMARKET_K6_ALLOW_REMOTE: 'approved',
    UNIMARKET_K6_CAPACITY_APPROVED: 'approved', UNIMARKET_K6_MONITOR_APPROVED: 'approved',
    K6_NO_USAGE_REPORT: 'true', K6_LOG_OUTPUT: 'none', UNIMARKET_K6_PROJECT_ID: project,
    UNIMARKET_K6_CONFIRMED_PROJECT_ID: project, UNIMARKET_K6_SUPABASE_URL: `https://${project}.supabase.co`,
    UNIMARKET_K6_API_BASE_URL: 'http://127.0.0.1:3000/api/v1',
    UNIMARKET_K6_CONFIRMED_API_BASE_URL: 'http://127.0.0.1:3000/api/v1',
    UNIMARKET_K6_PROFILE: 'smoke1', UNIMARKET_K6_MAX_VUS: '1',
    UNIMARKET_K6_APPROVED_LEVELS: '[1]', UNIMARKET_K6_JWT_POOL: JSON.stringify([token()]),
    UNIMARKET_K6_PRODUCT_IDS: JSON.stringify([productId]), UNIMARKET_K6_REGISTERED_ACCOUNTS: '10000',
    UNIMARKET_K6_VISIBLE_PRODUCTS: '8000', UNIMARKET_K6_MAX_REQUESTS: '1000', ...overrides };
}
const prepare = (overrides = {}, tasks = checkedTasks) => prepareProfile(environment(overrides), tasks, decode, now);
const publicValue = { id: productId, title: 'Producto de prueba en memoria', description: 'Texto de prueba',
  category: 'Prueba', price_amount: '1.23', condition_description: 'Sin uso', created_at: '2026-11-27T12:00:00.000Z' };

test('sin aprobación/destino/gates o con salida insegura se bloquea antes de HTTP', () => {
  for (const key of ['UNIMARKET_K6_ALLOW_REMOTE', 'UNIMARKET_K6_CAPACITY_APPROVED', 'UNIMARKET_K6_MONITOR_APPROVED',
    'UNIMARKET_TARGET', 'UNIMARKET_K6_GENERATORS', 'K6_NO_USAGE_REPORT', 'K6_LOG_OUTPUT', 'UNIMARKET_K6_API_BASE_URL', 'UNIMARKET_K6_MAX_REQUESTS']) {
    assert.throws(() => prepare({ [key]: '' }), /K6_PROFILE_BLOCKED/);
  }
  for (const id of taskIds) assert.throws(() => prepare({}, checkedTasks.replace(`[X] ${id}`, `[ ] ${id}`)), new RegExp(id));
  for (const key of ['K6_HTTP_DEBUG', 'K6_OUT', 'K6_CLOUD_TOKEN', 'K6_SUMMARY_EXPORT', 'K6_INSECURE_SKIP_TLS_VERIFY']) {
    assert.throws(() => prepare({ [key]: 'true' }), /K6_PROFILE_BLOCKED/);
  }
});

test('referencia/URL/issuer discrepantes, rutas privadas y JWT no aptos se sanitizan', () => {
  const cases = [
    { UNIMARKET_K6_CONFIRMED_PROJECT_ID: 'different-private-destination' },
    { UNIMARKET_K6_SUPABASE_URL: 'https://other.example.org' },
    { UNIMARKET_K6_CONFIRMED_API_BASE_URL: 'https://other.example.org/api/v1' },
    { UNIMARKET_K6_API_BASE_URL: 'http://api.example.org/api/v1' },
    { UNIMARKET_K6_API_BASE_URL: 'https://u:private-password@api.example.org/api/v1' },
    { UNIMARKET_K6_API_BASE_URL: 'https://api.example.org/api/v1?token=private-value' },
    ...[{ role: 'service_role' }, { exp: now + 100 }, { iss: 'https://other.example.org/auth/v1' }, { sub: 'invalid-subject' }]
      .map(claims => ({ UNIMARKET_K6_JWT_POOL: JSON.stringify([token(claims)]) })),
    { UNIMARKET_K6_JWT_POOL: 'private-malformed-json' },
    { UNIMARKET_K6_JWT_POOL: JSON.stringify([token(), token()]) },
    { UNIMARKET_K6_JWT_POOL: 'x'.repeat(16001) },
    { UNIMARKET_K6_PRODUCT_IDS: JSON.stringify(['private-not-uuid']) },
  ];
  for (const changed of cases) assert.throws(() => prepare(changed), error => {
    assert.match(error.message, /^K6_PROFILE_BLOCKED: [A-Za-z0-9_]+\.$/);
    assert.ok(Object.values(changed).every(value => !error.message.includes(value)));
    assert.ok(!error.message.includes(project));
    return true;
  });
});

test('smokes y rampas respetan perfiles, niveles aprobados, ventanas y vigencia total', () => {
  assert.equal(prepare().durationSeconds, 30);
  const smoke5 = prepare({ UNIMARKET_K6_PROFILE: 'smoke5', UNIMARKET_K6_MAX_VUS: '5',
    UNIMARKET_K6_APPROVED_LEVELS: '[5]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved' });
  assert.equal(smoke5.durationSeconds, 60);
  assert.throws(() => prepare({ UNIMARKET_K6_MAX_VUS: '5' }));
  assert.throws(() => prepare({ UNIMARKET_K6_PROFILE: 'smoke5', UNIMARKET_K6_MAX_VUS: '5', UNIMARKET_K6_APPROVED_LEVELS: '[5]' }), /reuse/);
  const full = prepare({ UNIMARKET_K6_PROFILE: 'progressive', UNIMARKET_K6_MAX_VUS: '2000',
    UNIMARKET_K6_APPROVED_LEVELS: '[50,100,250,500,1000,1500,2000]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved',
    UNIMARKET_K6_MAX_REQUESTS: '3000000' });
  assert.equal(full.durationSeconds, 1320);
  assert.equal(full.stages.length, 15);
  assert.deepEqual(full.stages.slice(0, 2), [{ duration: '60s', target: 50 }, { duration: '120s', target: 50 }]);
  assert.equal(stageAt(full, 600), 'hold_500');
  assert.equal(stageAt(full, 1320), 'outside_plan');
  assert.equal(stageAt(full, -1), 'outside_plan');
  assert.throws(() => prepare({ UNIMARKET_K6_PROFILE: 'progressive', UNIMARKET_K6_MAX_VUS: '500',
    UNIMARKET_K6_APPROVED_LEVELS: '[500]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved' }), /approved_levels/);
  assert.throws(() => prepare({ UNIMARKET_K6_PROFILE: 'progressive', UNIMARKET_K6_MAX_VUS: '500',
    UNIMARKET_K6_APPROVED_LEVELS: '[50,100,250,500]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved',
    UNIMARKET_K6_JWT_POOL: JSON.stringify([token({ exp: now + 780 + 209 })]) }), /jwt_pool_claims/);
});

test('mezcla 72/18/10 total y 80/20 del catálogo; sin JWT público, sin otra ruta ni presupuesto excedido', () => {
  const config = prepare();
  const selected = Array.from({ length: 50 }, (_, i) => selectRead(i, 1, config));
  const counts = {};
  for (const read of selected) {
    counts[read.route] = (counts[read.route] ?? 0) + 1;
    assert.match(read.path, /^\/(products(?:\?|\/)|session$)/);
    if (read.resource === 'catalog') assert.equal(read.tokenIndex, undefined);
  }
  assert.deepEqual(counts, { catalog_list_public: 36, catalog_detail_public: 9, session_private: 5 });
  assert.equal(selectRead(config.perVuQuota, 1, config), null);
  assert.equal(selectRead(0, 2, config), null);
  assert.equal(selectRead(-1, 1, config), null);
  const bounded = prepare({ UNIMARKET_K6_PROFILE: 'smoke5', UNIMARKET_K6_MAX_VUS: '5',
    UNIMARKET_K6_APPROVED_LEVELS: '[5]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved', UNIMARKET_K6_MAX_REQUESTS: '18' });
  assert.ok(bounded.poolSize + bounded.perVuQuota * bounded.maxVUs <= 18);
});

test('DTO público exacto y sesión propia/habilitada: ninguna proyección privada tolerada', () => {
  assert.equal(validReadPayload('catalog_detail_public', publicValue, { expectedProductId: productId }), true);
  assert.equal(validReadPayload('catalog_detail_public', { ...publicValue, owner_id: subject }, { expectedProductId: productId }), false);
  assert.equal(validReadPayload('catalog_detail_public', publicValue, { expectedProductId: subject }), false);
  assert.equal(validReadPayload('catalog_list_public', { items: [publicValue], next_offset: null }, {}), true);
  assert.equal(validReadPayload('catalog_list_public', { items: [{ ...publicValue, title: ' ' }], next_offset: null }, {}), false);
  for (const value of [{ user_id: subject, enabled: false }, { user_id: productId, enabled: true }, { user_id: subject, enabled: true, token: 'not-real' }]) {
    assert.equal(validReadPayload('session_private', value, { subject }), false);
  }
  assert.equal(validReadPayload('session_private', { user_id: subject, enabled: true }, { subject }), true);
});

async function loadHarness(overrides = {}, tasks = checkedTasks) {
  const liveToken = token({ exp: Math.floor(Date.now() / 1000) + 7200 });
  const harness = { env: environment({ UNIMARKET_K6_JWT_POOL: JSON.stringify([liveToken]), ...overrides }), tasks,
    calls: [], sleeps: [], exec: { vu: { iterationInInstance: 0, idInTest: 1 }, instance: { vusActive: 1 },
      scenario: { startTime: Date.now() }, test: { abort: reason => { throw new Error(reason); } } },
    responseStatus: 200, badBody: false,
  };
  harness.http = { get(url, params) {
    harness.calls.push({ url, params });
    const body = harness.badBody ? { secret: 'not-real' } : url.endsWith('/session')
      ? { user_id: subject, enabled: true } : url.includes('/products?')
        ? { items: [publicValue], next_offset: null } : publicValue;
    return { status: harness.responseStatus, headers: { 'Cache-Control': 'no-store' }, json: () => body };
  } };
  globalThis.__unimarketLoadHarness = harness;
  let source = await readFile(new URL('./load/catalog.k6.js', import.meta.url), 'utf8');
  source = source.replace("import http from 'k6/http';", 'const http = h.http;')
    .replace("import { check, sleep } from 'k6';", 'const check = (v, rules) => Object.values(rules).every(f => f(v)); const sleep = seconds => h.sleeps.push(seconds);')
    .replace("import exec from 'k6/execution';", 'const exec = h.exec;')
    .replace("import encoding from 'k6/encoding';", "const encoding = { b64decode: value => Buffer.from(value, 'base64url').toString('utf8') };")
    .replace("import { SharedArray } from 'k6/data';", 'class SharedArray { constructor(_name, callback) { return callback(); } }')
    .replace("import { Counter, Trend } from 'k6/metrics';", 'class Counter { add() {} } class Trend { add() {} }')
    .replace("'./profile.mjs'", JSON.stringify(new URL('./load/profile.mjs', import.meta.url).href));
  // Actual k6 entry is exercised with function doubles, not HTTP or k6 runtime.
  const module = await import('data:text/javascript;base64,' + Buffer.from(
    'const h = globalThis.__unimarketLoadHarness; const __ENV = h.env; const open = () => h.tasks;\n' + source +
    '\n// isolated import ' + Math.random()).toString('base64'));
  return { module, harness, liveToken };
}

test('entrada k6 real con dobles: missing gate hace cero llamadas; solo GET, pacing y bearer privado', async () => {
  await assert.rejects(loadHarness({}, checkedTasks.replace('[X] T034', '[ ] T034')), /T034/);
  assert.equal(globalThis.__unimarketLoadHarness.calls.length, 0);
  const { module, harness } = await loadHarness();
  assert.equal(module.options.scenarios.catalog.executor, 'constant-vus');
  assert.equal(module.options.maxRedirects, 0);
  module.setup();
  assert.equal(harness.calls.length, 1);
  assert.ok(harness.calls[0].params.headers.Authorization);
  module.default();
  assert.equal(harness.calls[1].params.headers.Authorization, undefined);
  harness.exec.vu.iterationInInstance = 45;
  module.default();
  assert.ok(harness.calls[2].params.headers.Authorization);
  assert.deepEqual(harness.sleeps, [1, 1]);
  assert.ok(harness.calls.every(c => c.params.timeout === '5s' && c.params.redirects === 0));
});

test('entrada k6 aborta por cuota/perfil/429/contrato sin nuevos intentos; resumen no filtra secretos', async () => {
  const { module, harness, liveToken } = await loadHarness();
  harness.exec.vu.idInTest = 2;
  assert.throws(() => module.default(), /approved_budget_or_profile_exhausted/);
  assert.equal(harness.calls.length, 0);
  harness.exec.vu.idInTest = 1;
  harness.responseStatus = 429;
  assert.throws(() => module.default(), /provider_limit/);
  assert.equal(harness.calls.length, 1);
  harness.responseStatus = 200;
  harness.badBody = true;
  assert.throws(() => module.default(), /invalid_response_contract/);
  assert.equal(harness.calls.length, 2);
  const summary = module.handleSummary({ metrics: { http_reqs: { values: { count: 2, private_value: liveToken } }, arbitrary: { secret: liveToken } }, private: liveToken }).stdout;
  for (const forbidden of [liveToken, project, subject, productId, '127.0.0.1', 'private_value', 'arbitrary']) assert.ok(!summary.includes(forbidden));
  assert.equal(JSON.parse(summary).metrics.http_reqs.count, 2);
});

test('perfil 500: opciones y métrica p95 específicas de catálogo/etapa, sin imports remotos', async () => {
  const { module } = await loadHarness({ UNIMARKET_K6_PROFILE: 'progressive', UNIMARKET_K6_MAX_VUS: '500',
    UNIMARKET_K6_APPROVED_LEVELS: '[50,100,250,500]', UNIMARKET_K6_ALLOW_POOL_REUSE: 'approved' });
  assert.equal(module.options.scenarios.catalog.executor, 'ramping-vus');
  assert.equal(module.options.scenarios.catalog.startVUs, 0);
  assert.deepEqual(module.options.thresholds['http_req_duration{scope:load,stage:hold_500,resource:catalog}'], ['p(95)<300']);
  const source = await readFile(new URL('./load/catalog.k6.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from\s+['"]https?:|http\.(?:post|put|patch|del|batch)\s*\(/);
  assert.doesNotMatch(source, /console\.(?:log|info|error)|JSON\.stringify\(data\)/);
  assert.deepEqual(module.options.systemTags.includes('url'), false);
});

test('modo inspect separado permite inspección sin gates ni secretos, pero setup/default siempre abortan sin HTTP', async () => {
  const { module, harness } = await loadHarness({ UNIMARKET_K6_OFFLINE_INSPECT: '1',
    UNIMARKET_K6_JWT_POOL: '', UNIMARKET_K6_API_BASE_URL: '' }, '');
  assert.equal(module.options.scenarios.catalog.executor, 'ramping-vus');
  assert.equal(module.options.scenarios.catalog.stages.length, 15);
  assert.throws(() => module.setup(), /offline_inspection_never_runs_http/);
  assert.throws(() => module.default(), /offline_inspection_never_runs_http/);
  assert.equal(harness.calls.length, 0);
  const summary = JSON.parse(module.handleSummary({ metrics: {} }).stdout);
  assert.equal(summary.offline_inspection, true);
  assert.equal(summary.max_vus_approved, 0);
  assert.equal(summary.identities_in_pool, 0);
});
