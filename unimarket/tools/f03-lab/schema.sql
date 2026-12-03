-- LAB ONLY. Fresh isolated PostgreSQL 17.12 database; never a project migration.
create role anon nologin nosuperuser nobypassrls;
create role f03_authenticator login noinherit nosuperuser nobypassrls
  password 'f03-lab-only-synthetic';
grant anon to f03_authenticator;
create role unimarket_public_reader nologin noinherit nosuperuser nobypassrls;
revoke create on schema public from public;
grant usage on schema public to anon, unimarket_public_reader;

create table public.unimarket_demo_members(user_id uuid primary key, enabled boolean not null);
create table public.unimarket_products(
 id uuid primary key, owner_id uuid not null references public.unimarket_demo_members,
 title text not null, description text not null, category text not null,
 price_amount numeric not null check(price_amount>=0 and price_amount=trunc(price_amount,2)),
 condition_description text not null, is_available boolean not null default true,
 created_at timestamptz not null default '2026-01-01T00:00:00Z'
);
create table public.unimarket_purchase_requests(
 id uuid primary key, product_id uuid not null references public.unimarket_products,
 buyer_id uuid not null references public.unimarket_demo_members,
 seller_id uuid not null references public.unimarket_demo_members,
 status text not null default 'pending'
);
insert into public.unimarket_demo_members values
 ('10000000-0000-4000-8000-000000000001',true),
 ('10000000-0000-4000-8000-000000000002',true),
 ('10000000-0000-4000-8000-000000000003',true),
 ('10000000-0000-4000-8000-000000000004',false);
insert into public.unimarket_products(id,owner_id,title,description,category,price_amount,condition_description,is_available) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Synthetic A','Lab only','Lab',1.23,'Lab',true),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Synthetic H','Lab only','Lab',1.23,'Lab',false),
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','Synthetic B','Lab only','Lab',1.23,'Lab',true),
 ('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000004','Synthetic D','Lab only','Lab',1.23,'Lab',true);
insert into public.unimarket_purchase_requests(id,product_id,buyer_id,seller_id) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001');
alter table public.unimarket_demo_members enable row level security;
alter table public.unimarket_products enable row level security;
alter table public.unimarket_purchase_requests enable row level security;
revoke all on public.unimarket_demo_members,public.unimarket_products,public.unimarket_purchase_requests from public,anon;
grant select(id,owner_id,title,description,category,price_amount,condition_description,is_available,created_at)
 on public.unimarket_products to unimarket_public_reader;
grant select(user_id,enabled) on public.unimarket_demo_members to unimarket_public_reader;
create policy public_reader_enabled_members on public.unimarket_demo_members
 for select to unimarket_public_reader using(enabled);
create policy public_reader_available_products on public.unimarket_products
 for select to unimarket_public_reader using(is_available and exists(
 select 1 from public.unimarket_demo_members m where m.user_id=owner_id and m.enabled));
create view public.unimarket_public_products with(security_barrier=true,security_invoker=false) as
 select p.id,p.title,p.description,p.category,p.price_amount,p.condition_description,p.created_at
 from public.unimarket_products p join public.unimarket_demo_members m on m.user_id=p.owner_id
 where p.is_available and m.enabled;
alter view public.unimarket_public_products owner to unimarket_public_reader;
revoke all on public.unimarket_public_products from public,anon;
grant select on public.unimarket_public_products to anon;
-- No INSERT/UPDATE/DELETE grants to anon or the view reader, including the trigger variant.
