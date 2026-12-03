// Proposed route only: pure SQL generation; no execution, filesystem, accounts or new run.
import { ensure, isUuid, MIGRATION_HASH } from './journal.mjs';
const aliases=['A','B','C','D','E'];
export function validateSetupManifest(m){
  ensure(m?.version===1 && isUuid(m.run) && m.migrationHash===MIGRATION_HASH,'setup_manifest_invalid');
  ensure(m.phase==='preparation' && m.outcome==='pending' && m.pending==='members','setup_manifest_invalid');
  ensure(Object.keys(m.users??{}).sort().join()===aliases.join()&&aliases.every(a=>isUuid(m.users[a].id)&&m.users[a].state==='created')
    &&new Set(aliases.map(a=>m.users[a].id)).size===5,'setup_manifest_invalid');
  ensure(m.members.length===0&&Object.keys(m.products).length===0&&Object.keys(m.requests).length===0&&Object.keys(m.attempts).length===0
    &&Object.values(m.unexpected).every(v=>Array.isArray(v)&&v.length===0)&&m.checks.length===0
    &&Object.keys(m.cases).length===11&&Object.values(m.cases).every(v=>v==='not_run'),'setup_manifest_invalid');
}
const list=ids=>ids.map(id=>`'${id}'::uuid`).join(',');
export function membershipSetupSql(m){
  validateSetupManifest(m);const all=list(aliases.map(a=>m.users[a].id)),four=list(aliases.slice(0,4).map(a=>m.users[a].id));
  const expected=aliases.map(a=>`('${m.users[a].id}'::uuid,'${a.toLowerCase()}.t034.${m.run}@example.com')`).join(',\n    ');
  return `-- PRIVATE PROPOSAL for one NEW reviewed run, not the closed aborted_clean run.
-- Confirm UniMarket Desarrollo/reference privately in Dashboard. Execute whole transaction.
begin;
set local lock_timeout='5s';
set local statement_timeout='20s';
do $t034_setup$
declare member_count integer; affected integer;
begin
  if current_user<>'postgres' or session_user<>'postgres' then raise exception 'T034_SESSION_MISMATCH'; end if;
  if not coalesce((select count(*)=3 and bool_and(
    pg_catalog.has_table_privilege(current_user,c.oid,'SELECT') and pg_catalog.has_table_privilege(current_user,c.oid,'UPDATE')
    and (r.rolsuper or pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))
    and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))))
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
    where n.nspname='public' and c.relkind='r' and r.rolname=current_user
    and c.relname in ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')),false)
    or not pg_catalog.has_table_privilege(current_user,'public.unimarket_demo_members','INSERT') then
    raise exception 'T034_SETUP_AUTHORITY_INSUFFICIENT';
  end if;
  if not coalesce((select pg_catalog.has_table_privilege(current_user,c.oid,'SELECT')
    and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE')))
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
    where n.nspname='auth' and c.relname='users' and r.rolname=current_user),false) then
    raise exception 'T034_SETUP_AUTH_VISIBILITY_REQUIRED';
  end if;
  lock table public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests in share row exclusive mode;
  if exists(select 1 from pg_catalog.pg_trigger where tgrelid='public.unimarket_demo_members'::regclass and not tgisinternal)
    or exists(select 1 from pg_catalog.pg_rewrite where ev_class='public.unimarket_demo_members'::regclass) then
    raise exception 'T034_SETUP_UNEXPECTED_DEPENDENCY';
  end if;
  perform id from auth.users where id in (${all}) for share;
  if (select count(*) from (values ${expected}) as expected(id,email)
    join auth.users u on u.id=expected.id and u.email=expected.email
    where not coalesce(u.is_anonymous,false) and coalesce(u.phone,'')='')<>5 then
    raise exception 'T034_SETUP_IDENTITY_MISMATCH';
  end if;
  if exists(select 1 from public.unimarket_products where owner_id in (${all}))
    or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${all}) or seller_id in (${all})) then
    raise exception 'T034_SETUP_BUSINESS_ALREADY_EXISTS';
  end if;
  if exists(select 1 from public.unimarket_demo_members where user_id in (${all})
    and (user_id not in (${four}) or enabled is distinct from true)) then
    raise exception 'T034_SETUP_MEMBERSHIP_MISMATCH';
  end if;
  select count(*) into member_count from public.unimarket_demo_members where user_id in (${four});
  if member_count=0 then
    insert into public.unimarket_demo_members(user_id,enabled) values
      ${aliases.slice(0,4).map(a=>`('${m.users[a].id}'::uuid,true)`).join(',')};
    get diagnostics affected=row_count;
    if affected<>4 then raise exception 'T034_SETUP_COUNT_MISMATCH'; end if;
  elsif member_count<>4 then
    raise exception 'T034_SETUP_PARTIAL_RECONCILIATION_REQUIRED';
  end if;
  if (select count(*) from public.unimarket_demo_members where user_id in (${four}) and enabled=true)<>4
    or exists(select 1 from public.unimarket_demo_members where user_id='${m.users.E.id}'::uuid) then
    raise exception 'T034_SETUP_NOT_CONFIRMED';
  end if;
  raise notice 'T034_SETUP_VERIFIED memberships=4 enabled=4 auth_accounts=5 products=0 requests=0';
end $t034_setup$;
commit;
-- Do not resume from NOTICE alone: require COMMIT and the separate read-only verification.
`;
}
export function membershipSetupVerificationSql(m){
  validateSetupManifest(m);const all=list(aliases.map(a=>m.users[a].id)),four=list(aliases.slice(0,4).map(a=>m.users[a].id));
  return `-- READ ONLY after successful COMMIT, same project, same new manifest.
select current_user::text as current_user,session_user::text as session_user,
 (current_user='postgres' and session_user='postgres') as expected_session,
 (select count(*)=3 and bool_and(not c.relrowsecurity or r.rolsuper or r.rolbypassrls
   or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE')))
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
  where n.nspname='public' and c.relkind='r' and r.rolname=current_user
  and c.relname in ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')) as unfiltered_visibility,
 (select count(*) from public.unimarket_demo_members where user_id in (${four}) and enabled=true) as expected_enabled_members,
 (select count(*) from public.unimarket_demo_members where user_id in (${all})) as scoped_members,
 (select count(*) from public.unimarket_demo_members where user_id='${m.users.E.id}'::uuid) as member_e,
 (select count(*) from public.unimarket_products where owner_id in (${all})) as products,
 (select count(*) from public.unimarket_purchase_requests where buyer_id in (${all}) or seller_id in (${all})) as requests,
 (select count(*) from auth.users where id in (${all})) as auth_accounts;
-- Require expected_session=true, unfiltered_visibility=true, enabled/scoped members=4,
-- member_e/products/requests=0, auth_accounts=5. No business rows are returned.
`;
}
