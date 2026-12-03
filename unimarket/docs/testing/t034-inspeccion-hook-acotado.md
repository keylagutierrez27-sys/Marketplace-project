# T034 — inspección de lectura para la candidata exacta del hook acotado

2026-12-03. **Consultas propuestas y revisadas estáticamente; no ejecutadas.**
Solo catálogos, definiciones, permisos y configuración. No lee filas de negocio
o Auth, invoca la función hook, hace HTTP ni modifica objetos/configuración.
Este documento no habilita instalación, activación, recarga o pruebas remotas.

Candidata vigente:
[20261202000100_anonymous_data_api_prerequest_guard.sql](../../supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql).
SHA-256: **85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd**.
Objeto: **unimarket_http_guard.require_anonymous_read_only()**.
Es una función INVOKER en un **esquema nuevo**; no instala un trigger ni necesita
TRIGGER sobre la vista. No usar los requisitos de la candidata 4c0a… como puerta.

## Línea base reutilizable y resultados que no aplican

| Resultado compartido | Uso correcto para la candidata vigente |
| --- | --- |
| Proyecto UniMarket Desarrollo comparado en privado con Dashboard | Antecedente de destino; reconfirmarlo en el proyecto/sesión actuales, sin publicar referencias |
| PostgreSQL 17.12 y SQL Editor current_user=session_user=postgres, no superusuario | Antecedente de esa sesión. Q1 lo reconfirma; no acredita la identidad de CLI ni garantiza ALTER ROLE/NOTIFY |
| Vista pública, siete campos, filtros y dueño unimarket_public_reader | Línea base que debe conservarse; no otorga autoridad sobre un esquema nuevo |
| RLS/políticas y ACL de las tres tablas, incluidos service_role sin permisos efectivos | Línea base de negocio; el hook no debe alterar esos objetos. No prueba la seguridad funcional pendiente |
| settings=[] obtenido en las preconsultas genéricas de pgrst.db_pre_request | Antecedente independiente del nombre de la candidata, válido para los ámbitos/fecha inspeccionados. No prueba ausencia actual ni runtime; Q6 y Dashboard deben reconfirmarse |
| Inventario 5 cuentas/4 membresías/4 productos/3 solicitudes y cero inesperados | Antecedente acotado a la corrida; requiere reconciliación actual por sus IDs. No se consulta en estas consultas de metadatos |
| TRIGGER=false, USAGE/SET=false sobre el lector y permisos de unimarket_private | No son requisitos de instalación de esta candidata. No conceder TRIGGER, cambiar dueño ni membresías para resolverlos |
| Colisiones ausentes de reject_public_product_write o inspección del esquema unimarket_private | No demuestra ausencia de unimarket_http_guard ni de require_anonymous_read_only. Usar Q2 |
| Defaults del creador postgres/supabase_admin sobre tablas de public | Contexto histórico de objetos base/futuros de public. No determina los defaults de función/esquema nuevos creados por postgres; usar Q3 |
| objects_absent de una inspección que solo comprobó nombres antiguos | No se puede interpretar como ausencia de los objetos de esta candidata. Solo una consulta que examine los nombres exactos permite esa conclusión |

No se invalida retroactivamente una preconsulta independiente que sí usó nombres
del hook actual: se conserva con su fecha/alcance. La inspección antigua detectada
por la usuaria se registra como inspección **de trigger**, no como prueba nueva
del hook. No mezclar ambos resultados para habilitar la instalación.

## Q1. Contexto y requisitos de creación

```sql
SELECT current_user::text AS current_user,
       session_user::text AS session_user,
       current_database() = 'postgres' AS database_matches,
       current_setting('server_version') AS postgres_version,
       r.rolsuper AS is_superuser,
       has_database_privilege(current_user, current_database(), 'CREATE') AS database_create,
       has_language_privilege(current_user, 'plpgsql', 'USAGE') AS plpgsql_usage,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') AS authenticator_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AS anon_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') AS authenticated_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') AS service_role_exists,
       (SELECT c.relkind = 'v' AND pg_get_userbyid(c.relowner) = 'unimarket_public_reader'
          FROM pg_class c WHERE c.oid = to_regclass('public.unimarket_public_products')) AS expected_view
FROM pg_roles r WHERE r.rolname = current_user;
```

Requiere sesión y catálogos accesibles; debe devolver una fila. Roles inexistentes
producen false y vista ausente produce null: registrar **ausente; pendiente** y
detenerse. Esperado: contexto postgres/base postgres, versión 17.12, CREATE y
USAGE de lenguaje true, roles y vista true. No se requiere ser superusuario ni
tener TRIGGER. El destino se confirma privadamente en Dashboard; el nombre de la
base no identifica el proyecto. Otro contexto requiere revisión, no SET ROLE.

