// Pure SQL generation. No network, filesystem access or execution.
import { validatePartial } from './reconcile-contract.mjs';
const aliases=['A','B','C','D','E'];
const list=ids=>ids.map(id=>`'${id}'::uuid`).join(',');
const tableNames="'unimarket_demo_members','unimarket_products','unimarket_purchase_requests'";
const visibility=`(not c.relrowsecurity or r.rolsuper or r.rolbypassrls
  or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE')))`;
export function sqlEditorMemberships(m) {
  validatePartial(m);
  const all=list(aliases.map(a=>m.users[a].id)),members=list(aliases.slice(0,4).map(a=>m.users[a].id));
  const expected=aliases.map(a=>`('${m.users[a].id}'::uuid,'${a.toLowerCase()}.t034.${m.run}@example.com')`).join(',\n    ');
  return `-- PRIVATE: exact UUIDs from the preserved manifest. Keep outside Git.
-- REVIEW ONLY; not executed by the generator. No Auth deletion or privilege changes.
-- Before execution, confirm UniMarket Desarrollo and its reference privately in Dashboard.
-- SQL session/database name alone does not identify the Supabase project.
-- Run this complete transaction, never a selected DELETE fragment.
begin;
set local lock_timeout='5s';
set local statement_timeout='20s';
do $t034$
declare before_count integer; removed_count integer;
begin
  if current_user <> 'postgres' or session_user <> 'postgres' then
    raise exception 'T034_SESSION_MISMATCH';
  end if;
  if not coalesce((select count(*)=3 and bool_and(
      pg_catalog.has_table_privilege(current_user,c.oid,'SELECT')
      and pg_catalog.has_table_privilege(current_user,c.oid,'UPDATE')
      and (r.rolsuper or pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))
      and ${visibility})
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    cross join pg_catalog.pg_roles r where n.nspname='public' and c.relkind='r'
    and c.relname in (${tableNames}) and r.rolname=current_user),false)
    or not pg_catalog.has_table_privilege(current_user,'public.unimarket_demo_members','DELETE')
    or not pg_catalog.has_schema_privilege(current_user,'public','USAGE') then
    raise exception 'T034_AUTHORITY_INSUFFICIENT';
  end if;
  if not coalesce((select pg_catalog.has_table_privilege(current_user,c.oid,'SELECT') and ${visibility}
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    cross join pg_catalog.pg_roles r where n.nspname='auth' and c.relname='users' and r.rolname=current_user),false) then
    raise exception 'T034_AUTH_INSPECTION_NOT_AUTHORIZED';
  end if;
  -- Freeze business writes for the short guarded transaction; no data outside these IDs is changed.
  lock table public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests
    in share row exclusive mode;
  -- Check after taking locks so DDL cannot add a destructive trigger/FK between check and DELETE.
  if exists(select 1 from pg_catalog.pg_trigger where tgrelid='public.unimarket_demo_members'::regclass and not tgisinternal)
    or exists(select 1 from pg_catalog.pg_rewrite where ev_class='public.unimarket_demo_members'::regclass)
    or exists(select 1 from pg_catalog.pg_constraint where contype='f'
      and confrelid='public.unimarket_demo_members'::regclass and confdeltype not in ('a','r')) then
    raise exception 'T034_UNEXPECTED_DEPENDENCY';
  end if;
  perform id from auth.users where id in (${all}) for share;
  if (select count(*) from (values
    ${expected}
    ) as expected(id,email) join auth.users u on u.id=expected.id and u.email=expected.email
      where not coalesce(u.is_anonymous,false) and coalesce(u.phone,'')='') <> 5 then
    raise exception 'T034_SYNTHETIC_IDENTITY_MISMATCH';
  end if;
  if exists(select 1 from public.unimarket_products where owner_id in (${all}))
    or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${all}) or seller_id in (${all})) then
    raise exception 'T034_BUSINESS_RESOURCES_FOUND';
  end if;
  if exists(select 1 from public.unimarket_demo_members where user_id in (${all})
      and (user_id not in (${members}) or enabled is distinct from true)) then
    raise exception 'T034_UNEXPECTED_MEMBERSHIP';
  end if;
  select count(*) into before_count from public.unimarket_demo_members where user_id in (${members});
  if before_count < 0 or before_count > 4 then raise exception 'T034_COUNT_MISMATCH'; end if;
  delete from public.unimarket_demo_members where user_id in (${members}) and enabled=true;
  get diagnostics removed_count=row_count;
  if removed_count <> before_count or exists(select 1 from public.unimarket_demo_members where user_id in (${all})) then
    raise exception 'T034_MEMBERSHIP_ABSENCE_NOT_CONFIRMED';
  end if;
  if exists(select 1 from public.unimarket_products where owner_id in (${all}))
    or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${all}) or seller_id in (${all})) then
    raise exception 'T034_BUSINESS_RESOURCES_FOUND';
  end if;
  raise notice 'T034_MEMBERS_CLEAN removed=% memberships=0 products=0 requests=0 auth_deleted=0', removed_count;
end $t034$;
commit;
-- After a successful COMMIT, run the separate verification SELECT in the same project.
-- On ANY error: stop; the transaction must be rolled back. Do not delete Auth accounts.
`;
}
export function sqlEditorVerifyMemberships(m) {
  validatePartial(m);const all=list(aliases.map(a=>m.users[a].id));
  return `-- READ ONLY. Exact same five UUIDs. Run after confirmed successful COMMIT.
select current_user::text as current_user, session_user::text as session_user,
 (current_user='postgres' and session_user='postgres') as expected_session,
 (select count(*)=3 and bool_and(${visibility})
 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
 cross join pg_catalog.pg_roles r where n.nspname='public' and c.relkind='r'
 and c.relname in (${tableNames}) and r.rolname=current_user) as unfiltered_visibility,
 (select count(*) from public.unimarket_demo_members where user_id in (${all})) as memberships_remaining,
 (select count(*) from public.unimarket_products where owner_id in (${all})) as products_remaining,
 (select count(*) from public.unimarket_purchase_requests where buyer_id in (${all}) or seller_id in (${all})) as requests_remaining,
 (select count(*) from auth.users where id in (${all})) as auth_accounts_remaining;
-- Accept only expected_session=true, unfiltered_visibility=true,
-- memberships/products/requests=0 and auth_accounts_remaining=5.
`;
}
