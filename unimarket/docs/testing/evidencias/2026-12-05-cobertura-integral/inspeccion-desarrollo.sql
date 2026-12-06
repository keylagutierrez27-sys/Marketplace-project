-- PROPOSED READ-ONLY METADATA AUDIT. NOT EXECUTED.
-- First compare the project selected in Dashboard with the app's configured project privately.
-- A host containing "dev" or a Railway environment label is not proof of Supabase identity.
-- No business/Auth rows, no function invocation, no changes.
select current_user,session_user,current_database(),current_setting('server_version') as postgres_version;
select rolname,rolsuper,rolbypassrls from pg_roles where rolname in(current_user,'anon','authenticated','service_role');
with required(signature) as (values
 ('public.unimarket_product_images(uuid)'),('public.unimarket_attach_product_image(uuid,text)'),
 ('public.unimarket_owner_product_images(uuid)'),('public.unimarket_detach_product_image(uuid,text)'),
 ('unimarket_private.is_demo_member()'),('unimarket_private.can_access_product_image(text,boolean)'),
 ('unimarket_private.can_delete_product_image(text)'),('unimarket_private.provision_confirmed_member()'),
 ('public.unimarket_public_profile(uuid)'),('public.unimarket_save_profile(text,text,text)'),
 ('public.unimarket_own_receiver()'),('public.unimarket_save_receiver(text,text,text)'))
select r.signature,p.oid is not null as present,pg_get_userbyid(p.proowner) as owner,p.prosecdef,p.proconfig,p.proacl,
 case when p.oid is not null then has_function_privilege('anon',p.oid,'EXECUTE') end as anon_execute,
 case when p.oid is not null then has_function_privilege('authenticated',p.oid,'EXECUTE') end as authenticated_execute,
 case when p.oid is not null then pg_get_functiondef(p.oid) end as definition
from required r left join pg_proc p on p.oid=to_regprocedure(r.signature);
select n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner) as owner,c.relacl
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where c.relname in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests','profiles','receivers')
 and n.nspname in('public','unimarket_private');
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
where (schemaname='public' and tablename in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests'))
 or(schemaname='unimarket_private' and tablename in('profiles','receivers')) or(schemaname='storage' and tablename='objects');
select t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) as definition from pg_trigger t
where t.tgrelid='auth.users'::regclass and not t.tgisinternal and t.tgname like 'unimarket%';
select id,name,public,file_size_limit,allowed_mime_types from storage.buckets where id='unimarket-publications';
select pg_get_userbyid(defaclrole) as creator,n.nspname,defaclobjtype,defaclacl
from pg_default_acl d left join pg_namespace n on n.oid=d.defaclnamespace
where defaclnamespace=0 or n.nspname in('public','unimarket_private');
-- Also inspect Dashboard Data API exposed schemas: unimarket_private must remain unexposed.

with objects(name) as (values ('public.unimarket_demo_members'),('public.unimarket_products'),
 ('public.unimarket_purchase_requests'),('unimarket_private.profiles'),('unimarket_private.receivers')),
 roles(name) as(values('anon'),('authenticated'),('service_role'))
select o.name as object_name,r.name as role_name,to_regclass(o.name) is not null as present,
 case when to_regclass(o.name) is not null then has_table_privilege(r.name,to_regclass(o.name),'SELECT') end as select_effective,
 case when to_regclass(o.name) is not null then has_table_privilege(r.name,to_regclass(o.name),'INSERT') end as insert_effective,
 case when to_regclass(o.name) is not null then has_table_privilege(r.name,to_regclass(o.name),'UPDATE') end as update_effective,
 case when to_regclass(o.name) is not null then has_table_privilege(r.name,to_regclass(o.name),'DELETE') end as delete_effective,
 case when to_regclass(o.name) is not null then has_any_column_privilege(r.name,to_regclass(o.name),'UPDATE') end as any_column_update_effective
from objects o cross join roles r;
-- has_*_privilege includes applicable inherited permissions and PUBLIC. Direct ACL alone is insufficient.
