-- REVIEW ONLY. Not applied remotely. Additive operation state, no changes to T034.
begin;
do $$ begin
 if to_regclass('unimarket_private.operations_v1') is not null then raise exception 'operations_candidate_already_exists_review_definition'; end if;
 if to_regprocedure('unimarket_private.is_demo_member()') is null then raise exception 'membership_missing'; end if;
end $$;
create table unimarket_private.operations_v1 (
 id uuid primary key references public.unimarket_purchase_requests(id),request_id uuid unique not null references public.unimarket_purchase_requests(id),
 buyer_id uuid not null,seller_id uuid not null,revision integer not null default 0,state jsonb not null,
 check(buyer_id<>seller_id)
);
create table unimarket_private.operation_attempts_v1(operation_id uuid not null references unimarket_private.operations_v1(id),actor uuid not null,key uuid not null,input jsonb not null,result jsonb not null,primary key(operation_id,actor,key));
alter table unimarket_private.operations_v1 enable row level security;
alter table unimarket_private.operation_attempts_v1 enable row level security;
revoke all on unimarket_private.operations_v1,unimarket_private.operation_attempts_v1 from public,anon,authenticated;
create function public.unimarket_operations() returns setof jsonb language sql security definer set search_path='' as $$
 select to_jsonb(o) from unimarket_private.operations_v1 o where unimarket_private.is_demo_member() and auth.uid() in(o.buyer_id,o.seller_id) order by o.id;
$$;
create function public.unimarket_operation(p_id uuid) returns jsonb language sql security definer set search_path='' as $$
 select to_jsonb(o) from unimarket_private.operations_v1 o where o.id=p_id and unimarket_private.is_demo_member() and auth.uid() in(o.buyer_id,o.seller_id);
