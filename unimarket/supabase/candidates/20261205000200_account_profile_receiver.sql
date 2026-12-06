-- REVIEW ONLY, NOT APPLIED. RF-05/13/33. Does not change T034 objects or process money.
-- No receiver sharing until accepted-agreement authorization exists.
begin;
do $$ begin
 if to_regprocedure('unimarket_private.is_demo_member()') is null then raise exception 'membership_dependency_missing'; end if;
 if to_regclass('unimarket_private.profiles') is not null and obj_description(to_regclass('unimarket_private.profiles'),'pg_class') is distinct from 'unimarket-account-v1-profiles' then raise exception 'profiles_collision'; end if;
 if to_regclass('unimarket_private.receivers') is not null and obj_description(to_regclass('unimarket_private.receivers'),'pg_class') is distinct from 'unimarket-account-v1-receivers' then raise exception 'receivers_collision'; end if;
end; $$;
create table if not exists unimarket_private.profiles (
 user_id uuid primary key references auth.users(id),
 name text not null check(name=btrim(name,' ') and char_length(name) between 1 and 160),
 school text not null check(school=btrim(school,' ') and char_length(school) between 1 and 80),
 description text not null check(description=btrim(description,' ') and char_length(description)<=5000)
);
comment on table unimarket_private.profiles is 'unimarket-account-v1-profiles';
create table if not exists unimarket_private.receivers (
 user_id uuid primary key references auth.users(id),
 method text not null check(method in ('Yape','Plin','Transferencia')),
 holder text not null check(holder=btrim(holder,' ') and char_length(holder) between 1 and 160),
 destination text not null check(destination=btrim(destination,' ') and char_length(destination) between 1 and 200)
);
comment on table unimarket_private.receivers is 'unimarket-account-v1-receivers';
do $$
declare relation regclass; expected text[];
begin
 foreach relation in array array['unimarket_private.profiles'::regclass,'unimarket_private.receivers'::regclass] loop
  if exists(select 1 from pg_policy where polrelid=relation) then raise exception 'account_policy_collision'; end if;
  if not exists(select 1 from pg_class where oid=relation and relowner=(select oid from pg_roles where rolname=current_user) and relkind='r') then raise exception 'account_owner_collision'; end if;
  expected := case when relation='unimarket_private.profiles'::regclass then array['user_id','name','school','description'] else array['user_id','method','holder','destination'] end;
  if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid=relation and attnum>0 and not attisdropped) is distinct from expected then raise exception 'account_column_collision'; end if;
 end loop;
end; $$;
alter table unimarket_private.profiles enable row level security;
alter table unimarket_private.receivers enable row level security;
revoke all on unimarket_private.profiles,unimarket_private.receivers from public,anon,authenticated,service_role;
-- No table policy/grant: API roles can use only these narrowly authorized RPCs.
do $guard$
begin
 if to_regprocedure('public.unimarket_public_profile(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_public_profile(uuid)') and prosrc=$source$
 select jsonb_build_object('user_id',p.user_id,'name',p.name,'school',p.school,'description',p.description,'email_verified',true)
 from unimarket_private.profiles p join public.unimarket_demo_members m on m.user_id=p.user_id and m.enabled
 join auth.users u on u.id=p.user_id and u.email_confirmed_at is not null where p.user_id=p_user_id;
$source$
  and prosecdef and proretset=false and prorettype='jsonb'::regtype
  and prolang=(select oid from pg_language where lanname='sql') and provolatile='s' and prokind='f' and not proleakproof and not proisstrict and proargnames=array['p_user_id'] and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_public_profile(p_user_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('user_id',p.user_id,'name',p.name,'school',p.school,'description',p.description,'email_verified',true)
 from unimarket_private.profiles p join public.unimarket_demo_members m on m.user_id=p.user_id and m.enabled
 join auth.users u on u.id=p.user_id and u.email_confirmed_at is not null where p.user_id=p_user_id;
$$;$definition$;
 end if;
end;
$guard$;

do $guard$
begin
 if to_regprocedure('public.unimarket_save_profile(text,text,text)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_save_profile(text,text,text)') and prosrc=$source$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 insert into unimarket_private.profiles(user_id,name,school,description) values(auth.uid(),btrim(p_name,' '),btrim(p_school,' '),btrim(p_description,' '))
 on conflict(user_id) do update set name=excluded.name,school=excluded.school,description=excluded.description;
 return public.unimarket_public_profile(auth.uid());
end;
$source$
  and prosecdef and proretset=false and prorettype='jsonb'::regtype
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v' and prokind='f' and not proleakproof and not proisstrict and proargnames=array['p_name','p_school','p_description'] and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_save_profile(p_name text,p_school text,p_description text) returns jsonb language plpgsql  security definer set search_path='' as $$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 insert into unimarket_private.profiles(user_id,name,school,description) values(auth.uid(),btrim(p_name,' '),btrim(p_school,' '),btrim(p_description,' '))
 on conflict(user_id) do update set name=excluded.name,school=excluded.school,description=excluded.description;
 return public.unimarket_public_profile(auth.uid());
end;
$$;$definition$;
 end if;
end;
$guard$;

do $guard$
begin
 if to_regprocedure('public.unimarket_own_receiver()') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_own_receiver()') and prosrc=$source$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 return (select jsonb_build_object('method',method,'holder',holder,'destination',destination) from unimarket_private.receivers where user_id=auth.uid());
end;
$source$
  and prosecdef and proretset=false and prorettype='jsonb'::regtype
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='s' and prokind='f' and not proleakproof and not proisstrict and proargnames is null and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_own_receiver() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 return (select jsonb_build_object('method',method,'holder',holder,'destination',destination) from unimarket_private.receivers where user_id=auth.uid());
end;
$$;$definition$;
 end if;
end;
$guard$;

do $guard$
begin
 if to_regprocedure('public.unimarket_save_receiver(text,text,text)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_save_receiver(text,text,text)') and prosrc=$source$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 insert into unimarket_private.receivers(user_id,method,holder,destination) values(auth.uid(),btrim(p_method,' '),btrim(p_holder,' '),btrim(p_destination,' '))
 on conflict(user_id) do update set method=excluded.method,holder=excluded.holder,destination=excluded.destination;
 return public.unimarket_own_receiver();
end;
$source$
  and prosecdef and proretset=false and prorettype='jsonb'::regtype
  and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v' and prokind='f' and not proleakproof and not proisstrict and proargnames=array['p_method','p_holder','p_destination'] and proconfig=array['search_path=""'] and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'rpc_definition_collision'; end if;
 else
  execute $definition$create function public.unimarket_save_receiver(p_method text,p_holder text,p_destination text) returns jsonb language plpgsql  security definer set search_path='' as $$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() then raise exception 'forbidden' using errcode='42501'; end if;
 insert into unimarket_private.receivers(user_id,method,holder,destination) values(auth.uid(),btrim(p_method,' '),btrim(p_holder,' '),btrim(p_destination,' '))
 on conflict(user_id) do update set method=excluded.method,holder=excluded.holder,destination=excluded.destination;
 return public.unimarket_own_receiver();
end;
$$;$definition$;
 end if;
end;
$guard$;

revoke all on function public.unimarket_public_profile(uuid),public.unimarket_save_profile(text,text,text),public.unimarket_own_receiver(),public.unimarket_save_receiver(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_public_profile(uuid) to anon,authenticated;
grant execute on function public.unimarket_save_profile(text,text,text),public.unimarket_own_receiver(),public.unimarket_save_receiver(text,text,text) to authenticated;
commit;
