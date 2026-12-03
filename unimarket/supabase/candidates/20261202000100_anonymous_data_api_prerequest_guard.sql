-- NEW REVIEW CANDIDATE ONLY. Not queued in active migrations or applied remotely.
-- Alternative to the trigger candidate; does not replace or execute that file.
-- Scope: anon + POST/PATCH/DELETE + the public-products resource path only.
-- Requires separate approval and activation as db-pre-request in PostgREST.
-- Installing this file alone does not activate an HTTP guard.
-- Never replace a configured hook directly: compose it first, preserving its
-- context/denials, after its actual identity and configuration are reviewed.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $review$
begin
  if current_user <> 'postgres'
     or not pg_catalog.has_database_privilege(current_user, pg_catalog.current_database(), 'CREATE')
     or not pg_catalog.has_language_privilege(current_user, 'plpgsql', 'USAGE') then
    raise exception 'Guard creation authority required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_class c
    where c.oid = pg_catalog.to_regclass('public.unimarket_public_products') and c.relkind = 'v'
      and pg_catalog.pg_get_userbyid(c.relowner) = 'unimarket_public_reader'
  ) or not exists (select 1 from pg_catalog.pg_roles where rolname = 'anon')
    or not exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    raise exception 'Expected UniMarket baseline required' using errcode = '55000';
  end if;
  if pg_catalog.to_regnamespace('unimarket_http_guard') is not null then
    raise exception 'Guard namespace collision' using errcode = '42710';
  end if;
end;
$review$;

create schema unimarket_http_guard;
revoke all on schema unimarket_http_guard from public, anon, authenticated, service_role, unimarket_public_reader;

create function unimarket_http_guard.require_anonymous_read_only()
returns void language plpgsql security invoker set search_path = '' as $$
declare
  method text := pg_catalog.upper(pg_catalog.current_setting('request.method', true));
  request_path text := pg_catalog.current_setting('request.path', true);
  normalized_path text := '';
  cursor_pos integer := 1;
  piece text;
  byte_value integer;
begin
  if current_user = 'anon' and method in ('POST', 'PATCH', 'DELETE') and request_path is not null then
    -- Decode ASCII escapes once, without interpreting + as space or decoding
    -- newly produced escapes again. Other paths/bytes are left to PostgREST.
    while cursor_pos <= pg_catalog.char_length(request_path) loop
      piece := pg_catalog.substr(request_path, cursor_pos, 3);
      if piece ~ '^%[0-9A-Fa-f]{2}$' then
        byte_value := ('x' || pg_catalog.substr(piece, 2, 2))::bit(8)::integer;
        normalized_path := normalized_path || case when byte_value between 32 and 126
          then pg_catalog.chr(byte_value) else piece end;
        cursor_pos := cursor_pos + 3;
      else
        normalized_path := normalized_path || pg_catalog.substr(request_path, cursor_pos, 1);
        cursor_pos := cursor_pos + 1;
      end if;
    end loop;
    if normalized_path in ('/unimarket_public_products', '/rest/v1/unimarket_public_products') then
      raise exception using errcode = '42501', message = 'UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY';
    end if;
  end if;
end;
$$;
revoke all on function unimarket_http_guard.require_anonymous_read_only()
  from public, anon, authenticated, service_role, unimarket_public_reader;
-- Name resolution and execution of a read-only pre-request hook only. No DML.
grant usage on schema unimarket_http_guard to anon, authenticated, service_role;
grant execute on function unimarket_http_guard.require_anonymous_read_only() to anon, authenticated, service_role;
commit;
