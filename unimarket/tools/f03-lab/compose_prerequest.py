"""Render review-only composition for an explicitly identified existing hook.

Does not discover hooks, alter configuration, execute SQL or assume absence.
"""
import re


def render_chain(previous_schema, previous_function):
    for value in (previous_schema, previous_function):
        if not isinstance(value, str) or not re.fullmatch(r'[a-z_][a-z0-9_]{0,62}', value):
            raise ValueError('reviewed_previous_hook_required')
    if previous_schema == 'unimarket_http_guard':
        raise ValueError('recursive_or_unreviewed_chain')
    # No SET search_path on this wrapper: the old hook must see its original
    # ambient path. Both calls are fully qualified; no caller-supplied SQL.
    return f'''begin;
set local lock_timeout = '5s';
do $review$
declare
  prior_oid oid;
  actor text;
begin
  -- Catalog lookup does not require granting the installer access to the old
  -- hook's private namespace. Execution still uses each API caller's rights.
  select p.oid into prior_oid from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='{previous_schema}' and p.proname='{previous_function}'
    and p.pronargs=0 and p.prokind='f';
  if prior_oid is null or not exists(select 1 from pg_catalog.pg_proc where oid=prior_oid
      and prokind='f' and pronargs=0 and prorettype='pg_catalog.void'::regtype) then
    raise exception 'Reviewed prior hook required' using errcode='55000';
  end if;
  foreach actor in array array['anon','authenticated','service_role'] loop
    if not pg_catalog.has_schema_privilege(actor,'{previous_schema}','USAGE')
       or not pg_catalog.has_function_privilege(actor,prior_oid,'EXECUTE') then
      raise exception 'Prior hook API permissions require review' using errcode='42501';
    end if;
  end loop;
end;
$review$;
create function unimarket_http_guard.pre_request_chain()
returns void language plpgsql security invoker as $$
begin
  perform "{previous_schema}"."{previous_function}"();
  perform unimarket_http_guard.require_anonymous_read_only();
end;
$$;
revoke all on function unimarket_http_guard.pre_request_chain()
  from public, anon, authenticated, service_role, unimarket_public_reader;
grant execute on function unimarket_http_guard.pre_request_chain() to anon, authenticated, service_role;
commit;
'''
