-- Ephemeral laboratory only; supplements schema.sql, never a remote migration.
create role authenticated nologin nosuperuser nobypassrls;
create role service_role nologin nosuperuser bypassrls;
create role f03_migrator nologin nosuperuser nocreaterole nobypassrls;
create role f03_unprivileged nologin nosuperuser nocreaterole nobypassrls;
create schema unimarket_private;
revoke all on schema unimarket_private from public,anon,authenticated,service_role,unimarket_public_reader;
grant usage on schema unimarket_private to authenticated;
grant usage,create on schema unimarket_private to f03_migrator;
-- Installation authority only. No DML grant on the view to any API role.
grant trigger on public.unimarket_public_products to f03_migrator;
grant select on public.unimarket_public_products to authenticated;
grant select on public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests to authenticated;
grant insert(title,description,category,price_amount,condition_description) on public.unimarket_products to authenticated;
create policy enabled_product_insert on public.unimarket_products for insert to authenticated
 with check(exists(select 1 from public.unimarket_demo_members m where m.user_id=owner_id and m.enabled));
-- Exercise the candidate's function ACL cleanup, including inherited PUBLIC.
alter default privileges for role f03_migrator in schema unimarket_private
 grant execute on functions to anon,authenticated,service_role,unimarket_public_reader;
