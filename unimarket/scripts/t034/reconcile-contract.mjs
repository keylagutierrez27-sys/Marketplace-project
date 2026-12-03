// Shared guards for initial and resumed cleanup; no I/O or network.
import { MIGRATION_HASH, isUuid, ensure } from './journal.mjs';
const aliases = ['A', 'B', 'C', 'D', 'E'];
export function validatePartial(m) {
  ensure(m?.version === 1 && isUuid(m.run) && m.migrationHash === MIGRATION_HASH, 'manifest_invalid');
  ensure(typeof m.targetHash === 'string' && /^[a-f0-9]{64}$/.test(m.targetHash), 'manifest_invalid');
  ensure(m.phase === 'preparation' && m.outcome === 'failed' && m.cleanup === 'not_started' && m.pending === 'members', 'manifest_invalid');
  ensure(Object.keys(m.users).sort().join() === aliases.join(), 'manifest_invalid');
  ensure(aliases.every(a => isUuid(m.users[a].id) && m.users[a].state === 'created'), 'manifest_invalid');
  ensure(new Set(aliases.map(a => m.users[a].id)).size === 5, 'manifest_invalid');
  ensure(m.members.length === 0 && Object.keys(m.products).length === 0 && Object.keys(m.requests).length === 0 &&
    Object.keys(m.attempts).length === 0 && Object.values(m.unexpected).every(v => Array.isArray(v) && v.length === 0), 'manifest_invalid');
  ensure(Object.keys(m.cases).length === 11 && Object.values(m.cases).every(v => v === 'not_run') && m.checks.length === 0, 'manifest_invalid');
}
export function validateAccount(m, alias, user) {
  ensure(user?.id === m.users[alias].id && user.email === `${alias.toLowerCase()}.t034.${m.run}@example.com`, 'identity_mismatch');
  ensure(user.is_anonymous !== true && (!user.phone || user.phone === ''), 'identity_mismatch');
  ensure(Array.isArray(user.identities) && user.identities.length > 0 && user.identities.every(i =>
    i.provider === 'email' && i.user_id === user.id && i.identity_data?.email === user.email), 'identity_mismatch');
}
const ids = m => aliases.map(a => `'${m.users[a].id}'::uuid`).join(',');
export function inspectSql(m) {
  validatePartial(m);
  return `select json_build_object('members',(select coalesce(json_agg(t),'[]'::json) from
    (select user_id,enabled from public.unimarket_demo_members where user_id in (${ids(m)})) t),
    'products',(select count(*) from public.unimarket_products where owner_id in (${ids(m)})),
    'requests',(select count(*) from public.unimarket_purchase_requests where buyer_id in (${ids(m)}) or seller_id in (${ids(m)}))) as inventory;`;
}
export function validateInventory(m, inv) {
  const wanted = aliases.slice(0, 4).map(a => m.users[a].id);
  ensure(inv && [0, '0'].includes(inv.products) && [0, '0'].includes(inv.requests) && Array.isArray(inv.members), 'inventory_mismatch');
  ensure(inv.members.length <= 4 && new Set(inv.members.map(r => r.user_id)).size === inv.members.length &&
    inv.members.every(r => wanted.includes(r.user_id) && r.enabled === true), 'inventory_mismatch');
}
export function cleanupMembersSql(m, found) {
  validatePartial(m); validateInventory(m, { members: found, products: 0, requests: 0 });
  const list = found.length ? found.map(r => `'${r.user_id}'::uuid`).join(',') : 'NULL::uuid';
  // One statement: lock, compare exact observed set and recheck dependencies atomically.
  return `do $t034$ declare n integer; begin
    lock table public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests in share row exclusive mode;
    if exists(select 1 from public.unimarket_products where owner_id in (${ids(m)}))
      or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${ids(m)}) or seller_id in (${ids(m)}))
      or (select count(*) from public.unimarket_demo_members where user_id in (${ids(m)})) <> ${found.length}
      or (select count(*) from public.unimarket_demo_members where user_id in (${list}) and enabled=true) <> ${found.length}
      then raise exception 'T034 reconciliation mismatch'; end if;
    delete from public.unimarket_demo_members where user_id in (${list}) and enabled=true;
    get diagnostics n=row_count; if n<>${found.length} then raise exception 'T034 reconciliation mismatch'; end if;
    end $t034$;`;
}
