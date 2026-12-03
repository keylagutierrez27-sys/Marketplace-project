# T034 — procedimiento manual de hook F03 en SQL Editor

Preparado el 2026-12-03. **Solo revisión local; nada de este procedimiento se
ejecutó contra Supabase.** No habilita los helpers cerrados, no ejecuta New,
no reanuda pruebas, no limpia recursos y no completa T034. La autorización previa
del hook exacto se conserva; la operadora debe superar cada puerta con evidencia
actual antes de ejecutarlo manualmente. No se pide compartir secretos por chat.

## 1. Candidata y estado realmente revisado

Archivo íntegro, fuera de las migraciones activas:
[20261202000100_anonymous_data_api_prerequest_guard.sql](../../supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql).

SHA-256 confirmado localmente:

```text
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd
```

Volver a comprobarlo antes de copiar el archivo a SQL Editor:

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath E:\UniMarket\supabase\candidates\20261202000100_anonymous_data_api_prerequest_guard.sql).Hash.ToLowerInvariant()
```

No ejecutar la candidata de trigger, la migración base, db push ni el lanzador
activate-hook-f03-manual.ps1 -Execute. Este documento usa SQL Editor; no el canal
db query incompatible con lotes. La candidata ya contiene BEGIN/COMMIT: no
fragmentarla, editarla ni agregarle configuración de hook.

La revisión local confirmó:

| Elemento | Estado local, no inventario remoto actual |
| --- | --- |
| Corrida | unimarket-t034-woQ13f |
| Checkpoint | C:\Users\Hp\AppData\Local\Temp\unimarket-t034-woQ13f\checkpoint.json |
| Origen/copia original | origin.json de ese mismo directorio; mismas identidades y destino hash |
| Lock | Existe y corresponde a corrida/directorio del checkpoint |
| Fase/resultado/limpieza | blocked / failed / not_started; pending=null |
| Cuentas A–E | Las cinco están registradas como created |
| Membresías/productos/solicitudes | Registrados 4 / 4 / 3; no prueba de presencia actual |
| Casos | F01/F02 observed; F03 failed; F04–F11 not_run |
| Pausas verificadas | members=true; technical=true; business=false |
| SQL registrados | members.sql, members-verify.sql, technical.sql y technical-verify.sql presentes y con hash coincidente |
| Inventario posterior a F03 | verify-after-f03-readonly.sql usa los UUID de los 12 recursos registrados y las 3 claves de idempotencia del manifiesto; sin identificadores ajenos |

El expediente aportado por la operadora registró posteriormente
installationAssessment=objects_absent y hookStillUnconfiguredInCatalog=true.
Eso describe aquella inspección; **no confirma el estado remoto de hoy**.
La última lectura de fixtures reportada fue 4 productos, 3 solicitudes y cero
inesperados en el alcance revisado. Debe volver a comprobarse antes de actuar.

No se muestran UUID, correos, referencias de proyecto, credenciales ni logs. Se
preservaron los diez archivos locales revisados, incluido lock, checkpoint,
origin.json, señales y SQL. No se abrieron archivos .env.

## 2. Puerta manual previa: destino, inventario y metadatos actuales

1. Cerrar otros ejecutores/operadores de esta corrida. Conservar una copia íntegra
   fuera del repositorio y hashes de checkpoint, origin.json, lock y SQL; no
   cambiar ni quitar los originales. No usar New ni Continue.
2. En Dashboard seleccionar **UniMarket Desarrollo** y comparar privadamente la
   referencia con el proyecto dedicado ya confirmado y el destino de la corrida.
   La base se llama postgres, pero ese nombre o current_user no identifica por sí
   solo el proyecto. No continuar con otro proyecto ni con destino incierto.
3. Abrir SQL Editor de ese proyecto. Las consultas siguientes son para revisión
   y ejecución manual posterior; Codex no las ejecutó:

```sql
SELECT current_user::text AS current_user,
       session_user::text AS session_user,
       current_database() = 'postgres' AS database_matches,
       current_setting('server_version') AS postgres_version,
       has_database_privilege(current_user, current_database(), 'CREATE') AS database_create,
       has_language_privilege(current_user, 'plpgsql', 'USAGE') AS plpgsql_usage;

