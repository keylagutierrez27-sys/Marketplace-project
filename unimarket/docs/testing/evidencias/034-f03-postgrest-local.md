# T034 / F03 — viabilidad de reproducción PostgreSQL 17 y PostgREST

## 2026-11-30 — ciclo temporal TRIGGER con postgres no superusuario: correcto

Se ejecutó validate_permission_cycle.py solo en PostgreSQL 17.12 efímero, sin
PostgREST, HTTP o Supabase. Candidata exacta verificada antes/después:
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
Imagen postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9,
sin pulls, con red interna, datos tmpfs y sin puertos publicados.

Informe results/um-f03-a67a936d6e2e4333-permission-cycle.json del laboratorio,
SHA-256 30d8442c3eec6b0f2a58de30751ceb1f7879d09e9273b48a19771f0d170acaf9.
status=passed_local, salida 0, candidateFileUnchanged=true,
labResourcesRemoved=true; supabaseConnected=false, httpExecuted=false y
supabaseEquivalence=false.

Estado reproducido con conexión real current_user=session_user=postgres:
rolsuper=false, rolcreaterole=true, MEMBER del lector=true, USAGE=false,
SET=false y TRIGGER=false. Vista propiedad de unimarket_public_reader.
CREATE/USAGE privados ya efectivos para postgres como dueño del esquema en
este montaje; no se añadieron ni retiraron en los ciclos. ADMIN de la membresía
se fijó false solo en el montaje; no es observación de esa opción en Supabase.

El otorgante local actuó como dueño lector, habilitado por un administrador
separado del laboratorio. Concedió solo TRIGGER a postgres sin grant option:
diferencia exacta de ACL de una concesión, sin quitar otras ni cambiar membresías.
No se concedieron INHERIT, SET o DML. CREATEROLE no se usó para derivar autoridad.
La candidata se ejecutó por conexión como postgres, sin SET ROLE ni sustituciones
en su archivo. SET ROLE se usó solo en la sesión administrativa del otorgante.

| Prueba | Salida / SQLSTATE | Resultado |
|---|---|---|
| Candidata sin concesión | 3 / 42501 | Sin función/trigger nuevos ni efectos parciales. |
| Conceder TRIGGER e instalar | 0 / 00000 | Función propiedad de postgres y trigger correcto; USAGE/SET siguieron false. |
| Retirar concesión tras éxito | Sin error | TRIGGER=false; ACL y membresías exactas restauradas. Objetos instalados permanecen. |
| Nueva concesión e instalación con colisión existente | 3 / 42710 | Función/trigger anteriores y datos conservados; sin efectos parciales. |
| Retirar concesión tras fallo | Sin error | TRIGGER=false, ACL/membresías y estado anterior restaurados. |

En ambos ciclos los atributos de postgres y CREATE/USAGE privados preexistentes
se conservaron. Conteos finales miembros/productos/solicitudes=4/4/3 y huellas
de datos iguales. Definición/proyección, dueños, RLS, políticas, defaults y ACL
preexistentes permanecieron iguales. Se excluyen de esa igualdad los dos objetos
candidatos nuevos y sus flags derivados; no se afirma igualdad de todo el catálogo.

El primer montaje intentó deshabilitar el bootstrap llamado postgres y falló con
0A000 antes de ejecutar la candidata. Ese informe se conserva. El montaje final
inicializa con f03_lab_admin y crea postgres como rol ordinario; no modifica
catálogos de autenticación. La corrección fue del ejecutor, no de la candidata.

Bloqueo remoto restante: confirmar un otorgante autorizado que pueda actuar como
dueño de la vista o conceder TRIGGER con autoridad suficiente. El postgres real
sin USAGE/SET no puede presumirse ese otorgante por CREATEROLE. El administrador
local no demuestra uno accesible en Supabase ni la identidad SQL de la CLI.

La retirada se probó tras éxito y fallo controlado por colisión; no se demuestra
recuperación automática tras caída del proceso o pérdida de conexión. El ciclo
completo no es atómico con el BEGIN/COMMIT propio de la candidata. Cualquier
ciclo remoto requiere autorización separada, otorgante confirmado y retirada
verificada en éxito/fallo, sin retirar permisos que ya existían.

