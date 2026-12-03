-- REVIEW CANDIDATE ONLY. Remote application is NOT authorized.
-- M01 demo membership; M02 products; M04 structured purchase requests.
begin;

create schema unimarket_private;
revoke all on schema unimarket_private from public, anon, authenticated;
grant usage on schema unimarket_private to authenticated;

create table public.unimarket_demo_members (
  user_id uuid primary key references auth.users(id) on delete restrict,
  enabled boolean not null default false
);

create table public.unimarket_products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.unimarket_demo_members(user_id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 160),
  description text not null check (length(btrim(description)) between 1 and 5000),
  category text not null check (length(btrim(category)) between 1 and 80),
  -- No typmod: numeric(12,2) would round invalid input BEFORE checks/triggers.
  price_amount numeric not null check (
    price_amount >= 0 and price_amount <= 9999999999.99
    and price_amount = trunc(price_amount, 2)
  ),
  condition_description text not null check (length(btrim(condition_description)) between 1 and 200),
  image_paths text[] not null default '{}',
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- Normalize only after checking the original numeric value. SECURITY INVOKER:
-- no table lookup or privilege escalation is needed to transform NEW.
create function unimarket_private.guard_product_values()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.price_amount is null
     or new.price_amount < 0 or new.price_amount > 9999999999.99
     or new.price_amount <> trunc(new.price_amount, 2) then
    raise exception 'Precio inválido: se requieren centavos exactos y rango permitido'
      using errcode = '23514';
  end if;
  -- Range rejects Infinity/NaN as well; only an exact value reaches round().
  new.price_amount := round(new.price_amount, 2);
  new.title := btrim(new.title, chr(32));
  new.description := btrim(new.description, chr(32));
  new.category := btrim(new.category, chr(32));
  new.condition_description := btrim(new.condition_description, chr(32));
  return new;
end;
$$;

revoke all on function unimarket_private.guard_product_values() from public, anon, authenticated;
create trigger unimarket_product_values before insert or update on public.unimarket_products
for each row execute function unimarket_private.guard_product_values();

create table public.unimarket_purchase_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.unimarket_products(id) on delete restrict,
  buyer_id uuid not null default auth.uid() references public.unimarket_demo_members(user_id) on delete restrict,
  seller_id uuid not null references public.unimarket_demo_members(user_id) on delete restrict,
  idempotency_key uuid not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint purchase_participants_distinct check (buyer_id <> seller_id),
  constraint purchase_decision_timestamp check (
    (status = 'pending' and decided_at is null)
    or (status in ('accepted', 'rejected') and decided_at is not null)
  ),
  constraint purchase_idempotency unique (buyer_id, idempotency_key)
);

create index unimarket_products_available_idx on public.unimarket_products(created_at desc) where is_available;
create index unimarket_products_owner_idx on public.unimarket_products(owner_id);
create index unimarket_requests_buyer_idx on public.unimarket_purchase_requests(buyer_id, created_at desc);
create index unimarket_requests_seller_idx on public.unimarket_purchase_requests(seller_id, created_at desc);
create index unimarket_requests_product_idx on public.unimarket_purchase_requests(product_id);

alter table public.unimarket_demo_members enable row level security;
alter table public.unimarket_products enable row level security;
alter table public.unimarket_purchase_requests enable row level security;

-- No automatic registration or grant based on user-editable Auth metadata.
-- Only an authorized operator may populate/disable synthetic demo members later.
create function unimarket_private.is_demo_member()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.unimarket_demo_members m
    where m.user_id = auth.uid() and m.enabled
  );
$$;

create function unimarket_private.guard_request_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  product public.unimarket_products%rowtype;
begin
  if not unimarket_private.is_demo_member() then
    raise exception 'Operación no autorizada' using errcode = '42501';
  end if;
  select * into product from public.unimarket_products where id = new.product_id for share;
  if not found or not product.is_available
     or product.owner_id = auth.uid()
     or not exists (select 1 from public.unimarket_demo_members where user_id = product.owner_id and enabled) then
    raise exception 'Publicación no disponible para solicitud' using errcode = '42501';
  end if;
  new.buyer_id := auth.uid();
  new.seller_id := product.owner_id;
  new.status := 'pending';
  new.created_at := statement_timestamp();
  new.decided_at := null;
  return new;
end;
$$;

