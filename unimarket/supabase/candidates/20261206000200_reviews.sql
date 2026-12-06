-- REVIEWED INCREMENT: ratings only. No changes to prior candidates, T034, payment or cache.
begin;
do $$ begin
 if to_regclass('unimarket_private.operations_v1') is null or to_regprocedure('public.unimarket_public_profile(uuid)') is null then raise exception 'review_dependencies_missing'; end if;
 if to_regclass('unimarket_private.reviews_v1') is not null and obj_description(to_regclass('unimarket_private.reviews_v1'),'pg_class') is distinct from 'unimarket-reviews-v1' then raise exception 'review_table_collision'; end if;
end $$;
create table if not exists unimarket_private.reviews_v1 (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 operation_id uuid not null references unimarket_private.operations_v1(id),
 author_id uuid not null references auth.users(id),
 recipient_id uuid not null references auth.users(id),
 stars integer not null check(stars between 1 and 5),
 created_at timestamptz not null default pg_catalog.clock_timestamp(),
 unique(operation_id,author_id),check(author_id<>recipient_id)
);
comment on table unimarket_private.reviews_v1 is 'unimarket-reviews-v1';
do $$ begin
 if exists(select 1 from pg_policy where polrelid='unimarket_private.reviews_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.reviews_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'review_owner_or_policy_collision'; end if;
 if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.reviews_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','operation_id','author_id','recipient_id','stars','created_at'] then raise exception 'review_columns_collision'; end if;
end $$;
alter table unimarket_private.reviews_v1 enable row level security;
revoke all on unimarket_private.reviews_v1 from public,anon,authenticated,service_role;
create index if not exists unimarket_reviews_recipient_v1 on unimarket_private.reviews_v1(recipient_id);
do $guard$ begin
 if to_regprocedure('public.unimarket_own_review(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_own_review(uuid)') and prosrc=$source$
 select jsonb_build_object('id',r.id,'agreement_id',r.operation_id,'stars',r.stars,'created_at',r.created_at)
 from unimarket_private.reviews_v1 r where r.operation_id=p_operation_id and r.author_id=auth.uid() and unimarket_private.is_demo_member();
$source$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and not proretset and proowner=(select oid from pg_roles where rolname=current_user) and prolang=(select oid from pg_language where lanname='sql')) then raise exception 'review_function_collision'; end if;
 else
  execute $ddl$create function public.unimarket_own_review(p_operation_id uuid) returns jsonb language sql stable security definer set search_path='' as $body$
 select jsonb_build_object('id',r.id,'agreement_id',r.operation_id,'stars',r.stars,'created_at',r.created_at)
 from unimarket_private.reviews_v1 r where r.operation_id=p_operation_id and r.author_id=auth.uid() and unimarket_private.is_demo_member();
$body$;$ddl$;
 end if;
end $guard$;
revoke all on function public.unimarket_own_review(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_own_review(uuid) to authenticated;
do $guard$ begin
 if to_regprocedure('public.unimarket_review(uuid,integer)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_review(uuid,integer)') and prosrc=$source$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='40001',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='40001',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$source$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and not proretset and proowner=(select oid from pg_roles where rolname=current_user) and prolang=(select oid from pg_language where lanname='plpgsql')) then raise exception 'review_function_collision'; end if;
 else
  execute $ddl$create function public.unimarket_review(p_operation_id uuid,p_stars integer) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='40001',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='40001',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$body$;$ddl$;
 end if;
end $guard$;
revoke all on function public.unimarket_review(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_review(uuid,integer) to authenticated;
do $guard$ begin
 if to_regprocedure('public.unimarket_reputation(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_reputation(uuid)') and prosrc=$source$
 select case when public.unimarket_public_profile(p_user_id) is null then null else
 (select jsonb_build_object('count',count(*),'average',round(avg(stars),2)) from unimarket_private.reviews_v1 where recipient_id=p_user_id) end;
$source$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and not proretset and proowner=(select oid from pg_roles where rolname=current_user) and prolang=(select oid from pg_language where lanname='sql')) then raise exception 'review_function_collision'; end if;
 else
  execute $ddl$create function public.unimarket_reputation(p_user_id uuid) returns jsonb language sql stable security definer set search_path='' as $body$
 select case when public.unimarket_public_profile(p_user_id) is null then null else
 (select jsonb_build_object('count',count(*),'average',round(avg(stars),2)) from unimarket_private.reviews_v1 where recipient_id=p_user_id) end;
$body$;$ddl$;
 end if;
end $guard$;
revoke all on function public.unimarket_reputation(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_reputation(uuid) to anon,authenticated;
commit;
