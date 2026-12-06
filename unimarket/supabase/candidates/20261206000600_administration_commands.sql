-- Administrative commands require a protected role AND signed aal2. No role assignment API.
begin;
do $$ begin if to_regclass('unimarket_private.incidents_v1') is null or to_regprocedure('unimarket_private.is_administrator()') is null then raise exception 'administration_dependencies_missing';end if;end $$;
do $guard$ begin if to_regprocedure('public.unimarket_categories()') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_categories()') and prosrc=$expected$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id),'[]'::jsonb) from unimarket_private.categories_v1 where active;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'administration_function_collision';end if;
 else execute $ddl$create function public.unimarket_categories() returns jsonb language sql stable security definer set search_path='' as $body$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id),'[]'::jsonb) from unimarket_private.categories_v1 where active;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_categories() from public,anon,authenticated,service_role;
grant execute on function public.unimarket_categories() to anon,authenticated;
do $guard$ begin if to_regprocedure('unimarket_private.guard_publication_restriction()') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('unimarket_private.guard_publication_restriction()') and prosrc=$expected$
begin
 if new.is_available and exists(select 1 from unimarket_private.publication_blocks_v1 b where b.product_id=new.id and b.active) then raise insufficient_privilege;end if;
 return new;
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='trigger'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'administration_function_collision';end if;
 else execute $ddl$create function unimarket_private.guard_publication_restriction() returns trigger language plpgsql volatile security definer set search_path='' as $body$
begin
 if new.is_available and exists(select 1 from unimarket_private.publication_blocks_v1 b where b.product_id=new.id and b.active) then raise insufficient_privilege;end if;
 return new;
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function unimarket_private.guard_publication_restriction() from public,anon,authenticated,service_role;
do $guard$ begin
 if exists(select 1 from pg_trigger where tgrelid='public.unimarket_products'::regclass and tgname='unimarket_publication_restriction_v1') then
  if not exists(select 1 from pg_trigger where tgrelid='public.unimarket_products'::regclass and tgname='unimarket_publication_restriction_v1' and tgfoid='unimarket_private.guard_publication_restriction()'::regprocedure and tgtype=19 and tgenabled='O' and tgqual is null and tgnargs=0 and tgattr::text=(select attnum::text from pg_attribute where attrelid='public.unimarket_products'::regclass and attname='is_available')) then raise exception 'publication_restriction_trigger_collision';end if;
 else create trigger unimarket_publication_restriction_v1 before update of is_available on public.unimarket_products for each row execute function unimarket_private.guard_publication_restriction();end if;