## Q2. Colisiones exactas del esquema, función y sus objetos

```sql
WITH n AS (
  SELECT oid, nspowner FROM pg_namespace WHERE nspname = 'unimarket_http_guard'
)
SELECT EXISTS (SELECT 1 FROM n) AS namespace_exists,
       (SELECT pg_get_userbyid(nspowner) FROM n) AS namespace_owner,
       (SELECT count(*) FROM pg_proc p JOIN n ON n.oid = p.pronamespace
         WHERE p.proname = 'require_anonymous_read_only') AS named_routines,
       (SELECT count(*) FROM pg_proc p JOIN n ON n.oid = p.pronamespace
         WHERE p.proname = 'require_anonymous_read_only' AND p.pronargs = 0
           AND p.prokind = 'f') AS exact_functions,
       (SELECT count(*) FROM pg_proc p JOIN n ON n.oid = p.pronamespace) AS all_routines,
       (SELECT count(*) FROM pg_class c JOIN n ON n.oid = c.relnamespace) AS relations,
       (SELECT count(*) FROM pg_type t JOIN n ON n.oid = t.typnamespace) AS types;
```

Funciona aunque no existan esos objetos. Antes de instalar se espera
namespace_exists=false, owner=null y todos los conteos cero. La ausencia aquí
es la línea base deseada, no un error. Cualquier esquema existente es una colisión
para el archivo exacto, incluso vacío: detener y reconciliar, sin reemplazarlo.
Esta candidata no crea trigger, tabla, índice, política o restricción; sus nombres
antiguos no necesitan privilegios ni cambios para instalar este hook.

## Q3. Defaults que sí afectan a los objetos nuevos

La candidata exige current_user=postgres. Los defaults se aplican al **rol creador
efectivo**, no se heredan de otros roles de los que sea miembro. Si Q1 no coincide,
detenerse; no usar defaults de supabase_admin para predecir una creación por postgres.

```sql
WITH creator AS (
  SELECT oid FROM pg_roles WHERE rolname = current_user
), kinds(kind) AS (
  VALUES ('n'::"char"), ('f'::"char")
), default_sets AS (
  SELECT k.kind, 'global_or_builtin'::text AS scope,
         d.oid IS NULL AS builtin_fallback,
         COALESCE(d.defaclacl, acldefault(k.kind, c.oid)) AS acl
  FROM creator c CROSS JOIN kinds k
  LEFT JOIN pg_default_acl d
    ON d.defaclrole = c.oid AND d.defaclnamespace = 0 AND d.defaclobjtype = k.kind
  UNION ALL
  SELECT d.defaclobjtype, 'unimarket_http_guard', false, d.defaclacl
  FROM pg_default_acl d JOIN creator c ON c.oid = d.defaclrole
  JOIN pg_namespace n ON n.oid = d.defaclnamespace
  WHERE n.nspname = 'unimarket_http_guard' AND d.defaclobjtype = 'f'
)
SELECT current_user::text AS creator,
       CASE d.kind WHEN 'n' THEN 'schema' ELSE 'function' END AS object_kind,
       d.scope, d.builtin_fallback,
       CASE WHEN a.grantee = 0 THEN 'PUBLIC'
            WHEN a.grantee IS NULL THEN NULL
            ELSE pg_get_userbyid(a.grantee) END AS grantee,
       a.privilege_type, a.is_grantable
FROM default_sets d
LEFT JOIN LATERAL aclexplode(d.acl) a ON true
ORDER BY object_kind, scope, grantee, privilege_type;
```

Requiere pg_roles/pg_default_acl. No requiere que el nuevo esquema o función
existan. Siempre incluye los defaults globales o el fallback incorporado para
ambos tipos. Una ACL vacía se conserva como fila sin grantee/privilege, no se
confunde con una consulta no ejecutada. Si el esquema no existe, no hay defaults
por ese esquema; registrar **ausente antes de creación**. Si existe, Q2 ya obliga
a detenerse, aunque Q3 ayude a diagnosticarlo.

Interpretación antes de instalar:

1. Usar el default global configurado del tipo; si no existe, acldefault del tipo
   y creador. Los defaults por esquema de funciones **se añaden** a la base global;
   no anulan concesiones globales. Los defaults de esquemas nuevos son globales.
2. La función nueva nace con esos permisos. La candidata revoca ALL de los objetos
   nuevos a PUBLIC, anon, authenticated, service_role y unimarket_public_reader,
   y concede solo USAGE de esquema y EXECUTE de función a los tres roles API.
