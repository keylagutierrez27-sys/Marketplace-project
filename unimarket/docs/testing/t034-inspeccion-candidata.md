# T034 — propuesta de inspección de la candidata incremental, solo metadatos

2026-11-30. Procedimiento preparado y revisado estáticamente; **no ejecutado**.
Candidata: [20261130000100_public_catalog_readonly_guard.sql](../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql).
SHA-256: `4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3`.

Se limita a catálogos, definiciones y permisos PostgreSQL 17.12. No lee filas de
negocio o Auth, llama funciones de aplicación, realiza HTTP, crea fixtures ni
incluye escrituras, limpieza, dry-run o aplicación. Guardar el procedimiento no
autoriza consultas remotas. Confirmar privadamente UniMarket Desarrollo y su
referencia antes de cualquier inspección posteriormente autorizada.

F03 permanece failed, corrida blocked y T034 pendiente, 50/69. No se modifica
la candidata, migración activa, contratos, tareas, checkpoint/manifiesto o lock.
La validación local aislada no acredita los permisos efectivos de Supabase.

## 1. Identidad: distinguir SQL Editor, Management API y CLI

```sql
SELECT current_user, session_user,
  pg_catalog.current_setting('server_version') AS postgres_version,
  r.rolsuper, r.rolcreaterole, r.rolinherit, r.rolbypassrls
FROM pg_catalog.pg_roles r
WHERE r.rolname = current_user;
```

Requiere acceso a pg_roles y una sesión identificada. Debe devolver una fila.
La identidad obtenida en SQL Editor acredita **solo esa sesión**, no la de la
CLI. projects list acredita acceso a proyectos, no la identidad SQL del migrador.
Una consulta Management API con read_only=true tampoco demuestra qué rol usará
la aplicación real ni otro modo del proveedor.

Para atribuir autoridad al migrador se necesita evidencia obtenida desde su
contexto efectivo real. No usar SET ROLE para simularla en esta inspección. Si
no puede verificarse, registrar **«Identidad y autoridad efectiva de la CLI:
pendientes de verificación»**. Los resultados posteriores de current_user no
deben atribuirse a otro rol. Un rol readonly o inesperado detiene esa conclusión;
CREATEROLE no sustituye autoridad TRIGGER. No se exige ser superusuario.

## 2. Objetos requeridos y autoridad efectiva

```sql
WITH targets AS (
  SELECT pg_catalog.to_regclass('public.unimarket_public_products') AS view_oid,
    pg_catalog.to_regnamespace('unimarket_private') AS private_oid,
    pg_catalog.to_regnamespace('public') AS public_oid
)
SELECT t.view_oid IS NOT NULL AS view_exists,
  c.relkind = 'v' AS is_view,
  pg_catalog.pg_get_userbyid(c.relowner) AS view_owner,
  c.reloptions AS view_options,
  pg_catalog.pg_get_userbyid(n.nspowner) AS private_schema_owner,
  CASE WHEN t.view_oid IS NOT NULL THEN
    pg_catalog.has_table_privilege(current_user, t.view_oid, 'TRIGGER')
  END AS can_install_trigger,
  CASE WHEN t.private_oid IS NOT NULL THEN
    pg_catalog.has_schema_privilege(current_user, t.private_oid, 'CREATE')
  END AS can_create_private_function,
  CASE WHEN t.private_oid IS NOT NULL THEN
    pg_catalog.has_schema_privilege(current_user, t.private_oid, 'USAGE')
  END AS private_schema_usage,
  CASE WHEN t.public_oid IS NOT NULL THEN
    pg_catalog.has_schema_privilege(current_user, t.public_oid, 'USAGE')
  END AS public_schema_usage,
  (SELECT pg_catalog.has_language_privilege(current_user, l.oid, 'USAGE')
   FROM pg_catalog.pg_language l WHERE l.lanname = 'plpgsql') AS plpgsql_usage
FROM targets t
LEFT JOIN pg_catalog.pg_class c ON c.oid = t.view_oid
LEFT JOIN pg_catalog.pg_namespace n ON n.oid = t.private_oid;
```

Requiere vista, esquemas y lenguaje existentes. Aceptable: vista válida, dueño
unimarket_public_reader, opciones previstas y todos los permisos en true para
el migrador real. False, NULL u objeto ausente detienen; registrar **«ausente;
pendiente»** cuando corresponda. No crear objetos ni conceder permisos para
completar la inspección. La función nueva pertenecería al current_user creador;
el trigger está asociado a la vista, sin propietario independiente.