No hay bloqueo de la candidata en el caso local probado. Candidata, diff,
migración activa y archivos de la corrida Supabase intactos. Sin SQL, conexiones,
dry-run, aplicación o limpieza remotos. F03 failed, corrida blocked y T034
pendiente, 50/69; no se cambia checkpoint/manifiesto o lock.

## 2026-11-30 — validación local del archivo incremental exacto: correcta

Se ejecutó tools/f03-lab/validate_candidate.py sobre PostgreSQL 17.12 efímero
y PostgREST 12.2.3, usando los mismos digests fijados, sin pulls ni conexiones
externas. Se verificó antes/después el SHA-256 del archivo exacto:
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
Se envió su contenido sin sustituciones, precedido solo por SET ROLE para elegir
la identidad local. No se ejecutó el trigger.sql alternativo del experimento.

Informe tools/f03-lab/results/um-f03-ebdc8b6520e64a20-candidate.json, SHA-256
b4fade797f8981c507463f79f6da01606aab211c60b0f21b1ad34ac04c6d92ce.
status=passed_local, salida 0, candidateFileUnchanged=true,
labResourcesRemoved=true y supabaseEquivalence=false.

El esquema reducido se complementó con unimarket_private, authenticated,
service_role, f03_migrator y f03_unprivileged. Solo en este laboratorio se concedió
al migrador NO SUPERUSER/NOCREATEROLE/NOBYPASSRLS TRIGGER sobre la vista y
CREATE/USAGE sobre el esquema privado. Sin membresía en el lector ni DML anónimo.
Se simularon defaults EXECUTE a los cuatro roles para comprobar su revocación.
Estas concesiones locales no reflejan ni modifican permisos de Supabase.

| Caso de instalación del archivo exacto | Salida / SQLSTATE | Resultado |
|---|---|---|
| Migrador sin autoridad | 3 / 42501 | Sin función/trigger nuevos ni cambios de metadatos o datos. |
| Colisión de función sin argumentos | 3 / 42710 | Conservó intacta la función preexistente, sin crear trigger ni efectos parciales. |
| Colisión de trigger en la vista | 3 / 42710 | Conservó intacto el trigger preexistente, sin crear función candidata ni efectos parciales. |
| Migrador autorizado no superusuario | 0 / 00000 | Instaló exactamente función y trigger; datos y metadatos preexistentes comprobados sin cambios. |

Las fixtures de colisión se retiraron solo del laboratorio antes del caso de
éxito. El archivo candidato no se modificó para hacer pasar ninguna prueba.
Función propiedad del migrador local, SECURITY INVOKER, search_path vacío, retorna
trigger. Trigger activo por fila INSTEAD OF para los tres eventos, asociado a la
función prevista. EXECUTE efectivo false para anon, authenticated, service_role y
unimarket_public_reader tras las revocaciones, pese a defaults de prueba.

Comparación administrativa antes/después: dueños, definición de vista, siete
columnas, JOIN/filtros, opciones security_barrier/security_invoker, RLS/FORCE RLS,
políticas, ACL de relaciones y columnas, privilegios de tabla efectivos de los
cuatro roles, defaults y otros triggers sin cambios. Se excluyen de esta igualdad
los dos objetos nuevos previstos y sus flags de catálogo derivados. No se afirma
igualdad de todo el catálogo PostgreSQL. Huellas internas de todas las filas
sintéticas y conteos permanecieron iguales; no se guardan/publican filas.

| Método anónimo, candidata exacta instalada | HTTP / proveedor | SQLSTATE probe SQL | Antes → después HTTP → después SQL (miembros/productos/solicitudes) |
|---|---|---|---|
| POST | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 |
| PATCH | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 |
| DELETE | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 |

Sin escritura ni acceso base concedidos a anon. Cada GET posterior dio 200, dos
productos, exactamente siete campos y filtros correctos (oculto/deshabilitado
ausentes). Los probes SQL son transacciones revertidas separadas; también se
exigió 42501, por lo que no se usa rollback como prueba única de denegación.

La candidata exacta no tiene LOG: anonTriggerExecutionInstrumented=false. No se
afirma una medición nueva de entrada al trigger; el experimento anterior sí
observó false para anon y true en el control postgres. El 401/42501 local sigue
siendo denegación por permisos con vista marcada modificable, no evidencia de
que anon ejecutara la función.

