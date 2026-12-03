import { createClient } from '@supabase/supabase-js';
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { EMPTY_SQL, membershipSql, technicalSql, inventorySql, cleanupSql } from './sql.mjs';
import { ensure, isUuid, createDiagnostics } from './journal.mjs';
import { validateAccount } from './reconcile-contract.mjs';

export const READ_VISIBILITY_SQL = `select current_user::text as execution_role,
 (select count(*)=3 and bool_and(pg_catalog.has_table_privilege(current_user,c.oid,'SELECT')
 and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls or
 (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))))
 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
 where n.nspname='public' and c.relkind='r' and r.rolname=current_user and
 c.relname in ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')) as unfiltered_select;`;

export const INPUTS = Object.freeze(['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN']);
export function readInputs(env) {
  for (const name of [...INPUTS, 'UNIMARKET_CONFIRMED_PROJECT_REF']) {
    ensure(typeof env[name] === 'string' && env[name].trim().length > 0, 'missing_input');
  }
  ensure(env.UNIMARKET_TARGET === 'development' && env.UNIMARKET_ENV_SOURCE === 'process', 'target_mismatch');
  const ref = env.UNIMARKET_CONFIRMED_PROJECT_REF;
  ensure(/^[a-z]{20}$/.test(ref), 'target_mismatch');
  let url;
  try { url = new URL(env.SUPABASE_URL); } catch { ensure(false, 'target_mismatch'); }
  ensure(url.origin === `https://${ref}.supabase.co` && url.pathname === '/' && !url.username && !url.password && !url.search && !url.hash, 'target_mismatch');
  ensure(/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.SUPABASE_PUBLISHABLE_KEY), 'missing_input');
  return { origin: url.origin, ref, key: env.SUPABASE_PUBLISHABLE_KEY, pat: env.SUPABASE_ACCESS_TOKEN };
}

// No retries or redirects; bodies/errors stay in memory and never enter evidence.
export async function requestJson(fetcher, url, init = {}, diagnostic) {
  try {
    const request = { ...init, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) };
    diagnostic?.invoked();
    const response = await fetcher(url, request); diagnostic?.received(response.status);
    const text = await response.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch {
      throw Object.assign(new Error('execution_failed'), { category: 'execution_failed', diagnosticCategory: 'malformed_response', code: 'INVALID_JSON' });
    } }
    const count = response.headers?.get('content-range')?.match(/\/(\d+)$/)?.[1];
    return { status: response.status, data, ...(count === undefined ? {} : { count: Number(count) }) };
  } catch (error) {
    if (error?.category) throw error;
    throw Object.assign(new Error('execution_failed', { cause: error }), { category: 'execution_failed' });
  }
}

