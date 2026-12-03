// Review-only, pure fixed SELECT builder. No executor, filesystem or network.
import {createHash} from 'node:crypto';
export const RECONCILIATION_CANDIDATE_HASH='85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
export function buildReconciliationQueries(candidateBytes){
 if(!Buffer.isBuffer(candidateBytes)||sha(candidateBytes)!==RECONCILIATION_CANDIDATE_HASH)throw new Error('candidate_hash_mismatch');
 const bodies=[...candidateBytes.toString('utf8').matchAll(/set search_path = '' as \$\$([\s\S]*?)\$\$;/g)];
 if(bodies.length!==1)throw new Error('candidate_definition_invalid');
 const expectedBodySha256=sha(bodies[0][1]);
 const identityAndHistoryMetadata=`WITH h AS (
 SELECT c.oid,c.relkind FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='supabase_migrations' AND c.relname='schema_migrations'
 ) SELECT current_user::text AS current_user,session_user::text AS session_user,
 current_database()='postgres' AS database_matches,
 (SELECT ssl FROM pg_catalog.pg_stat_ssl WHERE pid=pg_backend_pid()) AS tls,
 EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticator') AS authenticator_exists,
 EXISTS(SELECT 1 FROM h) AS history_exists,
 COALESCE((SELECT relkind IN ('r','p') FROM h),false) AS history_is_table,
 CASE WHEN EXISTS(SELECT 1 FROM h) THEN pg_catalog.has_table_privilege(current_user,(SELECT oid FROM h),'SELECT') ELSE NULL END AS history_select,
 CASE WHEN EXISTS(SELECT 1 FROM h WHERE relkind IN ('r','p')) THEN pg_catalog.row_security_active((SELECT oid FROM h)) ELSE NULL END AS history_rls_active,
 EXISTS(SELECT 1 FROM pg_catalog.pg_attribute a JOIN h ON h.oid=a.attrelid
 WHERE a.attname='version' AND a.attnum>0 AND NOT a.attisdropped AND a.atttypid IN ('pg_catalog.text'::regtype,'pg_catalog.varchar'::regtype)) AS history_version_supported;`;
 // Run only after the first SELECT proves table, SELECT permission and version type.
 const historyVersion=`SELECT count(*)::integer AS candidate_version_entries
 FROM supabase_migrations.schema_migrations WHERE version::text='20261202000100';`;
 const candidateObjectsAndDefinition=`WITH n AS (
 SELECT oid,nspowner FROM pg_catalog.pg_namespace WHERE nspname='unimarket_http_guard'
 ), named AS (
 SELECT p.* FROM pg_catalog.pg_proc p JOIN n ON n.oid=p.pronamespace WHERE p.proname='require_anonymous_read_only'
 ), f AS (SELECT * FROM named WHERE pronargs=0 AND prokind='f')
 SELECT EXISTS(SELECT 1 FROM n) AS namespace_exists,
 (SELECT count(*)::integer FROM named) AS named_routine_count,
 (SELECT count(*)::integer FROM f) AS exact_function_count,
 (SELECT CASE WHEN pg_catalog.pg_get_userbyid(nspowner)='postgres' THEN 'postgres' ELSE 'other_role' END FROM n) AS schema_owner,
 (SELECT CASE WHEN pg_catalog.pg_get_userbyid(proowner)='postgres' THEN 'postgres' ELSE 'other_role' END FROM f) AS function_owner,
 (SELECT NOT prosecdef FROM f) AS security_invoker,
 (SELECT prorettype='pg_catalog.void'::regtype FROM f) AS returns_void,
 (SELECT l.lanname='plpgsql' FROM f JOIN pg_catalog.pg_language l ON l.oid=f.prolang) AS language_matches,
 (SELECT proconfig=ARRAY['search_path=""'] FROM f) AS search_path_matches,
 (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex')='${expectedBodySha256}' FROM f) AS body_matches_candidate,
 (SELECT encode(sha256(convert_to(pg_catalog.pg_get_functiondef(oid),'UTF8')),'hex') FROM f) AS normalized_definition_sha256,
 (SELECT count(*)::integer FROM pg_catalog.pg_proc p JOIN n ON n.oid=p.pronamespace) AS schema_routine_count,
 (SELECT count(*)::integer FROM pg_catalog.pg_class c JOIN n ON n.oid=c.relnamespace) AS schema_relation_count;`;
 const objectPrivileges=`WITH n AS (
 SELECT oid,nspowner,nspacl FROM pg_catalog.pg_namespace WHERE nspname='unimarket_http_guard'
 ), f AS (
 SELECT p.* FROM pg_catalog.pg_proc p JOIN n ON n.oid=p.pronamespace
 WHERE p.proname='require_anonymous_read_only' AND p.pronargs=0 AND p.prokind='f'
 ), actors AS (
 SELECT a.name,r.oid FROM (VALUES ('anon'),('authenticated'),('service_role')) a(name)
 LEFT JOIN pg_catalog.pg_roles r ON r.rolname=a.name
 ), acl_rows AS (
 SELECT 'schema'::text AS object_kind,a.grantee,a.privilege_type,a.is_grantable FROM n
 CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a
 UNION ALL
 SELECT 'function',a.grantee,a.privilege_type,a.is_grantable FROM f
 CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(f.proacl,pg_catalog.acldefault('f',f.proowner))) a
 ) SELECT EXISTS(SELECT 1 FROM n) AS namespace_exists,EXISTS(SELECT 1 FROM f) AS function_exists,
 (SELECT nspacl IS NULL FROM n) AS schema_acl_uses_default,
 (SELECT proacl IS NULL FROM f) AS function_acl_uses_default,
 COALESCE((SELECT jsonb_agg(jsonb_build_object('object_kind',a.object_kind,
 'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' WHEN r.rolname IN ('postgres','anon','authenticated','service_role','unimarket_public_reader','authenticator') THEN r.rolname ELSE 'other_role' END,
 'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.object_kind,a.grantee,a.privilege_type)
 FROM acl_rows a LEFT JOIN pg_catalog.pg_roles r ON r.oid=a.grantee),'[]'::jsonb) AS object_acl,
 (SELECT jsonb_agg(jsonb_build_object('role',a.name,'role_exists',a.oid IS NOT NULL,
 'schema_usage',CASE WHEN a.oid IS NULL OR NOT EXISTS(SELECT 1 FROM n) THEN NULL ELSE pg_catalog.has_schema_privilege(a.oid,(SELECT oid FROM n),'USAGE') END,
 'schema_create',CASE WHEN a.oid IS NULL OR NOT EXISTS(SELECT 1 FROM n) THEN NULL ELSE pg_catalog.has_schema_privilege(a.oid,(SELECT oid FROM n),'CREATE') END,
 'function_execute',CASE WHEN a.oid IS NULL OR NOT EXISTS(SELECT 1 FROM f) THEN NULL ELSE pg_catalog.has_function_privilege(a.oid,(SELECT oid FROM f),'EXECUTE') END
 ) ORDER BY a.name) FROM actors a) AS api_effective_permissions;`;
 const hookSettings=`WITH t AS (SELECT oid FROM pg_catalog.pg_roles WHERE rolname='authenticator'),
 d AS (SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()),
 s AS (SELECT r.setrole,r.setdatabase,c.value FROM pg_catalog.pg_db_role_setting r
 CROSS JOIN LATERAL unnest(r.setconfig) c(value)
 WHERE (r.setrole=0 OR r.setrole=(SELECT oid FROM t)) AND (r.setdatabase=0 OR r.setdatabase=(SELECT oid FROM d))
 AND left(c.value,length('pgrst.db_pre_request='))='pgrst.db_pre_request=')
 SELECT count(*)::integer AS configured_key_entries,
 count(*) FILTER(WHERE setrole=(SELECT oid FROM t) AND setdatabase=(SELECT oid FROM d)
 AND value='pgrst.db_pre_request=unimarket_http_guard.require_anonymous_read_only')::integer AS candidate_hook_entries,
 COALESCE(jsonb_agg(jsonb_build_object('scope',CASE WHEN setrole=0 AND setdatabase=0 THEN 'global'
 WHEN setrole=0 THEN 'database' WHEN setdatabase=0 THEN 'role' ELSE 'role_database' END,
 'has_function_name',length(value)>length('pgrst.db_pre_request='),
 'matches_candidate',value='pgrst.db_pre_request=unimarket_http_guard.require_anonymous_read_only') ORDER BY setrole,setdatabase),'[]'::jsonb) AS settings FROM s;`;
 const queries=Object.freeze({identityAndHistoryMetadata,historyVersion,candidateObjectsAndDefinition,objectPrivileges,hookSettings});
 return Object.freeze({candidateSha256:RECONCILIATION_CANDIDATE_HASH,expectedBodySha256,queries,bundleSha256:sha(JSON.stringify(queries))});
}
