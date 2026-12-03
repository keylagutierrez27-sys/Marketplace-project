import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executePreflight, main, checkPrerequisites } from '../scripts/t034-rls-preflight.mjs';
import { newManifest, privateProjection, createJournal, CASES, MIGRATION_HASH, fingerprint } from '../scripts/t034/journal.mjs';
import { readInputs, createDriver, requestJson, buildApi } from '../scripts/t034/transport.mjs';
import { cleanupSql, membershipSql, technicalSql } from '../scripts/t034/sql.mjs';

let originalFetch;
before(() => { originalFetch = globalThis.fetch; globalThis.fetch = () => { throw new Error('NETWORK_FORBIDDEN_IN_LOCAL_TEST'); }; });
after(() => { globalThis.fetch = originalFetch; });
const M = 'unimarket_demo_members', P = 'unimarket_products', R = 'unimarket_purchase_requests', V = 'unimarket_public_products';
const clone = value => structuredClone(value);
const config = () => ({ SUPABASE_URL: `https://${'a'.repeat(20)}.supabase.co`, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_LOCAL_TEST',
  SUPABASE_ACCESS_TOKEN: 'PAT_LOCAL_TEST', UNIMARKET_TARGET: 'development', UNIMARKET_ENV_SOURCE: 'process', UNIMARKET_CONFIRMED_PROJECT_REF: 'a'.repeat(20) });

