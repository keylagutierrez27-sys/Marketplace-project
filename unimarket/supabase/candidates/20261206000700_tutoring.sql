-- Availability and paid reservations. Existing agreement/payment facts are never rewritten.
begin;
do $$ begin if to_regclass('unimarket_private.tutor_slots_v1') is not null and obj_description(to_regclass('unimarket_private.tutor_slots_v1'),'pg_class') is distinct from 'unimarket-tutoring-v1-tutor_slots_v1' then raise exception 'tutoring_table_collision';end if;end $$;
create table if not exists unimarket_private.tutor_slots_v1(id uuid primary key default pg_catalog.gen_random_uuid(),tutor_id uuid not null references auth.users(id),starts_at timestamptz not null,ends_at timestamptz not null,active boolean not null default true,check(ends_at>starts_at and ends_at-starts_at between interval '15 minutes' and interval '8 hours'));
comment on table unimarket_private.tutor_slots_v1 is 'unimarket-tutoring-v1-tutor_slots_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.tutor_slots_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.tutor_slots_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) or (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.tutor_slots_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','tutor_id','starts_at','ends_at','active'] then raise exception 'tutoring_table_definition_conflict';end if;end $$;
alter table unimarket_private.tutor_slots_v1 enable row level security;
revoke all on unimarket_private.tutor_slots_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.reservations_v1') is not null and obj_description(to_regclass('unimarket_private.reservations_v1'),'pg_class') is distinct from 'unimarket-tutoring-v1-reservations_v1' then raise exception 'tutoring_table_collision';end if;end $$;
create table if not exists unimarket_private.reservations_v1(id uuid primary key default pg_catalog.gen_random_uuid(),operation_id uuid not null unique references unimarket_private.operations_v1(id),buyer_id uuid not null references auth.users(id),tutor_id uuid not null references auth.users(id),slot_id uuid not null references unimarket_private.tutor_slots_v1(id),agreement_version integer not null,status text not null default 'requested' check(status in('requested','confirmed','conflict')),revision integer not null default 0,location text,proposal_slot_id uuid references unimarket_private.tutor_slots_v1(id),proposer_id uuid references auth.users(id),proposal_status text,history jsonb not null default '[]',created_at timestamptz not null default pg_catalog.clock_timestamp());
comment on table unimarket_private.reservations_v1 is 'unimarket-tutoring-v1-reservations_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.reservations_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.reservations_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) or (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.reservations_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['id','operation_id','buyer_id','tutor_id','slot_id','agreement_version','status','revision','location','proposal_slot_id','proposer_id','proposal_status','history','created_at'] then raise exception 'tutoring_table_definition_conflict';end if;end $$;
alter table unimarket_private.reservations_v1 enable row level security;
revoke all on unimarket_private.reservations_v1 from public,anon,authenticated,service_role;
do $$ begin if to_regclass('unimarket_private.tutoring_attempts_v1') is not null and obj_description(to_regclass('unimarket_private.tutoring_attempts_v1'),'pg_class') is distinct from 'unimarket-tutoring-v1-tutoring_attempts_v1' then raise exception 'tutoring_table_collision';end if;end $$;
create table if not exists unimarket_private.tutoring_attempts_v1(actor_id uuid not null references auth.users(id),request_key uuid not null,input jsonb not null,result jsonb not null,primary key(actor_id,request_key));
comment on table unimarket_private.tutoring_attempts_v1 is 'unimarket-tutoring-v1-tutoring_attempts_v1';
do $$ begin if exists(select 1 from pg_policy where polrelid='unimarket_private.tutoring_attempts_v1'::regclass) or not exists(select 1 from pg_class where oid='unimarket_private.tutoring_attempts_v1'::regclass and relowner=(select oid from pg_roles where rolname=current_user)) or (select array_agg(attname::text order by attnum) from pg_attribute where attrelid='unimarket_private.tutoring_attempts_v1'::regclass and attnum>0 and not attisdropped) is distinct from array['actor_id','request_key','input','result'] then raise exception 'tutoring_table_definition_conflict';end if;end $$;
alter table unimarket_private.tutoring_attempts_v1 enable row level security;
revoke all on unimarket_private.tutoring_attempts_v1 from public,anon,authenticated,service_role;
do $guard$ begin if to_regprocedure('public.unimarket_tutor_availability(uuid)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_tutor_availability(uuid)') and prosrc=$expected$
begin
 return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'tutor_id',s.tutor_id,'starts_at',s.starts_at,'ends_at',s.ends_at) order by s.starts_at,s.id),'[]') from (select * from unimarket_private.tutor_slots_v1 where tutor_id=p_tutor and active and starts_at>pg_catalog.clock_timestamp() order by starts_at,id limit 100) s where exists(select 1 from public.unimarket_demo_members m join auth.users u on u.id=m.user_id where m.user_id=s.tutor_id and m.enabled and u.email_confirmed_at is not null));
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'tutoring_function_conflict';end if;
 else execute $ddl$create function public.unimarket_tutor_availability(p_tutor uuid) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
