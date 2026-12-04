-- REVIEW ONLY. Not applied. Independent of the protected T034 candidates/run.
-- Requires approved migrator authority on auth.users, private schema and Storage.
begin;

-- Fail closed: unknown permissive Storage policies must be reviewed, not overwritten.
do $$
begin
  if exists (select 1 from pg_policy where polrelid = 'storage.objects'::regclass
    and polname not in ('unimarket_images_read','unimarket_images_insert','unimarket_images_delete')) then
    raise exception 'storage_policy_review_required';
  end if;
  if exists (select 1 from storage.buckets where id = 'unimarket-publications'
    and (public or file_size_limit is distinct from 5242880::bigint
      or allowed_mime_types is distinct from array['image/jpeg','image/png']::text[])) then
    raise exception 'storage_bucket_configuration_conflict';
  end if;
end;
$$;

-- Confirmation is provider-controlled; never trust raw_user_meta_data/enabled.
-- Existing memberships, including disabled accounts and historical fixtures, are preserved.
create or replace function unimarket_private.provision_confirmed_member()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and new.email is not null then
    insert into public.unimarket_demo_members(user_id, enabled)
      values (new.id, true) on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function unimarket_private.provision_confirmed_member() from public, anon, authenticated, service_role;
drop trigger if exists unimarket_confirmed_member on auth.users;
create trigger unimarket_confirmed_member after insert or update of email_confirmed_at on auth.users
for each row execute function unimarket_private.provision_confirmed_member();

create or replace function unimarket_private.is_demo_member()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.unimarket_demo_members m join auth.users u on u.id = m.user_id
    where m.user_id = auth.uid() and m.enabled and u.email_confirmed_at is not null
  );
$$;
revoke all on function unimarket_private.is_demo_member() from public, anon, authenticated, service_role;
grant execute on function unimarket_private.is_demo_member() to authenticated;
-- No INSERT/UPDATE/DELETE grant or write policy on memberships for API roles.
revoke insert, update, delete, truncate, references, trigger on public.unimarket_demo_members from public, anon, authenticated, service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('unimarket-publications','unimarket-publications',false,5242880,array['image/jpeg','image/png'])
on conflict (id) do nothing;

-- A narrow read facade: only paths linked to visible products. The seven-field view stays unchanged.
create or replace function public.unimarket_product_images(p_product_id uuid)
returns setof text language sql stable security definer set search_path = ''
as $$
  select path from public.unimarket_products p
  join public.unimarket_demo_members m on m.user_id = p.owner_id
  cross join lateral unnest(p.image_paths) path
  where p.id = p_product_id and p.is_available and m.enabled
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
    and split_part(path,'/',1)=p.id::text;
$$;
revoke all on function public.unimarket_product_images(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unimarket_product_images(uuid) to anon, authenticated;

-- Controlled predicate for Storage RLS; not a general table read capability.
create or replace function unimarket_private.can_access_product_image(p_name text, p_write boolean)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare parts text[]; product public.unimarket_products%rowtype;
begin
  if p_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' then return false; end if;
  parts := string_to_array(p_name, '/');
  begin
    select * into product from public.unimarket_products where id = parts[1]::uuid;
  exception when invalid_text_representation then return false;
  end;
  if not found then return false; end if;
  if p_write then
    return product.owner_id = auth.uid() and unimarket_private.is_demo_member();
  end if;
  return (product.owner_id = auth.uid() and unimarket_private.is_demo_member()) or
    (product.is_available and p_name = any(product.image_paths) and exists (
      select 1 from public.unimarket_demo_members where user_id = product.owner_id and enabled));
end;
$$;
revoke all on function unimarket_private.can_access_product_image(text,boolean) from public, anon, authenticated, service_role;
grant usage on schema unimarket_private to anon;
grant execute on function unimarket_private.can_access_product_image(text,boolean) to anon, authenticated;

create or replace function unimarket_private.can_delete_product_image(p_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  -- Validate before casting. Policy expressions are not guaranteed to short circuit.
  if not unimarket_private.can_access_product_image(p_name,true) then return false; end if;
  return not exists (select 1 from public.unimarket_products
    where id=split_part(p_name,'/',1)::uuid and p_name=any(image_paths));
end;
$$;
revoke all on function unimarket_private.can_delete_product_image(text) from public, anon, authenticated, service_role;
grant execute on function unimarket_private.can_delete_product_image(text) to authenticated;

create or replace function public.unimarket_attach_product_image(p_product_id uuid, p_path text)
returns void language plpgsql security definer set search_path = ''
as $$
declare product public.unimarket_products%rowtype;
begin
  if not unimarket_private.can_access_product_image(p_path,true) then raise exception 'image_forbidden' using errcode='42501'; end if;
  select * into product from public.unimarket_products where id = p_product_id for update;
  if not found or product.owner_id <> auth.uid() or split_part(p_path,'/',1) <> p_product_id::text then
    raise exception 'image_forbidden' using errcode='42501';
  end if;
  if not exists (select 1 from storage.objects where bucket_id='unimarket-publications' and name=p_path and owner_id=auth.uid()::text) then
    raise exception 'image_missing' using errcode='42501';
  end if;
  if p_path = any(product.image_paths) then return; end if;
  if cardinality(product.image_paths) >= 5 then raise exception 'image_limit' using errcode='23514'; end if;
  update public.unimarket_products set image_paths=array_append(image_paths,p_path) where id=p_product_id;
end;
$$;
revoke all on function public.unimarket_attach_product_image(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.unimarket_attach_product_image(uuid,text) to authenticated;

-- Only our policies are recreated, transactionally and repeatably. No UPDATE/upsert policy.
drop policy if exists unimarket_images_read on storage.objects;
create policy unimarket_images_read on storage.objects for select to anon, authenticated
using (bucket_id='unimarket-publications' and unimarket_private.can_access_product_image(name,false));
drop policy if exists unimarket_images_insert on storage.objects;
create policy unimarket_images_insert on storage.objects for insert to authenticated
with check (bucket_id='unimarket-publications' and owner_id=auth.uid()::text and unimarket_private.can_access_product_image(name,true));
drop policy if exists unimarket_images_delete on storage.objects;
create policy unimarket_images_delete on storage.objects for delete to authenticated
using (bucket_id='unimarket-publications' and owner_id=auth.uid()::text and unimarket_private.can_access_product_image(name,true)
  and unimarket_private.can_delete_product_image(name));
grant select on storage.objects to anon;
grant select, insert, delete on storage.objects to authenticated;
commit;