## 3. Definición de la vista y columnas ordenadas con tipos

```sql
WITH target AS (
  SELECT pg_catalog.to_regclass('public.unimarket_public_products') AS oid
)
SELECT t.oid IS NOT NULL AS object_exists,
  c.relkind = 'v' AS is_view,
  pg_catalog.pg_get_userbyid(c.relowner) AS owner,
  c.reloptions AS options,
  CASE WHEN c.relkind = 'v' THEN
    pg_catalog.pg_get_viewdef(c.oid, true)
  END AS definition,
  coalesce((
    SELECT pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'position', a.attnum,
        'name', a.attname,
        'type', pg_catalog.format_type(a.atttypid, a.atttypmod)
      ) ORDER BY a.attnum
    )
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
  ), '[]'::jsonb) AS ordered_columns
FROM target t
LEFT JOIN pg_catalog.pg_class c ON c.oid = t.oid;
```

No ejecuta la vista ni lee sus filas. Requiere que exista para confirmar su
definición; si falta, registrar «ausente; pendiente», no proyección válida.

| Orden | Columna | Tipo esperado |
|---|---|---|
| 1 | id | uuid |
| 2 | title | text |
| 3 | description | text |
| 4 | category | text |
| 5 | price_amount | numeric |
| 6 | condition_description | text |
| 7 | created_at | timestamp with time zone |

Aceptar solo esos siete campos y orden, JOIN entre productos y membresías,
filtros de producto disponible y propietario habilitado, dueño lector y opciones
security_barrier=true/security_invoker=false. Comparar semántica de la definición
reconstruida, no solo espacios o alias de pg_get_viewdef. Cualquier diferencia
detiene. No inferir filtrado funcional o accesibilidad HTTP a partir del texto.

## 4. Roles, membresías directas/indirectas y capacidades

```sql
SELECT e.name, r.oid IS NOT NULL AS role_exists
FROM (VALUES ('anon'), ('authenticated'), ('service_role'),
  ('unimarket_public_reader')) e(name)
LEFT JOIN pg_catalog.pg_roles r ON r.rolname = e.name;
```

Los cuatro roles deben existir para los REVOKE de la candidata. Ausencia:
«ausente; pendiente», no ejecutar consultas dependientes suponiendo que existen.

```sql
WITH RECURSIVE roots AS (
  SELECT oid, rolname FROM pg_catalog.pg_roles
  WHERE rolname = current_user OR rolname IN
    ('anon', 'authenticated', 'service_role', 'unimarket_public_reader')
), paths AS (
  SELECT r.oid AS root_oid, m.roleid AS parent_oid,
    ARRAY[r.oid, m.roleid] AS visited, 1 AS depth
  FROM roots r JOIN pg_catalog.pg_auth_members m ON m.member = r.oid
  UNION ALL
  SELECT p.root_oid, m.roleid, p.visited || m.roleid, p.depth + 1
  FROM paths p JOIN pg_catalog.pg_auth_members m ON m.member = p.parent_oid
  WHERE NOT m.roleid = ANY(p.visited)
), reachable AS (
  SELECT root_oid, parent_oid, min(depth) AS minimum_depth
  FROM paths GROUP BY root_oid, parent_oid
)
SELECT r.rolname AS inspected_role, parent.rolname AS reachable_role,
  x.minimum_depth, x.minimum_depth = 1 AS direct_membership,
  pg_catalog.pg_has_role(r.oid, parent.oid, 'MEMBER') AS member,
  pg_catalog.pg_has_role(r.oid, parent.oid, 'USAGE') AS inherited_usage,
  pg_catalog.pg_has_role(r.oid, parent.oid, 'SET') AS can_set_role
FROM reachable x JOIN roots r ON r.oid = x.root_oid
JOIN pg_catalog.pg_roles parent ON parent.oid = x.parent_oid
ORDER BY inspected_role, minimum_depth, reachable_role;
```

Sintaxis dirigida a PostgreSQL 17.12. MEMBER no implica USAGE o SET. La profundidad
mínima identifica pertenencia directa o alcanzada indirectamente; no enumera
todas las rutas alternativas. USAGE/SET reflejan las capacidades comprobadas por
PostgreSQL, no un AND manual de las aristas. Cero filas significa sin membresías
encontradas para las raíces existentes, no que los roles falten. Detenerse ante
rutas inesperadas desde API al migrador o lector; no cambiarlas aquí.

## 5. ACL explícitas, PUBLIC y columnas