end $guard$;
do $guard$ begin if to_regprocedure('public.unimarket_admin_snapshot()') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_admin_snapshot()') and prosrc=$expected$
begin
 if not unimarket_private.is_administrator() then raise insufficient_privilege;end if;
 return jsonb_build_object(
 'categories',(select coalesce(jsonb_agg(to_jsonb(c) order by c.name,c.id),'[]'::jsonb) from (select * from unimarket_private.categories_v1 order by name,id limit 100) c),
 'audit',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'actor_id',a.actor_id,'action',a.action,'target_type',a.target_type,'target_id',a.target_id,'reason',a.reason,'before_state',a.before_state,'after_state',a.after_state,'created_at',a.created_at) order by a.created_at desc,a.id),'[]'::jsonb) from (select * from unimarket_private.audit_entries_v1 order by created_at desc,id limit 100) a),
 'incidents',(select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'reporter_id',i.reporter_id,'target_type',i.target_type,'target_id',i.target_id,'reason',i.reason,'status',i.status,'revision',i.revision,'created_at',i.created_at) order by i.created_at desc,i.id),'[]'::jsonb) from (select * from unimarket_private.incidents_v1 order by created_at desc,id limit 100) i),
 'publications',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'owner_id',p.owner_id,'title',p.title,'is_available',p.is_available,'restricted',coalesce(b.active,false)) order by p.created_at desc,p.id),'[]'::jsonb) from (select id,owner_id,title,is_available,created_at from public.unimarket_products order by created_at desc,id limit 100) p left join unimarket_private.publication_blocks_v1 b on b.product_id=p.id),
 'accounts',(select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'enabled',m.enabled) order by m.user_id),'[]'::jsonb) from (select user_id,enabled from public.unimarket_demo_members order by user_id limit 100) m),
 'metrics',jsonb_build_object(
  'accounts_enabled',(select count(*) from public.unimarket_demo_members where enabled),
  'accounts_disabled',(select count(*) from public.unimarket_demo_members where not enabled),
  'publications_available',(select count(*) from public.unimarket_products where is_available),
  'publications_unavailable',(select count(*) from public.unimarket_products where not is_available),
  'agreements_completed',(select count(*) from unimarket_private.operations_v1 o where coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false)),
  'agreements_cancelled',(select count(*) from unimarket_private.operations_v1 where (state->>'cancelled')::boolean),
  'manual_receipts_recorded',(select count(*) from unimarket_private.operations_v1 where (state->>'payment_received')::boolean),
  'payment_reports_pending',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1) in('report','clarify')),
  'payment_reports_observed',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1)='observe'),
  'external_refunds_reported',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1)='refund'),
  'incidents_open',(select count(*) from unimarket_private.incidents_v1 where status in('open','reviewing','awaiting_information')),
  'incidents_closed',(select count(*) from unimarket_private.incidents_v1 where status in('resolved','dismissed'))
  )
 );
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'administration_function_collision';end if;
 else execute $ddl$create function public.unimarket_admin_snapshot() returns jsonb language plpgsql stable security definer set search_path='' as $body$
