// Fixed metadata SELECT; no configured function is invoked.
export const HOOK_DETAILS_SELECT = `WITH identity_role AS (
  SELECT oid, rolsuper, rolcreaterole FROM pg_catalog.pg_roles WHERE rolname=current_user
), target AS (
  SELECT oid, rolsuper, rolreplication FROM pg_catalog.pg_roles WHERE rolname='authenticator'
), settings AS (
  SELECT CASE WHEN s.setrole=0 AND s.setdatabase=0 THEN 'global'
              WHEN s.setrole=0 THEN 'database'
              WHEN s.setdatabase=0 THEN 'role' ELSE 'role_database' END AS scope,
         CASE WHEN s.setrole=0 AND s.setdatabase=0 THEN 1
              WHEN s.setrole=0 THEN 2 WHEN s.setdatabase=0 THEN 3 ELSE 4 END AS priority,
         substr(c.value, length('pgrst.db_pre_request=')+1) AS value
  FROM pg_catalog.pg_db_role_setting s
  CROSS JOIN LATERAL unnest(s.setconfig) AS c(value)
  WHERE (s.setrole=0 OR s.setrole=(SELECT oid FROM target))
    AND (s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()))
    AND left(c.value,length('pgrst.db_pre_request='))='pgrst.db_pre_request='
), sanitized_settings AS (
  SELECT scope, priority, value<>'' AS hook_present,
    CASE WHEN value ~ '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$' THEN value ELSE NULL END AS hook_function,
    value='' OR value ~ '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$' AS value_understood
  FROM settings
), visible_settings AS (
  SELECT scope, priority, value, 'role_database_catalog'::text AS origin FROM settings
  UNION ALL
  SELECT 'server_session_visible', 0, setting, 'pg_settings_current_session'
  FROM pg_catalog.pg_settings WHERE name='pgrst.db_pre_request'
), named_hooks AS (
  SELECT DISTINCT value AS hook_name FROM visible_settings
  WHERE value ~ '^[a-z_][a-z0-9_]*[.][a-z_][a-z0-9_]*$'
), hook_functions AS (
  SELECT h.hook_name, p.oid, p.proowner, p.proacl, n.oid AS schema_oid
  FROM named_hooks h
  JOIN pg_catalog.pg_namespace n ON n.nspname=split_part(h.hook_name,'.',1)
  JOIN pg_catalog.pg_proc p ON p.pronamespace=n.oid
    AND p.proname=split_part(h.hook_name,'.',2) AND p.pronargs=0 AND p.prokind='f'
), api_roles AS (
  SELECT v.name, r.oid FROM (VALUES ('anon'),('authenticated'),('service_role')) v(name)
  LEFT JOIN pg_catalog.pg_roles r ON r.rolname=v.name
)
SELECT current_user::text AS current_user, session_user::text AS session_user,
  i.rolsuper AS is_superuser, i.rolcreaterole AS has_createrole,
  EXISTS(SELECT 1 FROM target) AS authenticator_exists,
  EXISTS(SELECT 1 FROM pg_catalog.pg_auth_members m WHERE m.roleid=(SELECT oid FROM target)
    AND m.member=i.oid AND m.admin_option) AS direct_admin_option,
  CASE WHEN NOT EXISTS(SELECT 1 FROM target) THEN NULL ELSE
    i.rolsuper OR i.oid=(SELECT oid FROM target) OR
    (i.rolcreaterole AND NOT (SELECT rolsuper FROM target) AND EXISTS(
      SELECT 1 FROM pg_catalog.pg_auth_members m WHERE m.roleid=(SELECT oid FROM target)
      AND m.member=i.oid AND m.admin_option)) END AS role_default_catalog_authority,
  (i.rolsuper OR (SELECT pg_catalog.pg_has_role(i.oid,d.datdba,'USAGE') FROM pg_catalog.pg_database d
    WHERE d.datname=current_database())) AS database_default_catalog_authority,
  CASE WHEN i.rolsuper THEN true
    WHEN EXISTS(SELECT 1 FROM pg_catalog.pg_parameter_acl WHERE parname='pgrst.db_pre_request')
    THEN pg_catalog.has_parameter_privilege(current_user,'pgrst.db_pre_request','ALTER SYSTEM')
    ELSE false END AS server_alter_system_acl,
  (SELECT context FROM pg_catalog.pg_settings WHERE name='pgrst.db_pre_request') AS parameter_context,
  CASE WHEN EXISTS(SELECT 1 FROM pg_catalog.pg_parameter_acl WHERE parname='pgrst.db_pre_request')
    THEN pg_catalog.has_parameter_privilege(current_user,'pgrst.db_pre_request','SET')
    ELSE NULL END AS explicit_parameter_set_acl,
  pg_catalog.has_function_privilege(current_user,'pg_catalog.pg_reload_conf()','EXECUTE') AS postgres_reload_conf_execute,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('scope',scope,'origin',origin,
    'hook_present',value<>'','hook_name',CASE WHEN value ~ '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$' THEN value ELSE NULL END,
    'value_understood',value='' OR value ~ '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$') ORDER BY priority)
    FROM visible_settings),'[]'::jsonb) AS settings,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('hook_name',h.hook_name,
    'function_count',(SELECT count(*) FROM hook_functions f WHERE f.hook_name=h.hook_name),
    'details',COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'owner',CASE WHEN pg_catalog.pg_get_userbyid(f.proowner) IN
        ('postgres','supabase_admin','authenticator','anon','authenticated','service_role','unimarket_public_reader')
        THEN pg_catalog.pg_get_userbyid(f.proowner) ELSE 'other_role' END,
      'acl_is_default',f.proacl IS NULL,
      'acl',COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' WHEN ar.rolname IN
          ('postgres','supabase_admin','authenticator','anon','authenticated','service_role','unimarket_public_reader')
          THEN ar.rolname ELSE 'other_role' END,
        'privilege',a.privilege_type,'grantable',a.is_grantable))
        FROM pg_catalog.aclexplode(COALESCE(f.proacl,pg_catalog.acldefault('f',f.proowner))) a
        LEFT JOIN pg_catalog.pg_roles ar ON ar.oid=a.grantee),'[]'::jsonb),
      'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',a.name,'role_exists',a.oid IS NOT NULL,
        'schema_usage',CASE WHEN a.oid IS NULL THEN NULL ELSE pg_catalog.has_schema_privilege(a.oid,f.schema_oid,'USAGE') END,
        'execute',CASE WHEN a.oid IS NULL THEN NULL ELSE pg_catalog.has_function_privilege(a.oid,f.oid,'EXECUTE') END))
        FROM api_roles a))) FROM hook_functions f WHERE f.hook_name=h.hook_name),'[]'::jsonb)))
    FROM named_hooks h),'[]'::jsonb) AS functions
FROM identity_role i;`;