begin
 return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'tutor_id',s.tutor_id,'starts_at',s.starts_at,'ends_at',s.ends_at) order by s.starts_at,s.id),'[]') from (select * from unimarket_private.tutor_slots_v1 where tutor_id=p_tutor and active and starts_at>pg_catalog.clock_timestamp() order by starts_at,id limit 100) s where exists(select 1 from public.unimarket_demo_members m join auth.users u on u.id=m.user_id where m.user_id=s.tutor_id and m.enabled and u.email_confirmed_at is not null));
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_tutor_availability(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_tutor_availability(uuid) to authenticated,anon;
do $guard$ begin if to_regprocedure('public.unimarket_reservation(uuid)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_reservation(uuid)') and prosrc=$expected$
declare r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;o unimarket_private.operations_v1;confirmed boolean;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 select * into r from unimarket_private.reservations_v1 where id=p_id and auth.uid() in(buyer_id,tutor_id);if not found then return null;end if;
 select * into s from unimarket_private.tutor_slots_v1 where id=r.slot_id;select * into o from unimarket_private.operations_v1 where id=r.operation_id;
 confirmed:=coalesce(r.status='confirmed' and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and jsonb_array_length(o.state->'versions')=r.agreement_version and (o.state->'approvals') ? r.buyer_id::text and (o.state->'approvals') ? r.tutor_id::text,false);
 return jsonb_build_object('id',r.id,'operation_id',r.operation_id,'buyer_id',r.buyer_id,'tutor_id',r.tutor_id,'slot_id',r.slot_id,'starts_at',s.starts_at,'ends_at',s.ends_at,'status',case when confirmed then 'confirmed' when r.status='confirmed' then 'confirmation_invalidated' else r.status end,'revision',r.revision,'location',case when confirmed then r.location else null end,'proposal_slot_id',r.proposal_slot_id,'proposer_id',r.proposer_id,'proposal_status',r.proposal_status,'history',r.history);
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'tutoring_function_conflict';end if;
 else execute $ddl$create function public.unimarket_reservation(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;o unimarket_private.operations_v1;confirmed boolean;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 select * into r from unimarket_private.reservations_v1 where id=p_id and auth.uid() in(buyer_id,tutor_id);if not found then return null;end if;
 select * into s from unimarket_private.tutor_slots_v1 where id=r.slot_id;select * into o from unimarket_private.operations_v1 where id=r.operation_id;
 confirmed:=coalesce(r.status='confirmed' and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and jsonb_array_length(o.state->'versions')=r.agreement_version and (o.state->'approvals') ? r.buyer_id::text and (o.state->'approvals') ? r.tutor_id::text,false);
 return jsonb_build_object('id',r.id,'operation_id',r.operation_id,'buyer_id',r.buyer_id,'tutor_id',r.tutor_id,'slot_id',r.slot_id,'starts_at',s.starts_at,'ends_at',s.ends_at,'status',case when confirmed then 'confirmed' when r.status='confirmed' then 'confirmation_invalidated' else r.status end,'revision',r.revision,'location',case when confirmed then r.location else null end,'proposal_slot_id',r.proposal_slot_id,'proposer_id',r.proposer_id,'proposal_status',r.proposal_status,'history',r.history);
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_reservation(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_reservation(uuid) to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_own_reservations()') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_own_reservations()') and prosrc=$expected$
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 return (select coalesce(jsonb_agg(public.unimarket_reservation(id) order by created_at desc,id),'[]') from (select id,created_at from unimarket_private.reservations_v1 where auth.uid() in(buyer_id,tutor_id) order by created_at desc,id limit 100) r);
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'tutoring_function_conflict';end if;
 else execute $ddl$create function public.unimarket_own_reservations() returns jsonb language plpgsql volatile security definer set search_path='' as $body$
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 return (select coalesce(jsonb_agg(public.unimarket_reservation(id) order by created_at desc,id),'[]') from (select id,created_at from unimarket_private.reservations_v1 where auth.uid() in(buyer_id,tutor_id) order by created_at desc,id limit 100) r);
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_own_reservations() from public,anon,authenticated,service_role;
grant execute on function public.unimarket_own_reservations() to authenticated;
do $guard$ begin if to_regprocedure('public.unimarket_tutoring_command(jsonb)') is not null then
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_tutoring_command(jsonb)') and prosrc=$expected$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;allowed text[];o unimarket_private.operations_v1;r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;previous unimarket_private.tutoring_attempts_v1;result jsonb;conflict boolean;start_time timestamptz;end_time timestamptz;version integer;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('publish_slot','retire_slot','request','confirm','location','propose','accept_reschedule') then raise invalid_parameter_value;end if;
 allowed:=case action when 'publish_slot' then array['action','key','starts_at','ends_at'] when 'retire_slot' then array['action','key','slot_id'] when 'request' then array['action','key','operation_id','slot_id'] when 'location' then array['action','key','id','revision','location'] when 'propose' then array['action','key','id','revision','slot_id'] else array['action','key','id','revision'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_input ? k or p_input->k='null'::jsonb) then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||key::text,0));
 select * into previous from unimarket_private.tutoring_attempts_v1 where actor_id=actor and request_key=key;if found then if previous.input<>p_input then raise exception using errcode='PT409',message='tutoring_attempt_conflict';end if;return previous.result;end if;
 if action='publish_slot' then
  start_time:=(p_input->>'starts_at')::timestamptz;end_time:=(p_input->>'ends_at')::timestamptz;if start_time<=pg_catalog.clock_timestamp() or start_time>pg_catalog.clock_timestamp()+interval '1 year' or end_time-start_time not between interval '15 minutes' and interval '8 hours' then raise invalid_parameter_value;end if;
  insert into unimarket_private.tutor_slots_v1(tutor_id,starts_at,ends_at) values(actor,start_time,end_time) returning * into s;result:=jsonb_build_object('slot_id',s.id,'active',true);
 elsif action='retire_slot' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,1));
  select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=actor for update;if not found then raise insufficient_privilege;end if;
  if exists(select 1 from unimarket_private.reservations_v1 where slot_id=s.id and status='confirmed') then raise exception using errcode='PT409',message='confirmed_slot_in_use';end if;
  update unimarket_private.tutor_slots_v1 set active=false where id=s.id;result:=jsonb_build_object('slot_id',s.id,'active',false);
 else
  if action='request' then target:=(p_input->>'operation_id')::uuid;
  else select operation_id into target from unimarket_private.reservations_v1 where id=(p_input->>'id')::uuid and actor in(buyer_id,tutor_id);if not found then raise insufficient_privilege;end if;end if;
  select * into o from unimarket_private.operations_v1 where id=target for update;if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege;end if;
  if coalesce((o.state->>'cancelled')::boolean,true) or not coalesce((o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='PT409',message='accepted_current_agreement_required';end if;
  version:=jsonb_array_length(o.state->'versions');perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(o.seller_id::text,1));
  if action='request' then
   if actor<>o.buyer_id then raise insufficient_privilege;end if;
   select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=o.seller_id and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
   if exists(select 1 from unimarket_private.reservations_v1 where operation_id=o.id) then raise exception using errcode='PT409',message='one_reservation_per_agreement';end if;
   insert into unimarket_private.reservations_v1(operation_id,buyer_id,tutor_id,slot_id,agreement_version) values(o.id,o.buyer_id,o.seller_id,s.id,version) returning * into r;
  else
   select * into r from unimarket_private.reservations_v1 where id=(p_input->>'id')::uuid for update;
   if jsonb_typeof(p_input->'revision') is distinct from 'number' or r.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='reservation_revision_conflict';end if;
   if version<>r.agreement_version or not coalesce((o.state->>'payment_received')::boolean,false) then raise exception using errcode='PT409',message='confirmed_receipt_and_same_version_required';end if;
   if action='location' then
    if actor<>r.tutor_id or r.status<>'confirmed' then raise insufficient_privilege;end if;
    if jsonb_typeof(p_input->'location') is distinct from 'string' or length(btrim(p_input->>'location')) not between 1 and 1000 or p_input->>'location' ~ '[[:cntrl:]]' or (p_input->>'location' ~ '://' and p_input->>'location' !~ '^https://(meet\.google\.com/[a-z-]+|([a-z0-9-]+\.)?zoom\.us/j/[0-9]+)(\?pwd=[a-zA-Z0-9._~-]+)?$') then raise invalid_parameter_value;end if;
    update unimarket_private.reservations_v1 set location=btrim(p_input->>'location') where id=r.id;
   elsif action='propose' then
    if r.status<>'confirmed' or r.proposal_status='pending' then raise exception using errcode='PT409',message='confirmed_reservation_required';end if;
    select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=r.tutor_id and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
    update unimarket_private.reservations_v1 set proposal_slot_id=s.id,proposer_id=actor,proposal_status='pending' where id=r.id;
   else
    if action='accept_reschedule' and (r.status<>'confirmed' or r.proposal_status is distinct from 'pending' or actor=r.proposer_id) then raise exception using errcode='PT409',message='counterparty_proposal_required';end if;
    if action='confirm' and r.status='confirmed' then raise exception using errcode='PT409',message='already_confirmed';end if;
    select * into s from unimarket_private.tutor_slots_v1 where id=case when action='accept_reschedule' then r.proposal_slot_id else r.slot_id end and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
    conflict:=exists(select 1 from unimarket_private.reservations_v1 other join unimarket_private.tutor_slots_v1 os on os.id=other.slot_id join unimarket_private.operations_v1 oo on oo.id=other.operation_id where other.id<>r.id and other.tutor_id=r.tutor_id and other.status='confirmed' and not coalesce((oo.state->>'cancelled')::boolean,false) and tstzrange(os.starts_at,os.ends_at,'[)') && tstzrange(s.starts_at,s.ends_at,'[)'));
    if action='accept_reschedule' then update unimarket_private.reservations_v1 set slot_id=case when conflict then slot_id else s.id end,proposal_status=case when conflict then 'conflict' else 'accepted' end where id=r.id;
    else update unimarket_private.reservations_v1 set status=case when conflict then 'conflict' else 'confirmed' end where id=r.id;end if;
   end if;
  end if;
  update unimarket_private.reservations_v1 set revision=revision+1,history=history||jsonb_build_array(jsonb_build_object('action',action,'actor_id',actor,'at',pg_catalog.clock_timestamp(),'slot_id',s.id,'conflict',coalesce(conflict,false))) where id=r.id;
  result:=public.unimarket_reservation(r.id);
 end if;
 insert into unimarket_private.tutoring_attempts_v1 values(actor,key,p_input,result);return result;
end;
$expected$ and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and proowner=(select oid from pg_roles where rolname=current_user)) then raise exception 'tutoring_function_conflict';end if;
 else execute $ddl$create function public.unimarket_tutoring_command(p_input jsonb) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;allowed text[];o unimarket_private.operations_v1;r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;previous unimarket_private.tutoring_attempts_v1;result jsonb;conflict boolean;start_time timestamptz;end_time timestamptz;version integer;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('publish_slot','retire_slot','request','confirm','location','propose','accept_reschedule') then raise invalid_parameter_value;end if;
 allowed:=case action when 'publish_slot' then array['action','key','starts_at','ends_at'] when 'retire_slot' then array['action','key','slot_id'] when 'request' then array['action','key','operation_id','slot_id'] when 'location' then array['action','key','id','revision','location'] when 'propose' then array['action','key','id','revision','slot_id'] else array['action','key','id','revision'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_input ? k or p_input->k='null'::jsonb) then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||key::text,0));
 select * into previous from unimarket_private.tutoring_attempts_v1 where actor_id=actor and request_key=key;if found then if previous.input<>p_input then raise exception using errcode='PT409',message='tutoring_attempt_conflict';end if;return previous.result;end if;
 if action='publish_slot' then
  start_time:=(p_input->>'starts_at')::timestamptz;end_time:=(p_input->>'ends_at')::timestamptz;if start_time<=pg_catalog.clock_timestamp() or start_time>pg_catalog.clock_timestamp()+interval '1 year' or end_time-start_time not between interval '15 minutes' and interval '8 hours' then raise invalid_parameter_value;end if;
  insert into unimarket_private.tutor_slots_v1(tutor_id,starts_at,ends_at) values(actor,start_time,end_time) returning * into s;result:=jsonb_build_object('slot_id',s.id,'active',true);
 elsif action='retire_slot' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,1));
  select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=actor for update;if not found then raise insufficient_privilege;end if;
  if exists(select 1 from unimarket_private.reservations_v1 where slot_id=s.id and status='confirmed') then raise exception using errcode='PT409',message='confirmed_slot_in_use';end if;
  update unimarket_private.tutor_slots_v1 set active=false where id=s.id;result:=jsonb_build_object('slot_id',s.id,'active',false);
 else
  if action='request' then target:=(p_input->>'operation_id')::uuid;
  else select operation_id into target from unimarket_private.reservations_v1 where id=(p_input->>'id')::uuid and actor in(buyer_id,tutor_id);if not found then raise insufficient_privilege;end if;end if;
  select * into o from unimarket_private.operations_v1 where id=target for update;if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege;end if;
  if coalesce((o.state->>'cancelled')::boolean,true) or not coalesce((o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='PT409',message='accepted_current_agreement_required';end if;
  version:=jsonb_array_length(o.state->'versions');perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(o.seller_id::text,1));
  if action='request' then
   if actor<>o.buyer_id then raise insufficient_privilege;end if;
   select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=o.seller_id and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
   if exists(select 1 from unimarket_private.reservations_v1 where operation_id=o.id) then raise exception using errcode='PT409',message='one_reservation_per_agreement';end if;
   insert into unimarket_private.reservations_v1(operation_id,buyer_id,tutor_id,slot_id,agreement_version) values(o.id,o.buyer_id,o.seller_id,s.id,version) returning * into r;
  else
   select * into r from unimarket_private.reservations_v1 where id=(p_input->>'id')::uuid for update;
   if jsonb_typeof(p_input->'revision') is distinct from 'number' or r.revision<>(p_input->>'revision')::integer then raise exception using errcode='PT409',message='reservation_revision_conflict';end if;
   if version<>r.agreement_version or not coalesce((o.state->>'payment_received')::boolean,false) then raise exception using errcode='PT409',message='confirmed_receipt_and_same_version_required';end if;
   if action='location' then
    if actor<>r.tutor_id or r.status<>'confirmed' then raise insufficient_privilege;end if;
    if jsonb_typeof(p_input->'location') is distinct from 'string' or length(btrim(p_input->>'location')) not between 1 and 1000 or p_input->>'location' ~ '[[:cntrl:]]' or (p_input->>'location' ~ '://' and p_input->>'location' !~ '^https://(meet\.google\.com/[a-z-]+|([a-z0-9-]+\.)?zoom\.us/j/[0-9]+)(\?pwd=[a-zA-Z0-9._~-]+)?$') then raise invalid_parameter_value;end if;
    update unimarket_private.reservations_v1 set location=btrim(p_input->>'location') where id=r.id;
   elsif action='propose' then
    if r.status<>'confirmed' or r.proposal_status='pending' then raise exception using errcode='PT409',message='confirmed_reservation_required';end if;
    select * into s from unimarket_private.tutor_slots_v1 where id=(p_input->>'slot_id')::uuid and tutor_id=r.tutor_id and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
    update unimarket_private.reservations_v1 set proposal_slot_id=s.id,proposer_id=actor,proposal_status='pending' where id=r.id;
   else
    if action='accept_reschedule' and (r.status<>'confirmed' or r.proposal_status is distinct from 'pending' or actor=r.proposer_id) then raise exception using errcode='PT409',message='counterparty_proposal_required';end if;
    if action='confirm' and r.status='confirmed' then raise exception using errcode='PT409',message='already_confirmed';end if;
    select * into s from unimarket_private.tutor_slots_v1 where id=case when action='accept_reschedule' then r.proposal_slot_id else r.slot_id end and active and starts_at>pg_catalog.clock_timestamp() for update;if not found then raise invalid_parameter_value;end if;
    conflict:=exists(select 1 from unimarket_private.reservations_v1 other join unimarket_private.tutor_slots_v1 os on os.id=other.slot_id join unimarket_private.operations_v1 oo on oo.id=other.operation_id where other.id<>r.id and other.tutor_id=r.tutor_id and other.status='confirmed' and not coalesce((oo.state->>'cancelled')::boolean,false) and tstzrange(os.starts_at,os.ends_at,'[)') && tstzrange(s.starts_at,s.ends_at,'[)'));
    if action='accept_reschedule' then update unimarket_private.reservations_v1 set slot_id=case when conflict then slot_id else s.id end,proposal_status=case when conflict then 'conflict' else 'accepted' end where id=r.id;
    else update unimarket_private.reservations_v1 set status=case when conflict then 'conflict' else 'confirmed' end where id=r.id;end if;
   end if;
  end if;
  update unimarket_private.reservations_v1 set revision=revision+1,history=history||jsonb_build_array(jsonb_build_object('action',action,'actor_id',actor,'at',pg_catalog.clock_timestamp(),'slot_id',s.id,'conflict',coalesce(conflict,false))) where id=r.id;
  result:=public.unimarket_reservation(r.id);
 end if;
 insert into unimarket_private.tutoring_attempts_v1 values(actor,key,p_input,result);return result;
end;
$body$;$ddl$;end if;end $guard$;
revoke all on function public.unimarket_tutoring_command(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_tutoring_command(jsonb) to authenticated;
commit;