// Independent in-memory policy double. No Supabase/SQL/socket/account is used.
function setup(options = {}) {
  const m = newManifest(`https://${'a'.repeat(20)}.supabase.co`);
  const data = { members: [], products: [], requests: [] }; const accounts = new Set();
  const events = []; const saved = []; let phase; let verified = false; let targetCalls = 0; let inventories = 0;
  const uid = actor => m.users[actor]?.id;
  const enabled = actor => data.members.some(row => row.user_id === uid(actor) && row.enabled);
  const response = (status, value) => ({ status, data: clone(value) });
  const denied = () => response(403, { code: '42501' });
  const validate = body => ['title', 'description', 'category', 'condition_description'].find(field => !String(body[field] ?? '').trim())
    ?? (!Number.isFinite(Number(body.price_amount)) || Number(body.price_amount) < 0 || Number(body.price_amount) * 100 !== Math.trunc(Number(body.price_amount) * 100) ? 'price_amount' : null);
  const visible = (actor, table) => {
    if (table === V) return data.products.filter(row => row.is_available && data.members.some(member => member.user_id === row.owner_id && member.enabled))
      .map(({ owner_id, is_available, ...row }) => row);
    if (actor === 'V' || actor === 'I') return null;
    if (table === M) return data.members.filter(row => row.user_id === uid(actor));
    if (!enabled(actor)) return [];
    if (table === P) return data.products.filter(row => (row.is_available || row.owner_id === uid(actor)) && data.members.some(member => member.user_id === row.owner_id && member.enabled));
    return data.requests.filter(row => row.buyer_id === uid(actor) || row.seller_id === uid(actor));
  };
  const filter = (rows, query) => {
    const search = new URLSearchParams(query);
    return rows.filter(row => [...search.entries()].every(([key, value]) => {
      if (['select', 'or'].includes(key)) return true;
      if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
      if (value.startsWith('in.(')) return value.slice(4, -1).split(',').includes(row[key]);
      return true;
    }));
  };
  const write = label => { assert.equal(verified, true); events.push({ label, phase }); };
  const d = {
    setPhase(value) { phase = value; verified = false; },
    async verifyTarget() { targetCalls++; events.push({ label: 'target', phase }); if (targetCalls === options.failTargetAt) throw Object.assign(new Error('PRIVATE_DETAIL'), { category: 'target_mismatch' }); verified = true; },
    async ensureEmpty() { assert.equal(phase, 'preparation'); if (options.notEmpty) throw Object.assign(new Error('PRIVATE_DETAIL'), { category: 'count_mismatch' }); },
    async startApi() { events.push({ label: 'start_api', phase }); },
    async createAccount(actor, id, email, password) {
      write(`account_${actor}`); assert.match(email, /@example\.com$/); assert.ok(password.length > 20); accounts.add(id);
      if (options.uncertainAccount === actor) throw new Error('PRIVATE_DETAIL'); return id;
    },
    async login(actor) { assert.ok(accounts.has(uid(actor))); },
    async identity(actor) { return response(200, { id: uid(actor) }); },
    async prepareMembers() { write('members'); data.members = ['A', 'B', 'C', 'D'].map(actor => ({ user_id: uid(actor), enabled: true })); },
    async technicalChanges() { write('technical'); assert.ok(m.requests.R_H); data.products.find(row => row.id === m.products.P_H.id).is_available = false; data.members.find(row => row.user_id === uid('D')).enabled = false; },
    async inventory() {
      assert.ok(['preparation', 'cleanup'].includes(phase)); inventories++;
      const result = clone(data);
      if (options.extraCleanupMember && phase === 'cleanup') result.members.push({ user_id: uid('E'), enabled: true });
      return result;
    },
    async rest(actor, table, { method = 'GET', query = '', body } = {}) {
      if (options.failPublic && table === V && method === 'GET') return response(200, []);
      if (method === 'GET' || method === 'HEAD') {
        const result = visible(actor, table); if (result === null) return denied();
        if (method === 'HEAD') return { status: 200, data: null, count: result.length };
        return response(200, filter(result, query));
      }
      if (table === V || table === M || actor === 'V' || actor === 'I') return denied();
      if (method === 'DELETE') return denied();
      if (table === P && method === 'POST') {
        if (!enabled(actor) || Object.keys(body).some(k => !['title', 'description', 'category', 'price_amount', 'condition_description'].includes(k))) return denied();
        if (validate(body) && !(options.badPrice && body.price_amount === '1.231')) return response(400, { code: '23514' });
        write(`product_${actor}`);
        const row = { ...body, price_amount: Number(body.price_amount).toFixed(2), id: randomUUID(), owner_id: uid(actor), is_available: true, created_at: '2026-11-27T00:00:00.123456+00:00' };
        data.products.push(row); return response(201, [row]);
      }
      if (table === P) return denied();
      if (method === 'POST') {
        if (Object.keys(body).some(k => !['product_id', 'idempotency_key'].includes(k)) || !enabled(actor)) return denied();
        const product = data.products.find(row => row.id === body.product_id);
        if (!product || !product.is_available || product.owner_id === uid(actor) || !data.members.some(row => row.user_id === product.owner_id && row.enabled)) return denied();
        write('request');
        const row = { id: randomUUID(), ...body, buyer_id: uid(actor), seller_id: product.owner_id, status: 'pending', created_at: '2026-11-27T00:00:00.123456+00:00', decided_at: null };
        data.requests.push(row); return response(201, [row]);
      }
      if (Object.keys(body).some(k => k !== 'status')) return denied();
      const row = filter(data.requests, query)[0];
      if (!enabled(actor) || !row || row.seller_id !== uid(actor) || row.status !== 'pending') return response(200, []);
      if (!['accepted', 'rejected'].includes(body.status)) return denied();
      write('decision'); row.status = body.status; row.decided_at = '2026-11-27T00:01:00.123456+00:00'; return response(200, [row]);
    },
    async api(actor, resource, { method = 'GET', body } = {}) {
      const url = new URL(resource, 'http://unit.invalid'); const route = url.pathname;
      if (method === 'GET' && route === '/products') return response(200, { items: visible('V', V), next_offset: null });
      if (method === 'GET' && route.startsWith('/products/')) {
        const row = visible('V', V).find(row => row.id === route.split('/')[2]); return response(row ? 200 : 404, row ?? { error: { code: 'not_found' } });
      }
      if (['V', 'I'].includes(actor)) return response(401, { error: { code: 'unauthorized' } });
      if (route === '/session') return response(200, { user_id: uid(actor), enabled: enabled(actor) });
      if (!enabled(actor)) return denied();
      if (route === '/products' && method === 'POST') {
        const extra = Object.keys(body).filter(k => !['title', 'description', 'category', 'price_amount', 'condition_description'].includes(k));
        const field = extra[0] ?? validate(body);
        if (field) return response(422, { error: { code: 'validation_failed', fields: [field] } });
        const result = await d.rest(actor, P, { method, body }); return { ...result, data: result.data[0] };
      }
      if (route === '/requests' && method === 'POST') {
        const extra = Object.keys(body).filter(k => !['product_id', 'idempotency_key'].includes(k));
        if (extra.length) return response(422, { error: { fields: extra } });
        const previous = data.requests.find(row => row.buyer_id === uid(actor) && row.idempotency_key === body.idempotency_key);
        if (previous) return response(previous.product_id === body.product_id ? 200 : 409, previous);
        const product = visible(actor, P).find(row => row.id === body.product_id && row.is_available);
        if (!product) return response(404, {}); if (product.owner_id === uid(actor)) return denied();
        const result = await d.rest(actor, R, { method, body }); return { ...result, data: result.data[0] };
      }
      if (route === '/requests' && method === 'GET') return response(200, { items: visible(actor, R).filter(row =>
        url.searchParams.get('direction') === 'sent' ? row.buyer_id === uid(actor) : row.seller_id === uid(actor)) });
      const id = route.split('/')[2]; const row = visible(actor, R).find(row => row.id === id);
      if (!row) return response(404, { error: { code: 'not_found' } });
      if (method === 'GET') return response(200, row);
      if (row.seller_id !== uid(actor)) return denied();
      if (row.status !== 'pending') return response(row.status === body.status ? 200 : 409, row);
      const result = await d.rest(actor, R, { method: 'PATCH', query: `id=eq.${id}`, body }); return { ...result, data: result.data[0] };
    },
    async cleanupBusiness() { write('delete_business'); if (options.cleanupBusinessFails) throw new Error('PRIVATE_DETAIL'); data.requests = []; data.products = []; data.members = []; },
    async deleteAccount(actor) { write(`delete_account_${actor}`); if (options.cleanupAuthFails === actor) throw new Error('PRIVATE_DETAIL'); accounts.delete(uid(actor)); },
    async close() { events.push({ label: 'close', phase }); },
  };
  const journal = { async save() { saved.push(clone(privateProjection(m))); } };
  return { m, d, events, accounts, data, saved, journal, async run() { return executePreflight({ driver: d, manifest: m, journal }); } };
}