3. Esas revocaciones eliminan concesiones directas a esos destinatarios; no las
   de otros roles por defaults. Un rol API podría heredar permisos o poder asumir
   otro rol. Relacionar cada grantee con Q4 y confirmar permisos efectivos en Q5.
4. Si después de las revocaciones previstas un default dejaría CREATE, grant
   option, EXECUTE o acceso indirecto no previsto para un destinatario distinto
   del propietario y los roles API previstos, detener y revisar antes de instalar. No
   cambiar defaults globales ni reparar permisos durante esta inspección.
5. Defaults de tablas/secuencias de public no se aplican a estos objetos nuevos.
   Tampoco prueban sus ACL finales ni cambian automáticamente objetos anteriores.

## Q4. Membresías directas/indirectas y opciones efectivas

```sql
WITH RECURSIVE roots AS (
  SELECT oid, rolname FROM pg_roles
  WHERE rolname IN (current_user, 'anon', 'authenticated', 'service_role',
                    'authenticator', 'unimarket_public_reader')
), membership(root_oid, role_oid) AS (
  SELECT r.oid, m.roleid FROM roots r JOIN pg_auth_members m ON m.member = r.oid
  UNION
  SELECT p.root_oid, m.roleid
  FROM membership p JOIN pg_auth_members m ON m.member = p.role_oid
)
SELECT r.rolname AS actor, target.rolname AS member_of,
       EXISTS (SELECT 1 FROM pg_auth_members a
                WHERE a.member = r.oid AND a.roleid = target.oid) AS direct_membership,
       pg_has_role(r.oid, target.oid, 'MEMBER') AS is_member,
       pg_has_role(r.oid, target.oid, 'USAGE') AS inherits_privileges,
       pg_has_role(r.oid, target.oid, 'SET') AS can_set_role
FROM membership m JOIN roots r ON r.oid = m.root_oid
JOIN pg_roles target ON target.oid = m.role_oid
ORDER BY actor, member_of;
```

Requiere que los roles de Q1 existan y que los catálogos sean legibles. Cero filas
puede significar que esos actores no tienen membresías: no demuestra que PUBLIC
no conceda permisos. Roles ausentes se registran **ausentes; pendiente** en Q1,
no se interpretan como actores seguros. MEMBER, USAGE y SET son comprobaciones
distintas; no se deduce una de otra. Revisar los roles receptores de Q3 aunque
no se llamen igual que los tres API. No modificar membresías.

## Q5. Si ya hay objetos: definición, ACL directas y permisos efectivos

Estas consultas diagnostican una colisión o sirven después de una instalación
autorizada futura. No convierten un objeto existente en aprobado para reinstalar.

```sql
WITH n AS (SELECT * FROM pg_namespace WHERE nspname = 'unimarket_http_guard'),
f AS (
  SELECT p.* FROM pg_proc p JOIN n ON n.oid = p.pronamespace
  WHERE p.proname = 'require_anonymous_read_only' AND p.pronargs = 0 AND p.prokind = 'f'
), actors AS (
  SELECT oid, rolname FROM pg_roles
  WHERE rolname IN ('postgres', 'anon', 'authenticated', 'service_role',
                    'authenticator', 'unimarket_public_reader')
)
SELECT a.rolname AS actor, n.oid IS NOT NULL AS schema_exists,
       f.oid IS NOT NULL AS function_exists,
       pg_get_userbyid(n.nspowner) AS schema_owner,
       pg_get_userbyid(f.proowner) AS function_owner,
       NOT f.prosecdef AS security_invoker,
       f.prorettype = 'pg_catalog.void'::regtype AS returns_void,
       (SELECT lanname = 'plpgsql' FROM pg_language WHERE oid = f.prolang) AS language_matches,
       f.proconfig = ARRAY['search_path=""'] AS search_path_matches,
       encode(sha256(convert_to(f.prosrc, 'UTF8')), 'hex') =
         '632621083336ac3fb5e6976bca9baf42d7918eedb0ebd28ad6d60dbcb644f6bf' AS body_matches,
       CASE WHEN n.oid IS NOT NULL THEN has_schema_privilege(a.oid, n.oid, 'USAGE') END AS schema_usage,
       CASE WHEN n.oid IS NOT NULL THEN has_schema_privilege(a.oid, n.oid, 'CREATE') END AS schema_create,
       CASE WHEN f.oid IS NOT NULL THEN has_function_privilege(a.oid, f.oid, 'EXECUTE') END AS function_execute
FROM actors a LEFT JOIN n ON true LEFT JOIN f ON true
ORDER BY a.rolname;

WITH n AS (SELECT * FROM pg_namespace WHERE nspname = 'unimarket_http_guard'),
f AS (
  SELECT p.* FROM pg_proc p JOIN n ON n.oid = p.pronamespace
  WHERE p.proname = 'require_anonymous_read_only' AND p.pronargs = 0 AND p.prokind = 'f'
), acl_rows AS (
  SELECT 'schema'::text AS object_kind, a.* FROM n
  CROSS JOIN LATERAL aclexplode(COALESCE(n.nspacl, acldefault('n', n.nspowner))) a
  UNION ALL
  SELECT 'function', a.* FROM f
  CROSS JOIN LATERAL aclexplode(COALESCE(f.proacl, acldefault('f', f.proowner))) a
)
SELECT object_kind, pg_get_userbyid(grantor) AS grantor,
       CASE WHEN grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(grantee) END AS grantee,
       privilege_type, is_grantable
FROM acl_rows ORDER BY object_kind, grantee, privilege_type;
```