```sql
WITH objects AS (
  SELECT 'view'::text AS object_type, c.relowner AS owner_oid, c.relacl AS acl
  FROM pg_catalog.pg_class c
  WHERE c.oid = pg_catalog.to_regclass('public.unimarket_public_products')
  UNION ALL
  SELECT 'private_schema', n.nspowner, n.nspacl
  FROM pg_catalog.pg_namespace n WHERE n.nspname = 'unimarket_private'
), grants AS (
  SELECT o.object_type, NULL::text AS column_name, a.*
  FROM objects o CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(o.acl,
    pg_catalog.acldefault(CASE WHEN o.object_type = 'view'
      THEN 'r'::"char" ELSE 'n'::"char" END, o.owner_oid))) a
  UNION ALL
  SELECT 'view_column', att.attname, a.*
  FROM pg_catalog.pg_attribute att
  CROSS JOIN LATERAL pg_catalog.aclexplode(att.attacl) a
  WHERE att.attrelid = pg_catalog.to_regclass('public.unimarket_public_products')
    AND att.attnum > 0 AND NOT att.attisdropped
)
SELECT g.object_type, g.column_name,
  CASE WHEN g.grantee = 0 THEN 'PUBLIC'
    ELSE pg_catalog.pg_get_userbyid(g.grantee) END AS grantee,
  pg_catalog.pg_get_userbyid(g.grantor) AS grantor,
  g.privilege_type, g.is_grantable
FROM grants g ORDER BY object_type, column_name, grantee, privilege_type;
```

Requiere los objetos de sección 2. La falta de filas de ACL por columna puede
ser normal; la falta del objeto no demuestra permiso denegado. Esta consulta
muestra concesiones, no sustituye la herencia ni la comprobación efectiva:

```sql
WITH target AS (
  SELECT pg_catalog.to_regclass('public.unimarket_public_products') AS oid
)
SELECT r.rolname,
  pg_catalog.has_table_privilege(r.oid, t.oid, 'SELECT') AS table_select,
  pg_catalog.has_any_column_privilege(r.oid, t.oid, 'SELECT') AS any_column_select,
  (pg_catalog.has_table_privilege(r.oid, t.oid, 'INSERT') OR
   pg_catalog.has_any_column_privilege(r.oid, t.oid, 'INSERT')) AS effective_insert,
  (pg_catalog.has_table_privilege(r.oid, t.oid, 'UPDATE') OR
   pg_catalog.has_any_column_privilege(r.oid, t.oid, 'UPDATE')) AS effective_update,
  pg_catalog.has_table_privilege(r.oid, t.oid, 'DELETE') AS effective_delete
FROM target t CROSS JOIN pg_catalog.pg_roles r
WHERE r.rolname IN ('anon', 'authenticated', 'service_role')
ORDER BY r.rolname;
```

Aceptar lectura de vista para anon/authenticated y ninguna escritura efectiva;
service_role debe coincidir con el mínimo previamente revisado. Deben aparecer
los tres roles. Detenerse ante escritura, herencia o concesión inesperadas. Un
REVOKE directo no demuestra que desaparezcan privilegios efectivos heredados.

## 6. Defaults de la función futura y combinación con revocaciones

```sql
WITH creator AS (
  SELECT oid FROM pg_catalog.pg_roles WHERE rolname = current_user
), expanded AS (
  SELECT 'global_or_builtin'::text AS scope, a.*
  FROM creator c LEFT JOIN pg_catalog.pg_default_acl d
    ON d.defaclrole = c.oid AND d.defaclnamespace = 0 AND d.defaclobjtype = 'f'
  CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(d.defaclacl,
    pg_catalog.acldefault('f', c.oid))) a
  UNION ALL
  SELECT 'unimarket_private', a.*
  FROM creator c JOIN pg_catalog.pg_default_acl d
    ON d.defaclrole = c.oid
   AND d.defaclnamespace = pg_catalog.to_regnamespace('unimarket_private')
   AND d.defaclobjtype = 'f'
  CROSS JOIN LATERAL pg_catalog.aclexplode(d.defaclacl) a
)
SELECT e.scope,
  CASE WHEN e.grantee = 0 THEN 'PUBLIC'
    ELSE pg_catalog.pg_get_userbyid(e.grantee) END AS grantee,
  e.privilege_type, e.is_grantable,
  (e.grantee = 0 OR e.grantee IN (SELECT oid FROM pg_catalog.pg_roles
    WHERE rolname IN ('anon','authenticated','service_role','unimarket_public_reader'))
  ) AS named_in_candidate_revoke,
  CASE WHEN e.grantee = 0 THEN ARRAY[]::text[] ELSE ARRAY(
    SELECT r.rolname::text FROM pg_catalog.pg_roles r
    WHERE r.rolname IN ('anon','authenticated','service_role','unimarket_public_reader')
      AND pg_catalog.pg_has_role(r.oid, e.grantee, 'USAGE')
    ORDER BY r.rolname
  ) END AS potential_api_inheritors
FROM expanded e ORDER BY scope, grantee, privilege_type;
```

