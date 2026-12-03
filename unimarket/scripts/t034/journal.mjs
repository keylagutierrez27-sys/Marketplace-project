import { randomUUID, createHash } from 'node:crypto';
import { mkdtemp, writeFile, rename, open, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const CASES = Object.freeze(Array.from({ length: 11 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`));
export const MIGRATION_HASH = '1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4';
export const isUuid = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value);
export function ensure(value, category = 'case_failed') { if (!value) throw Object.assign(new Error(category), { category }); }
export const fingerprint = value => createHash('sha256').update(value).digest('hex');

export const DIAGNOSTIC_STEPS = Object.freeze(['local_inputs', 'target_project', 'initial_counts', 'public_head',
  'admin_keys', 'admin_auth_probe', 'auth_create', 'auth_login', 'auth_identity', 'members_prepare',
  'technical_changes', 'inventory_read', 'data_api', 'api_request', 'api_bundle', 'api_artifact_write', 'api_import', 'api_listen',
  'business_cleanup', 'auth_delete', 'local_cleanup']);
export const DIAGNOSTIC_CATEGORIES = Object.freeze(['none', 'in_progress', 'ok', 'authentication', 'permissions',
  'endpoint_missing', 'rate_limit', 'provider_error', 'http_rejected', 'dns', 'connectivity', 'timeout', 'tls',
  'request_setup', 'local_permissions', 'local_io', 'tool_missing', 'build_failure', 'module_import_failure', 'listen_failure',
  'malformed_response', 'target_mismatch', 'missing_input', 'count_mismatch', 'case_failed', 'manifest_invalid',
  'pending_manifest', 'execution_failed']);
export const DIAGNOSTIC_CODES = Object.freeze(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT',
  'EHOSTUNREACH', 'ENETUNREACH', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT',
  'UND_ERR_SOCKET', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'EACCES', 'EPERM',
  'ENOENT', 'EADDRINUSE', 'EADDRNOTAVAIL', 'ERR_INVALID_CHAR', 'ERR_INVALID_URL', 'ERR_INVALID_ARG_TYPE', 'INVALID_JSON']);

export function safeDiagnostic(value) {
  if (!value || typeof value !== 'object') return null;
  const integer = n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000 ? n : 0;
  return {
    step: DIAGNOSTIC_STEPS.includes(value.step) ? value.step : 'local_inputs',
    category: DIAGNOSTIC_CATEGORIES.includes(value.category) ? value.category : 'execution_failed',
    code: typeof value.code === 'string' && (DIAGNOSTIC_CODES.includes(value.code) || /^HTTP_[1-5]\d\d$/.test(value.code)) ? value.code : null,
    httpStatus: Number.isInteger(value.httpStatus) && value.httpStatus >= 100 && value.httpStatus <= 599 ? value.httpStatus : null,
    fetchCalls: integer(value.fetchCalls), responses: integer(value.responses),
  };
}

// Inspect structural codes only, never messages, URLs, headers or provider bodies.
export function classifyDiagnostic(error, context = {}) {
  const state = safeDiagnostic(context) ?? safeDiagnostic({});
  if (['execution_failed', 'count_mismatch'].includes(error?.category) &&
    ['dns', 'connectivity', 'timeout', 'tls', 'request_setup', 'local_permissions', 'local_io', 'tool_missing',
      'malformed_response', 'authentication', 'permissions', 'endpoint_missing', 'rate_limit', 'provider_error', 'http_rejected'].includes(state.category)) return state;
  const codes = []; let current = error;
  for (let depth = 0; current && depth < 4; depth++, current = current.cause) {
    if (DIAGNOSTIC_CODES.includes(current.code)) codes.push(current.code);
  }
  const code = codes[0] ?? null;
  let category = 'execution_failed';
  if (['EACCES', 'EPERM'].includes(code)) category = 'local_permissions';
  else if (code === 'ENOENT') category = 'tool_missing';
  else if (state.step === 'api_bundle') category = 'build_failure';
  else if (state.step === 'api_artifact_write') category = 'local_io';
  else if (state.step === 'api_import') category = 'module_import_failure';
  else if (state.step === 'api_listen') category = 'listen_failure';
  else if (state.httpStatus === 401) category = 'authentication';
  else if (state.httpStatus === 403) category = 'permissions';
  else if (state.httpStatus === 404) category = 'endpoint_missing';
  else if (state.httpStatus === 429) category = 'rate_limit';
  else if (state.httpStatus >= 500) category = 'provider_error';
  else if (state.httpStatus >= 400) category = 'http_rejected';
  else if (['ENOTFOUND', 'EAI_AGAIN'].includes(code)) category = 'dns';
  else if (['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'].includes(code)
    || ['AbortError', 'TimeoutError'].includes(error?.name)) category = 'timeout';
  else if (['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'UND_ERR_SOCKET'].includes(code)) category = 'connectivity';
  else if (['DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID'].includes(code)) category = 'tls';
  else if (['ERR_INVALID_CHAR', 'ERR_INVALID_URL', 'ERR_INVALID_ARG_TYPE'].includes(code)) category = 'request_setup';
  else if (error?.diagnosticCategory === 'malformed_response') category = 'malformed_response';
  else if (['target_mismatch', 'missing_input', 'count_mismatch', 'case_failed', 'manifest_invalid', 'pending_manifest'].includes(error?.category)) category = error.category;
  return safeDiagnostic({ ...state, category, code: code ?? (state.httpStatus >= 400 ? `HTTP_${state.httpStatus}` : null) });
}

export function createDiagnostics(onChange = async () => {}) {
  let state = safeDiagnostic({});
  const publish = async () => onChange(safeDiagnostic(state));
  return {
    value: () => safeDiagnostic(state),
    invoked() { state.fetchCalls++; state.httpStatus = null; state.code = null; },
    received(status) { state.responses++; state.httpStatus = status; },
    failure(error) { state = classifyDiagnostic(error, state); return safeDiagnostic(state); },
    async run(step, operation) {
      ensure(DIAGNOSTIC_STEPS.includes(step), 'manifest_invalid');
      state = safeDiagnostic({ ...state, step, category: 'in_progress', code: null, httpStatus: null }); await publish();
      try { const result = await operation(); state.category = 'ok'; await publish(); return result; }
      catch (error) { state = classifyDiagnostic(error, state); await publish(); throw error; }
    },
  };
}

export function newManifest(origin, uuid = randomUUID) {
  return {
    version: 1, run: uuid(), targetHash: fingerprint(origin), migrationHash: MIGRATION_HASH,
    phase: 'local', outcome: 'pending', cleanup: 'not_started',
    users: Object.fromEntries(['A', 'B', 'C', 'D', 'E'].map(alias => [alias, { id: uuid(), state: 'planned' }])),
    members: [], products: {}, requests: {}, attempts: {}, unexpected: { members: [], products: [], requests: [] }, pending: null,
    cases: Object.fromEntries(CASES.map(id => [id, 'not_run'])), checks: [],
  };
}

// Explicit projection: no response bodies, emails, passwords, JWTs or URLs can be persisted.
export function privateProjection(m) {
  ensure(isUuid(m.run) && /^[a-f0-9]{64}$/.test(m.targetHash), 'manifest_invalid');
  ensure(m.migrationHash === MIGRATION_HASH, 'manifest_invalid');
  const status = value => { ensure(['planned', 'inflight', 'created', 'deleted'].includes(value), 'manifest_invalid'); return value; };
  const ids = values => values.map(id => { ensure(isUuid(id), 'manifest_invalid'); return id; });
  const users = Object.fromEntries(Object.entries(m.users).map(([alias, row]) => {
    ensure(['A', 'B', 'C', 'D', 'E'].includes(alias), 'manifest_invalid');
    ids([row.id]); return [alias, { id: row.id, state: status(row.state) }];
  }));
  ensure(Object.keys(users).length === 5 && new Set(Object.values(users).map(row => row.id)).size === 5, 'manifest_invalid');
  const records = (source, allowed) => Object.fromEntries(Object.entries(source).map(([alias, row]) => {
    ensure(allowed.includes(alias), 'manifest_invalid'); ids([row.id]);
    ensure(['A', 'B', 'C', 'D', 'E'].includes(row.actor) && ['api', 'data'].includes(row.channel), 'manifest_invalid');
    return [alias, { id: row.id, actor: row.actor, channel: row.channel }];
  }));
  const attempts = Object.fromEntries(Object.entries(m.attempts).map(([alias, id]) => {
    ensure(['R_A', 'R_R', 'R_H', 'R_N'].includes(alias), 'manifest_invalid'); ids([id]); return [alias, id];
  }));
  ensure(new Set(Object.values(attempts)).size === Object.keys(attempts).length, 'manifest_invalid');
  ensure(['local', 'preparation', 'tests', 'cleanup', 'completed'].includes(m.phase), 'manifest_invalid');
  ensure(['pending', 'passed', 'failed'].includes(m.outcome), 'manifest_invalid');
  ensure(['not_started', 'business_deleted', 'partial', 'complete'].includes(m.cleanup), 'manifest_invalid');
  const cases = Object.fromEntries(CASES.map(id => {
    ensure(['not_run', 'running', 'observed', 'passed', 'failed'].includes(m.cases[id]), 'manifest_invalid'); return [id, m.cases[id]];
  }));
  ensure(m.pending === null || /^(account_[A-E]|members|product_P_[ABHDN]|request_R_[ARHN]|technical|delete_business|delete_user_[A-E])$/.test(m.pending), 'manifest_invalid');
  const checks = m.checks.map(row => {
    ensure(CASES.includes(row.case) && /^[A-Za-z0-9_-]{1,80}$/.test(row.label), 'manifest_invalid');
    ensure(['api', 'data', 'api+data', 'auth', 'control'].includes(row.channel) && ['V', 'I', 'A', 'B', 'C', 'D', 'E'].includes(row.actor), 'manifest_invalid');
    ensure(['passed', 'failed'].includes(row.result), 'manifest_invalid');
    return { case: row.case, label: row.label, channel: row.channel, actor: row.actor, result: row.result };
  });
  return { version: 1, run: m.run, targetHash: m.targetHash, migrationHash: MIGRATION_HASH,
    phase: m.phase, outcome: m.outcome, cleanup: m.cleanup, pending: m.pending,
    diagnostic: safeDiagnostic(m.diagnostic),
    users, members: ids(m.members), products: records(m.products, ['P_A', 'P_B', 'P_H', 'P_D', 'P_N']),
    requests: records(m.requests, ['R_A', 'R_R', 'R_H', 'R_N']), attempts,
    unexpected: Object.fromEntries(['members', 'products', 'requests'].map(key => [key, ids(m.unexpected[key])])), cases, checks };
}

export async function createJournal(manifest, { base = tmpdir() } = {}) {
  privateProjection(manifest);
  const lockPath = path.join(base, `unimarket-t034-${manifest.targetHash}.lock`);
  let lock;
  try { lock = await open(lockPath, 'wx', 0o600); }
  catch (error) { if (error.code === 'EEXIST') ensure(false, 'pending_manifest'); throw error; }
  let directory;
  try {
    directory = await mkdtemp(path.join(base, 'unimarket-t034-'));
    await lock.writeFile(JSON.stringify({ run: manifest.run, directory: path.basename(directory) }));
  } finally { await lock.close(); }
  const target = path.join(directory, 'manifest.json');
  let savedComplete = false;
  return {
    directory,
    async save() {
      const serialized = JSON.stringify(privateProjection(manifest), null, 2);
      await writeFile(path.join(directory, 'manifest.next'), serialized, { mode: 0o600 });
      await rename(path.join(directory, 'manifest.next'), target);
      savedComplete = manifest.outcome === 'passed' && manifest.cleanup === 'complete';
    },
    async releaseIfComplete() { if (savedComplete) await unlink(lockPath); },
  };
}
