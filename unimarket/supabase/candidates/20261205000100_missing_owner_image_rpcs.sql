-- REVIEW ONLY, NOT APPLIED. Idempotent for exact reviewed definitions; aborts on conflicts.
-- Creates only the reported missing RPC pair. No Storage/table/policy changes.
begin;
do $$ begin
 if to_regprocedure('unimarket_private.is_demo_member()') is null or to_regprocedure('unimarket_private.can_delete_product_image(text)') is null then raise exception 'storage_dependency_missing'; end if;
end; $$;
do $guard$
begin
 if to_regprocedure('public.unimarket_owner_product_images(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_owner_product_images(uuid)') and prosrc=$source$
  select path from public.unimarket_products p cross join lateral unnest(p.image_paths) path
  where p.id=p_product_id and p.owner_id=auth.uid() and unimarket_private.is_demo_member()
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(path,'/',1)=p.id::text;
$source$
  and prosecdef and proretset=true and prorettype='text'::regtype
  and prolang=(select oid from pg_language where lanname='sql') and provolatile='s' and prokind='f' and not proleakproof and not proisstrict and proargnames=array['p_product_id'] and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_owner_product_images(p_product_id uuid)
returns setof text language sql stable security definer set search_path=''
as $$
  select path from public.unimarket_products p cross join lateral unnest(p.image_paths) path
  where p.id=p_product_id and p.owner_id=auth.uid() and unimarket_private.is_demo_member()
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(path,'/',1)=p.id::text;
$$;$definition$;
 end if;
end;
$guard$;

do $guard$
begin
 if to_regprocedure('public.unimarket_detach_product_image(uuid,text)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_detach_product_image(uuid,text)') and prosrc=$source$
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
$source$
  and prosecdef and proretset=false and prorettype='void'::regtype
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v' and prokind='f' and not proleakproof and not proisstrict and proargnames=array['p_product_id','p_path'] and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_detach_product_image(p_product_id uuid,p_path text)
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
$$;$definition$;
 end if;
end;
$guard$;

revoke all on function public.unimarket_owner_product_images(uuid),public.unimarket_detach_product_image(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_owner_product_images(uuid),public.unimarket_detach_product_image(uuid,text) to authenticated;
commit;