create function unimarket_private.product_owner_is_enabled(owner_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select unimarket_private.is_demo_member() and exists (
    select 1 from public.unimarket_demo_members where user_id = owner_user_id and enabled
  );
$$;

create function unimarket_private.guard_request_decision()
-- Only controlled trigger execution may change a pending request.
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not unimarket_private.is_demo_member() or old.seller_id <> auth.uid()
     or old.status <> 'pending' or new.status not in ('accepted', 'rejected') then
    raise exception 'Decisión no autorizada' using errcode = '42501';
  end if;
  if row(new.id, new.product_id, new.buyer_id, new.seller_id, new.idempotency_key, new.created_at)
     is distinct from row(old.id, old.product_id, old.buyer_id, old.seller_id, old.idempotency_key, old.created_at) then
    raise exception 'Los participantes y la solicitud son inmutables' using errcode = '42501';
  end if;
  new.decided_at := statement_timestamp();
  return new;
end;
$$;

revoke all on function unimarket_private.is_demo_member() from public, anon, authenticated;
grant execute on function unimarket_private.is_demo_member() to authenticated;
revoke all on function unimarket_private.product_owner_is_enabled(uuid) from public, anon, authenticated;
grant execute on function unimarket_private.product_owner_is_enabled(uuid) to authenticated;
revoke all on function unimarket_private.guard_request_insert() from public, anon, authenticated;
revoke all on function unimarket_private.guard_request_decision() from public, anon, authenticated;

create trigger unimarket_request_insert before insert on public.unimarket_purchase_requests
for each row execute function unimarket_private.guard_request_insert();
create trigger unimarket_request_decision before update on public.unimarket_purchase_requests
for each row execute function unimarket_private.guard_request_decision();

revoke all on public.unimarket_demo_members, public.unimarket_products, public.unimarket_purchase_requests
from public, anon, authenticated, service_role;
grant select on public.unimarket_demo_members, public.unimarket_products, public.unimarket_purchase_requests to authenticated;
grant insert (title, description, category, price_amount, condition_description)
on public.unimarket_products to authenticated;
grant insert (product_id, idempotency_key) on public.unimarket_purchase_requests to authenticated;
grant update (status) on public.unimarket_purchase_requests to authenticated;

create policy demo_member_read_self on public.unimarket_demo_members
for select to authenticated using (user_id = (select auth.uid()));

create policy product_read_available on public.unimarket_products
for select to authenticated using (
  (select unimarket_private.is_demo_member())
  and (is_available or owner_id = (select auth.uid()))
  and unimarket_private.product_owner_is_enabled(owner_id)
);

create policy product_insert_self on public.unimarket_products
for insert to authenticated with check (
  (select unimarket_private.is_demo_member()) and owner_id = (select auth.uid()) and is_available
);

create policy request_read_participant on public.unimarket_purchase_requests
for select to authenticated using (
  (select unimarket_private.is_demo_member()) and (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()))
);

create policy request_insert_buyer on public.unimarket_purchase_requests
for insert to authenticated with check (
  (select unimarket_private.is_demo_member()) and buyer_id = (select auth.uid())
  and buyer_id <> seller_id and status = 'pending' and decided_at is null
);

create policy request_decide_seller on public.unimarket_purchase_requests
for update to authenticated using (
  (select unimarket_private.is_demo_member()) and seller_id = (select auth.uid()) and status = 'pending'
) with check (
  (select unimarket_private.is_demo_member()) and seller_id = (select auth.uid()) and status in ('accepted', 'rejected')
);

-- T069: a fresh, non-login view owner with minimal SELECT and its own RLS.
-- Never own the view with a table owner/superuser or give anon base privileges.
create role unimarket_public_reader nologin nosuperuser nocreatedb nocreaterole
  noinherit noreplication nobypassrls;
grant usage, create on schema public to unimarket_public_reader;
grant select (id, owner_id, title, description, category, price_amount,
  condition_description, is_available, created_at)
on public.unimarket_products to unimarket_public_reader;
grant select (user_id, enabled) on public.unimarket_demo_members to unimarket_public_reader;
create policy public_reader_enabled_members on public.unimarket_demo_members
for select to unimarket_public_reader using (enabled);
create policy public_reader_available_products on public.unimarket_products
for select to unimarket_public_reader using (
  is_available and exists (
    select 1 from public.unimarket_demo_members m where m.user_id = owner_id and m.enabled
  )
);
create view public.unimarket_public_products
with (security_barrier = true, security_invoker = false) as
select p.id, p.title, p.description, p.category, p.price_amount,
  p.condition_description, p.created_at
from public.unimarket_products p
join public.unimarket_demo_members m on m.user_id = p.owner_id
where p.is_available and m.enabled;
-- Explicit temporary options allow ownership transfer and administration
-- of the view ACL and comment, independently of createrole_self_grant.
grant unimarket_public_reader to current_user with inherit true, set true;
alter view public.unimarket_public_products owner to unimarket_public_reader;
revoke create on schema public from unimarket_public_reader;
revoke all on public.unimarket_public_products from public, anon, authenticated, service_role;
grant select on public.unimarket_public_products to anon, authenticated;
comment on view public.unimarket_public_products is
'Read-only public projection. Owner must be NOLOGIN/NOBYPASSRLS, not a table owner, and never granted to API roles. Verify effective ACL and exposed schemas before application.';

-- Remove the migration operator's temporary self-grant only after finishing
-- the view ACL and comment. The automatic administrative grant may remain.
revoke unimarket_public_reader from current_user;

comment on table public.unimarket_purchase_requests is
'Structured request only. accepted means continue, not agreement acceptance, sale completion or payment.';

commit;