Requiere creador identificado, esquema privado y roles existentes. Es un inventario
de entradas de ACL: **no calcula ni acredita por sí solo la ACL efectiva final**.
Interpretarlo en este orden:

1. Elegir el rol efectivo que crearía la función. Los defaults de sus roles
   ascendentes no se aplican automáticamente a objetos creados por él. Si se
   desconoce la identidad CLI, la predicción para CLI queda pendiente.
2. Usar su entrada global para funciones si existe; en caso contrario usar
   acldefault('f', creador). No confundir ausencia de configuración con ausencia
   de privilegios: el default incorporado normalmente incluye EXECUTE a PUBLIC.
3. Añadir las concesiones por esquema unimarket_private. Son aditivas al default
   global; no restan permisos globales. Combinar entradas duplicadas por
   destinatario/privilegio, conservando sus posibles opciones de concesión.
4. Sobre esa ACL inicial considerar los REVOKE ALL de la candidata a PUBLIC,
   anon, authenticated, service_role y unimarket_public_reader. La candidata no
   cambia defaults futuros ni revoca automáticamente concesiones a terceros.
5. Revisar la herencia restante: otro rol con EXECUTE que sobreviva puede
   proporcionarlo a API por USAGE. Revisar además SET como capacidad de asumir
   ese rol aunque no sea el rol efectivo actual. El propietario de la función
   conserva su autoridad; tampoco debe existir una ruta API inesperada hacia él.

Aceptar solo destinatarios y capacidades previstos y revisados. Toda concesión
sobreviviente a terceros o herencia no entendida detiene la revisión, sin ampliar
ni revocar permisos aquí. La columna potential_api_inheritors requiere interpretar
si la concesión correspondiente sobreviviría al REVOKE; no es una afirmación de
EXECUTE final. No invocar has_function_privilege para una función aún ausente:
la comprobación real de su ACL solo podría hacerse después de una creación
separadamente autorizada. No se ejecuta en este procedimiento.

## 7. Colisiones, sin crear los objetos ausentes

```sql
SELECT n.nspname AS schema_name, p.proname, p.prokind,
  pg_catalog.pg_get_function_identity_arguments(p.oid) AS identity_arguments,
  pg_catalog.pg_get_userbyid(p.proowner) AS owner
FROM pg_catalog.pg_proc p
JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'unimarket_private'
  AND p.proname = 'reject_public_product_write';
```

```sql
SELECT t.tgname, t.tgenabled, t.tgisinternal,
  pg_catalog.pg_get_triggerdef(t.oid) AS definition
FROM pg_catalog.pg_trigger t
WHERE t.tgrelid = pg_catalog.to_regclass('public.unimarket_public_products')
ORDER BY t.tgname;
```

Requiere confirmar primero esquema/vista en sección 2. Aceptar ausencia de la
función sin argumentos y del trigger unimarket_public_products_read_only.
Sobrecargas u otros triggers inesperados se revisan aunque no sean una colisión
de la firma/nombre exactos. Cero filas con esquema/vista ausentes se registra como
«ausente; pendiente», no como ausencia de colisión demostrada. La ausencia de
los dos objetos NUEVOS es esperada; no se crean para completar la inspección.

## Cierre y evidencia que se podría registrar

Solo resultados de inspecciones autorizadas posteriores, distinguiendo sesión,
fuente, alcance y pendientes; sin tokens, referencias/IDs de proyecto, cadenas de
conexión, credenciales o logs completos. No confundir una definición compatible
con prueba de filas/RLS o acceso HTTP. No se incluyen peticiones HTTP; cualquier
prueba de ese tipo requiere autorización posterior y alcance definido.

Confirmar identidad/autoridad real, definición/columnas, ACL/defaults y colisiones
solo permitiría continuar la revisión humana. No aprueba dry-run, aplicación,
T034 ni repetición de la corrida blocked. Si falla una precondición, detenerse
y registrar la discrepancia sanitizada sin cambiar permisos. F03 sigue failed.
