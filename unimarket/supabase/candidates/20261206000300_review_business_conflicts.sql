-- Targeted business-conflict classification upgrade; no business data changes.
begin;
do $guard$ begin
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_review(uuid,integer)') and prosrc in($old$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='40001',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='40001',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$old$,$new$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='PT409',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='PT409',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$new$) and prosecdef and proconfig=array['search_path=""'] and prorettype='jsonb'::regtype and not proretset and proowner=(select oid from pg_roles where rolname=current_user) and prolang=(select oid from pg_language where lanname='plpgsql')) then raise exception 'review_upgrade_definition_collision'; end if;
 if exists(select 1 from pg_proc where oid=to_regprocedure('public.unimarket_review(uuid,integer)') and prosrc=$old$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='40001',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='40001',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$old$) then
 execute $ddl$create or replace function public.unimarket_review(p_operation_id uuid,p_stars integer) returns jsonb language plpgsql volatile security definer set search_path='' as $body$
declare o unimarket_private.operations_v1; r unimarket_private.reviews_v1; actor uuid:=auth.uid(); recipient uuid;
begin
 if not unimarket_private.is_demo_member() then raise insufficient_privilege; end if;
 if p_stars is null or p_stars not between 1 and 5 then raise invalid_parameter_value; end if;
 select * into o from unimarket_private.operations_v1 where id=p_operation_id for update;
 if not found or actor not in(o.buyer_id,o.seller_id) then raise insufficient_privilege; end if;
 if not coalesce((o.state->>'fulfilled')::boolean and (o.state->>'received')::boolean and (o.state->>'payment_received')::boolean and not (o.state->>'cancelled')::boolean and (o.state->'approvals') ? o.buyer_id::text and (o.state->'approvals') ? o.seller_id::text,false) then raise exception using errcode='PT409',message='operation_not_completed'; end if;
 recipient:=case when actor=o.buyer_id then o.seller_id else o.buyer_id end;
 insert into unimarket_private.reviews_v1(operation_id,author_id,recipient_id,stars) values(p_operation_id,actor,recipient,p_stars) on conflict(operation_id,author_id) do nothing;
 select * into r from unimarket_private.reviews_v1 where operation_id=p_operation_id and author_id=actor;
 if r.stars<>p_stars then raise exception using errcode='PT409',message='immutable_review'; end if;
 return public.unimarket_own_review(p_operation_id);
end;
$body$;$ddl$;
 end if;
end $guard$;
commit;
