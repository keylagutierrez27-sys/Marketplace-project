// Resumes only the existing cleanup, never preparation or F01–F11.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ensure } from './journal.mjs';
import { validatePartial, validateAccount, validateInventory, cleanupMembersSql } from './reconcile-contract.mjs';

const aliases = ['A', 'B', 'C', 'D', 'E'];
const hash = b => createHash('sha256').update(b).digest('hex');
const tables = ['unimarket_demo_members', 'unimarket_products', 'unimarket_purchase_requests'];
// Conservative sufficient authority: all table privileges, unfiltered visibility,
// table-owner authority (or superuser), schema and PL/pgSQL usage. No grants.
const authority = `exists(select 1 from pg_roles r where r.rolname=current_user)
 and has_schema_privilege(current_user,'public','USAGE')
 and has_language_privilege(current_user,'plpgsql','USAGE')
 and (select count(*)=3 and bool_and(
   (r.rolsuper or pg_has_role(current_user,c.relowner,'USAGE'))
   and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls
     or (not c.relforcerowsecurity and pg_has_role(current_user,c.relowner,'USAGE')))
   and has_table_privilege(current_user,c.oid,'SELECT')
   and has_table_privilege(current_user,c.oid,'UPDATE')
   and has_table_privilege(current_user,c.oid,'DELETE'))
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 cross join pg_roles r where n.nspname='public' and c.relkind='r'
 and c.relname in (${tables.map(t => `'${t}'`).join(',')}) and r.rolname=current_user)`;
export const AUTHORITY_SQL = `select current_user::text as execution_role, (${authority}) as authorized;`;
export function validateAuthority(rows, expectedRole) {
  ensure(Array.isArray(rows) && rows.length === 1 && typeof rows[0].execution_role === 'string'
    && rows[0].execution_role.length > 0 && rows[0].authorized === true, 'authority_insufficient');
  ensure(!expectedRole || rows[0].execution_role === expectedRole, 'execution_role_changed');
  return rows[0].execution_role; // stays exclusively in memory
}
export function roleGuard(role) {
  ensure(typeof role === 'string' && role.length > 0, 'authority_insufficient');
  // Encode instead of interpolating an identifier or a quoted SQL string.
  return `current_user::text=convert_from(decode('${Buffer.from(role).toString('hex')}','hex'),'UTF8') and (${authority})`;
}
export function resumeMembersSql(m, members, role) {
  return cleanupMembersSql(m, members).replace('begin\n', `begin\n    if not (${roleGuard(role)}) then raise insufficient_privilege; end if;\n`);
}
function validateState(state, originalHash) {
  ensure(state && state.originalSha256 === originalHash && ['in_progress', 'cleanup_verified'].includes(state.status), 'resume_state_invalid');
  ensure(Object.keys(state.accounts ?? {}).sort().join() === aliases.join() &&
    aliases.every(a => ['present', 'deleting', 'absent'].includes(state.accounts[a])), 'resume_state_invalid');
}
export async function loadResumeState(directory, originalRaw) {
  try { await readFile(path.join(directory, 'resume-cleanup.lock')); ensure(false, 'resume_busy'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  // The original copy is read-only, never overwritten or recreated.
  ensure((await readFile(path.join(directory, 'manifest.before-reconciliation.json'))).equals(originalRaw), 'backup_mismatch');
  const old = JSON.parse(await readFile(path.join(directory, 'reconciliation.json'), 'utf8'));
  ensure(old.originalSha256 === hash(originalRaw) && old.status === 'in_progress' &&
    ['members_deleting','members_deleted', ...aliases.flatMap(a => [`account_${a}_deleting`,`account_${a}_deleted`])].includes(old.step), 'resume_state_invalid');
  let state;
  try { state = JSON.parse(await readFile(path.join(directory, 'cleanup-resume.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (state) validateState(state, hash(originalRaw));
  else {
    const match = /^account_([A-E])_(deleting|deleted)$/.exec(old.step);
    state = { originalSha256: hash(originalRaw), status: 'in_progress', step: 'local_validated',
      accounts: Object.fromEntries(aliases.map(a => [a, match && (a < match[1] || a === match[1])
        ? (a < match[1] || match[2] === 'deleted' ? 'absent' : 'deleting') : 'present'])) };
  }
  return state;
}
export async function resumeCleanupOnly(m, driver, journal, state) {
  validatePartial(m); validateState(state, state.originalSha256);
  await driver.target(); await driver.authority();
  // No mutation until all five account IDs and the complete scoped inventory are checked.
  for (const a of aliases) {
    const user = await driver.account(m.users[a].id, true);
    if (user) { ensure(state.accounts[a] !== 'absent', 'identity_mismatch'); validateAccount(m, a, user); }
    else ensure(['deleting', 'absent'].includes(state.accounts[a]), 'identity_mismatch');
  }
  const before = await driver.inventory(); validateInventory(m, before);
  await journal.save('readonly_verified');
  await driver.target(); await driver.authority();
  if (before.members.length > 0) {
    await journal.save('members_deleting'); await driver.removeMembers(before.members);
  }
  let inv = await driver.inventory(); validateInventory(m, inv); ensure(inv.members.length === 0, 'cleanup_partial');
  await journal.save('members_absent');
  let accountsDeleted = 0;
  for (const a of aliases) {
    await driver.target(); await driver.authority();
    inv = await driver.inventory(); validateInventory(m, inv); ensure(inv.members.length === 0, 'cleanup_partial');
    const user = await driver.account(m.users[a].id, true);
    if (user) {
      ensure(state.accounts[a] !== 'absent', 'identity_mismatch');
      validateAccount(m, a, user); state.accounts[a] = 'deleting';
      await journal.save(`account_${a}_deleting`); await driver.removeAccount(m.users[a].id); accountsDeleted++;
      ensure(await driver.account(m.users[a].id, true) === null, 'cleanup_partial');
    } else ensure(['deleting', 'absent'].includes(state.accounts[a]), 'identity_mismatch');
    state.accounts[a] = 'absent'; await journal.save(`account_${a}_absent`);
  }
  await driver.target(); await driver.authority();
  inv = await driver.inventory(); validateInventory(m, inv); ensure(inv.members.length === 0, 'cleanup_partial');
  for (const a of aliases) ensure(await driver.account(m.users[a].id, true) === null, 'cleanup_partial');
  const counts = { accountsDeleted, accountsAbsenceVerified: 5, membershipsDeleted: before.members.length, productsDeleted: 0, requestsDeleted: 0 };
  await journal.complete(counts);
  return { category: 'aborted_clean', cleanup: 'complete', ...counts };
}

export { createCleanupJournal as createResumeJournal } from './cleanup-journal.mjs';