begin
 if not unimarket_private.is_administrator() then raise insufficient_privilege;end if;
 return jsonb_build_object(
 'categories',(select coalesce(jsonb_agg(to_jsonb(c) order by c.name,c.id),'[]'::jsonb) from (select * from unimarket_private.categories_v1 order by name,id limit 100) c),
 'audit',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'actor_id',a.actor_id,'action',a.action,'target_type',a.target_type,'target_id',a.target_id,'reason',a.reason,'before_state',a.before_state,'after_state',a.after_state,'created_at',a.created_at) order by a.created_at desc,a.id),'[]'::jsonb) from (select * from unimarket_private.audit_entries_v1 order by created_at desc,id limit 100) a),
 'incidents',(select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'reporter_id',i.reporter_id,'target_type',i.target_type,'target_id',i.target_id,'reason',i.reason,'status',i.status,'revision',i.revision,'created_at',i.created_at) order by i.created_at desc,i.id),'[]'::jsonb) from (select * from unimarket_private.incidents_v1 order by created_at desc,id limit 100) i),
 'publications',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'owner_id',p.owner_id,'title',p.title,'is_available',p.is_available,'restricted',coalesce(b.active,false)) order by p.created_at desc,p.id),'[]'::jsonb) from (select id,owner_id,title,is_available,created_at from public.unimarket_products order by created_at desc,id limit 100) p left join unimarket_private.publication_blocks_v1 b on b.product_id=p.id),
 'accounts',(select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'enabled',m.enabled) order by m.user_id),'[]'::jsonb) from (select user_id,enabled from public.unimarket_demo_members order by user_id limit 100) m),
 'metrics',jsonb_build_object(
  'accounts_enabled',(select count(*) from public.unimarket_demo_members where enabled),
  'accounts_disabled',(select count(*) from public.unimarket_demo_members where not enabled),
  'publications_available',(select count(*) from public.unimarket_products where is_available),
  'publications_unavailable',(select count(*) from public.unimarket_products where not is_available),
  'agreements_completed',(select count(*) from unimarket_private.operations_v1 o where coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false)),
  'agreements_cancelled',(select count(*) from unimarket_private.operations_v1 where (state->>'cancelled')::boolean),
  'manual_receipts_recorded',(select count(*) from unimarket_private.operations_v1 where (state->>'payment_received')::boolean),
  'payment_reports_pending',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1) in('report','clarify')),
  'payment_reports_observed',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1)='observe'),
  'external_refunds_reported',(select count(*) from unimarket_private.operations_v1 o where (select e->>'action' from jsonb_array_elements(o.state->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1)='refund'),
  'incidents_open',(select count(*) from unimarket_private.incidents_v1 where status in('open','reviewing','awaiting_information')),
  'incidents_closed',(select count(*) from unimarket_private.incidents_v1 where status in('resolved','dismissed'))
  )
 );
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_admin_snapshot() from public,anon,authenticated,service_role;
grant execute on function public.unimarket_admin_snapshot() to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_admin_command(jsonb)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_admin_command(jsonb)') and prosrc=$expected$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;reason text;old jsonb;next jsonb;audit unimarket_private.audit_entries_v1;c unimarket_private.categories_v1;p public.unimarket_products;m public.unimarket_demo_members;i unimarket_private.incidents_v1;allowed text[];restricted boolean;enabled boolean;target_type text;
begin
 if not unimarket_private.is_administrator() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('category_create','category_update','category_archive','publication_moderate','account_moderate','incident_update') then raise invalid_parameter_value;end if;
 allowed:=case action when 'category_create' then array['action','key','reason','name'] when 'category_update' then array['action','key','reason','target_id','revision','name','active'] when 'category_archive' then array['action','key','reason','target_id','revision'] when 'publication_moderate' then array['action','key','reason','target_id','restricted'] when 'account_moderate' then array['action','key','reason','target_id','enabled'] else array['action','key','reason','target_id','revision','status'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or p_input->>'key' is null or p_input->>'reason' is null or length(btrim(p_input->>'reason')) not between 1 and 2000 then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;reason:=btrim(p_input->>'reason');
 select * into audit from unimarket_private.audit_entries_v1 where actor_id=actor and request_key=key;
 if found then if audit.request<>p_input then raise exception using errcode='PT409',message='admin_attempt_conflict';end if;return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);end if;
 if action<>'category_create' then target:=(p_input->>'target_id')::uuid;if target is null then raise invalid_parameter_value;end if;end if;
 if action like 'category_%' then
  target_type:='category';
  if action in('category_create','category_update') and (p_input->>'name' is null or length(btrim(p_input->>'name')) not between 1 and 80) then raise invalid_parameter_value;end if;
  if action='category_create' then insert into unimarket_private.categories_v1(name) values(btrim(p_input->>'name')) returning * into c;target:=c.id;old:='{}'::jsonb;
  else
   if jsonb_typeof(p_input->'revision') is distinct from 'number' then raise invalid_parameter_value;end if;
   select * into c from unimarket_private.categories_v1 where id=target for update;if not found then raise no_data_found;end if;old:=to_jsonb(c);
   if c.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='category_revision_conflict';end if;
   if action='category_archive' then update unimarket_private.categories_v1 set active=false,revision=revision+1 where id=target returning * into c;
   else if jsonb_typeof(p_input->'active') is distinct from 'boolean' then raise invalid_parameter_value;end if;update unimarket_private.categories_v1 set name=btrim(p_input->>'name'),active=(p_input->>'active')::boolean,revision=revision+1 where id=target returning * into c;end if;
  end if;next:=to_jsonb(c);
 elsif action='publication_moderate' then
  target_type:='product';if jsonb_typeof(p_input->'restricted') is distinct from 'boolean' then raise invalid_parameter_value;end if;restricted:=(p_input->>'restricted')::boolean;
  select * into p from public.unimarket_products where id=target for update;if not found then raise no_data_found;end if;
  old:=jsonb_build_object('available',p.is_available,'restricted',coalesce((select active from unimarket_private.publication_blocks_v1 where product_id=target),false));
  insert into unimarket_private.publication_blocks_v1(product_id,active,reason) values(target,restricted,reason) on conflict(product_id) do update set active=excluded.active,reason=excluded.reason,updated_at=pg_catalog.clock_timestamp();
  if restricted then update public.unimarket_products set is_available=false where id=target;end if;
  next:=jsonb_build_object('available',case when restricted then false else p.is_available end,'restricted',restricted);
 elsif action='account_moderate' then
  target_type:='account';if jsonb_typeof(p_input->'enabled') is distinct from 'boolean' then raise invalid_parameter_value;end if;enabled:=(p_input->>'enabled')::boolean;
  if actor=target and not enabled then raise exception using errcode='PT409',message='cannot_suspend_self';end if;
  select * into m from public.unimarket_demo_members where user_id=target for update;if not found then raise no_data_found;end if;
  if enabled and not exists(select 1 from auth.users where id=target and email_confirmed_at is not null) then raise insufficient_privilege;end if;
  old:=jsonb_build_object('enabled',m.enabled);update public.unimarket_demo_members set enabled=(p_input->>'enabled')::boolean where user_id=target;next:=jsonb_build_object('enabled',enabled);
 else
  target_type:='incident';if p_input->>'status' is null or p_input->>'status' not in('reviewing','awaiting_information','resolved','dismissed') or jsonb_typeof(p_input->'revision') is distinct from 'number' then raise invalid_parameter_value;end if;
  select * into i from unimarket_private.incidents_v1 where id=target for update;if not found then raise no_data_found;end if;
  if i.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='incident_revision_conflict';end if;
  old:=jsonb_build_object('status',i.status,'revision',i.revision);update unimarket_private.incidents_v1 set status=p_input->>'status',revision=revision+1 where id=target returning * into i;
  insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) values(target,actor,'administrative_update',i.status,reason);next:=jsonb_build_object('status',i.status,'revision',i.revision);
 end if;
 insert into unimarket_private.audit_entries_v1(actor_id,action,target_type,target_id,reason,before_state,after_state,request_key,request) values(actor,action,target_type,target,reason,old,next,key,p_input) returning * into audit;
 return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);
