# T034/F03 — plan local de instalación, activación y reversión

Corrección local preparada, pendiente de revisión:
[canal transaccional psql](t034-canal-transaccional-psql.md). Se conserva el archivo
exacto, sin dividirlo ni añadir otra transacción. El lanzador sigue cerrado por
transactional_installation_review_pending; no se habilitan instalación, activación,
reversión o F03. El lector de reconciliación permanece independiente.

**Bloqueo de compatibilidad identificado — 2026-12-02:** la ruta db query de CLI
3.4.0 usa protocolo extended y no admite el archivo/bloques multisentencia en una
sola llamada. [Diagnóstico local y límites](t034-ejecutar-hook-f03.md). No ejecutar
el procedimiento mediante ese canal ni repetir la instalación. Se conserva el
plan para revisión; debe sustituirse la ruta de lotes por una compatible y
validada localmente antes de habilitar cambios. No se cambia el SQL autorizado.

Lanzador independiente preparado y probado offline para el alcance ya autorizado:
[comando, entradas ocultas y límites](t034-ejecutar-hook-f03.md). Instala solo la
candidata exacta y prueba únicamente F03; no se ejecutó contra el proyecto durante
su preparación ni habilita el helper anterior. Los bloques siguientes siguen
siendo la referencia fija de configuración/reversión del lanzador.

2026-12-02. Solo diseño documental. **Ningún SQL de este documento se ejecutó.**
`applicationEnabled=false`; F03 `failed`, corrida `blocked`, T034 pendiente, 50/69.
Las autorizaciones anteriores de diagnóstico no autorizan estos cambios o HTTP.
No reanudar la corrida, modificar su manifiesto/checkpoint o liberar su lock.

## 1. Contraste con Supabase y conclusión corregida