test('T034 offline: F01-F11 completos con doble independiente, budgets y limpieza por orden', async () => {
  const t = setup(); const result = await t.run();
  assert.equal(result.category, 'passed'); assert.deepEqual(Object.values(result.cases), CASES.map(() => 'passed'));
  assert.equal(t.accounts.size, 0); assert.equal(result.cleanup, 'complete');
  assert.equal(t.events.filter(e => e.label.startsWith('account_')).length, 5);
  assert.equal(Object.keys(t.m.products).length, 5); assert.equal(Object.keys(t.m.requests).length, 4);
  const deletes = t.events.filter(e => e.label.startsWith('delete_')).map(e => e.label);
  assert.deepEqual(deletes, ['delete_business', ...['A', 'B', 'C', 'D', 'E'].map(a => `delete_account_${a}`)]);
  assert.ok(t.saved.some(m => m.pending === 'account_A' && m.users.A.state === 'inflight'));
  assert.ok(t.saved.some(m => m.pending === 'request_R_H' && m.attempts.R_H));
  assert.ok(t.m.checks.length > 100);
});
for (const [name, options, category, failingCase] of [
  ['destino inicial', { failTargetAt: 1 }, 'target_mismatch', null],
  ['proyecto ocupado', { notEmpty: true }, 'count_mismatch', null],
  ['destino cambia antes de una cuenta', { failTargetAt: 3 }, 'target_mismatch', null],
  ['respuesta incierta Auth', { uncertainAccount: 'B' }, 'execution_failed', null],
  ['vista pública errónea', { failPublic: true }, 'case_failed', 'F02'],
  ['precio no rechazado', { badPrice: true }, 'case_failed', 'F07'],
  ['inventario extra antes de borrar', { extraCleanupMember: true }, 'cleanup_partial', null],
  ['fallo transacción de limpieza', { cleanupBusinessFails: true }, 'cleanup_partial', null],
  ['limpieza Auth parcial', { cleanupAuthFails: 'B' }, 'cleanup_partial', null],
]) test(`T034 offline: detener ${name}, conservar manifiesto y no reparar/reintentar`, async () => {
  const t = setup(options); const result = await t.run(); assert.equal(result.category, category);
  assert.equal(result.manifestConserved, true); assert.equal(t.m.outcome, 'failed');
  if (failingCase) assert.equal(t.m.cases[failingCase], 'failed');
  if (options.badPrice) assert.equal(t.m.unexpected.products.length, 1);
  if (options.extraCleanupMember) assert.ok(Object.values(t.m.cases).every(value => value === 'observed'));
  assert.ok(!JSON.stringify(result).includes('PRIVATE_DETAIL'));
  assert.ok(!JSON.stringify(t.saved).includes('@example.com'));
  assert.ok(!JSON.stringify(t.saved).includes('password'));
  if (options.cleanupAuthFails) {
    assert.equal(t.accounts.size, 4); assert.equal(t.m.users.A.state, 'deleted');
    assert.ok(!t.events.some(e => e.label === 'delete_account_C'));
  } else assert.ok(!t.events.some(e => e.label.startsWith('delete_account_')));
  if (category !== 'cleanup_partial' || options.extraCleanupMember) assert.ok(!t.events.some(e => e.label === 'delete_business'));
});

