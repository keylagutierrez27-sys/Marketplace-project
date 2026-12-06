-- REVIEW ONLY: private avatar bucket; no changes to publication buckets/policies or T034.
-- Requires confirmed Development and a prior audit of effective Storage policies/grants.
begin;
do $$ begin
 if to_regclass('unimarket_private.profiles') is null or to_regprocedure('unimarket_private.is_demo_member()') is null then raise exception 'profile_dependency_missing';end if;
 if exists(select 1 from storage.buckets where id='unimarket-avatars' and (public or file_size_limit is distinct from 5242880::bigint or allowed_mime_types is distinct from array['image/jpeg','image/png']::text[])) then raise exception 'avatar_bucket_conflict';end if;
 if to_regclass('unimarket_private.profile_photos') is not null and obj_description(to_regclass('unimarket_private.profile_photos'),'pg_class') is distinct from 'unimarket-profile-photos-v1' then raise exception 'avatar_table_collision';end if;
 if not has_table_privilege('anon','storage.objects','SELECT') or not has_table_privilege('authenticated','storage.objects','SELECT,INSERT,DELETE') then raise exception 'storage_grants_review_required';end if;
end; $$;
create table if not exists unimarket_private.profile_photos (
 user_id uuid primary key references auth.users(id),
 path text unique check(path is null or (split_part(path,'/',1)=user_id::text and path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png)$'))
);
comment on table unimarket_private.profile_photos is 'unimarket-profile-photos-v1';
do $$ begin
 if not exists(select 1 from pg_class where oid='unimarket_private.profile_photos'::regclass and relkind='r' and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'avatar_owner_collision';end if;
 if exists(select 1 from pg_policy where polrelid='unimarket_private.profile_photos'::regclass) then raise exception 'avatar_table_policy_collision';end if;
 if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.profile_photos'::regclass and attnum>0 and not attisdropped) is distinct from array['user_id','path'] then raise exception 'avatar_column_collision';end if;
end; $$;
alter table unimarket_private.profile_photos enable row level security;
revoke all on unimarket_private.profile_photos from public,anon,authenticated,service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('unimarket-avatars','unimarket-avatars',false,5242880,array['image/jpeg','image/png']) on conflict(id) do nothing;
do $guard$ begin
 if to_regprocedure('unimarket_private.can_access_avatar(text,boolean)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.can_access_avatar(text,boolean)') and prosrc=$body$
declare subject uuid;
begin
 if p_name is null or p_name !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png)$' then return false;end if;
 subject:=split_part(p_name,'/',1)::uuid;
 if subject=auth.uid() and unimarket_private.is_demo_member() then return true;end if;
 if p_write then return false;end if;
 return exists(select 1 from unimarket_private.profile_photos f join unimarket_private.profiles p on p.user_id=f.user_id
 join public.unimarket_demo_members m on m.user_id=f.user_id and m.enabled join auth.users u on u.id=f.user_id and u.email_confirmed_at is not null
 where f.user_id=subject and f.path=p_name);
end;
$body$
  and prosecdef and proconfig=array['search_path=""'] and prorettype='boolean'::regtype and proretset=false
  and proargnames=array['p_name','p_write'] and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='s'
  and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'avatar_function_collision';end if;
 else
  execute $ddl$create function unimarket_private.can_access_avatar(p_name text,p_write boolean) returns boolean language plpgsql stable security definer set search_path='' as $body$
declare subject uuid;
begin
 if p_name is null or p_name !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png)$' then return false;end if;
 subject:=split_part(p_name,'/',1)::uuid;
 if subject=auth.uid() and unimarket_private.is_demo_member() then return true;end if;
 if p_write then return false;end if;
 return exists(select 1 from unimarket_private.profile_photos f join unimarket_private.profiles p on p.user_id=f.user_id
 join public.unimarket_demo_members m on m.user_id=f.user_id and m.enabled join auth.users u on u.id=f.user_id and u.email_confirmed_at is not null
 where f.user_id=subject and f.path=p_name);
