import { validatePartial, validateAccount, validateInventory, inspectSql, cleanupMembersSql } from './t034/reconcile-contract.mjs';
export { validatePartial, validateAccount, validateInventory, inspectSql, cleanupMembersSql } from './t034/reconcile-contract.mjs';
// Cleanup-only recovery of the preserved members_prepare failure. Never runs F01–F11.
import { readFile, writeFile, rename, unlink, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { MIGRATION_HASH, ensure } from './t034/journal.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const aliases = ['A', 'B', 'C', 'D', 'E'];
const providerCodes = new Set(['42601', '42P01', '42703', '42501', '23503', '23505', '23514',
  '25006', '25P02', '57014', 'P0001', 'HostedMutationConsentRequiredError',
  'HostedReadConsentRequiredError', 'invalid_json', 'invalid_request', 'unauthorized', 'forbidden']);
export function providerCode(body) {
  // Never persist arbitrary strings, error messages, details, hints, headers or bodies.
  for (const value of [body?.code, body?.error?.code, body?.error?.name, body?.name]) {
    if (typeof value === 'string' && providerCodes.has(value)) return value;
  }
  return null;
}
export async function reconcile(m, driver, journal) {
  validatePartial(m);
  // All remote reads and identity verification precede the first write.
  await driver.target();
  for (const a of aliases) validateAccount(m, a, await driver.account(m.users[a].id));
  const before = await driver.inventory(); validateInventory(m, before);
  await journal.begin(); // preserves byte-exact original before any remote mutation
  await driver.target(); await journal.progress('members_deleting');
  await driver.removeMembers(before.members);
  const after = await driver.inventory(); validateInventory(m, after); ensure(after.members.length === 0, 'cleanup_partial');
  await journal.progress('members_deleted');
  for (const a of aliases) {
    await driver.target();
    validateAccount(m, a, await driver.account(m.users[a].id));
    const inv = await driver.inventory(); validateInventory(m, inv); ensure(inv.members.length === 0, 'cleanup_partial');
    await journal.progress(`account_${a}_deleting`);
    await driver.removeAccount(m.users[a].id);
    ensure(await driver.account(m.users[a].id, true) === null, 'cleanup_partial');
    await journal.progress(`account_${a}_deleted`);
  }
  await driver.target();
  const final = await driver.inventory(); validateInventory(m, final); ensure(final.members.length === 0, 'cleanup_partial');
  for (const a of aliases) ensure(await driver.account(m.users[a].id, true) === null, 'cleanup_partial');
  await journal.complete({ accountsDeleted: 5, membershipsDeleted: before.members.length, productsDeleted: 0, requestsDeleted: 0 });
  return { category: 'aborted_clean', cleanup: 'complete', accountsDeleted: 5, membershipsDeleted: before.members.length, productsDeleted: 0, requestsDeleted: 0 };
}

export async function main(manifestPath, env = process.env, { resumeCleanupOnly = false, fetcher = globalThis.fetch } = {}) {
  let step = 'local_validation'; let code = null; let status = null;
  let diagnosticPath;
  let resumeJournal;
  const safeError = category => Object.assign(new Error(category), { category });
  try {
    const dir = await realpath(path.dirname(manifestPath)); const temp = await realpath(tmpdir());
    ensure(path.dirname(dir) === temp && /^unimarket-t034-[A-Za-z0-9]+$/.test(path.basename(dir)) && path.basename(manifestPath) === 'manifest.json', 'manifest_invalid');
    manifestPath = path.join(dir, 'manifest.json');
    const raw = await readFile(manifestPath); const m = JSON.parse(raw); validatePartial(m);
    ensure(hash(await readFile(new URL('../supabase/migrations/20261125000100_product_purchase_requests.sql', import.meta.url))) === MIGRATION_HASH, 'manifest_invalid');
    const lockPath = path.join(temp, `unimarket-t034-${m.targetHash}.lock`);
    const lockRaw = await readFile(lockPath); const lock = JSON.parse(lockRaw);
    ensure(lock.run === m.run && lock.directory === path.basename(dir), 'manifest_invalid');
    diagnosticPath = path.join(dir, 'reconciliation-diagnostic.json');
    const unchanged = async () => {
      ensure((await readFile(lockPath)).equals(lockRaw) && (await readFile(manifestPath)).equals(raw), 'manifest_changed');
    };
    const resume = resumeCleanupOnly ? await import('./t034/resume-cleanup.mjs') : null;
    const resumeState = resume ? await resume.loadResumeState(dir, raw) : null;
    if (env.T034_RECONCILE_CHECK_ONLY === '1') return { category: 'ready_for_inputs', remoteExecuted: false };
    const ref = env.UNIMARKET_CONFIRMED_PROJECT_REF; const origin = env.SUPABASE_URL; const pat = env.SUPABASE_ACCESS_TOKEN;
    ensure(typeof ref === 'string' && /^[a-z]{20}$/.test(ref) && origin === `https://${ref}.supabase.co` &&
      typeof pat === 'string' && pat.length > 0 && env.UNIMARKET_TARGET === 'development' && hash(origin) === m.targetHash, 'target_mismatch');
    for (const k of ['SUPABASE_ACCESS_TOKEN','SUPABASE_URL','UNIMARKET_CONFIRMED_PROJECT_REF']) delete env[k];
    if (resume) resumeJournal = await resume.createResumeJournal({ directory: dir, manifestPath, lockPath, raw, lockRaw, manifest: m, state: resumeState });
    const request = async (route, init = {}) => {
      const r = await fetcher(`https://api.supabase.com/v1/projects/${ref}${route}`, { ...init, redirect: 'error', cache: 'no-store',
        signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json' } });
      status = r.status; code = null;
      let body;
      try { body = await r.json(); } catch { code = 'invalid_json'; throw safeError('provider_rejected'); }
      code = providerCode(body);
      if (!r.ok) throw safeError('provider_rejected'); return body;
    };
    const query = async (sql, readOnly) => request('/database/query', { method: 'POST', body: JSON.stringify({ query: sql, read_only: readOnly }) });
    let executionRole;
    const verifyAuthority = async () => {
      step = 'sql_authority';
      const rows = await query(resume.AUTHORITY_SQL, true);
      executionRole = resume.validateAuthority(rows, executionRole);
    };
    let client;
    const target = async () => { step = 'target'; const p = await request(''); ensure(p.name === 'UniMarket Desarrollo' && (p.ref ?? p.id) === ref && p.status === 'ACTIVE_HEALTHY', 'target_mismatch'); };
    await target(); if (resume) await verifyAuthority(); step = 'admin_keys';
    const keys = await request('/api-keys?reveal=true');
    ensure(Array.isArray(keys), 'provider_rejected');
    const modern = keys.filter(k => k.type === 'secret' && k.api_key?.startsWith('sb_secret_'));
    const selected = modern.length === 1 ? modern : keys.filter(k => k.name === 'service_role' && typeof k.api_key === 'string');
    ensure(selected.length === 1, 'admin_key_ambiguous');
    client = createClient(origin, selected[0].api_key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: async (url, init) => {
        const u = new URL(url); ensure(u.origin === origin && /^\/auth\/v1\/admin\/users(?:\/[a-f0-9-]{36})?$/.test(u.pathname), 'target_mismatch');
        ensure(!u.search, 'target_mismatch');
        return fetcher(url, { ...init, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) });
      } } });
    for (const k of keys) k.api_key = null;
    const driver = { target, authority: verifyAuthority,
      async account(id, absent = false) { step = 'account_inspection'; const r = await client.auth.admin.getUserById(id);
        if (absent && r.error?.status === 404 && !r.data?.user) return null;
        if (r.error) { code = providerCode(r.error); status = r.error.status; throw safeError('auth_rejected'); }
        return r.data?.user;
      },
      async inventory() {
        if (resume) await verifyAuthority();
        step = 'inventory';
        const sql = resume ? inspectSql(m).replace(/;$/, ` where (${resume.roleGuard(executionRole)});`) : inspectSql(m);
        const rows = await query(sql, true); ensure(Array.isArray(rows) && rows.length === 1, 'inventory_mismatch'); return rows[0].inventory;
      },
      async removeMembers(found) {
        await unchanged(); if (resume) await verifyAuthority();
        step = 'members_cleanup'; await query(resume ? resume.resumeMembersSql(m, found, executionRole) : cleanupMembersSql(m, found), false);
      },
      async removeAccount(id) { await unchanged(); step = 'account_cleanup'; const r = await client.auth.admin.deleteUser(id, false);
        if (r.error) { code = providerCode(r.error); status = r.error.status; throw safeError('cleanup_partial'); } },
    };
    if (resume) return await resume.resumeCleanupOnly(m, driver, resumeJournal, resumeState);
    const progressPath = path.join(dir, 'reconciliation.json');
    const progress = { status: 'in_progress', originalSha256: hash(raw), step: 'verified_readonly' };
    const journal = {
      async begin() { await unchanged(); await writeFile(path.join(dir, 'manifest.before-reconciliation.json'), raw, { flag: 'wx', mode: 0o600 }); await writeFile(progressPath, JSON.stringify(progress), { flag: 'wx', mode: 0o600 }); },
      async progress(value) { progress.step = value; await writeFile(progressPath, JSON.stringify(progress), { mode: 0o600 }); },
      async complete(counts) {
        await unchanged();
        const clean = structuredClone(m); clean.outcome = 'aborted_clean'; clean.cleanup = 'complete'; clean.phase = 'completed'; clean.pending = null;
        for (const a of aliases) clean.users[a].state = 'deleted';
        clean.reconciliation = { status: 'aborted_clean', originalSha256: hash(raw), functionalCasesExecuted: false, ...counts };
        await writeFile(path.join(dir, 'manifest.reconciled'), JSON.stringify(clean, null, 2), { flag: 'wx', mode: 0o600 });
        await unchanged(); await rename(path.join(dir, 'manifest.reconciled'), manifestPath);
        ensure((await readFile(lockPath)).equals(lockRaw), 'manifest_changed');
        progress.status = 'aborted_clean'; progress.step = 'cleanup_verified'; await writeFile(progressPath, JSON.stringify(progress), { mode: 0o600 });
        await unlink(lockPath);
      },
    };
    return await reconcile(m, driver, journal);
  } catch (error) {
    const categories = ['manifest_invalid','manifest_changed','target_mismatch','identity_mismatch','inventory_mismatch','cleanup_partial',
      'provider_rejected','auth_rejected','admin_key_ambiguous','authority_insufficient','execution_role_changed','backup_mismatch','resume_state_invalid','resume_busy'];
    const category = categories.includes(error?.category) ? error.category : 'reconciliation_stopped';
    if (diagnosticPath && env.T034_RECONCILE_CHECK_ONLY !== '1') {
      // Only the allowlisted provider code; never save response bodies or provider text.
      const diagnostic = resumeCleanupOnly ? { step, category, httpStatus: status, providerCode: code } : { providerCode: code };
      try { await writeFile(resumeCleanupOnly ? path.join(path.dirname(diagnosticPath), 'cleanup-resume-diagnostic.json') : diagnosticPath,
        JSON.stringify(diagnostic), { mode: 0o600 }); } catch { /* preserve original failure */ }
    }
    return { category, step, providerCode: code, httpStatus: status, manifestConserved: true };
  } finally {
    // Only this invocation's auxiliary guard; never remove the original T034 lock on failure.
    if (resumeJournal) { try { await resumeJournal.releaseGuard(); } catch { /* keep guard if ownership cannot be proved */ } }
    for (const k of ['SUPABASE_ACCESS_TOKEN','SUPABASE_URL','UNIMARKET_CONFIRMED_PROJECT_REF']) delete env[k];
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const valid = process.argv.length === 3 || (process.argv.length === 4 && process.argv[3] === '--resume-cleanup-only');
  const result = valid ? await main(process.argv[2], process.env, { resumeCleanupOnly: process.argv[3] === '--resume-cleanup-only' })
    : { category: 'manifest_invalid' };
  console.info(JSON.stringify(result));
  process.exitCode = ['ready_for_inputs', 'aborted_clean'].includes(result.category) ? 0 : 2;
}