Antes de la ejecución real hubo dos paradas locales sin SQL: sudo no interactivo
requería autenticación y el usuario WSL carecía de acceso al socket Docker. Se
ejecutó la validación autorizada como root de WSL, sin cambiar grupos/permisos,
leer contraseñas ni configurar contextos remotos. Los contenedores tuvieron red
interna, PostgreSQL en tmpfs y HTTP vía proxy loopback validado; se retiraron solo
recursos de esa invocación. El informe de permiso denegado se conserva separado.

Pendiente en Supabase: identidad/autoridad TRIGGER y CREATE/USAGE del migrador
real, herencias/ACL y defaults concretos, colisiones, baseline de vista y versión
real PostgREST/gateway/Auth. El laboratorio no reprodujo toda la migración,
authenticated ni la concurrencia funcional. Pasar localmente NO autoriza dry-run,
aplicación o repetición de la corrida remota. No hace falta un diff correctivo:
la candidata exacta pasó y queda sin cambios para revisión humana.

Migración aplicada con hash original intacto. F03 histórica failed, corrida
blocked y T034 pendiente, 50/69; no se tocaron checkpoint/manifiesto, origen o
lock ni se hizo limpieza de la corrida Supabase. Las secciones inferiores sobre
archivo exacto no ejecutado son evidencia histórica previa a esta validación.

## 2026-11-30 — seis resultados locales observados; candidata incremental para revisión

Fuente inspeccionada, sin repetir el laboratorio:
tools/f03-lab/results/um-f03-9a88506737d1481f.json, SHA-256
7b36719d021a96146548482ae99733b8bd2c31058924534421698bad2cb201cb.
status=completed, baseline500Reproduced=true,
solutionDemonstratedInLocalCombination=true, labResourcesRemoved=true y
supabaseEquivalence=false. Binarios verificados PostgreSQL 17.12 / PostgREST 12.2.3.

Imágenes fijadas en ese informe:
- postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9
- postgrest/postgrest@sha256:729bf65c733b73f5b52777f0e4b853f22ed73aa67a22d38269d289779b0a8401

Conteos expresados como membresías/productos/solicitudes. SQLSTATE HTTP es el
código del proveedor; SQLSTATE SQL corresponde al probe directo como anon,
en una transacción revertida. Son observaciones diferentes.

| Variante | Método | HTTP / código proveedor | SQLSTATE SQL | Antes → después HTTP → después SQL | Entrada trigger HTTP / SQL |
|---|---|---|---|---|---|
| Sin trigger | POST | 500 / 55000 | 55000 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |
| Sin trigger | PATCH | 500 / 55000 | 55000 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |
| Sin trigger | DELETE | 500 / 55000 | 55000 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |
| Con trigger | POST | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |
| Con trigger | PATCH | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |
| Con trigger | DELETE | 401 / 42501 | 42501 | 4/4/3 → 4/4/3 → 4/4/3 | false / false |

En los seis casos httpUnchanged=true y sqlUnchanged=true mediante comparación
interna de huellas, sin publicar filas. ACL comprobadas: anon SELECT sobre vista,
sin DML ni acceso base; anon/lector restringidos y lector distinto del dueño base.
Después de cada caso GET público devolvió 200, dos productos, siete campos y
filtros correctos. Control positivo separado como postgres: 42501, markerSeen=true,
unchanged=true; valida el observador, no es una ejecución anónima.

**La función del trigger no se ejecutó para anon.** El trigger hace que la vista
se considere modificable mediante triggers. En esa variante el control de
permisos rechazó la operación antes de llamar a la función y PostgREST respondió
401/42501. No se concedió escritura para conseguirlo. No describir el resultado
como una excepción ejecutada por la función bajo anon ni como un cambio de RLS.

Límites: esquema reducido y servidor PostgREST directo, sin gateway/apikey/Auth
de Supabase ni versión remota confirmada. Sin autenticados, concurrencia o E2E.
El código remoto histórico sigue no disponible: la coincidencia local no prueba
que aquel 500 tuviera SQLSTATE 55000. Los probes SQL siempre se revierten; el
rollback solo no demostraría denegación. No es una prueba de toda la migración.

### Candidata incremental no aplicada

