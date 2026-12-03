# T034 — diagnóstico de autoridad de solo lectura

2026-11-27. No reanuda la limpieza, no modifica permisos y no completa T034.

Actualización: el diagnóstico preparado incluye ahora INSERT por tabla. Ese flag
no estaba presente en la salida histórica comunicada (SELECT/DELETE/owner), por
lo que INSERT continúa sin confirmación remota. No se ejecutó otra consulta.
La corrida original está cerrada y su lock ausente; no usar este lanzador contra
su manifiesto cerrado para intentar reabrirla. Análisis y ruta propuesta en
[t034-ruta-sql-editor.md](t034-ruta-sql-editor.md).

## Fallo local conservado

El archivo cleanup-resume-diagnostic.json registra etapa sql_authority,
categoría authority_insufficient, HTTP 201 y providerCode=null. El manifiesto
sigue preparation/failed/not_started, con A–E created y pending=members.
El lock coincide y permanece conservado. Los contadores locales no acreditan
ausencia remota de recursos.

En scripts/t034-reconcile.mjs, verifyAuthority llama query(AUTHORITY_SQL, true).
Esto envía POST a Management API /database/query con query fija y read_only=true,
autenticado con PAT; no utiliza una clave service_role para esta petición SQL.

La consulta en scripts/t034/resume-cleanup.mjs devuelve execution_role y un
booleano agregado authorized. Exige USAGE de public y plpgsql, exactamente tres
tablas ordinarias, autoridad efectiva de propietario o superusuario, visibilidad
sin filtrado RLS y SELECT/UPDATE/DELETE efectivos sobre las tres tablas. Es una
guarda conservadora suficiente, no una demostración de los permisos mínimos.
No se cambia esa guarda ni se conceden privilegios en esta revisión.

validateAuthority produce authority_insufficient si no recibe exactamente una
fila con execution_role de texto no vacío y authorized estrictamente true.
El registro no conserva la fila ni las condiciones individuales: no permite
afirmar qué permiso falló, si authorized fue false/null o si la respuesta tuvo
una forma inesperada. HTTP 201 indica éxito HTTP, no permisos suficientes.

## Diagnóstico separado y limitado

scripts/t034-authority-readonly.mjs solo importa lectura de archivos y utilidades
estándar; no importa el ejecutor de limpieza ni el SDK administrativo de Auth.
No contiene operaciones de escritura de archivos, cuentas o base de datos.

Antes de consultar, valida localmente la correspondencia del manifiesto-lock y
su copia conservada, la huella de destino, y remotamente nombre, referencia y
estado del proyecto dedicado. No imprime la referencia. Después envía una única
consulta fija SELECT/WITH sobre pg_catalog, con read_only=true. No recibe SQL
como argumento ni dispone de una opción para desactivar solo lectura. Las
funciones de metadatos están calificadas con pg_catalog; no usa funciones de
aplicación, tablas de negocio ni Auth. No hay reintentos ni redirecciones.

La salida permitida contiene solo current_user, session_user y, por cada una de
las tres tablas conocidas: existencia, USAGE de esquema/lenguaje, SELECT/UPDATE/
DELETE, autoridad efectiva de propietario y visibilidad sin filtrado RLS. Se
descartan campos adicionales. Los errores solo muestran categoría, etapa,
HTTP y un código estructurado de lista cerrada, nunca mensajes o cuerpos.

Estos resultados describen la petición read_only=true. No prueban cuál sería
la identidad de una petición read_only=false: no se debe asumir equivalencia
de rol/sesión del proveedor entre ambas modalidades. Tampoco equivalen a la
sesión del SQL Editor ni demuestran comportamiento funcional de RLS.

## Comandos en PowerShell 7

Desde E:\UniMarket:

```powershell
pwsh -NoProfile -NonInteractive -File .\scripts\t034-authority-manual.ps1 -CheckOnly
```

Este comando es exclusivamente local: no pide entradas, no crea guardas ni
modifica manifiesto, lock, copia o progreso. Si hay varios locks, identificar
privadamente el manifiesto correcto y usar -ManifestPath con su ruta local.

Para la inspección remota de metadatos, una vez introducidas las entradas en la
sesión independiente:

```powershell
pwsh -NoProfile -File .\scripts\t034-authority-manual.ps1
```

Solicita URL, SUPABASE_ACCESS_TOKEN y referencia confirmada mediante entrada
oculta. URL sin barra final. URL/referencia: configuración de UniMarket Desarrollo
en Dashboard; PAT: cuenta autorizada con lectura del proyecto y acceso al endpoint
de consulta de base. No solicita ni consulta API keys, contraseña SQL, .env ni
credenciales por chat. Las entradas pasan solo al proceso hijo; se vacían al
terminar. Telemetría desactivada. No se guarda la respuesta ni se imprime stderr.

El proceso actual carece de las entradas y no ejecutó ese segundo comando.
No repetir ResumeCleanupOnly para obtener este diagnóstico.

## Verificaciones locales

- 9 pruebas con dobles correctas, salida 0: consulta fija con read_only=true,
  límites de destino, salida filtrada y ausencia de rutas de mutación.
- CheckOnly no interactivo: ready_readonly, remoteExecuted=false, salida 0.
- Manifiesto, lock, copia y diagnósticos conservados: hashes locales sin cambios.
- No se ejecutó SQL ni conexión remota, no se otorgaron permisos ni se limpió nada.

El siguiente paso es obtener los flags desglosados mediante el comando de
diagnóstico, sin activar limpieza. No ampliar privilegios ni retirar guardas
basándose únicamente en el booleano agregado fallido.