Fuente oficial: [Supabase, Query plans with explain — Production use with pre-request protection](https://supabase.com/docs/guides/api/query-plans#production-use-with-pre-request-protection),
consultada el 2026-12-02. Su comprobación usa pg_db_role_setting para authenticator,
considera el default de todas las bases y el de la base específica; este último
prevalece. Para un proyecto alojado, sin un nombre de función en esas entradas
la guía concluye que no hay pre-request configurado. La comprobación adicional
del entorno se indica para self-hosting. La guía propone ALTER ROLE authenticator
y NOTIFY pgrst, 'reload config', conservando un hook previo si lo hubiera.

Este contraste **corrige la exigencia anterior de inspeccionar un entorno interno
inaccesible del servicio alojado para poder preparar el cambio**. No es necesario
inventar otra fuente de configuración para descartar el resultado oficial.
Tampoco equivale a observar el runtime ni asegura que una futura recarga funcione.

Consulta exacta local: [hook-details-query.mjs](../../tools/explicit-db-channel/hook-details-query.mjs),
SHA-256 del SELECT `4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb`.

| Comprobación oficial | Cobertura exacta de nuestra consulta |
| --- | --- |
| authenticator en todas las bases | setrole = OID de authenticator y setdatabase = 0; scope role |
| authenticator en esta base | mismo setrole y setdatabase = OID de current_database(); scope role_database |
| Otras bases | la guía las lista; nuestra consulta omite las que no son la base actual, sin afectar la conclusión para ella |
| Parámetro | unnest(setconfig), prefijo literal exacto pgrst.db_pre_request=; no usa LIKE con guiones bajos comodín |
| Información adicional | incluye defaults genéricos de base/globales y pg_settings de la sesión; no es observación del proceso PostgREST |

El canal [fija database=postgres](../../tools/explicit-db-channel/connection-profile.mjs).
El resultado de la operadora fue settings=[]: no se omitió un valor vacío o no
interpretable; tampoco se encontraron esas entradas. Por el método oficial,
**no hay un hook configurado en la base alojada examinada en ese momento**.
Se trata de una conclusión de configuración en catálogo, no de funcionamiento
actual de conexiones ya abiertas, ni de una inspección del runtime.
functions=[] es consecuencia de no tener nombres configurados; no demuestra
que no existan funciones no conectadas al hook, incluida nuestra candidata.

## 2. Evidencia y límites de autoridad

Resultado completo en [expediente T034](evidencias/002-entorno-remoto.md), aportado
por la usuaria, no consultado nuevamente por Codex:

- current_user=session_user=postgres; no superusuario. Autoridad de catálogo de
  defaults de rol y base true; ADMIN OPTION directo true. Son condiciones para
  configurar defaults, no un ensayo de que un cambio concreto vaya a aceptarse.
- explicit_parameter_set_acl y parameter_context null: no hay determinación
  adicional por esas columnas; no equivalen a denegación. La ruta propuesta es
  la documentada por Supabase, no ALTER SYSTEM (su ACL reportada fue false).
- postgres_reload_conf_execute=true no acredita nada sobre recargar PostgREST.
  **No se usará pg_reload_conf().** Se propone el canal pgrst documentado; no se
  ha emitido una notificación ni verificado su recepción. Su autorización de
  ejecución sigue pendiente de una instrucción explícita de la usuaria.
- runtime_configuration y postgrest_reload_authority = no observable son estados
  que devuelve el diagnóstico; no afirman que la ruta documentada sea imposible.
  La aceptación del cambio y su efecto se verificarán en las fases autorizadas.

## 3. Puertas previas y preservación de configuración

Antes de ejecutar cualquier fase futura:

1. Autorización expresa para instalación exacta y, separadamente en su alcance,
   configuración/NOTIFY; destino dedicado de desarrollo confirmado en privado.
   Mantener TLS verify-full y CA aprobada, contraseña solo mediante entrada oculta
   y entorno hijo. No usar .env, argumentos con contraseña ni logs originales.
2. Recalcular SHA-256 de la candidata y rechazar cualquier diferencia:
   `85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
   Archivo: [20261202000100_anonymous_data_api_prerequest_guard.sql](../../supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql).
3. Comprobar por metadatos CREATE de base, USAGE de plpgsql, roles requeridos,
   vista/dueño lector, colisiones del esquema unimarket_http_guard y objetos
   nuevos. Confirmar que ese esquema no está expuesto por Data API. No conceder
   TRIGGER ni cambiar dueños, membresías o DML de objetos existentes.
4. Volver a examinar ambos ámbitos de authenticator y los defaults genéricos
   justo antes de configurar, en la misma ventana sin modificaciones concurrentes.
   Registrar privadamente solo clave/ámbito/valor previo y la distinción entre
   ausencia y vacío; no volcar setconfig completo ni datos de otras claves.
5. Línea base actual: ausencia de esta clave en ambos ámbitos. Si aparece un valor,
   aun vacío, este procedimiento de instalación directa **se detiene**, sin
   sobrescribirlo ni eliminarlo. Revisar identidad, permisos y composición previa.
   Una cadena que conserve hook anterior primero necesita SQL/hash y revisión
   propios; no reutilizar sin revisión la composición sintética del laboratorio.
6. Verificar que la instalación y eventual reversión solo cambien objetos nuevos
   y esta clave para authenticator/base postgres. Cualquier cambio concurrente o
   discrepancia exige detenerse; no se presume atomicidad con otros operadores.

## 4. Fase futura A — creación exacta de la función, todavía inactiva

Usar **únicamente el archivo candidato íntegro con ese hash**, dentro de un
procedimiento de aplicación revisado para este incremento y aislado de otras
migraciones. No usar preview-mvp.mjs para aplicar ni ejecutar el helper fijado a
la migración anterior con otro archivo a escondidas. No se prepara/ejecuta aquí
ningún comando de aplicación remota.

Su transacción ya incluye guardas, schema unimarket_http_guard y la creación de
require_anonymous_read_only(), cero argumentos/void, SECURITY INVOKER,
search_path vacío. Revoca permisos explícitos del esquema/función nuevos a los
roles nombrados y concede únicamente USAGE/EXECUTE a los tres roles API. No
instala trigger ni configura pgrst. Conservar el archivo sin duplicar su función
en otro SQL de instalación que pudiera divergir del hash aprobado.

Verificación de metadatos antes de activar: owner esperado postgres, firma,
INVOKER, search_path y definición exacta; ACL efectivas por rol (PUBLIC, herencias
más defaults globales/por esquema), no CREATE para roles API y no DML nuevo en
vista/tablas. Verificar ausencia de cambios en vista, siete campos, filtros,
dueños, RLS y políticas. Si falla algo, detenerse sin activar ni reparar permisos
automáticamente. Tener la función instalada **no** significa hook activo.

## 5. Fase futura B — configuración limitada a la base y recarga

Se elige el default **authenticator/base postgres**, en lugar del global del rol:
limita el alcance a la base que usa UniMarket y preserva defaults de todas las
bases y de otras bases. Es la variante IN DATABASE de ALTER ROLE; no ejecutar
también una variante global. Referencia de sintaxis y precedencia:
[PostgreSQL 17, ALTER ROLE](https://www.postgresql.org/docs/17/sql-alterrole.html).

SQL **propuesto para revisión**, no ejecutado ni autorizado por este documento.
Solo tras completar fase A y su verificación, y reconfirmar la línea base:

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $guard$
BEGIN
  IF current_user <> 'postgres' OR current_database() <> 'postgres' THEN
    RAISE EXCEPTION 'Unexpected activation context' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_db_role_setting s
    CROSS JOIN LATERAL unnest(s.setconfig) AS c(value)
    WHERE (s.setrole = 0 OR s.setrole = (
      SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticator'))
      AND (s.setdatabase = 0 OR s.setdatabase = (
        SELECT oid FROM pg_catalog.pg_database WHERE datname = current_database()))
      AND left(c.value, length('pgrst.db_pre_request=')) = 'pgrst.db_pre_request='
  ) THEN
    RAISE EXCEPTION 'Hook baseline changed; preserve existing configuration'
      USING ERRCODE = '55000';
  END IF;
END;
$guard$;
ALTER ROLE authenticator IN DATABASE postgres
  SET pgrst.db_pre_request TO 'unimarket_http_guard.require_anonymous_read_only';
NOTIFY pgrst, 'reload config';
COMMIT;
```

El contexto SQL no confirma por sí solo la identidad del proyecto: esa guarda
se hace antes por el canal seguro. La notificación se entrega al confirmar la
transacción; no prueba que PostgREST la haya procesado. Error de instalación,
configuración o transacción: detener, registrar categoría sanitizada y revisar
metadatos; nunca reintentar o reparar automáticamente.

No tocar pgrst.db_schemas, db_plan_enabled u otros parámetros, funciones existentes
o defaults globales. No se necesita ALTER SYSTEM ni pg_reload_conf(). Si surge
un hook previo, no ejecutar este bloque directo: composición revisada primero.

## 6. Fase futura C — verificaciones posteriores y aceptación

| Control | Qué demuestra | Qué no demuestra |
| --- | --- | --- |
| Metadata de función, schema y ACL | instalación y permisos de catálogo | llamada real por PostgREST |
| Entrada authenticator/base postgres con valor exacto y global intacto | configuración persistida y ausencia de cambios ajenos | recarga o solicitudes ya atendidas con ese valor |
| NOTIFY confirmado en transacción | se emitió el mecanismo documentado | entrega/recarga efectiva en cada conexión del servicio |
| HTTP acotado y autorizado | comportamiento efectivo observado de Data API | equivalencia de otros productos o pruebas de carga |

Después de configurar, comprobar por metadatos **solo** la clave/ámbitos objeto
del cambio, instalación y permisos, y comparar con línea base. No leer negocio.

Para comprobar el efecto real hace falta autorización posterior específica de
HTTP/snapshots: GET/HEAD públicos conservados; POST/PATCH/DELETE anon al catálogo
con 401/403, SQLSTATE 42501 y marcador UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY;
RPC POST de lectura y otras rutas/roles sin denegación nueva. Snapshots de IDs
sintéticos aprobados antes/después para confirmar ausencia de mutaciones, sin
mostrar filas. Definir alcance antes y no crear fixtures ni reanudar la corrida
bloqueada por este plan. Las pruebas pueden generar respuestas de error y deben
estar limitadas a la denegación prevista; no ejecutar una escritura legítima.

No usar llamadas directas al hook como sustituto de una prueba HTTP. Hasta
esas verificaciones, la activación funcional permanece **no verificada**. No
marcar F03 o T034 completas por documentación, instalación o NOTIFY solamente.

## 7. Reversión exacta de esta rama (baseline ausente)

Solo con alcance de reversión autorizado y una ventana sin cambios concurrentes:
revisar que los defaults globales/generales sigan como en la línea base y que la
única entrada nueva sea authenticator/base postgres con el valor instalado.
Si hay cualquier diferencia ajena, detenerse sin sobrescribirla.

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $guard$
BEGIN
  IF current_user <> 'postgres' OR current_database() <> 'postgres' THEN
    RAISE EXCEPTION 'Unexpected rollback context' USING ERRCODE = '42501';
  END IF;
  IF (SELECT count(*)
      FROM pg_catalog.pg_db_role_setting s
      CROSS JOIN LATERAL unnest(s.setconfig) AS c(value)
      WHERE (s.setrole = 0 OR s.setrole = (
        SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticator'))
        AND (s.setdatabase = 0 OR s.setdatabase = (
          SELECT oid FROM pg_catalog.pg_database WHERE datname = current_database()))
        AND left(c.value, length('pgrst.db_pre_request=')) = 'pgrst.db_pre_request=') <> 1
    OR NOT EXISTS (
      SELECT 1 FROM pg_catalog.pg_db_role_setting s
      CROSS JOIN LATERAL unnest(s.setconfig) AS c(value)
      WHERE s.setrole = (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticator')
        AND s.setdatabase = (SELECT oid FROM pg_catalog.pg_database WHERE datname = current_database())
        AND c.value = 'pgrst.db_pre_request=unimarket_http_guard.require_anonymous_read_only'
    ) THEN
    RAISE EXCEPTION 'Rollback baseline changed; preserve configuration'
      USING ERRCODE = '55000';
  END IF;
END;
$guard$;
ALTER ROLE authenticator IN DATABASE postgres RESET pgrst.db_pre_request;
NOTIFY pgrst, 'reload config';
COMMIT;
```

RESET retira **solo** la entrada nueva por base y restaura su ausencia; no usa
RESET ALL ni un valor vacío que oculte otros defaults. Verificar por metadatos
la restauración de ambos ámbitos y, si se autoriza, por HTTP el comportamiento
previo. Conservar inicialmente la función nueva inactiva: no DROP/CASCADE,
limpieza, cambios de permisos o eliminación de objetos previos en esta reversión.
Si hubo un hook anterior, esta rama no aplica: restaurar el valor/fuente original
según el plan de composición que se hubiese aprobado. No asumir baseline vacío.
Revertir puede devolver el HTTP 500 histórico; no significa F03 corregida.

## 8. Estado y siguiente paso

Plan local completado conforme a la documentación oficial para Supabase alojado;
no existe bloqueo por exigir observación imposible del entorno interno para
interpretar la ausencia de configuración en catálogo. Permanecen las puertas
reales: comprobaciones de instalación/ACL/colisiones vigentes, autorización
expresa del cambio exacto/recarga y alcance de validación HTTP por separado.
No se habilita el helper ni se autoriza ejecución por estar este plan escrito.

Ninguna operación remota, SQL, CLI, HTTP, función, migración o recarga ejecutada.
Candidata exacta, candidata de trigger anterior y migración activa intactas;
manifest/checkpoint/lock/tasks.md sin cambios. **applicationEnabled=false;
F03 failed, corrida blocked, T034 pendiente, 50/69.**