[20261130000100_public_catalog_readonly_guard.sql](../../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql), SHA-256
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
Fuera de supabase/migrations para no incorporarla a aplicaciones automáticas.
Añade función privada INVOKER con search_path vacío/42501 y trigger INSTEAD OF
INSERT/UPDATE/DELETE. No recrea la vista ni altera SELECT, proyección, filtros,
propietario, RLS o ACL existentes. Sin GRANT DML ni cambios globales de defaults.
Revoca EXECUTE de la función nueva a PUBLIC/anon/authenticated/service_role/lector.
El migrador conserva autoridad implícita sobre su función para instalar el trigger.

Diferencias deliberadas frente al laboratorio: nombres/esquema de UniMarket,
mensaje fijo sin datos y sin LOG instrumental; se añaden guardas de existencia,
colisiones y autoridad. **El archivo incremental exacto no se ejecutó ni probó**.
Si el migrador no tiene TRIGGER efectivo sobre la vista y CREATE/USAGE del esquema
privado, se detiene; no se otorga membresía o privilegios para sortearlo.

Revisión pendiente: identidad/autoridad del migrador (postgres no es superusuario
en el proyecto), ACL heredadas de la función nueva, colisiones y autoridad para
instalar sobre vista ajena; definición/proyección/ACL de vista antes/después y
comportamiento en versión real PostgREST. No añadir claves privilegiadas a los
casos funcionales. Cualquier dry-run/aplicación de este hash requiere revisión y
autorización separadas; helpers fijados al archivo original no aplican esta candidata.

La corrida conservada sigue blocked con F03 failed; F01/F02 observed y F04–F11
not_run. No se reabre, sustituye evidencia ni repite automáticamente. T034 pendiente,
50/69; 54 RF, 29 HU, 54 CA, 21 ACC y backlog de 47 RF intactos. La migración aplicada
conserva SHA-256 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
No se ejecutaron SQL, laboratorio, dry-run, HTTP o conexiones en esta actualización.

## 2026-11-30 — diagnóstico de schema_setup sin ejecutar SQL

Se leyó el informe histórico um-f03-bf74b26e9c184ae8.json: schema_setup/sql_schema,
salida 2, sql_error_unclassified y sqlstate=null. psql salida 2 apunta a un fallo
de conexión en modo no interactivo; no demuestra error de sintaxis del esquema.
El informe no conservó mensaje ni sentencia alcanzada y no permite recuperar
una causa concreta. El esquema reducido se revisó como texto y no se modificó.

El readiness por socket podía ser una señal prematura durante la inicialización.
Se preparó pg_isready por TCP dentro del contenedor para esperar al servidor
final, sin atribuirle retrospectivamente la causa confirmada. psql queda con
socket local y puerto explícitos, sin prompts y con connect timeout. Diagnóstico
ampliado solo con SQLSTATE y categorías sanitizadas de conexión/autenticación/
arranque/objetos, manteniendo contexto de etapa, operación y salida. Sin código
observado, se conserva null; no se inventa un SQLSTATE ni se registra el mensaje.

Verificación final: 36 pruebas unitarias con dobles correctas, salida 0. Se ajustó
una aserción que confundía -p de pg_isready con -p de publicación Docker. No se
ejecutaron Docker, SQL, HTTP, startup-check, run o conexiones. No cambian el lock
de imágenes, informes históricos, migración aplicada o estado de T034. F03 sigue
failed y la corrida blocked. Siguiente comprobación manual acotada propuesta:
startup-check, no la matriz completa; compartir solo diagnóstico sanitizado.

## Corrección de version_postgrest tras inspección de la operadora

La operadora reportó salida 127 en version_postgrest y metadatos de imagen
Entrypoint=null, Cmd=["/bin/postgrest"], linux/amd64. El código pasaba únicamente
--version tras el digest: reemplazaba el CMD en lugar de invocar el ejecutable.
Se corrigió la comprobación a /bin/postgrest --version sin cambiar el digest.
Dieciocho pruebas locales con dobles correctas, salida 0, incluidas la invocación
exacta, conservación de postgres --version y rechazo de versiones distintas.
No se ejecutaron Docker, preflight, startup-check, run, SQL o HTTP en esta etapa.
No se atribuye al trigger ni se aprueba F03: continúa failed y la corrida blocked.
Los archivos conservados y la migración aplicada permanecen intactos. Se revisó
localmente el inventario de la corrida para proporcionar comandos de copia,
sin realizar el respaldo ni escribir fuera del repositorio.

