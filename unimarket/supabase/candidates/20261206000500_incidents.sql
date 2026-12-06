-- Incidents and private evidence. Requires the administrative authority helper.
begin;
do $$ begin if to_regprocedure('unimarket_private.is_administrator()') is null then raise exception 'administration_authority_missing'; end if; end $$;
do $$ begin if to_regclass('unimarket_private.incidents_v1') is not null and obj_description(to_regclass('unimarket_private.incidents_v1'),'pg_class') is distinct from 'unimarket-incidents-v1-incidents_v1' then raise exception 'incident_table_collision'; end if; end $$;
create table if not exists unimarket_private.incidents_v1(id uuid primary key default pg_catalog.gen_random_uuid(),reporter_id uuid not null references auth.users(id),target_type text not null check(target_type in ('agreement','product','profile')),target_id uuid not null,reason text not null check(length(btrim(reason)) between 1 and 4000),status text not null default 'open' check(status in ('open','reviewing','awaiting_information','resolved','dismissed')),evidence_paths text[] not null default '{}',revision integer not null default 0,request_key uuid not null,created_at timestamptz not null default pg_catalog.clock_timestamp(),unique(reporter_id,request_key),check(cardinality(evidence_paths)<=10));comment on table unimarket_private.incidents_v1 is 'unimarket-incidents-v1-incidents_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.incidents_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.incidents_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.incidents_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','reporter_id','target_type','target_id','reason','status','evidence_paths','revision','request_key','created_at'] then raise exception 'incident_columns_collision'; end if; end $$;
alter table unimarket_private.incidents_v1 enable row level security;revoke all on unimarket_private.incidents_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.incident_events_v1') is not null and obj_description(to_regclass('unimarket_private.incident_events_v1'),'pg_class') is distinct from 'unimarket-incidents-v1-incident_events_v1' then raise exception 'incident_table_collision'; end if; end $$;
create table if not exists unimarket_private.incident_events_v1(id uuid primary key default pg_catalog.gen_random_uuid(),incident_id uuid not null references unimarket_private.incidents_v1(id),actor_id uuid not null references auth.users(id),event_type text not null,status text not null,reason text not null,created_at timestamptz not null default pg_catalog.clock_timestamp());comment on table unimarket_private.incident_events_v1 is 'unimarket-incidents-v1-incident_events_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.incident_events_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.incident_events_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_owner_policy_collision'; end if;
if (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.incident_events_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','incident_id','actor_id','event_type','status','reason','created_at'] then raise exception 'incident_columns_collision'; end if; end $$;
alter table unimarket_private.incident_events_v1 enable row level security;revoke all on unimarket_private.incident_events_v1 from public,anon,authenticated,service_role;
do $guard$ begin if to_regprocedure('public.unimarket_incident(uuid)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_incident(uuid)') and prosrc=$expected$
 select jsonb_build_object('id',i.id,'reporter_id',i.reporter_id,'target_type',i.target_type,'target_id',i.target_id,'reason',i.reason,'status',i.status,'evidence_paths',i.evidence_paths,'revision',i.revision,'created_at',i.created_at,'history',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'event_type',e.event_type,'status',e.status,'reason',e.reason,'created_at',e.created_at) order by e.created_at,e.id),'[]'::jsonb) from unimarket_private.incident_events_v1 e where e.incident_id=i.id))
 from unimarket_private.incidents_v1 i where i.id=p_id and unimarket_private.is_demo_member() and (i.reporter_id=auth.uid() or unimarket_private.is_administrator());
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function public.unimarket_incident(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $body$
 select jsonb_build_object('id',i.id,'reporter_id',i.reporter_id,'target_type',i.target_type,'target_id',i.target_id,'reason',i.reason,'status',i.status,'evidence_paths',i.evidence_paths,'revision',i.revision,'created_at',i.created_at,'history',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'event_type',e.event_type,'status',e.status,'reason',e.reason,'created_at',e.created_at) order by e.created_at,e.id),'[]'::jsonb) from unimarket_private.incident_events_v1 e where e.incident_id=i.id))
 from unimarket_private.incidents_v1 i where i.id=p_id and unimarket_private.is_demo_member() and (i.reporter_id=auth.uid() or unimarket_private.is_administrator());