end;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function unimarket_private.can_access_avatar(text,boolean) from public,anon,authenticated,service_role;

do $guard$ begin
 if to_regprocedure('unimarket_private.can_delete_avatar(text)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.can_delete_avatar(text)') and prosrc=$body$
 select unimarket_private.can_access_avatar(p_name,true) and not exists(select 1 from unimarket_private.profile_photos where path=p_name);
$body$
  and prosecdef and proconfig=array['search_path=""'] and prorettype='boolean'::regtype and proretset=false
  and proargnames=array['p_name'] and prolang=(select oid from pg_language where lanname='sql') and provolatile='s'
  and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'avatar_function_collision';end if;
 else
  execute $ddl$create function unimarket_private.can_delete_avatar(p_name text) returns boolean language sql stable security definer set search_path='' as $body$
 select unimarket_private.can_access_avatar(p_name,true) and not exists(select 1 from unimarket_private.profile_photos where path=p_name);
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function unimarket_private.can_delete_avatar(text) from public,anon,authenticated,service_role;

do $guard$ begin
 if to_regprocedure('public.unimarket_profile_avatar(uuid)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_profile_avatar(uuid)') and prosrc=$body$
 select f.path from unimarket_private.profile_photos f join unimarket_private.profiles p on p.user_id=f.user_id
 join public.unimarket_demo_members m on m.user_id=f.user_id and m.enabled join auth.users u on u.id=f.user_id and u.email_confirmed_at is not null
 where f.user_id=p_user_id and f.path is not null;
$body$
  and prosecdef and proconfig=array['search_path=""'] and prorettype='text'::regtype and proretset=true
  and proargnames=array['p_user_id'] and prolang=(select oid from pg_language where lanname='sql') and provolatile='s'
  and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'avatar_function_collision';end if;
 else
  execute $ddl$create function public.unimarket_profile_avatar(p_user_id uuid) returns setof text language sql stable security definer set search_path='' as $body$
 select f.path from unimarket_private.profile_photos f join unimarket_private.profiles p on p.user_id=f.user_id
 join public.unimarket_demo_members m on m.user_id=f.user_id and m.enabled join auth.users u on u.id=f.user_id and u.email_confirmed_at is not null
 where f.user_id=p_user_id and f.path is not null;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function public.unimarket_profile_avatar(uuid) from public,anon,authenticated,service_role;

do $guard$ begin
 if to_regprocedure('public.unimarket_set_profile_avatar(text)') is not null then
  if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_set_profile_avatar(text)') and prosrc=$body$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() or not exists(select 1 from unimarket_private.profiles where user_id=auth.uid()) then raise exception 'forbidden' using errcode='42501';end if;
 if p_path is null then update unimarket_private.profile_photos set path=null where user_id=auth.uid();return;end if;
 if not unimarket_private.can_access_avatar(p_path,true) then raise exception 'forbidden' using errcode='42501';end if;
 if not exists(select 1 from storage.objects where bucket_id='unimarket-avatars' and name=p_path and owner_id=auth.uid()::text) then raise exception 'avatar_object_missing' using errcode='42501';end if;
 insert into unimarket_private.profile_photos(user_id,path) values(auth.uid(),p_path) on conflict(user_id) do update set path=excluded.path;
end;
$body$
  and prosecdef and proconfig=array['search_path=""'] and prorettype='void'::regtype and proretset=false
  and proargnames=array['p_path'] and prolang=(select oid from pg_language where lanname='plpgsql') and provolatile='v'
  and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'avatar_function_collision';end if;
 else
  execute $ddl$create function public.unimarket_set_profile_avatar(p_path text) returns void language plpgsql  security definer set search_path='' as $body$
