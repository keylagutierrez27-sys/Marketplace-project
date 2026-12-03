// Fixed catalog-only SELECT. Never evaluated by this module.
export const DIAGNOSTIC_SELECT = `WITH target AS (
  SELECT pg_catalog.to_regclass('public.unimarket_public_products') AS view_oid,
         pg_catalog.to_regnamespace('unimarket_private') AS schema_oid
)
SELECT current_user::text AS current_user, session_user::text AS session_user,
       pg_catalog.current_setting('server_version') AS version,
       r.rolsuper AS is_superuser,
       CASE WHEN t.view_oid IS NULL THEN NULL ELSE
         pg_catalog.has_table_privilege(current_user, t.view_oid, 'TRIGGER') END AS view_trigger,
       CASE WHEN t.schema_oid IS NULL THEN NULL ELSE
         pg_catalog.has_schema_privilege(current_user, t.schema_oid, 'CREATE') END AS private_create,
       CASE WHEN t.schema_oid IS NULL THEN NULL ELSE
         pg_catalog.has_schema_privilege(current_user, t.schema_oid, 'USAGE') END AS private_usage
FROM pg_catalog.pg_roles AS r CROSS JOIN target AS t
WHERE r.rolname = current_user;`;
