-- PREPARADA, NO EJECUTADA. PostgreSQL 17.12. Una sola sentencia de lectura.
-- Candidata local: 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
-- No lee filas de negocio/Auth ni llama funciones de UniMarket.
-- query_to_xml ejecuta SOLO el SELECT fijo de existencia de la version de
-- historial, y solo si existen la relacion/columna y permisos de lectura.
-- Los permisos efectivos no prueban comportamiento RLS ni acceso HTTP/Data API.
WITH RECURSIVE
expected_relations(schema_name, object_name, expected_kind) AS (
  VALUES ('public', 'unimarket_demo_members', 'r'),
         ('public', 'unimarket_products', 'r'),
         ('public', 'unimarket_purchase_requests', 'r'),
         ('public', 'unimarket_public_products', 'v')
),
objects AS (
  SELECT e.*, c.oid, c.relkind::text AS actual_kind, c.relowner,
         c.relrowsecurity, c.relforcerowsecurity, c.reloptions, c.relacl
  FROM expected_relations e
  LEFT JOIN pg_catalog.pg_namespace n ON n.nspname = e.schema_name
  LEFT JOIN pg_catalog.pg_class c ON c.relnamespace = n.oid AND c.relname = e.object_name
),
expected_roles(role_name) AS (
  VALUES ('anon'), ('authenticated'), ('service_role'), ('unimarket_public_reader')
),
roles AS (
  SELECT e.role_name, r.oid, r.rolsuper, r.rolinherit, r.rolcreaterole,
         r.rolcreatedb, r.rolcanlogin, r.rolreplication, r.rolbypassrls
  FROM expected_roles e LEFT JOIN pg_catalog.pg_roles r ON r.rolname = e.role_name
),
reader AS (SELECT oid FROM roles WHERE role_name = 'unimarket_public_reader'),
reader_paths(member_oid, visited, role_path, inherit_path, set_path) AS (
  SELECT m.member, ARRAY[m.roleid, m.member],
         ARRAY['unimarket_public_reader'::text, pg_catalog.pg_get_userbyid(m.member)::text],
         m.inherit_option, m.set_option
  FROM pg_catalog.pg_auth_members m JOIN reader r ON m.roleid = r.oid
  UNION ALL
  SELECT m.member, p.visited || m.member,
         p.role_path || pg_catalog.pg_get_userbyid(m.member)::text,
         p.inherit_path AND m.inherit_option, p.set_path AND m.set_option
  FROM reader_paths p JOIN pg_catalog.pg_auth_members m ON m.roleid = p.member_oid
  WHERE NOT m.member = ANY(p.visited)
),
expected_functions(signature, expected_definer) AS (
  VALUES ('unimarket_private.guard_product_values()', false),
         ('unimarket_private.is_demo_member()', true),
         ('unimarket_private.guard_request_insert()', true),
         ('unimarket_private.product_owner_is_enabled(uuid)', true),
         ('unimarket_private.guard_request_decision()', true)
),
functions AS (
  SELECT e.*, p.oid, p.proowner, p.prosecdef, p.proconfig, p.proacl, p.provolatile
  FROM expected_functions e
  LEFT JOIN pg_catalog.pg_proc p ON p.oid = pg_catalog.to_regprocedure(e.signature)
),
expected_triggers(table_name, trigger_name) AS (
  VALUES ('unimarket_products', 'unimarket_product_values'),
         ('unimarket_purchase_requests', 'unimarket_request_insert'),
         ('unimarket_purchase_requests', 'unimarket_request_decision')
),
history AS (
  SELECT c.oid, c.relkind, c.relrowsecurity
  FROM (SELECT pg_catalog.to_regclass('supabase_migrations.schema_migrations') AS oid) h
  LEFT JOIN pg_catalog.pg_class c ON c.oid = h.oid
)
SELECT pg_catalog.jsonb_build_object(
  'server_version', pg_catalog.current_setting('server_version'),
  'inspection_session_role', current_user,
  'history', (SELECT CASE
    WHEN h.oid IS NULL THEN pg_catalog.jsonb_build_object('status', 'ausente; pendiente')
    WHEN h.relkind NOT IN ('r', 'p') THEN pg_catalog.jsonb_build_object('status', 'tipo de historial inesperado; revisar')
    WHEN NOT EXISTS (SELECT 1 FROM pg_catalog.pg_attribute a
      WHERE a.attrelid = h.oid AND a.attname = 'version' AND a.attnum > 0 AND NOT a.attisdropped)
      THEN pg_catalog.jsonb_build_object('status', 'columna version ausente; pendiente')
    WHEN NOT pg_catalog.has_schema_privilege(current_user, 'supabase_migrations', 'USAGE')
      THEN pg_catalog.jsonb_build_object('status', 'USAGE de historial pendiente')
    WHEN NOT pg_catalog.has_column_privilege(current_user, h.oid, 'version', 'SELECT')
      THEN pg_catalog.jsonb_build_object('status', 'SELECT de version pendiente')
    ELSE pg_catalog.jsonb_build_object('status', 'consultado segun visibilidad de sesion; no acredita hash',
      'rls_enabled', h.relrowsecurity,
      'version_presente_xml', pg_catalog.query_to_xml(
        'SELECT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = ''20261125000100'') AS version_presente',
        false, false, '')::text)
    END FROM history h),
  'objects', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'object', o.schema_name || '.' || o.object_name,
    'status', CASE WHEN o.oid IS NULL THEN 'ausente; pendiente' ELSE 'presente' END,
    'expected_kind', o.expected_kind, 'actual_kind', o.actual_kind,
    'owner', pg_catalog.pg_get_userbyid(o.relowner),
    'rls_enabled', o.relrowsecurity, 'rls_forced', o.relforcerowsecurity,
    'view_options', o.reloptions,
    'view_definition', CASE WHEN o.actual_kind = 'v' THEN pg_catalog.pg_get_viewdef(o.oid, true) END,
    'columns', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'name', a.attname, 'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull,
      'column_acl', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantee', CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee) END,
        'grantor', pg_catalog.pg_get_userbyid(x.grantor), 'privilege', x.privilege_type, 'grantable', x.is_grantable))
        FROM pg_catalog.aclexplode(a.attacl) x)) ORDER BY a.attnum)
      FROM pg_catalog.pg_attribute a WHERE a.attrelid = o.oid AND a.attnum > 0 AND NOT a.attisdropped),
    'acl', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'grantee', CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee) END,
      'grantor', pg_catalog.pg_get_userbyid(x.grantor), 'privilege', x.privilege_type, 'grantable', x.is_grantable))
      FROM pg_catalog.aclexplode(CASE WHEN o.oid IS NOT NULL
        THEN COALESCE(o.relacl, pg_catalog.acldefault('r', o.relowner)) END) x)
  ) ORDER BY o.object_name) FROM objects o),
  'expected_policy_names', pg_catalog.to_jsonb(ARRAY[
    'demo_member_read_self', 'product_read_available', 'product_insert_self',
    'request_read_participant', 'request_insert_buyer', 'request_decide_seller',
    'public_reader_enabled_members', 'public_reader_available_products']),
  'policies', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'table', p.schemaname || '.' || p.tablename, 'name', p.policyname,
    'roles', p.roles, 'command', p.cmd, 'permissive', p.permissive,
    'using', p.qual, 'with_check', p.with_check) ORDER BY p.tablename, p.policyname), '[]'::jsonb)
    FROM pg_catalog.pg_policies p JOIN objects o ON p.schemaname = o.schema_name AND p.tablename = o.object_name),
  'roles', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'role', r.role_name, 'status', CASE WHEN r.oid IS NULL THEN 'ausente; pendiente' ELSE 'presente' END,
    'superuser', r.rolsuper, 'inherit', r.rolinherit, 'create_role', r.rolcreaterole,
    'create_db', r.rolcreatedb, 'login', r.rolcanlogin,
    'replication', r.rolreplication, 'bypass_rls', r.rolbypassrls) ORDER BY r.role_name) FROM roles r),
  'reader_direct_memberships', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'granted_role', pg_catalog.pg_get_userbyid(m.roleid), 'member', pg_catalog.pg_get_userbyid(m.member),
    'grantor', pg_catalog.pg_get_userbyid(m.grantor), 'admin', m.admin_option,
    'inherit', m.inherit_option, 'set', m.set_option)), '[]'::jsonb)
    FROM pg_catalog.pg_auth_members m JOIN reader r ON m.roleid = r.oid OR m.member = r.oid),
  'reader_membership_paths', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'path_from_reader_to_member', p.role_path, 'inherit_path', p.inherit_path, 'set_path', p.set_path)), '[]'::jsonb)
    FROM reader_paths p),
  'reader_capabilities', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'role', r.rolname,
    'member_of_reader', pg_catalog.pg_has_role(r.oid, v.oid, 'MEMBER'),
    'inherits_reader_usage', pg_catalog.pg_has_role(r.oid, v.oid, 'USAGE'),
    'can_set_reader', pg_catalog.pg_has_role(r.oid, v.oid, 'SET'),
    'reader_inherits_role', pg_catalog.pg_has_role(v.oid, r.oid, 'USAGE'),
    'reader_can_set_role', pg_catalog.pg_has_role(v.oid, r.oid, 'SET')) ORDER BY r.rolname), '[]'::jsonb)
    FROM pg_catalog.pg_roles r CROSS JOIN reader v WHERE v.oid IS NOT NULL),
  'effective_table_privileges', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'role', r.role_name, 'object', o.object_name, 'privilege', p.name,
    'allowed', CASE WHEN r.oid IS NOT NULL AND o.oid IS NOT NULL AND o.actual_kind IN ('r', 'v')
      THEN pg_catalog.has_table_privilege(r.oid, o.oid, p.name) END))
    FROM roles r CROSS JOIN objects o CROSS JOIN
    (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(name)),
  'effective_column_privileges', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'role', r.role_name, 'object', o.object_name, 'column', a.attname, 'privilege', p.name,
    'allowed', CASE WHEN r.oid IS NOT NULL THEN pg_catalog.has_column_privilege(r.oid, o.oid, a.attnum, p.name) END))
    FROM roles r CROSS JOIN objects o JOIN pg_catalog.pg_attribute a
      ON a.attrelid = o.oid AND a.attnum > 0 AND NOT a.attisdropped
    CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES')) p(name)
    WHERE o.actual_kind IN ('r', 'v')),
  'schemas', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'schema', s.name, 'status', CASE WHEN n.oid IS NULL THEN 'ausente; pendiente' ELSE 'presente' END,
    'owner', pg_catalog.pg_get_userbyid(n.nspowner),
    'acl', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'grantee', CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee) END,
      'privilege', x.privilege_type, 'grantable', x.is_grantable))
      FROM pg_catalog.aclexplode(CASE WHEN n.oid IS NOT NULL
        THEN COALESCE(n.nspacl, pg_catalog.acldefault('n', n.nspowner)) END) x),
    'effective', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'role', r.role_name, 'usage', CASE WHEN r.oid IS NOT NULL AND n.oid IS NOT NULL
        THEN pg_catalog.has_schema_privilege(r.oid, n.oid, 'USAGE') END,
      'create', CASE WHEN r.oid IS NOT NULL AND n.oid IS NOT NULL
        THEN pg_catalog.has_schema_privilege(r.oid, n.oid, 'CREATE') END)) FROM roles r)))
    FROM (VALUES ('public'), ('unimarket_private')) s(name)
    LEFT JOIN pg_catalog.pg_namespace n ON n.nspname = s.name),
  'functions', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'signature', f.signature, 'status', CASE WHEN f.oid IS NULL THEN 'ausente; pendiente' ELSE 'presente' END,
    'owner', pg_catalog.pg_get_userbyid(f.proowner), 'expected_definer', f.expected_definer,
    'actual_definer', f.prosecdef, 'volatility', f.provolatile,
    'empty_search_path', CASE WHEN f.oid IS NOT NULL THEN EXISTS (
      SELECT 1 FROM unnest(f.proconfig) setting WHERE setting IN ('search_path=', 'search_path=""')) END,
    'definition_md5', CASE WHEN f.oid IS NOT NULL AND p.prokind IN ('f', 'p')
      THEN pg_catalog.md5(pg_catalog.pg_get_functiondef(f.oid)) END,
    'acl', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'grantee', CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee) END,
      'privilege', x.privilege_type, 'grantable', x.is_grantable))
      FROM pg_catalog.aclexplode(CASE WHEN f.oid IS NOT NULL
        THEN COALESCE(f.proacl, pg_catalog.acldefault('f', f.proowner)) END) x),
    'execute', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role', r.role_name,
      'allowed', CASE WHEN r.oid IS NOT NULL AND f.oid IS NOT NULL
        THEN pg_catalog.has_function_privilege(r.oid, f.oid, 'EXECUTE') END)) FROM roles r)) ORDER BY f.signature)
    FROM functions f LEFT JOIN pg_catalog.pg_proc p ON p.oid = f.oid),
  'expected_triggers', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'table', e.table_name, 'trigger', e.trigger_name,
    'status', CASE WHEN t.oid IS NULL THEN 'ausente; pendiente' ELSE 'presente' END,
    'enabled', t.tgenabled, 'definition', CASE WHEN t.oid IS NOT NULL THEN pg_catalog.pg_get_triggerdef(t.oid, true) END))
    FROM expected_triggers e JOIN objects o ON o.object_name = e.table_name
    LEFT JOIN pg_catalog.pg_trigger t ON t.tgrelid = o.oid AND t.tgname = e.trigger_name AND NOT t.tgisinternal),
  'all_user_triggers', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'table', o.object_name, 'name', t.tgname, 'enabled', t.tgenabled,
    'definition', pg_catalog.pg_get_triggerdef(t.oid, true))), '[]'::jsonb)
    FROM objects o JOIN pg_catalog.pg_trigger t ON t.tgrelid = o.oid WHERE NOT t.tgisinternal),
  'constraints', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'table', o.object_name, 'name', c.conname, 'validated', c.convalidated,
    'definition', pg_catalog.pg_get_constraintdef(c.oid, true))), '[]'::jsonb)
    FROM objects o JOIN pg_catalog.pg_constraint c ON c.conrelid = o.oid),
  'relevant_default_acl', (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'creator', pg_catalog.pg_get_userbyid(d.defaclrole), 'schema', COALESCE(n.nspname, '(global)'),
    'object_type', d.defaclobjtype,
    'grantee', CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee) END,
    'privilege', x.privilege_type, 'grantable', x.is_grantable)), '[]'::jsonb)
    FROM pg_catalog.pg_default_acl d LEFT JOIN pg_catalog.pg_namespace n ON n.oid = d.defaclnamespace
    CROSS JOIN LATERAL pg_catalog.aclexplode(d.defaclacl) x
    WHERE (d.defaclnamespace = 0 OR n.nspname IN ('public', 'unimarket_private'))
      AND (d.defaclrole IN (SELECT relowner FROM objects WHERE oid IS NOT NULL)
        OR d.defaclrole IN (SELECT proowner FROM functions WHERE oid IS NOT NULL)
        OR pg_catalog.pg_get_userbyid(d.defaclrole) IN ('postgres', 'supabase_admin')))
) AS t034_metadata_report;
