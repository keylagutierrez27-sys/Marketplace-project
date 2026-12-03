-- EXPERIMENT ONLY. Not a migration candidate and never applied to Supabase.
create schema f03_lab;
revoke all on schema f03_lab from public,anon;
create function f03_lab.reject_view_write() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 -- A log signal survives rollback; no user data, query, credentials or IDs.
 raise log 'F03_LAB_TRIGGER_ENTERED';
 raise exception using errcode='42501',message='F03_LAB_READ_ONLY';
end;
$$;
revoke all on function f03_lab.reject_view_write() from public,anon;
create trigger f03_lab_read_only
 instead of insert or update or delete on public.unimarket_public_products
 for each row execute function f03_lab.reject_view_write();