test('T034: entradas mínimas y referencia deben coincidir antes de cualquier transporte', async () => {
  const values = config(); assert.equal(readInputs(values).ref, 'a'.repeat(20));
  for (const name of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN', 'UNIMARKET_CONFIRMED_PROJECT_REF']) {
    const broken = { ...values }; delete broken[name]; assert.throws(() => readInputs(broken), /missing_input/);
  }
  for (const patch of [{ UNIMARKET_TARGET: 'production' }, { UNIMARKET_CONFIRMED_PROJECT_REF: 'b'.repeat(20) }, { SUPABASE_URL: values.SUPABASE_URL + '?secret=x' }]) assert.throws(() => readInputs({ ...values, ...patch }), /target_mismatch/);
  assert.equal((await main({})).category, 'missing_input');
});

test('T034: respeta puertas previas sin requerir su propio cierre para el preflight', () => {
  const tasks = '- [X] T006 prueba\n- [x] T041 prueba\n- [X] T069 prueba\n- [ ] T034 pendiente';
  assert.doesNotThrow(() => checkPrerequisites(tasks));
  for (const id of ['T006', 'T041', 'T069']) assert.throws(() => checkPrerequisites(tasks.split('\n').filter(line => !line.includes(id)).join('\n')), /missing_input/);
});

test('T034: HTTP con dobles, sin redirects/retries ni mensajes privados en errores', async () => {
  let calls = 0;
  await assert.rejects(requestJson(async (_url, init) => { calls++; assert.equal(init.redirect, 'error'); throw new Error('PRIVATE_DETAIL'); }, 'https://unit.invalid'), error => error.message === 'execution_failed');
  assert.equal(calls, 1);
  const response = await requestJson(async () => new Response(null, { headers: { 'Content-Range': '*/2' } }), 'https://unit.invalid'); assert.equal(response.count, 2);
});

test('T034: privilegios administrativos no se usan para Data API ni en fase funcional', async () => {
  const cfg = readInputs(config()); const manifest = newManifest(cfg.origin); const requests = [];
  const driver = createDriver(cfg, { manifest, fetcher: async (url, init) => {
    requests.push({ url: String(url), init });
    if (String(url).endsWith('/auth/v1/token?grant_type=password')) return Response.json({ access_token: 'JWT_LOCAL_TEST', user: { id: manifest.users.A.id } });
    if (String(url).startsWith('https://api.supabase.com/')) return Response.json({ ref: cfg.ref, name: 'UniMarket Desarrollo', status: 'ACTIVE_HEALTHY' });
    return Response.json([]);
  } });
  driver.setPhase('tests');
  await assert.rejects(driver.inventory(), /execution_failed/);
  await assert.rejects(driver.cleanupBusiness(), /execution_failed/);
  await assert.rejects(driver.createAccount('A', manifest.users.A.id, `a.t034.${manifest.run}@example.com`, 'NOT_A_REAL_PASSWORD'), /execution_failed/);
  await driver.verifyTarget();
  await driver.login('A', 'a@example.com', 'NOT_A_REAL_PASSWORD');
  await driver.rest('A', P, { query: `id=eq.${randomUUID()}` }); await driver.rest('V', V, { query: 'id=eq.' + randomUUID() });
  const signed = requests.find(r => r.url.includes('/rest/v1/unimarket_products'));
  assert.equal(signed.init.headers.apikey, cfg.key); assert.equal(signed.init.headers.Authorization, 'Bearer JWT_LOCAL_TEST');
  assert.equal(requests.at(-1).init.headers.Authorization, undefined);
  assert.ok(!requests.filter(r => !r.url.startsWith('https://api.supabase.com/')).some(r => JSON.stringify(r.init).includes(cfg.pat)));
  await driver.verifyTarget(); assert.equal(requests.at(-1).init.headers.Authorization, 'Bearer PAT_LOCAL_TEST'); await driver.close();
});

