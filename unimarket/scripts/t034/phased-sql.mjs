// Pure rendering only. The controller NEVER executes these mutation statements.
import { ensure, isUuid } from './journal.mjs';
import { membershipSetupSql,membershipSetupVerificationSql } from './sql-editor-membership-setup.mjs';
const aliases=['A','B','C','D','E'];
const lit=id=>{ensure(isUuid(id),'phase_state_invalid');return `'${id}'::uuid`;};
const list=ids=>ids.length?ids.map(lit).join(','):'NULL::uuid';
const all=m=>list(aliases.map(a=>m.users[a].id));
function guard(m){ensure(m.version===2&&aliases.every(a=>isUuid(m.users[a].id)&&m.users[a].state==='created'),'phase_state_invalid');
  ensure(Object.values(m.unexpected).every(ids=>ids.length===0),'unexpected_resources');}
function wrapper(m,body){guard(m);return `-- PRIVATE. Confirm UniMarket Desarrollo/reference in Dashboard. Execute whole transaction.
begin;
set local lock_timeout='5s';
set local statement_timeout='20s';
do $phase$
declare affected integer;
begin
 if current_user<>'postgres' or session_user<>'postgres' then raise exception 'T034_SESSION_MISMATCH'; end if;
 if not coalesce((select count(*)=3 and bool_and(pg_catalog.has_table_privilege(current_user,c.oid,'SELECT')
  and pg_catalog.has_table_privilege(current_user,c.oid,'UPDATE') and pg_catalog.has_table_privilege(current_user,c.oid,'DELETE')
  and (r.rolsuper or pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))
  and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls or(not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))))
 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
 where n.nspname='public' and c.relkind='r' and r.rolname=current_user
 and c.relname in ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')),false) then raise exception 'T034_SQL_AUTHORITY_REQUIRED'; end if;
 lock table public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests in share row exclusive mode;
 ${body}
end $phase$;
commit;
-- Run the matching verification SELECT; NOTICE alone is not confirmation.
`;}
function sets(m){const products=Object.values(m.products).map(r=>r.id),requests=Object.values(m.requests).map(r=>r.id),members=aliases.slice(0,4).map(a=>m.users[a].id);
  ensure(products.length<=5&&requests.length<=4&&new Set(products).size===products.length&&new Set(requests).size===requests.length,'phase_state_invalid');
  return {p:list(products),r:list(requests),u:all(m),members:list(members),np:products.length,nr:requests.length};}
function exact(m){const x=sets(m);return `if (select count(*) from public.unimarket_products where owner_id in (${x.u}))<>${x.np}
 or (select count(*) from public.unimarket_products where id in (${x.p}) and owner_id in (${x.members}))<>${x.np}
 or (select count(*) from public.unimarket_purchase_requests where buyer_id in (${x.u}) or seller_id in (${x.u}) or product_id in (${x.p}))<>${x.nr}
 or (select count(*) from public.unimarket_purchase_requests where id in (${x.r}) and product_id in (${x.p}) and buyer_id in (${x.members}) and seller_id in (${x.members}))<>${x.nr}
 or (select count(*) from public.unimarket_demo_members where user_id in (${x.u}))<>4
 or (select count(*) from public.unimarket_demo_members where user_id in (${x.members}))<>4 then raise exception 'T034_EXACT_SET_REQUIRED'; end if;`;}