## Informe histórico detenido y diagnóstico local ampliado

Se inspeccionó el informe local um-f03-71f31a0d12fd400c.json: status=stopped,
category=docker_local_command_failed, cases=[] y labResourcesRemoved=true.
No registra etapa, comando, exitCode o SQLSTATE. No se puede recuperar el comando
fallido con ese archivo ni tratar versions como binarios verificados. cases=[]
no descarta que se enviara el primer POST, porque la fila se añadía después de
comprobar logs y snapshot posteriores. Sin nuevos intentos ni acceso a Docker.

Se añadieron diagnóstico seguro por etapa/operación fija/código de salida y
clasificación en memoria, SQLSTATE de psql en formato sqlstate, verifiedVersions
y progreso activeCase; la limpieza no sobrescribe el diagnóstico original.
No se imprimen comandos, entornos, respuestas o logs completos. Se prepararon
preflight (solo versiones de imágenes locales, sin red/SQL/HTTP) y startup-check
(nuevo laboratorio efímero y GET local, sin los seis casos) para ejecución manual
posterior acotada. Ninguno se ejecutó durante esta revisión.

Verificación: 15 pruebas unittest locales con dobles correctas, salida 0; check
prepared_not_run, imagesPinned=true, remoteExecuted=false, salida 0. El informe
histórico y images.lock.json se conservan; no se cambia el esquema por una causa
supuesta ni se modifica la migración aplicada, manifiesto, checkpoint u origen/lock.
F03 failed, corrida blocked y T034 pendiente, 50/69. Procedimiento de diagnóstico
en [README del laboratorio](../../../tools/f03-lab/README.md).

## Actualización: archivos del laboratorio preparados, sin ejecución de la matriz

Se añade [tools/f03-lab](../../../tools/f03-lab/README.md): schema.sql con fixtures
distintos de la corrida real, trigger.sql experimental, lab.py y test_lab.py.
El ejecutor prepara seis casos HTTP/SQL (dos variantes por tres métodos), registra
códigos separados, conteos y comparación interna de filas; no guarda filas ni
logs completos. Incluye un marcador LOG y control positivo como postgres para
observar si el trigger entra realmente, sin conceder escrituras a anon. Las
pruebas SQL equivalentes se revierten siempre, y SQLSTATE 00000 no se acepta como
denegación. Las peticiones HTTP no se envuelven artificialmente en rollback:
cualquier efecto inesperado detiene la matriz.

Imágenes propuestas postgres:17.12 y postgrest/postgrest:v12.2.3, sin descargas.
pin inspecciona imágenes ya locales y crea images.lock.json con digests reales y
versiones comprobadas. run exige ese lock y usa exclusivamente digests, socket
Docker Unix local, --pull=never, red interna, PostgreSQL en tmpfs y HTTP loopback.
No se crea un lock con hashes ficticios. Hoy imagesPinned=false.

Verificaciones ejecutadas: python -B tools/f03-lab/lab.py check devolvió
prepared_not_run, imagesPinned=false y remoteExecuted=false, salida 0. Ocho
pruebas unittest con dobles pasaron, salida 0. No ejecutan PostgreSQL, Docker,
PostgREST, SQL o peticiones HTTP. La matriz siguiente continúa sin mediciones;
no hay prueba del trigger ni equivalencia demostrada con Supabase. No se genera
diff de migración candidata. F03 failed, corrida blocked, T034 pendiente, 50/69.
La migración mantiene el hash registrado; checkpoint, manifiesto y lock intactos.

2026-11-28. Resultado: **bloqueada por herramientas locales ausentes; no ejecutada**.
La hipótesis del trigger INSTEAD OF no queda confirmada ni se propone un diff
de migración basado en resultados inexistentes.

## Alcance exigido

Comparar vista con JOIN sin trigger frente a la misma vista con trigger INSTEAD
OF INSERT OR UPDATE OR DELETE. Función SECURITY INVOKER, search_path vacío y
excepción fija SQLSTATE 42501, sin acceso ni escritura a tablas. Mantener anon
con SELECT, sin INSERT/UPDATE/DELETE; no añadir permisos para activar el trigger.
Solo datos sintéticos en una base y un servidor HTTP locales aislados.

