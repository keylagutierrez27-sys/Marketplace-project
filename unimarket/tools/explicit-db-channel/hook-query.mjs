// Catalog metadata only; no invocation of the configured hook.
export const HOOK_SELECT = `WITH identity_role AS (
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
)
SELECT current_user::text AS current_user, session_user::text AS session_user,
  i.rolsuper AS is_superuser, i.rolcreaterole AS has_createrole,
  EXISTS(SELECT 1 FROM target) AS authenticator_exists,
  EXISTS(SELECT 1 FROM pg_catalog.pg_auth_members m
    WHERE m.roleid=(SELECT oid FROM target) AND m.member=i.oid AND m.admin_option) AS direct_admin_option,
  CASE WHEN NOT EXISTS(SELECT 1 FROM target) THEN NULL ELSE
    i.rolsuper OR i.oid=(SELECT oid FROM target) OR
    (i.rolcreaterole AND NOT (SELECT rolsuper FROM target) AND
     EXISTS(SELECT 1 FROM pg_catalog.pg_auth_members m
       WHERE m.roleid=(SELECT oid FROM target) AND m.member=i.oid AND m.admin_option)) END AS catalog_role_setting_authority,
  (SELECT context FROM pg_catalog.pg_settings WHERE name='pgrst.db_pre_request') AS registered_parameter_context,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('scope',scope,'hook_present',hook_present,
    'hook_function',hook_function,'value_understood',value_understood) ORDER BY priority)
    FROM sanitized_settings),'[]'::jsonb) AS settings,
  (SELECT scope FROM sanitized_settings ORDER BY priority DESC LIMIT 1) AS effective_catalog_scope
FROM identity_role i;`;