exception when unique_violation then
 select * into audit from unimarket_private.audit_entries_v1 where actor_id=actor and request_key=(p_input->>'key')::uuid;
 if found and audit.request=p_input then return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);end if;
 raise exception using errcode='PT409',message='administration_unique_conflict';
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'administration_function_collision';end if;
 else execute $ddl$create function public.unimarket_admin_command(p_input jsonb) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;reason text;old jsonb;next jsonb;audit unimarket_private.audit_entries_v1;c unimarket_private.categories_v1;p public.unimarket_products;m public.unimarket_demo_members;i unimarket_private.incidents_v1;allowed text[];restricted boolean;enabled boolean;target_type text;
begin
 if not unimarket_private.is_administrator() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('category_create','category_update','category_archive','publication_moderate','account_moderate','incident_update') then raise invalid_parameter_value;end if;
 allowed:=case action when 'category_create' then array['action','key','reason','name'] when 'category_update' then array['action','key','reason','target_id','revision','name','active'] when 'category_archive' then array['action','key','reason','target_id','revision'] when 'publication_moderate' then array['action','key','reason','target_id','restricted'] when 'account_moderate' then array['action','key','reason','target_id','enabled'] else array['action','key','reason','target_id','revision','status'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or p_input->>'key' is null or p_input->>'reason' is null or length(btrim(p_input->>'reason')) not between 1 and 2000 then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;reason:=btrim(p_input->>'reason');
 select * into audit from unimarket_private.audit_entries_v1 where actor_id=actor and request_key=key;
 if found then if audit.request<>p_input then raise exception using errcode='PT409',message='admin_attempt_conflict';end if;return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);end if;
 if action<>'category_create' then target:=(p_input->>'target_id')::uuid;if target is null then raise invalid_parameter_value;end if;end if;
 if action like 'category_%' then
  target_type:='category';
  if action in('category_create','category_update') and (p_input->>'name' is null or length(btrim(p_input->>'name')) not between 1 and 80) then raise invalid_parameter_value;end if;
  if action='category_create' then insert into unimarket_private.categories_v1(name) values(btrim(p_input->>'name')) returning * into c;target:=c.id;old:='{}'::jsonb;
  else
   if jsonb_typeof(p_input->'revision') is distinct from 'number' then raise invalid_parameter_value;end if;
   select * into c from unimarket_private.categories_v1 where id=target for update;if not found then raise no_data_found;end if;old:=to_jsonb(c);
   if c.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='category_revision_conflict';end if;
   if action='category_archive' then update unimarket_private.categories_v1 set active=false,revision=revision+1 where id=target returning * into c;
   else if jsonb_typeof(p_input->'active') is distinct from 'boolean' then raise invalid_parameter_value;end if;update unimarket_private.categories_v1 set name=btrim(p_input->>'name'),active=(p_input->>'active')::boolean,revision=revision+1 where id=target returning * into c;end if;
  end if;next:=to_jsonb(c);
 elsif action='publication_moderate' then
  target_type:='product';if jsonb_typeof(p_input->'restricted') is distinct from 'boolean' then raise invalid_parameter_value;end if;restricted:=(p_input->>'restricted')::boolean;
  select * into p from public.unimarket_products where id=target for update;if not found then raise no_data_found;end if;
  old:=jsonb_build_object('available',p.is_available,'restricted',coalesce((select active from unimarket_private.publication_blocks_v1 where product_id=target),false));
  insert into unimarket_private.publication_blocks_v1(product_id,active,reason) values(target,restricted,reason) on conflict(product_id) do update set active=excluded.active,reason=excluded.reason,updated_at=pg_catalog.clock_timestamp();
  if restricted then update public.unimarket_products set is_available=false where id=target;end if;
  next:=jsonb_build_object('available',case when restricted then false else p.is_available end,'restricted',restricted);
 elsif action='account_moderate' then
  target_type:='account';if jsonb_typeof(p_input->'enabled') is distinct from 'boolean' then raise invalid_parameter_value;end if;enabled:=(p_input->>'enabled')::boolean;
  if actor=target and not enabled then raise exception using errcode='PT409',message='cannot_suspend_self';end if;
  select * into m from public.unimarket_demo_members where user_id=target for update;if not found then raise no_data_found;end if;
  if enabled and not exists(select 1 from auth.users where id=target and email_confirmed_at is not null) then raise insufficient_privilege;end if;
  old:=jsonb_build_object('enabled',m.enabled);update public.unimarket_demo_members set enabled=(p_input->>'enabled')::boolean where user_id=target;next:=jsonb_build_object('enabled',enabled);
 else
  target_type:='incident';if p_input->>'status' is null or p_input->>'status' not in('reviewing','awaiting_information','resolved','dismissed') or jsonb_typeof(p_input->'revision') is distinct from 'number' then raise invalid_parameter_value;end if;
  select * into i from unimarket_private.incidents_v1 where id=target for update;if not found then raise no_data_found;end if;
  if i.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='incident_revision_conflict';end if;
  old:=jsonb_build_object('status',i.status,'revision',i.revision);update unimarket_private.incidents_v1 set status=p_input->>'status',revision=revision+1 where id=target returning * into i;
  insert into unimarket_private.incident_events_v1(incident_id,actor_id,event_type,status,reason) values(target,actor,'administrative_update',i.status,reason);next:=jsonb_build_object('status',i.status,'revision',i.revision);
 end if;
 insert into unimarket_private.audit_entries_v1(actor_id,action,target_type,target_id,reason,before_state,after_state,request_key,request) values(actor,action,target_type,target,reason,old,next,key,p_input) returning * into audit;
 return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);
exception when unique_violation then
 select * into audit from unimarket_private.audit_entries_v1 where actor_id=actor and request_key=(p_input->>'key')::uuid;
 if found and audit.request=p_input then return jsonb_build_object('audit_id',audit.id,'target_id',audit.target_id,'action',audit.action);end if;
 raise exception using errcode='PT409',message='administration_unique_conflict';
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_admin_command(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_admin_command(jsonb) to authenticated;
commit;