begin
 if auth.uid() is null or not unimarket_private.is_demo_member() or not exists(select 1 from unimarket_private.profiles where user_id=auth.uid()) then raise exception 'forbidden' using errcode='42501';end if;
 if p_path is null then update unimarket_private.profile_photos set path=null where user_id=auth.uid();return;end if;
 if not unimarket_private.can_access_avatar(p_path,true) then raise exception 'forbidden' using errcode='42501';end if;
 if not exists(select 1 from storage.objects where bucket_id='unimarket-avatars' and name=p_path and owner_id=auth.uid()::text) then raise exception 'avatar_object_missing' using errcode='42501';end if;
 insert into unimarket_private.profile_photos(user_id,path) values(auth.uid(),p_path) on conflict(user_id) do update set path=excluded.path;
end;
$body$;$ddl$;
 end if;
end; $guard$;
revoke all on function public.unimarket_set_profile_avatar(text) from public,anon,authenticated,service_role;
do $policy$ begin
 if exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_read') then
  if not exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_read' and polcmd='r' and polpermissive
  and polroles @> array[(select oid from pg_roles where rolname='anon'),(select oid from pg_roles where rolname='authenticated')] and polroles <@ array[(select oid from pg_roles where rolname='anon'),(select oid from pg_roles where rolname='authenticated')] and pg_get_expr(polqual,polrelid)=$expected$((bucket_id = 'unimarket-avatars'::text) AND unimarket_private.can_access_avatar(name, false))$expected$ and polwithcheck is null and obj_description(oid,'pg_policy')='unimarket-avatar-v1-r') then raise exception 'avatar_policy_collision';end if;
 else
  create policy unimarket_avatar_read on storage.objects for select to anon,authenticated using (bucket_id='unimarket-avatars' and unimarket_private.can_access_avatar(name,false));
  comment on policy unimarket_avatar_read on storage.objects is 'unimarket-avatar-v1-r';
 end if;
end; $policy$;

do $policy$ begin
 if exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_insert') then
  if not exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_insert' and polcmd='a' and polpermissive
  and polroles @> array[(select oid from pg_roles where rolname='authenticated')] and polroles <@ array[(select oid from pg_roles where rolname='authenticated')] and pg_get_expr(polwithcheck,polrelid)=$expected$((bucket_id = 'unimarket-avatars'::text) AND (owner_id = (auth.uid())::text) AND unimarket_private.can_access_avatar(name, true))$expected$ and polqual is null and obj_description(oid,'pg_policy')='unimarket-avatar-v1-a') then raise exception 'avatar_policy_collision';end if;
 else
  create policy unimarket_avatar_insert on storage.objects for insert to authenticated with check (bucket_id='unimarket-avatars' and owner_id=auth.uid()::text and unimarket_private.can_access_avatar(name,true));
  comment on policy unimarket_avatar_insert on storage.objects is 'unimarket-avatar-v1-a';
 end if;
end; $policy$;

do $policy$ begin
 if exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_delete') then
  if not exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_avatar_delete' and polcmd='d' and polpermissive
  and polroles @> array[(select oid from pg_roles where rolname='authenticated')] and polroles <@ array[(select oid from pg_roles where rolname='authenticated')] and pg_get_expr(polqual,polrelid)=$expected$((bucket_id = 'unimarket-avatars'::text) AND (owner_id = (auth.uid())::text) AND unimarket_private.can_delete_avatar(name))$expected$ and polwithcheck is null and obj_description(oid,'pg_policy')='unimarket-avatar-v1-d') then raise exception 'avatar_policy_collision';end if;
 else
  create policy unimarket_avatar_delete on storage.objects for delete to authenticated using (bucket_id='unimarket-avatars' and owner_id=auth.uid()::text and unimarket_private.can_delete_avatar(name));
  comment on policy unimarket_avatar_delete on storage.objects is 'unimarket-avatar-v1-d';
 end if;
end; $policy$;
grant usage on schema unimarket_private to anon,authenticated;
grant execute on function unimarket_private.can_access_avatar(text,boolean) to anon,authenticated;
grant execute on function unimarket_private.can_delete_avatar(text) to authenticated;
grant execute on function public.unimarket_profile_avatar(uuid) to anon,authenticated;
grant execute on function public.unimarket_set_profile_avatar(text) to authenticated;
commit;