test('T034: SQL generado usa UUIDs, límites exactos, transacción y orden FK; no se ejecuta', async () => {
  const t = setup(); await t.run();
  const sql = cleanupSql(t.m);
  assert.ok(sql.indexOf('delete from public.unimarket_purchase_requests') < sql.indexOf('delete from public.unimarket_products'));
  assert.ok(sql.indexOf('delete from public.unimarket_products') < sql.indexOf('delete from public.unimarket_demo_members'));
  assert.match(sql, /begin;[\s\S]*commit;/); assert.match(sql, /affected<>4/); assert.match(sql, /affected<>5/);
  assert.doesNotMatch(sql, /\b(drop|truncate|cascade|grant|revoke|alter)\b|delete from auth\./i);
  assert.doesNotMatch(membershipSql(t.m) + technicalSql(t.m), /password|token|api_key/i);
  const broken = clone(t.m); broken.users.A.id = "'; drop schema public;--"; assert.throws(() => cleanupSql(broken), /manifest_invalid/);
});

test('T034: manifiesto sin secretos/datos personales y candidata intacta', async () => {
  const t = setup(); await t.run(); t.m.password = 'PRIVATE_DETAIL'; t.m.users.A.email = 'a@example.com';
  const json = JSON.stringify(privateProjection(t.m)); assert.ok(!json.includes('PRIVATE_DETAIL') && !json.includes('@example.com'));
  assert.equal(fingerprint(await readFile(new URL('../supabase/migrations/20261125000100_product_purchase_requests.sql', import.meta.url))), MIGRATION_HASH);
});

test('T034: composición real empaquetada sin servidor/configuración de archivos ni código administrativo', async () => {
  const bundle = await buildApi(fileURLToPath(new URL('../', import.meta.url)));
  assert.ok(bundle.length > 1000);
  assert.ok(!new TextDecoder().decode(bundle).includes('UNIMARKET_CONFIRMED_PROJECT_REF'));
});