$$;
create function public.unimarket_operation_command(p_id uuid,p_input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare o unimarket_private.operations_v1; r public.unimarket_purchase_requests; a uuid:=auth.uid(); s jsonb; action text:=p_input->>'action'; ev jsonb; prior unimarket_private.operation_attempts_v1; output jsonb; v integer; jointly_accepted boolean; last_kind text;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_input is null or jsonb_typeof(p_input)<>'object' or jsonb_typeof(p_input->'revision') is distinct from 'number' or (p_input->>'revision')::numeric<0 or (p_input->>'revision')::numeric<>trunc((p_input->>'revision')::numeric) or jsonb_typeof(p_input->'action') is distinct from 'string' or exists(select 1 from jsonb_object_keys(p_input) k where k not in('action','revision','key','terms','amount_cents','reason','receipt_path')) or p_input->>'key' is null then raise invalid_parameter_value; end if;
 perform (p_input->>'key')::uuid;
 -- Lock the originating request for creation and every mutation; serializes competing creates.
 select * into r from public.unimarket_purchase_requests where id=p_id for update;
 if not found or a not in(r.buyer_id,r.seller_id) then raise insufficient_privilege; end if;
 if r.status<>'accepted' then raise exception using errcode='40001',message='request_not_accepted'; end if;
 select * into o from unimarket_private.operations_v1 where id=p_id for update;
 if not found then
  if action<>'create' or (p_input->>'revision')::integer<>0 then raise exception using errcode='40001',message='operation_missing'; end if;
  insert into unimarket_private.operations_v1 values(p_id,p_id,r.buyer_id,r.seller_id,0,'{"versions":[],"approvals":[],"fulfilled":false,"received":false,"payment_received":false,"cancelled":false,"events":[]}'::jsonb) returning * into o;
 end if;
 select * into prior from unimarket_private.operation_attempts_v1 where operation_id=p_id and actor=a and key=(p_input->>'key')::uuid;
 if found then
  if prior.input<>p_input then raise exception using errcode='40001',message='key_conflict'; end if;
  return prior.result;
 end if;
 if o.revision<>(p_input->>'revision')::integer then raise exception using errcode='40001',message='stale_revision'; end if;
 s:=o.state; v:=jsonb_array_length(s->'versions'); jointly_accepted:=(s->'approvals') ? o.buyer_id::text and (s->'approvals') ? o.seller_id::text;
 if (s->>'cancelled')::boolean and action<>'refund' then raise exception using errcode='40001',message='cancelled'; end if;
 ev:=jsonb_build_object('action',action,'actor',a,'at',clock_timestamp());
 if action='create' then null;
 elsif action='revise' then
  if (s->>'fulfilled')::boolean or (s->>'received')::boolean or jsonb_array_length(s->'events')>0 and exists(select 1 from jsonb_array_elements(s->'events') e where e->>'action' in('report','confirm_payment')) then raise exception using errcode='40001',message='operation_started'; end if;
  if length(btrim(p_input->>'terms')) not between 1 and 5000 or (p_input->>'amount_cents')::numeric<0 or (p_input->>'amount_cents')::numeric<>trunc((p_input->>'amount_cents')::numeric) or (p_input->>'amount_cents')::numeric>9007199254740991 or p_input->>'terms' is null or p_input->>'amount_cents' is null then raise invalid_parameter_value; end if;
  s:=s||jsonb_build_object('versions',(s->'versions')||jsonb_build_array(jsonb_build_object('number',v+1,'terms',p_input->>'terms','amount_cents',(p_input->>'amount_cents')::bigint,'actor',a,'at',clock_timestamp())),'approvals','[]'::jsonb);
 elsif action='accept' then
  if v=0 then raise invalid_parameter_value; end if;
  if not (s->'approvals') ? a::text then s:=s||jsonb_build_object('approvals',(s->'approvals')||to_jsonb(a::text)); end if;
 elsif action='fulfill' then
  if a<>o.seller_id or not jointly_accepted then raise insufficient_privilege; end if;
  s:=s||'{"fulfilled":true}';
 elsif action='receive' then
  if a<>o.buyer_id or not jointly_accepted or not (s->>'fulfilled')::boolean then raise insufficient_privilege; end if;
  s:=s||'{"received":true}';
 elsif action in('report','observe','clarify','confirm_payment','refund','cancel') then
  if length(btrim(p_input->>'reason')) not between 1 and 1000 or p_input->>'reason' is null then raise invalid_parameter_value; end if;
  ev:=ev||jsonb_build_object('reason',p_input->>'reason');
  select e->>'action' into last_kind from jsonb_array_elements(s->'events') with ordinality x(e,n) where e->>'action' in('report','observe','clarify','confirm_payment','refund') order by n desc limit 1;
  if action='cancel' then
   if (s->>'payment_received')::boolean and (s->>'received')::boolean and (s->>'fulfilled')::boolean then raise exception using errcode='40001',message='completed'; end if;
   s:=s||'{"cancelled":true}';
  else
   if not jointly_accepted then raise insufficient_privilege; end if;
   if action='report' and (a<>o.buyer_id or last_kind is not null) then raise insufficient_privilege; end if;
   if action='clarify' and (a<>o.buyer_id or last_kind is distinct from 'observe') then raise insufficient_privilege; end if;
   if action in('observe','confirm_payment') and (a<>o.seller_id or last_kind is null or last_kind not in('report','clarify')) then raise insufficient_privilege; end if;
   if action='refund' and (a<>o.seller_id or not (s->>'payment_received')::boolean) then raise insufficient_privilege; end if;
   if action='report' or (action='clarify' and p_input ? 'receipt_path') then
    if p_input->>'receipt_path' is null or split_part(p_input->>'receipt_path','/',1)<>p_id::text or split_part(p_input->>'receipt_path','/',2)<>a::text or not exists(select 1 from storage.objects where bucket_id='unimarket-receipts' and name=p_input->>'receipt_path') then raise insufficient_privilege; end if;
    ev:=ev||jsonb_build_object('receipt_path',p_input->>'receipt_path');
   end if;
   if action='confirm_payment' then s:=s||'{"payment_received":true}'; end if;
  end if;
 else raise invalid_parameter_value;
 end if;
 s:=s||jsonb_build_object('events',(s->'events')||jsonb_build_array(ev));
 update unimarket_private.operations_v1 set state=s,revision=revision+1 where id=p_id returning to_jsonb(operations_v1.*) into output;
 insert into unimarket_private.operation_attempts_v1 values(p_id,a,(p_input->>'key')::uuid,p_input,output);
 return output;
end $$;
revoke all on function public.unimarket_operations(),public.unimarket_operation(uuid),public.unimarket_operation_command(uuid,jsonb) from public,anon;
grant execute on function public.unimarket_operations(),public.unimarket_operation(uuid),public.unimarket_operation_command(uuid,jsonb) to authenticated;
-- Private receipt authorization: uploaded buyer objects remain private; seller reads only linked evidence.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('unimarket-receipts','unimarket-receipts',false,5242880,array['image/jpeg','image/png']) on conflict(id) do nothing;
do $$ begin if not exists(select 1 from storage.buckets where id='unimarket-receipts' and public=false and file_size_limit=5242880 and allowed_mime_types=array['image/jpeg','image/png']) then raise exception 'receipt_bucket_conflict'; end if; end $$;
create function unimarket_private.receipt_allowed(p_path text,p_write boolean) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from unimarket_private.operations_v1 o where o.id::text=split_part(p_path,'/',1) and unimarket_private.is_demo_member() and
 case when p_write then auth.uid()=o.buyer_id and split_part(p_path,'/',2)=auth.uid()::text and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text
 else (auth.uid()=o.buyer_id and split_part(p_path,'/',2)=auth.uid()::text) or (auth.uid()=o.seller_id and exists(select 1 from jsonb_array_elements(o.state->'events') e where e->>'receipt_path'=p_path)) end);
$$;
revoke all on function unimarket_private.receipt_allowed(text,boolean) from public,anon;
grant usage on schema unimarket_private to authenticated;
grant execute on function unimarket_private.receipt_allowed(text,boolean) to authenticated;
create policy unimarket_receipts_insert_v1 on storage.objects for insert to authenticated with check(bucket_id='unimarket-receipts' and unimarket_private.receipt_allowed(name,true) and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$');
create policy unimarket_receipts_read_v1 on storage.objects for select to authenticated using(bucket_id='unimarket-receipts' and unimarket_private.receipt_allowed(name,false));
create function public.unimarket_agreement_receiver(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(r)-'user_id' from unimarket_private.receivers r join unimarket_private.operations_v1 o on r.user_id=o.seller_id where o.id=p_id and auth.uid()=o.buyer_id and unimarket_private.is_demo_member() and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text;
$$;
revoke all on function public.unimarket_agreement_receiver(uuid) from public,anon;
grant execute on function public.unimarket_agreement_receiver(uuid) to authenticated;
commit;
