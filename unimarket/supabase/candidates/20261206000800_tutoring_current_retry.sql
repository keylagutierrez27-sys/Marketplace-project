-- Idempotent retries re-project CURRENT authorization/state, never replay a private venue snapshot.
begin;
do $upgrade$
declare p pg_proc;
begin
 select * into p from pg_proc where oid=to_regprocedure('public.unimarket_tutoring_command(jsonb)');
 if not found or not p.prosecdef or p.proconfig is distinct from array['search_path=""'] or p.prorettype<>'jsonb'::regtype or p.proowner<>(select oid from pg_roles where rolname=current_user) then raise exception 'tutoring_upgrade_definition_conflict';end if;
 if p.prosrc=$after$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;allowed text[];o unimarket_private.operations_v1;r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;previous unimarket_private.tutoring_attempts_v1;result jsonb;conflict boolean;start_time timestamptz;end_time timestamptz;version integer;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('publish_slot','retire_slot','request','confirm','location','propose','accept_reschedule') then raise invalid_parameter_value;end if;
 allowed:=case action when 'publish_slot' then array['action','key','starts_at','ends_at'] when 'retire_slot' then array['action','key','slot_id'] when 'request' then array['action','key','operation_id','slot_id'] when 'location' then array['action','key','id','revision','location'] when 'propose' then array['action','key','id','revision','slot_id'] else array['action','key','id','revision'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_input ? k or p_input->k='null'::jsonb) then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||key::text,0));
 select * into previous from unimarket_private.tutoring_attempts_v1 where actor_id=actor and request_key=key;if found then if previous.input<>p_input then raise exception using errcode='PT409',message='tutoring_attempt_conflict';end if;if previous.result ? 'id' then return public.unimarket_reservation((previous.result->>'id')::uuid);end if;return (select jsonb_build_object('slot_id',id,'active',active) from unimarket_private.tutor_slots_v1 where id=(previous.result->>'slot_id')::uuid and tutor_id=actor);end if;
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
$after$ then null;
 elsif p.prosrc=$before$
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
$before$ then
 execute $ddl$create or replace function public.unimarket_tutoring_command(p_input jsonb) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare actor uuid:=auth.uid();action text:=p_input->>'action';key uuid;target uuid;allowed text[];o unimarket_private.operations_v1;r unimarket_private.reservations_v1;s unimarket_private.tutor_slots_v1;previous unimarket_private.tutoring_attempts_v1;result jsonb;conflict boolean;start_time timestamptz;end_time timestamptz;version integer;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege;end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or action is null or action not in('publish_slot','retire_slot','request','confirm','location','propose','accept_reschedule') then raise invalid_parameter_value;end if;
 allowed:=case action when 'publish_slot' then array['action','key','starts_at','ends_at'] when 'retire_slot' then array['action','key','slot_id'] when 'request' then array['action','key','operation_id','slot_id'] when 'location' then array['action','key','id','revision','location'] when 'propose' then array['action','key','id','revision','slot_id'] else array['action','key','id','revision'] end;
 if exists(select 1 from jsonb_object_keys(p_input) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_input ? k or p_input->k='null'::jsonb) then raise invalid_parameter_value;end if;
 key:=(p_input->>'key')::uuid;perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||key::text,0));
 select * into previous from unimarket_private.tutoring_attempts_v1 where actor_id=actor and request_key=key;if found then if previous.input<>p_input then raise exception using errcode='PT409',message='tutoring_attempt_conflict';end if;if previous.result ? 'id' then return public.unimarket_reservation((previous.result->>'id')::uuid);end if;return (select jsonb_build_object('slot_id',id,'active',active) from unimarket_private.tutor_slots_v1 where id=(previous.result->>'slot_id')::uuid and tutor_id=actor);end if;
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
$body$;$ddl$;
 else raise exception 'tutoring_upgrade_body_conflict';end if;
end $upgrade$;
revoke all on function public.unimarket_tutoring_command(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_tutoring_command(jsonb) to authenticated;
commit;