test('T034: Admin Auth real del SDK solo usa clave privilegiada para crear/borrar ID exacto', async () => {
  const cfg = readInputs(config()); const manifest = newManifest(cfg.origin); const id = manifest.users.A.id;
  const calls = []; let present = false;
  const driver = createDriver(cfg, { manifest, fetcher: async (input, init = {}) => {
    const url = new URL(String(input)); const headers = new Headers(init.headers); calls.push({ path: url.pathname, headers, method: init.method ?? 'GET' });
    if (url.origin === 'https://api.supabase.com') {
      assert.equal(headers.get('Authorization'), 'Bearer PAT_LOCAL_TEST');
      if (!url.pathname.endsWith('/api-keys')) return Response.json({ ref: cfg.ref, name: 'UniMarket Desarrollo', status: 'ACTIVE_HEALTHY' });
      return Response.json([{ type: 'secret', name: 'default', api_key: 'sb_secret_LOCAL_TEST' }]);
    }
    assert.equal(url.origin, cfg.origin); assert.equal(headers.get('apikey'), 'sb_secret_LOCAL_TEST');
    assert.ok(url.pathname.startsWith('/auth/v1/admin/users'));
    if (init.method === 'POST') { const body = JSON.parse(init.body); assert.equal(body.id, id); assert.equal(body.email_confirm, true); present = true; }
    if (init.method === 'DELETE') { assert.equal(url.pathname.split('/').at(-1), id); present = false; return Response.json({}); }
    return present ? Response.json({ id, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-11-27T00:00:00Z' })
      : Response.json({ code: 'user_not_found', msg: 'User not found' }, { status: 404 });
  } });
  driver.setPhase('preparation');
  await driver.verifyTarget();
  await driver.createAccount('A', id, `a.t034.${manifest.run}@example.com`, 'NOT_A_REAL_PASSWORD'); assert.equal(present, true);
  driver.setPhase('cleanup'); await driver.verifyTarget(); await driver.deleteAccount('A'); assert.equal(present, false);
  assert.equal(calls.filter(row => row.method === 'POST').length, 1);
  assert.equal(calls.filter(row => row.method === 'DELETE').length, 1);
  await driver.close();
});

test('T034: preparación comprueba vacío, acceso público y cinco IDs Auth ausentes antes de crear', async () => {
  for (const count of [0, 1]) {
    const cfg = readInputs(config()); const manifest = newManifest(cfg.origin); const calls = [];
    const driver = createDriver(cfg, { manifest, fetcher: async (input, init = {}) => {
      const url = new URL(String(input)); calls.push({ path: url.pathname, method: init.method ?? 'GET' });
      if (url.origin === 'https://api.supabase.com') {
        if (url.pathname.endsWith('/database/query')) { assert.equal(JSON.parse(init.body).read_only, true); return Response.json([{ members: 0, products: 0, requests: 0 }]); }
        if (url.pathname.endsWith('/api-keys')) return Response.json([{ type: 'secret', api_key: 'sb_secret_LOCAL_TEST' }]);
        return Response.json({ ref: cfg.ref, name: 'UniMarket Desarrollo', status: 'ACTIVE_HEALTHY' });
      }
      if (url.pathname === '/rest/v1/unimarket_public_products') {
        assert.equal(init.method, 'HEAD'); return new Response(null, { headers: { 'Content-Range': `*/${count}` } });
      }
      assert.ok(url.pathname.startsWith('/auth/v1/admin/users/')); assert.equal(init.method ?? 'GET', 'GET');
      return Response.json({ code: 'user_not_found', msg: 'User not found' }, { status: 404 });
    } });
    driver.setPhase('preparation'); await driver.verifyTarget();
    if (count) await assert.rejects(driver.ensureEmpty(), /count_mismatch/); else await driver.ensureEmpty();
    assert.equal(calls.filter(row => row.path.startsWith('/auth/v1/admin/users/')).length, count ? 0 : 5);
    assert.ok(!calls.some(row => row.path === '/auth/v1/admin/users' && row.method === 'POST'));
    await driver.close();
  }
});

test('T034: contrato local coincide con ejecutor, módulos y candidata revisados', async () => {
  const contract = JSON.parse(await readFile(new URL('../scripts/t034-rls-preflight.contract.json', import.meta.url), 'utf8'));
  assert.deepEqual(contract.requiredVariables, ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN']);
  assert.deepEqual(contract.cases, CASES); assert.equal(contract.verifyTargetBeforeEachWritePhase, true);
  assert.equal(contract.sha256, fingerprint(await readFile(new URL('../scripts/t034-rls-preflight.mjs', import.meta.url))));
  for (const file of contract.files) {
    assert.match(file.path, /^(scripts\/t034\/(journal|sql|transport)\.mjs|scripts\/t034-manual\.ps1|apps\/api\/src\/[A-Za-z0-9/_-]+\.ts|package-lock\.json|supabase\/migrations\/20261125000100_product_purchase_requests\.sql)$/);
    assert.equal(fingerprint(await readFile(new URL('../' + file.path, import.meta.url))), file.sha256);
  }
});

test('T034: manifiesto privado y bloqueo impiden nueva corrida tras limpieza parcial', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'unimarket-t034-journal-unit-'));
  try {
    const m = newManifest('https://local-unit.invalid'); const journal = await createJournal(m, { base }); await journal.save();
    await assert.rejects(createJournal(newManifest('https://local-unit.invalid'), { base }), /pending_manifest/);
    m.outcome = 'failed'; m.cleanup = 'partial'; await journal.save(); await journal.releaseIfComplete();
    await assert.rejects(createJournal(newManifest('https://local-unit.invalid'), { base }), /pending_manifest/);
    assert.equal(JSON.parse(await readFile(path.join(journal.directory, 'manifest.json'), 'utf8')).cleanup, 'partial');
    m.outcome = 'passed'; m.cleanup = 'complete'; await journal.save(); await journal.releaseIfComplete();
    const next = newManifest('https://local-unit.invalid'); const second = await createJournal(next, { base });
    next.outcome = 'passed'; next.cleanup = 'complete'; await second.save(); await second.releaseIfComplete();
  } finally {
    assert.ok(path.resolve(base).startsWith(path.resolve(tmpdir()) + path.sep));
    assert.ok(path.basename(base).startsWith('unimarket-t034-journal-unit-'));
    await rm(base, { recursive: true, force: true });
  }
});