SELECT to_regnamespace('unimarket_http_guard') IS NOT NULL AS guard_namespace_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') AS authenticator_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AS anon_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') AS authenticated_exists,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') AS service_role_exists,
       (SELECT c.relkind = 'v' AND pg_get_userbyid(c.relowner) = 'unimarket_public_reader'
          FROM pg_class c WHERE c.oid = to_regclass('public.unimarket_public_products')) AS expected_view;

SELECT CASE WHEN s.setrole = 0 THEN 'all_roles' ELSE 'authenticator' END AS role_scope,
       CASE WHEN s.setdatabase = 0 THEN 'all_databases' ELSE 'postgres' END AS database_scope,
       substr(v.setting, length('pgrst.db_pre_request=') + 1) AS hook_value
FROM pg_db_role_setting s
CROSS JOIN LATERAL unnest(s.setconfig) v(setting)
WHERE s.setrole IN (0, (SELECT oid FROM pg_roles WHERE rolname = 'authenticator'))
  AND s.setdatabase IN (0, (SELECT oid FROM pg_database WHERE datname = current_database()))
  AND left(v.setting, length('pgrst.db_pre_request=')) = 'pgrst.db_pre_request=';
```

Aceptable: current_user=session_user=postgres, base coincidente, versión esperada
17.12, CREATE de base/USAGE de lenguaje true, roles/vista esperados true, esquema
guard ausente y **cero entradas de hook** en todos los ámbitos revisados. Un valor
vacío también cuenta como configuración previa. Si cambia versión, rol, objeto,
destino o resultado: **detener y revisar**, sin sobrescribir, conceder permisos ni
deducir autoridad de CREATEROLE/ADMIN OPTION. El derecho efectivo del proveedor a
aceptar ALTER ROLE/NOTIFY se confirmará solo al ejecutar la transacción autorizada;
las comprobaciones de catálogo no lo garantizan.

4. Revisar en Data API que unimarket_http_guard no esté expuesto; no cambiar la
   configuración. Guardar privadamente la línea base de esta clave por ámbito y
   de los demás ajustes, sin publicarla ni volcar valores potencialmente privados.
5. Revisar colisiones, ACL/membresías, defaults y exposición usando la
   [inspección específica del hook 852239…](t034-inspeccion-hook-acotado.md),
   Q1–Q6, y la [reconciliación de instalación](t034-reconciliacion-instalacion-hook.md)
   cuando corresponda. La referencia anterior a t034-inspeccion-candidata.md
   era del trigger 4c0a…: sus nombres unimarket_private/reject_public_product_write
   y requisito TRIGGER **no validan esta candidata**. Conservar ese documento
   solo como histórico; no conceder permisos antiguos ni trasladar sus resultados
   a los objetos nuevos. No confundir REVOKE directo con ausencia de privilegios
   efectivos; un esquema todavía ausente deja la comprobación de ACL efectiva
   pendiente de una instalación autorizada.
6. Para los fixtures, abrir **solo** el verify-after-f03-readonly.sql de esta
   corrida, inspeccionarlo y compararlo con checkpoint/origin antes de ejecutar
   manualmente su SELECT. Exigir sesión/visibilidad true; productos 4/4,
   solicitudes 3/3, inesperados 0/0, relaciones correctas, solicitudes pending,
   P_H oculto y D deshabilitado. Confirmar las cuatro membresías y cinco cuentas
   sintéticas por sus UUID exactos e identidad del manifiesto mediante las
   comprobaciones de lectura ya revisadas. Los contadores locales no prueban
   existencia ni ausencia remota. No mostrar filas/correos ni buscar otras cuentas.
   Ante cualquier diferencia, no instalar ni activar: reconciliar primero.

## 3. Instalar únicamente el archivo exacto, todavía inactivo

Con destino y línea base reconfirmados, copiar a una consulta nueva de SQL Editor
**todo el archivo candidato de hash aprobado**, desde BEGIN hasta COMMIT, sin
alteraciones ni SQL adicional, y ejecutarlo una sola vez. Su transacción verifica
el contexto, la vista/dueño y la ausencia del esquema antes de crear objetos.

Crea exclusivamente unimarket_http_guard y require_anonymous_read_only(),
SECURITY INVOKER, search_path vacío. Revoca ACL de esos objetos nuevos y otorga
solo USAGE/EXECUTE a anon/authenticated/service_role. No concede escritura,
TRIGGER, membresías ni cambia dueño, proyección, filtros, RLS o ACL de las tablas
y vista existentes. Solo rechaza anon + POST/PATCH/DELETE + ruta exacta del
catálogo; GET/HEAD, RPC y otras rutas/roles siguen por sus validaciones normales.

Si el SQL falla o el commit es incierto: parar y reconciliar **solo por lectura**.
No reintentar, reparar ACL, usar CREATE OR REPLACE o asumir rollback/éxito.

Antes de activar, ejecutar únicamente las verificaciones de metadatos ya
revisadas en la reconciliación: exactamente un esquema nuevo, una función cero
argumentos/void/plpgsql, owner postgres, INVOKER, search_path vacío y cuerpo
coincidente; sin objetos adicionales. El hash esperado del cuerpo exacto es
632621083336ac3fb5e6976bca9baf42d7918eedb0ebd28ad6d60dbcb644f6bf.
La normalización de saltos de línea al pegar puede alterar el hash del cuerpo:
una diferencia obliga a revisar, no a aceptar automáticamente una definición
parecida. El catálogo no acredita el SHA-256 del archivo completo ni su historial.

Comprobar permisos efectivos USAGE/EXECUTE esperados, ausencia de CREATE para
roles API y ausencia de concesiones nuevas en tablas/vista, incluyendo PUBLIC,
membresías y defaults. Confirmar siete campos/filtros/dueño/RLS sin cambios.
No invocar directamente la función como sustituto de comprobar PostgREST.

## 4. Activación acotada y verificación

Reconfirmar inmediatamente la ausencia de hook y que nadie cambió el contexto.
Usar **solo el bloque completo de la fase B** del
[plan de activación revisado](t034-plan-activacion-hook.md), incluidos BEGIN,
timeouts, DO de guardas y COMMIT. Ese bloque propone exactamente:

```sql
-- Extracto explicativo: no ejecutar estas líneas sueltas sin las guardas.
ALTER ROLE authenticator IN DATABASE postgres
  SET pgrst.db_pre_request TO 'unimarket_http_guard.require_anonymous_read_only';