$body$;$ddl$; end if;end $guard$;
revoke all on function public.unimarket_incident(uuid) from public,anon,authenticated,service_role;grant execute on function public.unimarket_incident(uuid) to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_own_incidents()') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_own_incidents()') and prosrc=$expected$
 select coalesce(jsonb_agg(public.unimarket_incident(i.id) order by i.created_at desc,i.id),'[]'::jsonb) from (select id,created_at from unimarket_private.incidents_v1 where reporter_id=auth.uid() and unimarket_private.is_demo_member() order by created_at desc,id limit 100) i;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function public.unimarket_own_incidents() returns jsonb language sql stable security definer set search_path='' as $body$
 select coalesce(jsonb_agg(public.unimarket_incident(i.id) order by i.created_at desc,i.id),'[]'::jsonb) from (select id,created_at from unimarket_private.incidents_v1 where reporter_id=auth.uid() and unimarket_private.is_demo_member() order by created_at desc,id limit 100) i;
$body$;$ddl$; end if;end $guard$;
revoke all on function public.unimarket_own_incidents() from public,anon,authenticated,service_role;grant execute on function public.unimarket_own_incidents() to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_report_incident(text,uuid,text,uuid)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_report_incident(text,uuid,text,uuid)') and prosrc=$expected$
declare actor uuid:=auth.uid();i unimarket_private.incidents_v1;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_target_type is null or p_target_type not in('agreement','product','profile') or p_target_id is null or p_key is null or p_reason is null or length(btrim(p_reason)) not between 1 and 4000 then raise invalid_parameter_value; end if;
 select * into i from unimarket_private.incidents_v1 where reporter_id=actor and request_key=p_key;
 if found then if row(i.target_type,i.target_id,i.reason) is distinct from row(p_target_type,p_target_id,btrim(p_reason)) then raise exception using errcode='PT409',message='incident_attempt_conflict';end if;return public.unimarket_incident(i.id);end if;
 if p_target_type='agreement' and not exists(select 1 from unimarket_private.operations_v1 o where o.id=p_target_id and actor in(o.buyer_id,o.seller_id)) then raise insufficient_privilege;end if;
 if p_target_type='product' and not exists(select 1 from public.unimarket_public_products p where p.id=p_target_id) then raise insufficient_privilege;end if;
 if p_target_type='profile' and public.unimarket_public_profile(p_target_id) is null then raise insufficient_privilege;end if;
 insert into unimarket_private.incidents_v1(reporter_id,target_type,target_id,reason,request_key) values(actor,p_target_type,p_target_id,btrim(p_reason),p_key) on conflict(reporter_id,request_key) do nothing returning * into i;
 if i.id is null then select * into i from unimarket_private.incidents_v1 where reporter_id=actor and request_key=p_key;end if;
 if row(i.target_type,i.target_id,i.reason) is distinct from row(p_target_type,p_target_id,btrim(p_reason)) then raise exception using errcode='PT409',message='incident_attempt_conflict';end if;
 insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) select i.id,actor,'reported','open','Incidencia registrada por el reportante.' where not exists(select 1 from unimarket_private.incident_events_v1 where incident_id=i.id and event_type='reported');
 return public.unimarket_incident(i.id);
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function public.unimarket_report_incident(p_target_type text,p_target_id uuid,p_reason text,p_key uuid) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare actor uuid:=auth.uid();i unimarket_private.incidents_v1;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_target_type is null or p_target_type not in('agreement','product','profile') or p_target_id is null or p_key is null or p_reason is null or length(btrim(p_reason)) not between 1 and 4000 then raise invalid_parameter_value; end if;
 select * into i from unimarket_private.incidents_v1 where reporter_id=actor and request_key=p_key;
 if found then if row(i.target_type,i.target_id,i.reason) is distinct from row(p_target_type,p_target_id,btrim(p_reason)) then raise exception using errcode='PT409',message='incident_attempt_conflict';end if;return public.unimarket_incident(i.id);end if;
 if p_target_type='agreement' and not exists(select 1 from unimarket_private.operations_v1 o where o.id=p_target_id and actor in(o.buyer_id,o.seller_id)) then raise insufficient_privilege;end if;
 if p_target_type='product' and not exists(select 1 from public.unimarket_public_products p where p.id=p_target_id) then raise insufficient_privilege;end if;
 if p_target_type='profile' and public.unimarket_public_profile(p_target_id) is null then raise insufficient_privilege;end if;
 insert into unimarket_private.incidents_v1(reporter_id,target_type,target_id,reason,request_key) values(actor,p_target_type,p_target_id,btrim(p_reason),p_key) on conflict(reporter_id,request_key) do nothing returning * into i;
 if i.id is null then select * into i from unimarket_private.incidents_v1 where reporter_id=actor and request_key=p_key;end if;
 if row(i.target_type,i.target_id,i.reason) is distinct from row(p_target_type,p_target_id,btrim(p_reason)) then raise exception using errcode='PT409',message='incident_attempt_conflict';end if;
 insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) select i.id,actor,'reported','open','Incidencia registrada por el reportante.' where not exists(select 1 from unimarket_private.incident_events_v1 where incident_id=i.id and event_type='reported');
 return public.unimarket_incident(i.id);
