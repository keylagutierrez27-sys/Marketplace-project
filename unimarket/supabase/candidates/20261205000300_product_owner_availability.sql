-- REVIEW ONLY: owner-controlled visibility, no deletion and no direct UPDATE grant.
begin;
do $guard$
begin
 if to_regprocedure('unimarket_private.is_demo_member()') is null then raise exception 'membership_dependency_missing';end if;
 if to_regprocedure('public.unimarket_product_availability(uuid,boolean)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_product_availability(uuid,boolean)') and prosrc=$body$
declare product public.unimarket_products%rowtype;
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() or p_available is null then raise exception 'forbidden' using errcode='42501';end if;
 select * into product from public.unimarket_products where id=p_product_id and owner_id=auth.uid() for update;
 if not found then raise exception 'forbidden' using errcode='42501';end if;
 update public.unimarket_products set is_available=p_available where id=p_product_id and owner_id=auth.uid() returning * into product;
 return jsonb_build_object('id',product.id,'owner_id',product.owner_id,'title',product.title,'description',product.description,
 'category',product.category,'price_amount',product.price_amount::text,'condition_description',product.condition_description,
 'is_available',product.is_available,'created_at',product.created_at);
end;
$body$
   and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and not proretset
   and proargnames=array['p_product_id','p_available'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'availability_function_collision';end if;
 else
  execute $ddl$create function public.unimarket_product_availability(p_product_id uuid,p_available boolean) returns jsonb language plpgsql security definer set search_path='' as $body$
declare product public.unimarket_products%rowtype;
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() or p_available is null then raise exception 'forbidden' using errcode='42501';end if;
 select * into product from public.unimarket_products where id=p_product_id and owner_id=auth.uid() for update;
 if not found then raise exception 'forbidden' using errcode='42501';end if;
 update public.unimarket_products set is_available=p_available where id=p_product_id and owner_id=auth.uid() returning * into product;
 return jsonb_build_object('id',product.id,'owner_id',product.owner_id,'title',product.title,'description',product.description,
 'category',product.category,'price_amount',product.price_amount::text,'condition_description',product.condition_description,
 'is_available',product.is_available,'created_at',product.created_at);
end;
$body$;$ddl$;
 end if;
end;
$guard$;
revoke all on function public.unimarket_product_availability(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_product_availability(uuid,boolean) to authenticated;
commit;