export async function buildApi(root) {
  const bundle = await build({ absWorkingDir: root, entryPoints: ['apps/api/src/composition/app.ts'],
    bundle: true, platform: 'node', format: 'esm', target: 'node24', logLevel: 'silent', write: false, metafile: true,
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
  ensure(!Object.keys(bundle.metafile.inputs).some(p => /composition\/server|node-docs|config\/environment|(^|\/)\.env/.test(p)), 'execution_failed');
  return bundle.outputFiles[0].contents;
}

export function createDriver(config, { fetcher = globalThis.fetch, root, directory, manifest, onDiagnostic, bundleBuilder = buildApi, sqlEditorOnly = false } = {}) {
  const sessions = new Map();
  const diagnostic = createDiagnostics(onDiagnostic);
  let phase = 'local'; let verified = false; let server; let apiOrigin;
  const management = async (suffix, init = {}, step = 'target_project') => diagnostic.run(step, async () => {
    if (sqlEditorOnly) {
      ensure(['', '/api-keys?reveal=true', '/database/query'].includes(suffix), 'request_not_allowed');
      if (suffix === '/database/query') ensure(init.method === 'POST' && JSON.parse(init.body).read_only === true, 'manual_sql_required');
      else ensure(!init.method || init.method === 'GET', 'request_not_allowed');
    }
    const result = await requestJson(fetcher, `https://api.supabase.com/v1/projects/${config.ref}${suffix}`, {
      ...init, headers: { Authorization: `Bearer ${config.pat}`, 'Content-Type': 'application/json' },
    }, diagnostic);
    ensure(result.status >= 200 && result.status < 300, 'execution_failed'); return result.data;
  });
  const adminOnly = () => ensure(verified && ['preparation', 'cleanup'].includes(phase), 'execution_failed');
  const sql = async (query, readOnly = false, step = 'inventory_read') => {
    adminOnly();
    if (sqlEditorOnly) {
      ensure(readOnly === true, 'manual_sql_required');
      const roles = await management('/database/query', { method: 'POST', body: JSON.stringify({ query: READ_VISIBILITY_SQL, read_only: true }) }, 'inventory_read');
      ensure(Array.isArray(roles) && roles.length === 1 && roles[0].unfiltered_select === true && typeof roles[0].execution_role === 'string', 'inventory_visibility_unconfirmed');
      const roleHex = Buffer.from(roles[0].execution_role).toString('hex');
      const guard = READ_VISIBILITY_SQL.replace(/^select current_user::text as execution_role,\s*/, '').replace(/ as unfiltered_select;$/, '');
      query = `select q.* from (${query.replace(/;\s*$/, '')}) q where current_user::text=convert_from(decode('${roleHex}','hex'),'UTF8') and (${guard})`;
    }
    return management('/database/query', { method: 'POST', body: JSON.stringify({ query, read_only: readOnly }) }, step);
  };
  const actorHeaders = actor => {
    ensure(actor === 'V' || actor === 'I' || sessions.has(actor), 'missing_input');
    return { apikey: config.key, 'Content-Type': 'application/json',
      ...(actor === 'V' ? {} : { Authorization: `Bearer ${actor === 'I' ? 'invalid-t034-session' : sessions.get(actor)}` }) };
  };
  const adminAuth = async (action, step) => {
    adminOnly();
    const keys = await management('/api-keys?reveal=true', {}, 'admin_keys');
    ensure(Array.isArray(keys), 'execution_failed');
    const modern = keys.filter(row => row.type === 'secret' && typeof row.api_key === 'string' && row.api_key.startsWith('sb_secret_'));
    const legacy = keys.filter(row => row.name === 'service_role' && typeof row.api_key === 'string');
    const choices = modern.length === 1 ? modern : legacy;
    ensure(choices.length === 1, 'missing_input');
    let key = choices[0].api_key;
    const adminFetch = async (input, init) => diagnostic.run(step, async () => {
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
      ensure(url.origin === config.origin && url.pathname.startsWith('/auth/v1/admin/users'), 'target_mismatch');
      if (sqlEditorOnly) {
        const ids = Object.values(manifest.users).map(row => row.id);
        const method = init?.method ?? 'GET';
        ensure(!url.search && ((url.pathname === '/auth/v1/admin/users' && method === 'POST' && ids.includes(JSON.parse(init.body).id))
          || (ids.some(id => url.pathname === `/auth/v1/admin/users/${id}`) && ['GET', 'DELETE'].includes(method))), 'request_not_allowed');
      }
      const request = { ...init, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) };
      diagnostic.invoked(); const response = await fetcher(input, request); diagnostic.received(response.status); return response;
    });
    let client = createClient(config.origin, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: adminFetch },
    });
    try { return await diagnostic.run(step, () => action(client.auth.admin)); }
    finally { key = null; client = null; for (const row of keys) row.api_key = null; }
  };
  const driver = {
    diagnostic: error => error ? diagnostic.failure(error) : diagnostic.value(),
    setPhase(value) { phase = value; verified = false; },
    async verifyTarget() {
      const project = await management('');
      ensure(project?.name === 'UniMarket Desarrollo' && (project.ref ?? project.id) === config.ref && project.status === 'ACTIVE_HEALTHY', 'target_mismatch');
      verified = true;
    },
    async ensureEmpty() {
      const rows = await sql(EMPTY_SQL, true, 'initial_counts');
      ensure(Array.isArray(rows) && rows.length === 1 && ['members', 'products', 'requests'].every(k => Number(rows[0][k]) === 0), 'count_mismatch');
      const publicAccess = await driver.rest('V', 'unimarket_public_products', { method: 'HEAD', query: 'select=id' });
      ensure(publicAccess.status === 200 && publicAccess.count === 0, 'count_mismatch');
      // Resolve/verify admin Auth and planned IDs before any account is created.
      await adminAuth(async admin => {
        for (const row of Object.values(manifest.users)) {
          const found = await admin.getUserById(row.id);
          ensure(found.error?.status === 404 && !found.data?.user, 'count_mismatch');
        }
      }, 'admin_auth_probe');
    },
    async createAccount(alias, id, email, password) {
      ensure(isUuid(id) && /^[abcde]\.t034\.[a-f0-9-]{36}@example\.com$/.test(email), 'execution_failed');
      return adminAuth(async admin => {
        const result = await admin.createUser({ id, email, password, email_confirm: true });
        ensure(!result.error && result.data?.user?.id === id, 'execution_failed');
        return id;
      }, 'auth_create');
    },
    async login(alias, email, password) {
      ensure(verified, 'target_mismatch');
      const result = await diagnostic.run('auth_login', () => requestJson(fetcher, `${config.origin}/auth/v1/token?grant_type=password`, {
        method: 'POST', headers: { apikey: config.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      }, diagnostic));
      ensure(result.status === 200 && typeof result.data?.access_token === 'string' && result.data?.user?.id === manifest.users[alias].id, 'execution_failed');
      // Store only the actor's JWT; never give the admin key to this map/API.
      sessions.set(alias, result.data.access_token);
    },
    async identity(actor) { ensure(verified, 'target_mismatch'); return diagnostic.run('auth_identity', () => requestJson(fetcher, `${config.origin}/auth/v1/user`, { headers: actorHeaders(actor) }, diagnostic)); },
    async inspectAccount(alias) {
      return adminAuth(async admin => {
        const result = await admin.getUserById(manifest.users[alias].id);
        if (result.error?.status === 404 && !result.data?.user) return null;
        ensure(!result.error && result.data?.user?.id === manifest.users[alias].id, 'count_mismatch');
        validateAccount(manifest, alias, result.data.user); return result.data.user;
      }, 'admin_auth_probe');
    },
    async prepareMembers() {
      ensure(!sqlEditorOnly, 'manual_sql_required');
      adminOnly();
      await sql(membershipSql(manifest), false, 'members_prepare');
    },
    async technicalChanges() { ensure(!sqlEditorOnly, 'manual_sql_required'); adminOnly(); await sql(technicalSql(manifest), false, 'technical_changes'); },
    async inventory() {
      adminOnly();
      const rows = await sql(inventorySql(manifest), true);
      ensure(Array.isArray(rows) && rows.length === 1 && rows[0]?.inventory, 'count_mismatch');
      return rows[0].inventory;
    },
    async rest(actor, table, { method = 'GET', query = '', body } = {}) {
      ensure(verified, 'target_mismatch');
      ensure(['unimarket_demo_members', 'unimarket_products', 'unimarket_purchase_requests', 'unimarket_public_products'].includes(table), 'execution_failed');
      return diagnostic.run(method === 'HEAD' && actor === 'V' ? 'public_head' : 'data_api', () => requestJson(fetcher, `${config.origin}/rest/v1/${table}${query ? `?${query}` : ''}`, {
        method, headers: { ...actorHeaders(actor), 'Accept-Profile': 'public', 'Content-Profile': 'public',
          Prefer: method === 'HEAD' ? 'count=exact' : 'return=representation' }, ...(body ? { body: JSON.stringify(body) } : {}),
      }, diagnostic));
    },
    async api(actor, resource, { method = 'GET', body } = {}) {
      ensure(verified, 'target_mismatch');
      ensure(apiOrigin && /^\/(session|products|requests)(?:[/?]|$)/.test(resource), 'execution_failed');
      const headers = actorHeaders(actor); delete headers.apikey;
      const result = await diagnostic.run('api_request', () => requestJson(fetcher, `${apiOrigin}/api/v1${resource}`, {
        method, headers, ...(body ? { body: JSON.stringify(body) } : {}),
      }, diagnostic));
      return result;
    },
    async startApi() {
      ensure(root && directory, 'execution_failed');
      const output = path.join(directory, 'api.mjs');
      const bundle = await diagnostic.run('api_bundle', () => bundleBuilder(root));
      await diagnostic.run('api_artifact_write', () => writeFile(output, bundle, { mode: 0o600 }));
      const { createApp, createApiDependencies } = await diagnostic.run('api_import', () => import(pathToFileURL(output).href));
      const sdkFetch = async (input, init) => {
        const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
        const headers = new Headers(init?.headers ?? input.headers);
        ensure(url.origin === config.origin && (url.pathname === '/auth/v1/user' || url.pathname.startsWith('/rest/v1/')), 'target_mismatch');
        ensure(headers.get('apikey') === config.key, 'execution_failed');
        return fetcher(input, { ...init, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) });
      };
      await diagnostic.run('api_listen', async () => {
        server = createApp(createApiDependencies({ url: config.origin, publishableKey: config.key }, { fetch: sdkFetch }), undefined, { catalogCache: null })
        .listen(0, '127.0.0.1');
      await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
      apiOrigin = `http://127.0.0.1:${server.address().port}`;
      });
    },
    async cleanupBusiness() { ensure(!sqlEditorOnly, 'manual_sql_required'); adminOnly(); await sql(cleanupSql(manifest), false, 'business_cleanup'); },
    async deleteAccount(alias) {
      return adminAuth(async admin => {
        const id = manifest.users[alias].id;
        const found = await admin.getUserById(id);
        ensure(!found.error && found.data?.user?.id === id, 'count_mismatch');
        if (sqlEditorOnly) validateAccount(manifest, alias, found.data.user);
        const removed = await admin.deleteUser(id, false);
        ensure(!removed.error, 'cleanup_partial');
        const absent = await admin.getUserById(id);
        ensure(absent.error?.status === 404 && !absent.data?.user, 'cleanup_partial');
      }, 'auth_delete');
    },
    async close() {
      sessions.clear();
      const closing = server; server = undefined; apiOrigin = undefined;
      if (closing) await new Promise(resolve => { closing.close(resolve); closing.closeAllConnections(); });
    },
  };
  return driver;
}
