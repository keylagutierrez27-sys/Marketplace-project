-- Administrative authority and append-only audit foundation. No administrator is seeded.
begin;
do $$ begin if to_regclass('unimarket_private.administrators_v1') is not null and obj_description(to_regclass('unimarket_private.administrators_v1'),'pg_class') is distinct from 'unimarket-admin-v1-administrators_v1' then raise exception 'admin_table_collision'; end if; end $$;
create table if not exists unimarket_private.administrators_v1(user_id uuid primary key references auth.users(id),enabled boolean not null default true);
comment on table unimarket_private.administrators_v1 is 'unimarket-admin-v1-administrators_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.administrators_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.administrators_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.administrators_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['user_id','enabled'] then raise exception 'admin_columns_collision'; end if; end $$;
alter table unimarket_private.administrators_v1 enable row level security;
revoke all on unimarket_private.administrators_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.audit_entries_v1') is not null and obj_description(to_regclass('unimarket_private.audit_entries_v1'),'pg_class') is distinct from 'unimarket-admin-v1-audit_entries_v1' then raise exception 'admin_table_collision'; end if; end $$;
create table if not exists unimarket_private.audit_entries_v1(id uuid primary key default pg_catalog.gen_random_uuid(),actor_id uuid not null references auth.users(id),action text not null,target_type text not null,target_id uuid not null,reason text not null check(length(btrim(reason)) between 1 and 2000),before_state jsonb not null,after_state jsonb not null,request_key uuid not null,request jsonb not null,created_at timestamptz not null default pg_catalog.clock_timestamp(),unique(actor_id,request_key));
comment on table unimarket_private.audit_entries_v1 is 'unimarket-admin-v1-audit_entries_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.audit_entries_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.audit_entries_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.audit_entries_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','actor_id','action','target_type','target_id','reason','before_state','after_state','request_key','request','created_at'] then raise exception 'admin_columns_collision'; end if; end $$;
alter table unimarket_private.audit_entries_v1 enable row level security;
revoke all on unimarket_private.audit_entries_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.categories_v1') is not null and obj_description(to_regclass('unimarket_private.categories_v1'),'pg_class') is distinct from 'unimarket-admin-v1-categories_v1' then raise exception 'admin_table_collision'; end if; end $$;
create table if not exists unimarket_private.categories_v1(id uuid primary key default pg_catalog.gen_random_uuid(),name text not null check(length(btrim(name)) between 1 and 80),active boolean not null default true,revision integer not null default 0,created_at timestamptz not null default pg_catalog.clock_timestamp());
comment on table unimarket_private.categories_v1 is 'unimarket-admin-v1-categories_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.categories_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.categories_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.categories_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','name','active','revision','created_at'] then raise exception 'admin_columns_collision'; end if; end $$;
alter table unimarket_private.categories_v1 enable row level security;
revoke all on unimarket_private.categories_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.publication_blocks_v1') is not null and obj_description(to_regclass('unimarket_private.publication_blocks_v1'),'pg_class') is distinct from 'unimarket-admin-v1-publication_blocks_v1' then raise exception 'admin_table_collision'; end if; end $$;
create table if not exists unimarket_private.publication_blocks_v1(product_id uuid primary key references public.unimarket_products(id),active boolean not null,reason text not null,updated_at timestamptz not null default pg_catalog.clock_timestamp());
comment on table unimarket_private.publication_blocks_v1 is 'unimarket-admin-v1-publication_blocks_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.publication_blocks_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.publication_blocks_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.publication_blocks_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['product_id','active','reason','updated_at'] then raise exception 'admin_columns_collision'; end if; end $$;
alter table unimarket_private.publication_blocks_v1 enable row level security;
revoke all on unimarket_private.publication_blocks_v1 from public,anon,authenticated,service_role;
create unique index if not exists unimarket_categories_name_v1 on unimarket_private.categories_v1(lower(name));
do $guard$ begin
 if to_regprocedure('unimarket_private.is_administrator()') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.is_administrator()') and prosrc=$expected$
 select coalesce(unimarket_private.is_demo_member() and (auth.jwt()->>'aal')='aal2' and exists(select 1 from unimarket_private.administrators_v1 a where a.user_id=auth.uid() and a.enabled),false);
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='boolean'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_function_collision'; end if;
 else execute $ddl$create function unimarket_private.is_administrator() returns boolean language sql stable security definer set search_path='' as $body$
 select coalesce(unimarket_private.is_demo_member() and (auth.jwt()->>'aal')='aal2' and exists(select 1 from unimarket_private.administrators_v1 a where a.user_id=auth.uid() and a.enabled),false);
$body$;$ddl$; end if;
end $guard$;
revoke all on function unimarket_private.is_administrator() from public,anon,authenticated,service_role;
grant execute on function unimarket_private.is_administrator() to authenticated;
do $guard$ begin
 if to_regprocedure('public.unimarket_admin_access()') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_admin_access()') and prosrc=$expected$
 select jsonb_build_object('authorized',unimarket_private.is_administrator(),'requires_mfa',coalesce(unimarket_private.is_demo_member() and exists(select 1 from unimarket_private.administrators_v1 a where a.user_id=auth.uid() and a.enabled) and (auth.jwt()->>'aal') is distinct from 'aal2',false));
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'admin_function_collision'; end if;
 else execute $ddl$create function public.unimarket_admin_access() returns jsonb language sql stable security definer set search_path='' as $body$
 select jsonb_build_object('authorized',unimarket_private.is_administrator(),'requires_mfa',coalesce(unimarket_private.is_demo_member() and exists(select 1 from unimarket_private.administrators_v1 a where a.user_id=auth.uid() and a.enabled) and (auth.jwt()->>'aal') is distinct from 'aal2',false));
$body$;$ddl$; end if;
end $guard$;
revoke all on function public.unimarket_admin_access() from public,anon,authenticated,service_role;
grant execute on function public.unimarket_admin_access() to authenticated;
commit;