end;
$body$;$ddl$; end if;end $guard$;
revoke all on function public.unimarket_report_incident(text,uuid,text,uuid) from public,anon,authenticated,service_role;grant execute on function public.unimarket_report_incident(text,uuid,text,uuid) to authenticated;
do $guard$ begin if to_regprocedure('unimarket_private.can_upload_incident_file(text)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.can_upload_incident_file(text)') and prosrc=$expected$
 select unimarket_private.is_demo_member() and p_path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png)$' and exists(select 1 from unimarket_private.incidents_v1 i where i.id::text=split_part(p_path,'/',1) and i.reporter_id=auth.uid() and split_part(p_path,'/',2)=auth.uid()::text and i.status in('open','awaiting_information'));
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='boolean'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function unimarket_private.can_upload_incident_file(p_path text) returns boolean language sql stable security definer set search_path='' as $body$
 select unimarket_private.is_demo_member() and p_path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png)$' and exists(select 1 from unimarket_private.incidents_v1 i where i.id::text=split_part(p_path,'/',1) and i.reporter_id=auth.uid() and split_part(p_path,'/',2)=auth.uid()::text and i.status in('open','awaiting_information'));
$body$;$ddl$; end if;end $guard$;
revoke all on function unimarket_private.can_upload_incident_file(text) from public,anon,authenticated,service_role;grant execute on function unimarket_private.can_upload_incident_file(text) to authenticated;
do $guard$ begin if to_regprocedure('unimarket_private.can_read_incident_file(text)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.can_read_incident_file(text)') and prosrc=$expected$
 select unimarket_private.is_demo_member() and exists(select 1 from unimarket_private.incidents_v1 i where i.id::text=split_part(p_path,'/',1) and ((i.reporter_id=auth.uid() and split_part(p_path,'/',2)=auth.uid()::text) or (unimarket_private.is_administrator() and p_path=any(i.evidence_paths))));
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='boolean'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function unimarket_private.can_read_incident_file(p_path text) returns boolean language sql stable security definer set search_path='' as $body$
 select unimarket_private.is_demo_member() and exists(select 1 from unimarket_private.incidents_v1 i where i.id::text=split_part(p_path,'/',1) and ((i.reporter_id=auth.uid() and split_part(p_path,'/',2)=auth.uid()::text) or (unimarket_private.is_administrator() and p_path=any(i.evidence_paths))));
