-- REVIEW ONLY. Not applied. Requires reviewed public_registration_storage increment.
-- Leaves T034, its hook, view and historical fixtures unchanged.
begin;
do $$
declare field text;
begin
  if to_regprocedure('unimarket_private.can_delete_product_image(text)') is null then
    raise exception 'registration_storage_dependency_missing';
  end if;
  foreach field in array array['id','owner_id','is_available','created_at','image_paths'] loop
    if has_column_privilege('authenticated','public.unimarket_products',field,'UPDATE')
       or has_column_privilege('anon','public.unimarket_products',field,'UPDATE') then
      raise exception 'protected_column_privilege_review_required';
    end if;
  end loop;
  if exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polcmd in ('w','*') and polname<>'unimarket_product_update_owner') then
    raise exception 'product_update_policy_review_required';
  end if;
  if exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polname='unimarket_product_update_owner'
    and (polcmd <> 'w' or not polpermissive
      or polroles is distinct from array[(select oid from pg_roles where rolname='authenticated')]
      or pg_get_expr(polqual,polrelid) is distinct from '(unimarket_private.is_demo_member() AND (owner_id = auth.uid()))'
      or pg_get_expr(polwithcheck,polrelid) is distinct from '(unimarket_private.is_demo_member() AND (owner_id = auth.uid()))')) then
    raise exception 'product_update_policy_collision';
  end if;
end;
$$;
grant update(title,description,category,price_amount,condition_description) on public.unimarket_products to authenticated;
do $$
begin
  if not exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polname='unimarket_product_update_owner') then
    create policy unimarket_product_update_owner on public.unimarket_products for update to authenticated
    using (unimarket_private.is_demo_member() and owner_id=auth.uid())
    with check (unimarket_private.is_demo_member() and owner_id=auth.uid());
  end if;
end;
$$;

create or replace function public.unimarket_owner_product_images(p_product_id uuid)
returns setof text language sql stable security definer set search_path=''
as $$
  select path from public.unimarket_products p cross join lateral unnest(p.image_paths) path
  where p.id=p_product_id and p.owner_id=auth.uid() and unimarket_private.is_demo_member()
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(path,'/',1)=p.id::text;
$$;
revoke all on function public.unimarket_owner_product_images(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_owner_product_images(uuid) to authenticated;

create or replace function public.unimarket_detach_product_image(p_product_id uuid,p_path text)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if not unimarket_private.is_demo_member() or p_path is null
    or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
    or split_part(p_path,'/',1)<>p_product_id::text then
    raise exception 'image_forbidden' using errcode='42501';
  end if;
  perform 1 from public.unimarket_products where id=p_product_id and owner_id=auth.uid() for update;
  if not found then raise exception 'image_forbidden' using errcode='42501'; end if;
  update public.unimarket_products set image_paths=array_remove(image_paths,p_path) where id=p_product_id and owner_id=auth.uid();
end;
$$;
revoke all on function public.unimarket_detach_product_image(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_detach_product_image(uuid,text) to authenticated;
commit;