export function verificationSql(m){guard(m);return `-- READ ONLY; same project after COMMIT. Controller independently rechecks live inventory.
select current_user::text as current_user,session_user::text as session_user,
 (current_user='postgres' and session_user='postgres') as expected_session,
 (select count(*)=3 and bool_and(not c.relrowsecurity or r.rolsuper or r.rolbypassrls
  or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE')))
 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace cross join pg_catalog.pg_roles r
 where n.nspname='public' and c.relkind='r' and r.rolname=current_user
 and c.relname in ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')) as unfiltered_visibility,
 (select count(*) from public.unimarket_demo_members where user_id in (${all(m)})) as members,
 (select count(*) from public.unimarket_products where owner_id in (${all(m)})) as products,
 (select count(*) from public.unimarket_purchase_requests where buyer_id in (${all(m)}) or seller_id in (${all(m)})) as requests,
 (select count(*) from auth.users where id in (${all(m)})) as auth_accounts;
`;}
export function phaseSqlBundle(m,kind,{expectEmpty=false}={}){guard(m);
  if(kind==='members'){const shadow={...m,version:1,outcome:'pending',pending:'members'};return {sql:membershipSetupSql(shadow),verify:membershipSetupVerificationSql(shadow)};}
  if(kind==='technical'){
    ensure(Object.keys(m.products).length===4&&Object.keys(m.requests).length===3,'phase_state_invalid');
    const ph=lit(m.products.P_H.id),a=lit(m.users.A.id),d=lit(m.users.D.id);
    const sql=wrapper(m,`if not exists(select 1 from pg_catalog.pg_trigger where tgrelid='public.unimarket_products'::regclass
 and tgname='unimarket_product_values' and tgfoid='unimarket_private.guard_product_values()'::regprocedure and tgtype=23 and tgenabled='O')
 or exists(select 1 from pg_catalog.pg_trigger where tgrelid in ('public.unimarket_demo_members'::regclass,'public.unimarket_products'::regclass) and not tgisinternal and (tgtype & 16)=16
 and not (tgrelid='public.unimarket_products'::regclass and tgname='unimarket_product_values'
 and tgfoid='unimarket_private.guard_product_values()'::regprocedure and tgtype=23 and tgenabled='O'))
 or exists(select 1 from pg_catalog.pg_rewrite where ev_class in ('public.unimarket_demo_members'::regclass,'public.unimarket_products'::regclass)) then raise exception 'T034_UNEXPECTED_UPDATE_DEPENDENCY'; end if;
 ${exact(m)}
 if not exists(select 1 from public.unimarket_products where id=${ph} and owner_id=${a}) then raise exception 'T034_OWNER_REQUIRED'; end if;
 if (select count(*) from public.unimarket_demo_members where user_id in (${list(aliases.slice(0,3).map(k=>m.users[k].id))}) and enabled=true)<>3 then raise exception 'T034_MEMBER_STATE_REQUIRED'; end if;
 if exists(select 1 from public.unimarket_products where id=${ph} and is_available=true)
 and exists(select 1 from public.unimarket_demo_members where user_id=${d} and enabled=true) then
 update public.unimarket_products set is_available=false where id=${ph} and owner_id=${a} and is_available=true;
 get diagnostics affected=row_count; if affected<>1 then raise exception 'T034_COUNT_MISMATCH'; end if;
 update public.unimarket_demo_members set enabled=false where user_id=${d} and enabled=true;
 get diagnostics affected=row_count; if affected<>1 then raise exception 'T034_COUNT_MISMATCH'; end if;
 elsif not (exists(select 1 from public.unimarket_products where id=${ph} and is_available=false)
 and exists(select 1 from public.unimarket_demo_members where user_id=${d} and enabled=false)) then raise exception 'T034_PARTIAL_TECHNICAL_CHANGE'; end if;
 if not exists(select 1 from public.unimarket_products where id=${ph} and owner_id=${a} and is_available=false)
 or not exists(select 1 from public.unimarket_demo_members where user_id=${d} and enabled=false) then raise exception 'T034_TECHNICAL_NOT_CONFIRMED'; end if;`);
    const verify=verificationSql(m).replace(/;\n$/,`,\n (select is_available=false from public.unimarket_products where id=${ph}) as hidden,
 (select enabled=false from public.unimarket_demo_members where user_id=${d}) as disabled;\n`);
    return {sql,verify};
  }
  ensure(kind==='cleanup','phase_state_invalid');const x=sets(m);
  if(expectEmpty){
    // No DELETE at all: an initially empty abort must never expand into deleting newly appearing rows.
    const sql=wrapper(m,`if exists(select 1 from public.unimarket_demo_members where user_id in (${x.u}))
 or exists(select 1 from public.unimarket_products where owner_id in (${x.u}))
 or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${x.u}) or seller_id in (${x.u}) or product_id in (${x.p})) then
 raise exception 'T034_EMPTY_SNAPSHOT_CHANGED'; end if;`);
    return {sql,verify:verificationSql(m)};
  }
  const sql=wrapper(m,`if exists(select 1 from pg_catalog.pg_trigger where tgrelid in ('public.unimarket_demo_members'::regclass,'public.unimarket_products'::regclass,'public.unimarket_purchase_requests'::regclass) and not tgisinternal and (tgtype & 8)=8)
 or exists(select 1 from pg_catalog.pg_rewrite where ev_class in ('public.unimarket_demo_members'::regclass,'public.unimarket_products'::regclass,'public.unimarket_purchase_requests'::regclass))
 or exists(select 1 from pg_catalog.pg_constraint where contype='f' and confrelid in ('public.unimarket_demo_members'::regclass,'public.unimarket_products'::regclass,'public.unimarket_purchase_requests'::regclass) and confdeltype not in ('a','r')) then raise exception 'T034_UNEXPECTED_DELETE_DEPENDENCY'; end if;
 if exists(select 1 from public.unimarket_demo_members where user_id in (${x.u}))
 or exists(select 1 from public.unimarket_products where owner_id in (${x.u}))
 or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${x.u}) or seller_id in (${x.u}) or product_id in (${x.p})) then
 ${exact(m)}
 delete from public.unimarket_purchase_requests where id in (${x.r}) and product_id in (${x.p}) and buyer_id in (${x.members}) and seller_id in (${x.members});
 get diagnostics affected=row_count; if affected<>${x.nr} then raise exception 'T034_COUNT_MISMATCH'; end if;
 delete from public.unimarket_products where id in (${x.p}) and owner_id in (${x.members});
 get diagnostics affected=row_count; if affected<>${x.np} then raise exception 'T034_COUNT_MISMATCH'; end if;
 delete from public.unimarket_demo_members where user_id in (${x.members});
 get diagnostics affected=row_count; if affected<>4 then raise exception 'T034_COUNT_MISMATCH'; end if;
 end if;
 if exists(select 1 from public.unimarket_demo_members where user_id in (${x.u}))
 or exists(select 1 from public.unimarket_products where owner_id in (${x.u}))
 or exists(select 1 from public.unimarket_purchase_requests where buyer_id in (${x.u}) or seller_id in (${x.u}) or product_id in (${x.p})) then raise exception 'T034_ABSENCE_NOT_CONFIRMED'; end if;`);
  return {sql,verify:verificationSql(m)};
}