$body$;$ddl$; end if;end $guard$;
revoke all on function unimarket_private.can_read_incident_file(text) from public,anon,authenticated,service_role;grant execute on function unimarket_private.can_read_incident_file(text) to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_attach_incident_file(uuid,text)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_attach_incident_file(uuid,text)') and prosrc=$expected$
declare i unimarket_private.incidents_v1;
begin
 if not unimarket_private.can_upload_incident_file(p_path) or split_part(p_path,'/',1)<>p_id::text then raise insufficient_privilege;end if;
 select * into i from unimarket_private.incidents_v1 where id=p_id and reporter_id=auth.uid() for update;
 if not found or i.status not in('open','awaiting_information') then raise insufficient_privilege;end if;
 if p_path=any(i.evidence_paths) then return public.unimarket_incident(p_id);end if;
 if cardinality(i.evidence_paths)>=10 then raise exception using errcode='PT409',message='evidence_limit';end if;
 if not exists(select 1 from storage.objects where bucket_id='unimarket-incidents' and name=p_path and owner_id=auth.uid()::text) then raise insufficient_privilege;end if;
 update unimarket_private.incidents_v1 set evidence_paths=array_append(evidence_paths,p_path),revision=revision+1 where id=p_id;
 insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) values(p_id,auth.uid(),'evidence_added',i.status,'Se adjuntó evidencia privada.');
 return public.unimarket_incident(p_id);
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'incident_function_collision'; end if;
 else execute $ddl$create function public.unimarket_attach_incident_file(p_id uuid,p_path text) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare i unimarket_private.incidents_v1;
begin
 if not unimarket_private.can_upload_incident_file(p_path) or split_part(p_path,'/',1)<>p_id::text then raise insufficient_privilege;end if;
 select * into i from unimarket_private.incidents_v1 where id=p_id and reporter_id=auth.uid() for update;
 if not found or i.status not in('open','awaiting_information') then raise insufficient_privilege;end if;
 if p_path=any(i.evidence_paths) then return public.unimarket_incident(p_id);end if;
 if cardinality(i.evidence_paths)>=10 then raise exception using errcode='PT409',message='evidence_limit';end if;
 if not exists(select 1 from storage.objects where bucket_id='unimarket-incidents' and name=p_path and owner_id=auth.uid()::text) then raise insufficient_privilege;end if;
 update unimarket_private.incidents_v1 set evidence_paths=array_append(evidence_paths,p_path),revision=revision+1 where id=p_id;
 insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) values(p_id,auth.uid(),'evidence_added',i.status,'Se adjuntó evidencia privada.');
 return public.unimarket_incident(p_id);
end;
$body$;$ddl$; end if;end $guard$;
revoke all on function public.unimarket_attach_incident_file(uuid,text) from public,anon,authenticated,service_role;grant execute on function public.unimarket_attach_incident_file(uuid,text) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('unimarket-incidents','unimarket-incidents',false,5242880,array['image/jpeg','image/png']) on conflict(id) do nothing;
do $$ begin if not exists(select 1 from storage.buckets where id='unimarket-incidents' and not public and file_size_limit=5242880 and allowed_mime_types=array['image/jpeg','image/png']) then raise exception 'incident_bucket_conflict';end if;end $$;
do $guard$ begin
 if exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_incident_files_insert_v1') then
  if not exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_incident_files_insert_v1' and polcmd='a' and polpermissive and polroles=array[(select oid from pg_roles where rolname='authenticated')] and pg_get_expr(polwithcheck,polrelid)='((bucket_id = ''unimarket-incidents''::text) AND (owner_id = (auth.uid())::text) AND unimarket_private.can_upload_incident_file(name))' and polqual is null) then raise exception 'incident_policy_collision';end if;
 else execute $policy$create policy unimarket_incident_files_insert_v1 on storage.objects for insert to authenticated with check(bucket_id='unimarket-incidents' and owner_id=auth.uid()::text and unimarket_private.can_upload_incident_file(name));$policy$;end if;
end $guard$;
do $guard$ begin
 if exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_incident_files_read_v1') then
  if not exists(select 1 from pg_policy where polrelid='storage.objects'::regclass and polname='unimarket_incident_files_read_v1' and polcmd='r' and polpermissive and polroles=array[(select oid from pg_roles where rolname='authenticated')] and pg_get_expr(polqual,polrelid)='((bucket_id = ''unimarket-incidents''::text) AND unimarket_private.can_read_incident_file(name))' and polwithcheck is null) then raise exception 'incident_policy_collision';end if;
 else execute $policy$create policy unimarket_incident_files_read_v1 on storage.objects for select to authenticated using(bucket_id='unimarket-incidents' and unimarket_private.can_read_incident_file(name));$policy$;end if;
end $guard$;
commit;
