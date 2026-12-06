-- PROPOSED READ-ONLY AUDIT. NOT EXECUTED. No business/Auth rows.
-- Confirm the selected Supabase Dashboard project is UniMarket Desarrollo and privately
-- compare its Project URL with the application's configuration BEFORE using this query.
select current_user,session_user,current_database(),current_setting('server_version') as postgres_version;
with wanted(signature) as(values
 ('public.unimarket_owner_product_images(uuid)'),('public.unimarket_detach_product_image(uuid,text)'),
 ('public.unimarket_product_availability(uuid,boolean)'),('public.unimarket_public_profile(uuid)'),
 ('public.unimarket_save_profile(text,text,text)'),('public.unimarket_own_receiver()'),('public.unimarket_save_receiver(text,text,text)'),
 ('unimarket_private.is_demo_member()'),('unimarket_private.can_access_product_image(text,boolean)'),('unimarket_private.can_delete_product_image(text)'),
 ('unimarket_private.can_access_avatar(text,boolean)'),('unimarket_private.can_delete_avatar(text)'),
 ('public.unimarket_profile_avatar(uuid)'),('public.unimarket_set_profile_avatar(text)'),
 ('unimarket_private.record_request_notice()'),('public.unimarket_own_notices()'),('public.unimarket_read_notice(uuid)'))
select w.signature,p.oid is not null as present,pg_get_userbyid(p.proowner) as owner,
 p.prosecdef,p.proconfig,p.proargnames,p.proretset,format_type(p.prorettype,null) as returns,
 case when p.oid is not null then encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') end as body_sha256,
 case when p.oid is not null then has_function_privilege('anon',p.oid,'EXECUTE') end as anon_execute,
 case when p.oid is not null then has_function_privilege('authenticated',p.oid,'EXECUTE') end as authenticated_execute,
 case when p.oid is not null then has_function_privilege('service_role',p.oid,'EXECUTE') end as service_execute,
 p.proacl
from wanted w left join pg_proc p on p.oid=to_regprocedure(w.signature);
select n.nspname,c.relname,pg_get_userbyid(c.relowner) as owner,c.relrowsecurity,c.relforcerowsecurity,c.relacl
from pg_class c join pg_namespace n on n.oid=c.relnamespace where
 (n.nspname='unimarket_private' and c.relname in('profiles','receivers','profile_photos','notices')) or
 (n.nspname='public' and c.relname in('unimarket_products','unimarket_purchase_requests','unimarket_demo_members'));
select n.nspname,c.relname,a.attname,format_type(a.atttypid,a.atttypmod) as type,a.attnotnull
from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
where n.nspname='unimarket_private' and c.relname in('profiles','receivers','profile_photos','notices') and a.attnum>0 and not a.attisdropped order by c.relname,a.attnum;
select conname,convalidated,pg_get_constraintdef(oid) as definition from pg_constraint
where conrelid in(select c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='unimarket_private' and c.relname in('profiles','receivers','profile_photos','notices'));
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
where (schemaname='storage' and tablename='objects') or(schemaname='unimarket_private' and tablename in('profiles','receivers','profile_photos','notices')) or(schemaname='public' and tablename in('unimarket_products','unimarket_purchase_requests','unimarket_demo_members'));
select id,name,public,file_size_limit,allowed_mime_types from storage.buckets where id in('unimarket-publications','unimarket-avatars');
select tgname,tgenabled,pg_get_triggerdef(oid) as definition from pg_trigger where not tgisinternal and
 (tgrelid='public.unimarket_purchase_requests'::regclass or(tgrelid='auth.users'::regclass and tgname like 'unimarket%'));
select pg_get_userbyid(defaclrole) as creator,n.nspname,defaclobjtype,defaclacl from pg_default_acl d left join pg_namespace n on n.oid=d.defaclnamespace where defaclnamespace=0 or n.nspname in('public','unimarket_private','storage');
-- In Dashboard Data API: public may be exposed, unimarket_private MUST remain unexposed.
-- Effective broad Storage policies/memberships must be reviewed: unrelated policies are not removed.
-- A bucket being private does not by itself prove correctly scoped SELECT policies.
