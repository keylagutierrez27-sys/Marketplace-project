-- REVIEW ONLY: persistent notices for future request events, no backfill or fixture changes.
-- Does not change T034 functions, hook, migrations or historical artifacts.
begin;
do $$ begin
 if to_regprocedure('unimarket_private.is_demo_member()') is null or to_regclass('public.unimarket_purchase_requests') is null then raise exception 'notice_dependencies_missing';end if;
 if to_regclass('unimarket_private.notices') is not null and obj_description(to_regclass('unimarket_private.notices'),'pg_class') is distinct from 'unimarket-notices-v1' then raise exception 'notice_table_collision';end if;
end; $$;
create table if not exists unimarket_private.notices(
 id uuid primary key default gen_random_uuid(),recipient_id uuid not null references auth.users(id),
 request_id uuid not null references public.unimarket_purchase_requests(id),
 event text not null check(event in('request_created','request_accepted','request_rejected')),
 created_at timestamptz not null default clock_timestamp(),read_at timestamptz,
 unique(recipient_id,request_id,event)
);
comment on table unimarket_private.notices is 'unimarket-notices-v1';
do $$ begin
 if not exists(select 1 from pg_class where oid='unimarket_private.notices'::regclass and relkind='r' and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'notice_owner_collision';end if;
 if exists(select 1 from pg_policy where polrelid='unimarket_private.notices'::regclass) then raise exception 'notice_policy_collision';end if;
end; $$;
alter table unimarket_private.notices enable row level security;
revoke all on unimarket_private.notices from public,anon,authenticated,service_role;
do $guard$ begin
 if to_regprocedure('unimarket_private.record_request_notice()') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.record_request_notice()') and prosrc=$body$
begin
 if tg_op='INSERT' then
  insert into unimarket_private.notices(recipient_id,request_id,event) values(new.seller_id,new.id,'request_created') on conflict(recipient_id,request_id,event) do nothing;
 elsif old.status is distinct from new.status and new.status in ('accepted','rejected') then
  insert into unimarket_private.notices(recipient_id,request_id,event) values(new.buyer_id,new.id,'request_'||new.status) on conflict(recipient_id,request_id,event) do nothing;
 end if;
 return new;
end;
$body$ and prosecdef and proconfig=array['search_path=""']
  and prorettype='trigger'::regtype and proretset=false and proargnames is null
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v' and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'notice_function_collision';end if;
 else
  execute $ddl$create function unimarket_private.record_request_notice() returns trigger language plpgsql  security definer set search_path='' as $body$
begin
 if tg_op='INSERT' then
  insert into unimarket_private.notices(recipient_id,request_id,event) values(new.seller_id,new.id,'request_created') on conflict(recipient_id,request_id,event) do nothing;
 elsif old.status is distinct from new.status and new.status in ('accepted','rejected') then
  insert into unimarket_private.notices(recipient_id,request_id,event) values(new.buyer_id,new.id,'request_'||new.status) on conflict(recipient_id,request_id,event) do nothing;
 end if;
 return new;
end;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function unimarket_private.record_request_notice() from public,anon,authenticated,service_role;
do $guard$ begin
 if to_regprocedure('public.unimarket_own_notices()') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_own_notices()') and prosrc=$body$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501';end if;
 return query select jsonb_build_object('id',n.id,'request_id',n.request_id,'event',n.event,'is_read',n.read_at is not null,'created_at',n.created_at)
 from unimarket_private.notices n where n.recipient_id=auth.uid() order by n.created_at desc,n.id desc limit 100;
end;
$body$ and prosecdef and proconfig=array['search_path=""']
  and prorettype='jsonb'::regtype and proretset=true and proargnames is null
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='s' and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'notice_function_collision';end if;
 else
  execute $ddl$create function public.unimarket_own_notices() returns setof jsonb language plpgsql stable security definer set search_path='' as $body$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501';end if;
 return query select jsonb_build_object('id',n.id,'request_id',n.request_id,'event',n.event,'is_read',n.read_at is not null,'created_at',n.created_at)
 from unimarket_private.notices n where n.recipient_id=auth.uid() order by n.created_at desc,n.id desc limit 100;
end;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function public.unimarket_own_notices() from public,anon,authenticated,service_role;
do $guard$ begin
 if to_regprocedure('public.unimarket_read_notice(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_read_notice(uuid)') and prosrc=$body$
declare n unimarket_private.notices%rowtype;
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501';end if;
 update unimarket_private.notices set read_at=coalesce(read_at,clock_timestamp()) where id=p_notice_id and recipient_id=auth.uid() returning * into n;
 if not found then return null;end if;
 return jsonb_build_object('id',n.id,'request_id',n.request_id,'event',n.event,'is_read',n.read_at is not null,'created_at',n.created_at);
end;
$body$ and prosecdef and proconfig=array['search_path=""']
  and prorettype='jsonb'::regtype and proretset=false and proargnames=array['p_notice_id']
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v' and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'notice_function_collision';end if;
 else
  execute $ddl$create function public.unimarket_read_notice(p_notice_id uuid) returns jsonb language plpgsql  security definer set search_path='' as $body$
declare n unimarket_private.notices%rowtype;
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501';end if;
 update unimarket_private.notices set read_at=coalesce(read_at,clock_timestamp()) where id=p_notice_id and recipient_id=auth.uid() returning * into n;
 if not found then return null;end if;
 return jsonb_build_object('id',n.id,'request_id',n.request_id,'event',n.event,'is_read',n.read_at is not null,'created_at',n.created_at);
end;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function public.unimarket_read_notice(uuid) from public,anon,authenticated,service_role;
do $$ begin
 if exists(select 1 from pg_trigger where tgrelid='public.unimarket_purchase_requests'::regclass and tgname='unimarket_request_notice') then
  if not exists(select 1 from pg_trigger where tgrelid='public.unimarket_purchase_requests'::regclass and tgname='unimarket_request_notice' and tgfoid='unimarket_private.record_request_notice()'::regprocedure
   and tgtype=21 and tgenabled='O' and tgqual is null and tgattr=''::int2vector and tgargs=''::bytea) then raise exception 'notice_trigger_collision';end if;
 else
  create trigger unimarket_request_notice after insert or update on public.unimarket_purchase_requests for each row execute function unimarket_private.record_request_notice();
 end if;
end; $$;
grant execute on function public.unimarket_own_notices(),public.unimarket_read_notice(uuid) to authenticated;
commit;