Antes de crear los objetos se esperan flags false, metadatos/permisos null y
ninguna fila ACL. Registrar **ausente; comprobación de ACL efectiva pendiente de creación**,
no “permisos denegados”. Si falta un rol, Q1 lo detecta; no concluir por omisión.

Después de una instalación autorizada: owner postgres, definición/firma/modo y
hash coincidentes; anon/authenticated/service_role con USAGE/EXECUTE, sin CREATE
de esquema ni grant option. La función sigue siendo privada y solo de control de
petición; no se conceden permisos DML. Revisar PUBLIC y otros destinatarios aunque
los tres actores API parezcan correctos. Authenticator/lector no reciben aquí
concesiones nuevas explícitas; cualquier acceso heredado inesperado requiere
revisión. No deducir autoridad del migrador para configurar PostgREST de esta ACL.

## Q6. Hook y exposición: ámbitos de catálogo más Dashboard

```sql
SELECT CASE WHEN s.setrole = 0 THEN 'all_roles' ELSE 'authenticator' END AS role_scope,
       CASE WHEN s.setdatabase = 0 THEN 'all_databases' ELSE 'current_database' END AS database_scope,
       split_part(v.setting, '=', 1) AS parameter_name,
       substr(v.setting, strpos(v.setting, '=') + 1) AS configured_value
FROM pg_db_role_setting s
CROSS JOIN LATERAL unnest(s.setconfig) v(setting)
WHERE s.setrole IN (0, (SELECT oid FROM pg_roles WHERE rolname = 'authenticator'))
  AND s.setdatabase IN (0, (SELECT oid FROM pg_database WHERE datname = current_database()))
  AND (left(v.setting, length('pgrst.db_pre_request=')) = 'pgrst.db_pre_request='
    OR left(v.setting, length('pgrst.db_schemas=')) = 'pgrst.db_schemas=')
ORDER BY parameter_name, role_scope, database_scope;
```

Requiere authenticator y la base actual, confirmados en Q1. Cero filas significa
ausencia de esas entradas en estos catálogos; **no** significa ausencia de Data API
ni de esquemas expuestos. Un valor de hook, incluso vacío, obliga a detener la
ruta de instalación directa y preservar su ámbito/valor. No invocar esa función.

Para exposición efectiva, revisar además **Dashboard del proyecto confirmado →
Data API → Exposed schemas**: unimarket_http_guard debe estar **ausente**. Conservar
los demás esquemas tal como estén; no cambiar configuración para hacer pasar el
control. La configuración previa public/graphql_public es solo un antecedente.
Si Dashboard y catálogo difieren, si el esquema aparece expuesto o no puede
observarse la configuración del proyecto, detenerse y registrar pendiente.

La sesión SQL Editor, pg_settings o current_setting no prueban por sí solos la
configuración de runtime de PostgREST ni una recarga efectiva. No hacer GET/HEAD,
OPTIONS o RPC para resolver esa duda en esta inspección. Las pruebas HTTP de F03
siguen siendo una fase separada, con inventario y alcance ya revisados.

## Decisión posterior

No instalar hasta aprobar Q1/Q2, defaults/membresías pertinentes y exposición del
esquema, junto con el inventario de la corrida por su procedimiento separado.
Una inspección satisfactoria no activa el hook ni demuestra RLS. Ante cualquier
diferencia: detener, sin cambios correctivos automáticos.

Para compartir resultados, limitarse a contexto esperado, conteos, ámbitos,
coincidencia del nombre de hook y booleanos de permisos/exposición. Si
configured_value contiene algo no reconocido, conservarlo privadamente para la
revisión y reportar configuración previa/no reconocida; no pegar valores
arbitrarios, referencias de proyecto, credenciales ni logs completos en el chat.

Preparación documental únicamente. T034 pendiente, F03 failed/corrida blocked,
52/69. No se modifican candidata, migración, tareas, checkpoint, manifiesto o lock.