NOTIFY pgrst, 'reload config';
```

No ejecutar una variante global de ALTER ROLE ni RESET ALL, ALTER SYSTEM,
pg_reload_conf(), grants auxiliares o cambios en esquemas expuestos. Si aparece
cualquier hook previo —incluso vacío— detenerse: preservar su fuente/valor y
revisar una composición por separado, no reemplazarlo.

Tras COMMIT, repetir solo la lectura de ámbitos: debe existir exactamente la
entrada nueva authenticator/base postgres con ese valor, sin cambios ajenos.
Verificar función/ACL y línea base de tablas/vista. Si falla, no seguir con HTTP.
NOTIFY confirmado prueba emisión, **no** recepción/activación del runtime.

### Puerta separada de comprobación F03

La autorización histórica de F03 no obliga a ejecutarlo en esta sesión de
preparación. Este documento no ejecuta ni habilita el lanzador cerrado. Antes
de una futura validación, revisar un ejecutor **F03-only** que no vuelva a instalar
o activar nada, use solo clave publicable/anon y IDs de la corrida, y compare
inventario antes/después. No usar -Execute si todavía incluye instalación.

Comprobar solo las denegaciones acotadas POST/PATCH/DELETE de anon a la vista,
esperando 401/403, 42501 y marcador del hook; no aceptar HTTP 500 como éxito.
GET/HEAD deben conservar la lectura pública y las siete columnas. Las comprobaciones
de otras rutas/RPC serán de lectura y previamente delimitadas; no intentar
escrituras legítimas para demostrar que pasan. No ejecutar F04–F11 aquí.
Peticiones mal dirigidas, ausencia de visibilidad, mutaciones, conteos distintos
o falta de diagnóstico: detener sin reintentar y conservar evidencia sanitizada.

La comparación antes/después exige los mismos 4 productos/3 solicitudes y las
relaciones/valores sintéticos esperados, sin recursos adicionales en el alcance
revisado. No afirma ausencia global fuera de esos IDs. Un nuevo F03 correcto se
registra **por separado**; no borra el F03 failed histórico ni edita el checkpoint.

## 5. Reversión: solo la clave recién instalada

Si la activación/validación falla, usar la **fase 7 completa** del plan revisado,
solo si la línea base estaba ausente y la clave sigue teniendo exactamente el
valor instalado, en el mismo ámbito. Sus guardas abortan ante cualquier diferencia.

```sql
-- Extracto explicativo: usar la transacción completa con guardas del plan.
ALTER ROLE authenticator IN DATABASE postgres RESET pgrst.db_pre_request;
NOTIFY pgrst, 'reload config';
```

Después verificar la ausencia de esa clave por base y la conservación de todos
los otros ámbitos/ajustes. Si otro actor cambió el valor o existe configuración
ajena, **no revertir automáticamente**: detener y revisar. Mantener inicialmente
la función/esquema nuevos inactivos: no DROP/CASCADE ni revocaciones globales.
No limpiar fixtures ni cuentas como parte de esta reversión. Puede reaparecer el
HTTP 500 original; la reversión no corrige ni aprueba F03.

## 6. Reconciliar la corrida bloqueada sin falsificar su historia

El código actual rechaza Continue en blocked (phase_requires_review); no existe
un modo revisado para cambiar este checkpoint a cases_ready y continuar por F04.
Además, el JWT de D capturado antes de su deshabilitación se conserva solo en el
proceso técnico vivo. El checkpoint no guarda JWT ni permite demostrar que ese
proceso siga vivo. Obtener un JWT nuevo después **no** prueba aquel caso. Esto
bloquea declarar completa la validación F01–F11 de esta corrida.

Por tanto:

1. No editar casos, verified, etapa, origen o lock para forzar reanudación.
   Conservar el fallo histórico y el resultado aislado posterior de F03 separados.
2. Si se decide cerrar esta corrida de forma abortada, preparar primero la
   reconciliación remota por IDs exactos: destino, cinco identidades sintéticas,
   cuatro membresías, productos y solicitudes esperados, incluidos recursos
   potenciales/pendientes. Cualquier ID no coincidente o visibilidad insuficiente
   detiene la operación. No usar service_role para eludir las ACL de las tablas.
3. Bajo la autorización limitada de limpieza ya existente, la ruta SQL Editor
   prevista es `t034-phased-manual.ps1 -Action Cleanup -CheckpointPath <checkpoint>`:
   valida inventario y genera cleanup.sql/cleanup-verify.sql para revisión. No
   borra negocio por sí misma; sí modifica el journal, por lo que **no se ejecutó
   ahora**. Confirmar previamente el contrato/hash del ejecutor y destino.
4. En una fase posterior, revisar ese SQL generado contra el manifiesto activo.
   Solo elimina solicitudes por sus UUID, luego productos por sus UUID y finalmente
   membresías por sus UUID, dentro de su transacción con guardas; nada global ni
   Auth. Operadora ejecuta y verifica cero restos antes de continuar. No usar SQL
   de otra corrida o deducir ausencia a partir de contadores locales.
5. Solo después, Continue en business_wait verifica independientemente ausencia
   de negocio y pasa a auth_ready. AuthOnly verifica identidades exactas, elimina
   solo las cinco cuentas mediante Auth Admin y vuelve a verificar todas las
   ausencias y el inventario de negocio. No usa Management API para DML.
6. Solo tras ausencia completa comprobada puede el ejecutor cerrar aborted_clean
   y liberar únicamente su lock correspondiente. Un fallo parcial conserva
   journal/lock y exige reconciliación; no borrar archivos a mano. El original
   permanece conservado. **aborted_clean no significa T034 aprobada.**

No se inicia otra corrida con este procedimiento. Una validación integral
posterior requiere un flujo revisado con F01–F11, sesión técnica de D retenida y
limpieza final comprobada, sin reutilizar a ciegas UUID ni resultados históricos.
No se aprueba ni se programa esa ejecución aquí.

## 7. Resultado sanitizado que debe reportarse por fase

Solo fase, categoría, código de salida/SQLSTATE permitido, coincidencia de destino,
hash coincidente, conteos/booleanos de integridad, estados F01–F11 y limpieza.
Sin referencias, IDs, correos, tokens, contraseñas o logs completos.

T034 **pendiente**; F03 **failed** histórico, corrida **blocked**; **52/69** tareas
completas. La preparación de este documento no modifica esos estados ni las
puertas applicationEnabled=false/activation_channel_unreviewed.
