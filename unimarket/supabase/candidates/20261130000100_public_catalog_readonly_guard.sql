-- REVIEW CANDIDATE ONLY. Not applied and not queued in supabase/migrations.
-- Baseline: 20261125000100_product_purchase_requests.sql, SHA-256
-- 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
-- Review the migration identity/authority and existing ACL before any application.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $review$
begin
  if to_regclass('public.unimarket_public_products') is null
     or to_regnamespace('unimarket_private') is null then
    raise exception 'UniMarket baseline objects required' using errcode = '55000';
  end if;
  if not exists (select 1 from pg_catalog.pg_class c
    where c.oid = 'public.unimarket_public_products'::regclass and c.relkind = 'v') then
    raise exception 'UniMarket public catalog must be a view' using errcode = '55000';
  end if;
  if not pg_catalog.has_table_privilege(current_user, 'public.unimarket_public_products', 'TRIGGER')
     or not pg_catalog.has_schema_privilege(current_user, 'unimarket_private', 'CREATE')
     or not pg_catalog.has_schema_privilege(current_user, 'unimarket_private', 'USAGE') then
    raise exception 'UniMarket migration authority required' using errcode = '42501';
  end if;
  if to_regprocedure('unimarket_private.reject_public_product_write()') is not null
     or exists (select 1 from pg_catalog.pg_trigger
       where tgrelid = 'public.unimarket_public_products'::regclass
       and tgname = 'unimarket_public_products_read_only') then
    raise exception 'UniMarket candidate object collision' using errcode = '42710';
  end if;
end;
$review$;

create function unimarket_private.reject_public_product_write()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  raise exception using errcode = '42501', message = 'Public catalog is read-only';
end;
$$;
revoke all on function unimarket_private.reject_public_product_write()
  from public, anon, authenticated, service_role, unimarket_public_reader;

-- Does not grant DML. With anon's unchanged ACL, permission checks reject DML
-- before this function runs. The trigger marks the view as trigger-updatable.
create trigger unimarket_public_products_read_only
instead of insert or update or delete on public.unimarket_public_products
for each row execute function unimarket_private.reject_public_product_write();

commit;