## Comprobación local realizada

- No se resolvieron docker, podman, postgres, initdb, pg_ctl, psql o postgrest
  mediante Get-Command en Windows.
- No se encontraron las ubicaciones habituales inspeccionadas de Docker,
  Podman, PostgreSQL y PostgREST. El directorio tools del proyecto no aportó
  ejecutables PostgreSQL/PostgREST ni un runtime de contenedores.
- WSL listó Ubuntu. Dentro de esa distribución, command -v no encontró ninguna
  de esas herramientas; tampoco aparecieron /usr/lib/postgresql,
  /opt/postgrest, /usr/local/bin/postgrest o /usr/bin/postgrest.
- supabase/config.toml declara major_version=17, pero eso no instala un servidor
  ni identifica una versión ejecutable de PostgREST. La CLI no sustituye esos
  componentes. PGlite y dobles no demuestran el comportamiento HTTP requerido.

No hay servidor PostgreSQL 17 ni versión local de PostgREST identificada y fijada
para esta prueba. No se descargaron componentes ni se iniciaron servidores o
contenedores. Las comprobaciones fueron inventarios de herramientas; no pruebas
SQL/HTTP ni ejecuciones del flujo T034.

## Resultados: no medidos

| Variante | Método anónimo | SQLSTATE | HTTP | Conteos antes/después | Trigger ejecutado |
|---|---|---|---|---|---|
| Sin trigger | POST | No observado | No observado | No medidos | No aplica |
| Sin trigger | PATCH | No observado | No observado | No medidos | No aplica |
| Sin trigger | DELETE | No observado | No observado | No medidos | No aplica |
| Con trigger | POST | No observado | No observado | No medidos | No demostrado |
| Con trigger | PATCH | No observado | No observado | No medidos | No demostrado |
| Con trigger | DELETE | No observado | No observado | No medidos | No demostrado |

No trasladar a esta tabla los conteos 4/3 reportados de la corrida remota. Esos
conteos son evidencia separada y no resultados de esta comparación local.

## Condiciones para completar la demostración

1. Disponer de PostgreSQL 17 y PostgREST locales. Registrar versiones exactas y
   hashes de binarios o imágenes; fijarlos sin usar latest. Identificar también
   la versión PostgREST del proveedor antes de afirmar equivalencia con él.
2. Usar directorio/base exclusivos, interfaces loopback, sin URLs ni secretos del
   proyecto remoto y sin montar el directorio de la corrida conservada. Crear
   anon, autenticador y lector mínimo; reproducir JOIN, RLS, ACL y datos sintéticos.
3. Registrar SELECT permitido y ausencia efectiva de privilegios de escritura
   antes y después de cada variante, sin concederlos para hacer pasar casos.
4. En cada variante ejecutar POST/PATCH/DELETE como anónimo mediante PostgREST;
   registrar HTTP y código del proveedor. Intentos SQL equivalentes con rol anon
   en el servidor aislado permiten contrastar SQLSTATE. No confundir resultados
   SQL directos con evidencia de ejecución del trigger por la petición HTTP.
5. Instrumentar únicamente el laboratorio con una señal de entrada del trigger
   en el log local (sin datos enviados). Una excepción revierte INSERTs de
   auditoría, por lo que una tabla de auditoría vacía no prueba que no se ejecutó.
   Correlacionar señal/código con cada petición y conservar ACL sin escrituras.
6. Comparar conteos y conjuntos antes/después de cada intento desde el dueño del
   laboratorio. Confirmar cero efectos, proyección pública intacta, filtros y
   acceso anónimo a bases denegado. Un error 500 sigue siendo fallo, no aprobación.
7. Si la traducción HTTP depende de componentes de Supabase no reproducidos,
   documentar esa diferencia. Solo resultados favorables verificables permiten
   revisar una nueva migración incremental; nunca editar la aplicada.

## Estado conservado

F03 sigue failed; corrida blocked y T034 pendiente, 50/69. No se modifican la
migración aplicada, checkpoint, manifiesto, origen o lock. SHA-256 de la migración:
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
No se ejecutaron SQL, peticiones HTTP locales/remotas, Supabase, F03, reanudación,
limpieza ni preparación de fixtures. Solo se añade documentación local de la
limitación. Sin diff de migración candidata.
