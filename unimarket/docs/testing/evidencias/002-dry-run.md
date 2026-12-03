# T005 — dry-run manual completado; salida filtrada

**Estado vigente 2026-11-26: T005 completada por resultado manual comunicado
por el solicitante: salida=0, argumento_destino_coincide=true, sin aplicar SQL.**
La salida fue filtrada; no se conserva el contenido completo de stdout/stderr.
Codex no repitió la conexión ni ejecutó SQL para registrar este resultado.
Los apartados siguientes documentan la secuencia histórica de bloqueos y revisiones.
Los registros de variables ausentes corresponden a comprobaciones anteriores,
no se volvieron a comprobar en esta revisión. La CLI local
3.4.0 está instalada y verificada. La instrucción más reciente autoriza
exclusivamente `db push --dry-run` con project ref explícito del desarrollo
dedicado; sustituye la prohibición amplia anterior. Los registros previos son
antecedentes, no bloqueos vigentes de autorización o instalación.

Fecha: 2026-11-25. Funcionalidad: `002-first-delivery`.
**Estado inicial histórico:** bloqueada. Sustituido por el resultado manual anterior.

## Alcance y dependencia

[T005](../../../specs/002-first-delivery/tasks.md) exige T004 y acceso operativo
del operador: CLI Supabase v3 compatible, destino dedicado de desarrollo y
variables operativas inyectadas privadamente al proceso. Su aceptación requiere
preview remoto completado y parada para revisión; nunca aplicación de SQL.
T004 está completada como informe, con observaciones abiertas, no como aprobación.

## Evidencia obtenida

- Prerrequisitos Spec Kit: feature activo `002-first-delivery`.
- Checklist requirements.md: 16/16 PASS, sin modificar marcadores.
- Revisión de los 65 estados/dependencias y del helper `scripts/preview-mvp.mjs`.
- `Get-Command supabase -CommandType Application -ErrorAction SilentlyContinue`,
  convertido únicamente a booleano: **CLI no encontrada en el PATH de esta sesión**.
  No demuestra que no exista un binario fuera del PATH; no se ejecutó la CLI.
- No se verificaron valores ni presencia de variables operativas; tampoco destino,
  permisos o identidad del operador. No se declaran ausentes por inferencia.
- Revisión SQL-R01–R04: siguen abiertos en
  [002-revision-sql.md](002-revision-sql.md). La precisión decimal y semántica de
  texto requieren resolución/revisión separada; propietario/ACL/esquemas y
  configuración del destino siguen sin comprobarse remotamente.
- SHA-256 del candidato conservado:
  `62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708`.
- `.specify/extensions.yml` ausente antes/después; no hay hooks.

## Bloqueo y condición para retomar

La CLI no está disponible por nombre en esta sesión. No se instala ni se intenta
un preview como alternativa. Un operador debe habilitar una CLI v3 compatible,
verificar versión/ayuda, confirmar el proyecto dedicado e inyectar privadamente
`SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` y
`UNIMARKET_TARGET=development`. No colocar estos valores en frontend o evidencia.

Después podrá retomarse T005 en contexto autorizado, únicamente con el helper de
preview aislado y parada posterior. Un preview exitoso no resuelve las observaciones
del SQL ni acredita ejecución/RLS; T006 sigue siendo revisión humana separada.
No se propone ni emite comando de aplicación.

Solo se crean esta evidencia y el registro de bloqueo en tasks.md. **Ninguna
tarea cambia a completada.** T006/T034 y T062 conservan sus bloqueos; T053
necesita además T018. No se avanza a otra tarea ni se altera el grafo para evitar
las puertas. No se leen archivos privados de entorno, instalan paquetes,
conectan servicios, ejecutan SQL, pruebas comerciales o navegador.

## Reanudación exclusiva T005 — 2026-11-26

Aceptación: obtener únicamente vista previa contra el proyecto dedicado de
desarrollo, sin aplicar SQL, y detenerse antes de T006. No se repite T062.
Checklist requirements.md: 16/16 PASS; feature activo 002; hooks ausentes.

### Comprobaciones y resultados reales

- Get-Command supabase (solo booleano): no disponible en PATH.
- Test-Path node_modules/supabase/bin/supabase.exe y
  node_modules/supabase/package.json: ambos false. No se afirma que no exista
  otra instalación fuera de estas ubicaciones; no se ejecutó ni descargó CLI.
- Comprobación Node de nombres en process.env, sin cargar archivos: faltan
  SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD y UNIMARKET_TARGET.
  developmentTargetConfirmed=false. No se muestran valores, tokens o contraseñas.
- Inspección de scripts/preview-mvp.mjs: invoca db push con --dry-run. Por la
  prohibición expresa actual, no se ejecuta npm run preview:mvp ni ese comando.
- Referencia oficial consultada:
  [proyectos locales/hospedados](https://supabase.com/docs/guides/local-development/local-and-hosted-projects)
  documenta la vista previa mediante db push --dry-run; la restricción actual
  impide ese mecanismo. No se ha verificado otra operación equivalente autorizada
  con una CLI local. migration list/diff/pull no se presentan como sustitutos
  equivalentes de una vista previa del candidato contra el destino.

### Pasos manuales necesarios

1. Un operador habilita una CLI compatible e inyecta privadamente al proceso
   los cuatro nombres anteriores, confirmando proyecto exclusivo de desarrollo.
   No pegar secretos en el chat, Git, argumentos o evidencia; no solicitar leer .env.
2. Identificar/revisar un mecanismo de vista previa que respete la prohibición
   de db push. El helper actual no es compatible con esa restricción: instalar
   CLI o aportar credenciales no elimina este bloqueo del procedimiento.
3. Solo después podrá retomarse la vista previa autorizada; T006 seguirá siendo
   revisión humana posterior. No se propone aplicar SQL para obtener evidencia.

No se intentó autenticación o conexión, por lo que no se atribuye un fallo de
acceso remoto ni se afirma verificar el proyecto. No se ejecutan SQL, despliegues,
CLI, preview, tests comerciales o spike Workers. Solo cambian esta evidencia
y el registro T005 en tasks.md; ningún checkbox cambia. T005 sigue pendiente.

## Reanudación con dry-run autorizado y CLI local — 2026-11-26

### Alcance y valor permitido

Solo T005. Se autoriza exclusivamente vista previa con --dry-run y
--remote=<project-ref explícito de desarrollo>. UNIMARKET_TARGET debe ser
exactamente **development** (no dev, staging ni production), según el helper.
No se aplica SQL, autoriza una migración, avanza a T006 ni repite T062.

### Comandos y evidencia obtenida

1. Prerrequisitos/checklist: feature activo 002; requirements.md 16/16 PASS.
   Hooks before/after ausentes.
2. Get-Command/Test-Path: inicialmente no CLI en PATH ni paquete local.
3. npm view supabase version engines scripts --json --fetch-retries=0 --fetch-timeout=10000:
   intento sandbox ENOTCACHED; consulta al registro aprobada devuelve CLI 3.4.0.
4. npm install --save-dev --save-exact supabase@3.4.0 --ignore-scripts --no-audit --no-fund --engine-strict:
   ejecución aprobada, ocho paquetes añadidos. package.json/lockfile actualizados
   con dependencia de desarrollo exacta; no instalación global ni scripts.
5. Resolución directa del binario local @supabase/cli-windows-x64/bin/supabase.exe
   desde el helper, evitando depender de .cmd o PATH en Windows.
6. Versión/ayuda ejecutadas desde carpeta temporal vacía con HOME/APPDATA/TEMP
   aislados, SUPABASE_ENV=test y sin credenciales heredadas. Primer intento
   sandbox EPERM; reintento aprobado. Se corrigió el nombre de plataforma
   win32→windows tras ENOENT. Resultado final --version: 3.4.0. La ayuda
   db push --help fue una consulta de ayuda sin operación; se verificó además
   db push --dry-run --help, salida 0, con --dry-run y --remote disponibles.
   No se imprimió salida sin filtrar de la CLI ni se consultó un proyecto.
7. node --test tests/mvp-dry-run.test.mjs: **4/4 PASS**, tras reintento aprobado
   por bloqueo spawn EPERM del sandbox. Solo dobles: falta CLI/configuración,
   comando remoto siempre con --dry-run/ref explícita y sin seeds/yes, salida
   sanitizada, production/ref inválida impiden llamada remota. No ejecutan SQL.
8. npm run typecheck: PASS web/API. git diff --check: sin errores.
9. Comprobación al inicio y al final de nombres en process.env: faltan
   SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD y
   UNIMARKET_TARGET. developmentTargetConfirmed=false. Solo nombres/booleanos;
   no se lee .env ni el literal protegido. No se recuperan secretos de otros archivos.

### Helper y bloqueo real

Se ajustó scripts/preview-mvp.mjs para usar el binario local de la plataforma
y reportar UNIMARKET_TARGET entre los nombres faltantes. Las pruebas usan la
misma resolución y añaden rechazo de destino/ref inválidos. El único camino
de operación remota mantiene --dry-run, --remote explícito y workspace aislado.
No se añadió ningún camino de aplicación ni credenciales en argumentos.

**No se ejecutó npm run preview:mvp ni dry-run remoto:** faltan las variables
y no puede confirmarse que el project ref sea el proyecto dedicado de desarrollo.
No se afirma error de autenticación remota: no hubo intento. Un formato válido
de ref y el marcador development no demuestran por sí solos pertenencia al
proyecto correcto; antes de consultar debe contrastarse privadamente el ref
con el proyecto dedicado confirmado por el operador. No se elige otro destino.

### Paso manual para retomar

El operador debe inyectar privadamente SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN,
SUPABASE_DB_PASSWORD y UNIMARKET_TARGET=development en **el proceso que ejecutará
la tarea**, y confirmar que ese ref corresponde al proyecto exclusivo de desarrollo.
No pegar valores en chat/terminal compartida ni guardarlos en Git; no basta que
estén en un .env que esta tarea no puede leer. La CLI ya está lista localmente.
Tras esa preparación se podrá intentar solo el dry-run autorizado y detenerse
para T006. La elección de proyecto, permisos y resultado continúan sin verificar.

Cambios de esta intervención: package.json/lockfile, helper, su prueba, esta
evidencia y registro T005. T005 permanece sin marcar; no se modifica SQL,
backlog, aplicación, despliegues ni estado de T006/T062.

## Diagnóstico sanitizado de T005 — revisión local del 2026-11-26

El usuario comunica Dry-run remoto no completado. En el helper revisado ese
mensaje se devolvía si el proceso de dry-run tenía error de lanzamiento o salida
distinta de cero, después de versión, variables y formato de destino. No permite
reconstruir la causa del intento reportado: no se recuperaron logs ni se repitió
conexión. Tampoco prueba autenticación correcta o pertenencia del ref al proyecto.

### Cambio y etapas observables

| Etapa | Diagnóstico seguro | Qué revisar antes del siguiente intento autorizado |
|---|---|---|
| preparation / preparation_or_cleanup | local_workspace_error o categoría de proceso | Acceso al temporal y copia/limpieza de archivos conocidos; nunca mostrar excepciones crudas |
| cli | executable_not_found, process_permission_denied, unsupported_version o salida | Binario local instalado, permisos de ejecución y versión 3 compatible |
| configuration | missing_variables y solo nombres | Variables operativas en el proceso que lanza el helper, sin leer .env |
| target | invalid_development_target o target_unresolved | UNIMARKET_TARGET=development y ref explícito confirmado del proyecto dedicado |
| authentication | authentication_rejected solo con error estructurado reconocido | Token con acceso al proyecto y contraseña correctos; no compartirlos en logs/chat |
| access | access_denied solo con respuesta estructurada 403 | Permisos del operador para el proyecto de desarrollo |
| execution | timeout, process_terminated, output_limit, process_error o nonzero_or_missing_exit; exitCode entero si existe | Red/DNS/TLS, timeout de CLI, configuración y formato compatible; una salida sin clasificación no demuestra error de autenticación |

Se solicita --output-format json manteniendo --dry-run y --remote explícito.
Solo se interpretan campos estructurados de una lista cerrada (estado 401/403,
SQLSTATE de autenticación y códigos de proyecto reconocidos); el texto libre,
JSON no reconocido y códigos arbitrarios nunca se copian al diagnóstico.
La salida de procesos, señales, mensajes de excepción y rutas no se imprimen.
Si la CLI no produce ese esquema, se informa execution y su salida, sin adivinar.

El resultado del helper incluye stage, category y exitCode sanitizados (null
cuando no hay código numérico), conservando code para consumidores existentes.
La terminal solo imprime el mensaje estático de etapa/categoría/salida, o nombres
faltantes. Errores de preparación/limpieza también se convierten a resultado
seguro. Éxito indica preview_completed/salida 0, sin afirmar RLS validada.

### Verificaciones realmente ejecutadas

- node --test tests/mvp-dry-run.test.mjs: intento sandbox bloqueado por spawn
  EPERM; reintento aprobado con CLI totalmente simulada. **14/14 PASS**,
  repetidas tras el ajuste final con el mismo resultado.
- Casos: CLI ausente/permiso/versión; variables; destino incorrecto; comando
  exclusivo --dry-run/ref; timeout; salida 7; auth estructurada/contraseña;
  403; proyecto no encontrado; terminación; errores/JSON desconocidos y excepción.
- Marcadores sintéticos en token, contraseña, ref, stdout/stderr y error se
  comprueban ausentes del resultado serializado. No se usan credenciales reales.
- npm run typecheck: PASS web/API. git diff --check sin errores de espacios.

Cambios solo en scripts/preview-mvp.mjs, tests/mvp-dry-run.test.mjs, esta evidencia
y registro tasks.md. No se ejecutó preview:mvp, CLI real, conexión, SQL o despliegue.
No se abren .env ni el archivo literal protegido. T005 continúa pendiente; no
se presenta la prueba simulada como dry-run remoto correcto ni se avanza a T006.

## Clasificación en memoria y auditoría de argumentos — 2026-11-26

El usuario reporta etapa=execution, salida=1. Esa pareja solo acredita que el
proceso falló; no identifica causa. No se ha recuperado ni reproducido el intento
remoto anterior. Esta revisión inspecciona código y ejecuta únicamente dobles.

Argumentos exactos construidos, con placeholders que no son valores reales:

    db push --dry-run --remote=<SUPABASE_PROJECT_ID del proceso> --workdir <temporal aislado> --output-format json

El ejecutable se resuelve localmente. Antes se exige UNIMARKET_TARGET=development
y project ref de veinte letras minúsculas. No hay destino implícito/--linked,
--debug, --yes, seeds ni camino de aplicación sin --dry-run. El formato y el
marcador development no prueban por sí solos pertenencia al proyecto dedicado:
esa confirmación privada del operador sigue siendo necesaria antes de consultar.
No se inspeccionaron valores actuales del entorno para esta revisión.

### Diagnóstico y corrección orientativa antes de reintentar

| Categoría segura | Indicio reconocido en memoria | Revisar sin exponer valores |
|---|---|---|
| authentication_rejected | Token inválido, ausente o expirado; 401 estructurado | Token operativo vigente y acceso al proyecto, no clave publicable como token CLI |
| database_password_rejected | password authentication failed o SQLSTATE 28P01 | Contraseña de PostgreSQL del proyecto dedicado, distinta de contraseña Auth |
| access_denied | 403, SQLSTATE 42501, permiso insuficiente | Rol/permisos del operador; no conceder privilegios automáticamente |
| target_unresolved | Ref/proyecto inexistente o no enlazado, base inexistente | Ref explícito y correspondencia privada con el desarrollo dedicado |
| connectivity_failure | DNS, conexión rechazada, timeout de red, TLS | Red/DNS/TLS y disponibilidad del destino; no desactivar validación TLS |
| migration_history_conflict | Versiones remotas no presentes localmente, historial discordante, orden/versión duplicada | Revisar historial y candidato con operador; no ejecutar repair/reset ni aplicar SQL para arreglarlo |
| arguments_rejected | Flag/argumento no reconocido | Compatibilidad de CLI con --remote y --output-format, preservando siempre --dry-run |
| ambiguous_remote_failure / nonzero_or_missing_exit | Indicios de varias categorías o mensaje desconocido | No adjudicar causa; conservar solo categoría/salida para posterior revisión |

La clasificación es orientativa sobre formatos reconocidos, no una prueba de
la causa del incidente reportado. No se escoge arbitrariamente entre indicios
contradictorios. Códigos arbitrarios o texto desconocido no aparecen en salida.

Se analizan stdout/stderr en memoria, se quitan secuencias ANSI y se devuelve
solo enum de etapa/categoría y código de salida. No se guardan ni imprimen los
streams completos, tokens, contraseñas, ref, rutas o mensajes capturados. No se
usa --debug. La contraseña PostgreSQL ahora tiene categoría propia, distinta
del rechazo de token; se mantienen diagnósticos locales de proceso/variables.

Pruebas: node --test tests/mvp-dry-run.test.mjs, **27/27 PASS** (sandbox recibió
spawn EPERM; reintento aprobado con CLI simulada). Nuevas salidas incluyen ANSI,
texto libre, errores comunes, conflictos, combinaciones ambiguas y desconocidos.
Cada una inyecta marcadores sintéticos en streams/credenciales; se comprueba
que el resultado no contiene esos valores ni propiedades stdout/stderr. Espías
confirman cero llamadas a console.log/info/error/warn desde el helper. La prueba
de argumentos verifica --dry-run/ref/workdir/formato JSON y ausencia de --debug.

npm run typecheck: PASS web/API. git diff --check sin errores de espacios.
No se ejecutó CLI real ni conexión remota, SQL o despliegue. No se leen .env
ni el literal protegido. Cambios: helper, pruebas, esta evidencia y tasks.md.
**T005 permanece pendiente; no hay nueva causa confirmada del fallo remoto
y no se avanza a T006.** El siguiente reintento requerirá autorización separada
de ejecución y el destino operativo confirmado; no solicitar stdout/stderr crudos.

## JSON de CLI y comparación privada del destino — 2026-11-26

Alcance exclusivo: diagnóstico local T005, sin repetir la conexión. Usuario
reporta de nuevo execution/nonzero_or_missing_exit/salida=1; no se conserva
respuesta del intento anterior y no puede reconstruirse su causa con esos datos.
Checklist 16/16 PASS, prerrequisitos 002, sin hooks antes/después.

### Contrato de diagnóstico actual

- stdout/stderr se capturan por spawnSync en memoria, no stdio inherit.
- Se intenta JSON completo por stream. Si hay JSON, se toma únicamente la
  categoría de error permitida desde error.category y la igualdad de
  target.project_ref con SUPABASE_PROJECT_ID. No se usan mensajes, detalles,
  status HTTP, códigos arbitrarios o texto acompañante para adivinar la causa.
- Las categorías pasan por Map/lista cerrada de autenticación, contraseña,
  permisos, destino, conectividad, conflicto de historial y argumentos. Una
  categoría desconocida sigue genérica, incluso si message contiene patrones
  reconocibles. No se devuelve la categoría cruda por riesgo de contener valores.
- Sin JSON, se aplican solo los patrones permitidos anteriores. Sin coincidencia
  conserva nonzero_or_missing_exit; varios indicios mantienen ambigüedad.
- targetMatches solo es true/false/null y el mensaje muestra
  destino_coincide=true/false/unknown. Nunca se devuelve target o project_ref.
  Si streams JSON discrepan, prevalece false; ausencia/tipo inválido queda null.
- Destino distinto produce target_mismatch. Salida 0 sin destino confirmado
  produce target_unconfirmed y no cuenta como éxito. JSON con error declarado
  tampoco se acepta como éxito aunque la CLI devuelva 0.
- Ninguna respuesta completa, ref, token, contraseña, logs o detalles se
  imprimen o guardan. No se añade --yes/--debug ni un camino sin --dry-run.

Se conserva la construcción exacta (placeholders, no valores):

    db push --dry-run --remote=<SUPABASE_PROJECT_ID> --workdir <temporal aislado> --output-format json

### Pruebas y evidencia real

node --test tests/mvp-dry-run.test.mjs: **40/40 PASS**, con CLI simulada. El
sandbox bloqueó spawn con EPERM; reintento aprobado fuera, sin CLI real.
Se verifican destinos igual/distinto/ausente/no textual, categoría no permitida
o de prototipo, JSON autoritativo ante stderr libre, message/code/status
ignorados, errores con salida 0 y éxito solo con ref coincidente. Casos previos
de texto permitido, args y datos sintéticos continúan pasando. Espías de consola
y marcadores en credenciales/streams comprueban que no hay filtraciones ni
propiedades stdout/stderr/target/project_ref en el resultado.

npm run typecheck: PASS web/API. git diff --check: sin errores. No se ejecutó
CLI real, preview, operación remota, SQL, despliegue o lectura de .env. Solo
cambian helper, pruebas, esta evidencia y registro de tasks.md; T005 sigue
pendiente y no se avanza a T006.

### Qué corregir antes de otro intento

No hay causa nueva confirmada del incidente previo. Primero verificar privadamente
ref dedicado y UNIMARKET_TARGET=development; si el diagnóstico posterior indica
false, corregir destino y no aceptar el preview. Si unknown, revisar que CLI y
formato JSON entreguen target.project_ref sin compartir la respuesta completa.
Según categoría segura, revisar token/contraseña/permisos, red o historial. No
reparar historial ni aplicar SQL automáticamente. Si permanece genérico, no
atribuirlo a credenciales sin evidencia. Ningún nuevo intento se hace aquí.

## Consentimiento hosted y modo interactivo — revisión local 2026-11-26

El último intento comunicado tiene destino_coincide=true, execution/salida=1.
Esto confirma únicamente la igualdad reportada con el ref solicitado; no demuestra
credenciales válidas ni consentimiento. La respuesta original no está disponible
y no se reejecuta la conexión para reconstruirla. **No se confirma todavía que
el incidente haya sido HostedMutationConsentRequiredError.**

Se amplía el diagnóstico con tres nombres exactos documentados, reconocidos
solo por igualdad en error.name, error.code o error._tag (o error string exacto),
sin devolver valores arbitrarios: HostedMutationConsentRequiredError →
hosted_consent_required; HostedMutationDeclinedError → hosted_consent_declined;
CliConfigValueError → cli_configuration_invalid. En salida no JSON se reconocen
los mismos nombres exactos como patrones permitidos. JSON conserva la comparación
privada del ref y no interpreta mensajes como causa. Los nombres desconocidos
siguen genéricos. Ninguna respuesta completa se imprime/guarda.

[CLI v3 oficial](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3)
explica que JSON, falta de terminal y ejecución por agente impiden preguntar.
Un agente no recibe prompt incluso con terminal. **No se implementa un reintento
automático a texto/TTY:** la causa no está confirmada y ese cambio no garantiza
interactividad. No se quita --dry-run, añade --yes, inyecta SUPABASE_YES ni
canaliza una respuesta afirmativa. Se conserva exactamente una operación dry-run
como máximo por llamada al helper; ante consentimiento requerido se devuelve
el diagnóstico y se detiene.

Si se confirma esa categoría en un intento posteriormente autorizado, el paso
manual es revisar un dry-run en terminal humana real, salida texto predeterminada
(sin --output-format json), preservando --dry-run, ref explícito dedicado y
aislamento de archivos de entorno. No lanzar la CLI desde el checkout donde
podría descubrir .env. No capturar/pegar logs completos ni credenciales en
evidencia. Si la CLI solicita aplicar cambios o confirmar una mutación, **cancelar
con Ctrl+C, sin responder sí**, y mantener T005 pendiente. No se ofrece ese
comando como ejecutado ni como éxito; no se aplica SQL para obtener preview.

Pruebas: node --test tests/mvp-dry-run.test.mjs **47/47 PASS** con CLI simulada
(reintento aprobado tras EPERM de sandbox). Casos nuevos verifican errorname,
code y _tag permitidos, rechazo de nombres arbitrarios, consentimiento rechazado,
configuración inválida y texto. Comprueban --dry-run/ref, ausencia de --yes y
--debug, SUPABASE_YES heredado excluido, input sin respuestas y solo dos llamadas
(version + operación simulada), sin reintento automático. Marcadores sintéticos
no aparecen en resultado. npm run typecheck: PASS web/API; diff check correcto.

Solo helper/pruebas/evidencia/tasks cambian; ninguna CLI real/remoto/SQL/despliegue
se ejecutó. No se leen .env ni el literal protegido. T005 continúa pendiente;
no se avanza a T006. La corrección concreta dependerá de la categoría segura
que se observe: consentimiento humano, configuración CLI u otra causa conocida.

## Entrada manual independiente preparada — 2026-11-26

Por instrucción del solicitante se prepara un comando para una operadora humana
fuera de Codex. **No se ejecutó dry-run remoto; T005 sigue pendiente del resultado
manual.** Guía: [t005-manual.md](../t005-manual.md).

Comando (sin credenciales ni ref en la línea):

    powershell.exe -NoProfile -File E:\UniMarket\scripts\preview-mvp-manual.ps1

Requiere variables operativas previamente inyectadas privadamente al proceso y
confirmación humana del proyecto dedicado. Valida development exacto, cuatro
variables y formato de ref. Rechaza terminal no interactiva y marcadores de
Codex/CI. No elimina marcadores del agente para ejecutar aquí. PowerShell no
carga perfiles ni archivos de entorno. Alternativa equivalente: npm run
preview:mvp:manual en esa consola; ejecutar solo una variante.

Se reutiliza runPreviewMvp del helper mediante transporte asíncrono manualText:
mismo temporal/copias/entorno mínimo/limpieza, versión CLI y validaciones. La
operación tiene exclusivamente db push --dry-run --remote=<ref explícito>
y --workdir <temporal>; sin JSON, --yes, --debug, seeds o respuestas canalizadas.
El transportador vuelve a validar la lista exacta de argumentos antes de iniciar.
El modo JSON anterior conserva sus validaciones y pruebas.

La CLI ve ConPTY, pero su salida se captura solo en memoria (máximo 1 MiB de
caracteres capturados, timeout 60 s), sin mostrarse o persistirse íntegra. El
operador recibe solo resumen seguro. Toda entrada de teclado distinta de Ctrl+C
se descarta y **no existe terminal.write**: no se transmiten sí/y/Enter ni
contraseñas. Prompt reconocido de aplicar/confirmar/continuar o pedir contraseña
cierra el proceso sin respuesta y devuelve application_prompt_cancelled. Prompt
no reconocido tampoco obtiene respuesta automática; puede cancelarse o vencer
el timeout. Nunca hay reintento automático de mutación o cambio de flags.

Una salida 0 del modo texto devuelve manual_preview y operatorReviewRequired:
no certifica por JSON el destino ni marca T005; el ref se confirma privadamente
por la operadora y se espera recibir/revisar su resultado. Un error/cancelación
no se presenta como preview correcto. T006 no se inicia automáticamente.

### Cambios y verificaciones reales

- Nueva dependencia de desarrollo exacta node-pty 1.1.0 y lockfile, instalada
  localmente con npm install --save-dev --save-exact node-pty@1.1.0
  --ignore-scripts --no-audit --no-fund --engine-strict. Un paquete añadido.
  Metadata npm: intento sandbox ENOTCACHED, consulta/instalación aprobadas.
- scripts/preview-mvp-manual.mjs: guardas humanas, transporte ConPTY, captura
  filtrada/cancelación y resumen. scripts/preview-mvp-manual.ps1: wrapper sin
  argumentos. Script PowerShell parseado localmente: cero errores.
- scripts/preview-mvp.mjs: transporte await y modo de texto que comparte el
  aislamiento; camino JSON conservado. package.json añade preview:mvp:manual
  y test:mvp-preview. Ningún cambio de aplicación o SQL.
- node --test tests/mvp-manual-dry-run.test.mjs tests/mvp-dry-run.test.mjs:
  **57/57 PASS** (47 anteriores + diez casos manuales). Primer intento spawn
  EPERM dentro del sandbox; reintento aprobado, solo CLI/terminal simuladas.
- Simulaciones verifican args exactos, ausencia de archivos privados en temporal,
  entorno sin SUPABASE_YES/NODE_OPTIONS, guardas de terminal/agente/variables/
  destino, prompts divididos/ANSI/español, Ctrl+C, rechazo de flags extra,
  cero escrituras a stdin de la CLI y cero valores privados en consola/resultado.
- npm run typecheck: PASS web/API; git diff --check correcto.
- Importación nativa de node-pty: correcta. Probe ConPTY con Node que solo escribe
  un marcador sintético desde temporal aislado: correcto, sin CLI ni red. Primer
  comando de probe tuvo error de comillas; corregido. El primer probe correcto
  dejó handles nativos vivos y se cerró explícitamente; la entrada final imprime
  resumen con flush y termina el proceso. Probe final: localPtyProbe=true, salida 0.
  No se afirma haber probado interacción real con Supabase.

No se lee .env ni el literal protegido, conecta Supabase, ejecuta/aplica SQL,
despliega o cambia checkbox. Solo tooling/helper/manual/pruebas/guía/evidencia/
registro T005. Esperar resultado humano sanitizado (categoría/salida/cancelación),
nunca logs completos, ref o credenciales. T005 permanece pendiente.

## Argumento de destino confirmado antes de la CLI — 2026-11-26

El usuario comunica ejecución manual con salida 1 y destino_coincide=unknown.
No se repite la conexión. Inspección: preview-mvp-manual.ps1 solo invoca Node y
no construye el ref. El helper ya construía --remote desde SUPABASE_PROJECT_ID,
pero el mensaje de error mostraba la igualdad extraída del JSON de la respuesta;
el texto de la CLI normalmente no proporciona ese metadato. unknown no demostraba
un argumento remoto erróneo. La causa de la salida 1 sigue sin confirmarse.

Se añade dryRunTargetMatches: valida ref y compara el único --remote=<ref>
contra el valor del proceso, rechazando bare --remote, ref distinto o duplicado.
Se calcula antes de invocar la operación, después de validar development y
variables. El transportador manual repite la comparación con el ref esperado
antes de abrir ConPTY. No se imprime ni guarda ninguno de los dos valores.

El resultado agrega argumentTargetMatches booleano y un mensaje seguro
argumento_destino_coincide=true/false. En modo texto ya no presenta unknown
de la respuesta como si fuera desconocido el argumento. El campo targetMatches
del modo JSON sigue representando la comparación de la respuesta: ambas pruebas
son distintas. La igualdad del argumento no demuestra pertenencia al proyecto
dedicado ni autenticación correcta; eso requiere confirmación del operador.

Se amplían patrones permitidos en memoria para config no parseable/cargable,
permisos de proyecto y errores de certificado/conexión. Se conservan categorías
de consentimiento, contraseña e historial y genérico ante causa desconocida.
No hay mensajes/streams crudos en resultado, consola o disco. Se mantienen
--dry-run/ref/workdir explícitos, sin --yes/--debug ni respuestas automáticas.

Verificaciones: node --test tests/mvp-dry-run.test.mjs
tests/mvp-manual-dry-run.test.mjs, **65/65 PASS**. Intento inicial sandbox EPERM;
reintento aprobado solo con CLI/ConPTY simuladas. Ocho casos nuevos cubren
comparación previa y salida 1 con configuración/consentimiento/permisos/TLS/
contraseña/historial/desconocido; rechazan destinos alterados/implícitos/duplicados
antes de spawn y comprueban cero ref/token/contraseña/detalle en salida segura.
npm run typecheck: PASS web/API; git diff --check correcto. Wrapper PowerShell
solo recibe comentario aclaratorio; no cambia su invocación ni lee variables.

Cambios: helper, transportador manual, pruebas manuales, comentario PS1, guía,
evidencia y tasks.md. No se invoca CLI real, conecta Supabase, lee .env o ejecuta
SQL. T005 permanece pendiente; no se avanza a T006.

Siguiente paso: cuando se autorice el siguiente intento, operadora vuelve a usar
el mismo comando independiente y comunica solo etapa/categoría/salida y
argumento_destino_coincide. Si la categoría sigue genérica, no inferir contraseña
o permiso sin evidencia; no solicitar ni pegar logs completos. No se reintenta aquí.

## Diagnóstico aportado por operadora y preflight local — 2026-11-26

La operadora informa que projects list identificó UniMarket Desarrollo y una
consulta read-only select 1 devolvió 1. Son resultados comunicados por el usuario,
no consultas repetidas o verificadas en esta intervención. La etiqueta Supabase
del proyecto base es **production**, aunque su uso autorizado es exclusivo de
desarrollo. UNIMARKET_TARGET=development es un marcador local de intención/guarda;
no cambia ni representa aquella etiqueta del proveedor. production en este
proyecto base dedicado no se confunde con usar una instancia de negocio productiva.

Inspección local del helper y del temporal preparado: se comprobó existencia
y coincidencia byte por byte de config.toml y la migración candidata con sus
fuentes. Se invocó únicamente la preparación con ejecutor de prueba local:
la llamada --version se simuló, ninguna CLI ni operación remota se ejecutó.
El temporal se limpió por el mismo finally del helper; no se copiaron archivos
privados. SQL candidato mantiene SHA256
62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.

Inspección de argumentos: db push --dry-run --remote=<SUPABASE_PROJECT_ID>
--workdir <temporal> --output-format json, con guarda de igualdad local previa.
Sin --yes/--debug. El marcador config project_id=unimarket-local no reemplaza
la selección explícita --remote. No se imprimió ref ni credenciales.

**Bloqueo real en esta sesión:** faltan SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN,
SUPABASE_DB_PASSWORD y UNIMARKET_TARGET en el proceso de Codex. Se comprobó solo
presencia/nombres, sin abrir .env. Preflight devolvió configuration/missing_variables,
exitCode=null, argumento de destino no verificable; cero llamadas remotas.
Las variables de otra PowerShell no se heredan retroactivamente en este proceso.
Por ello no se consume un intento remoto ni se sustituye con otro proyecto.

Para retomar, la operadora debe proporcionar privadamente las variables al proceso
que ejecutará el único intento y confirmar su ref dedicado. No se pide compartir
secretos ni logs completos. T005 sigue pendiente; no SQL Editor, SQL, despliegue
ni avance a T006. No se repitieron projects list o db query.

## Causa local reproducible: configuración retirada en CLI v3 — 2026-11-26

Revisión exclusiva T005. La operadora comunica execution/salida=1 con argumento
de destino coincidente y éxito de projects list/select 1 read-only. No se
repiten esas consultas, solicita credenciales o ejecuta otro dry-run remoto.
Checklist 16/16 PASS; feature 002 y hooks before/after ausentes.

### Hallazgo confirmado y corrección mínima

El helper copiaba byte a byte supabase/config.toml con una sección [inbucket].
La CLI instalada 3.4.0 rechaza esa clave retirada. La [guía oficial v3](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3)
indica reemplazarla por [local_smtp]. Se cambió únicamente ese encabezado en
el config de origen; enabled=false y el resto de configuración se conservan.
No se activa correo, modifica servidor, cambia de proyecto o toca SQL.

Se validó el **temporal real preparado por el helper** con la CLI local:

    config validate --workdir <temporal aislado> --output-format json

[Referencia de validación](https://supabase.com/docs/reference/cli/supabase-config):
config validate no contacta la API ni modifica el proyecto. Se omitió
--resolve-env; HOME/APPDATA/TEMP estaban aislados y se retiraron credenciales
sintéticas del entorno entregado a la CLI. Solo se retuvieron campos sanitizados
de estado/conteos, nunca stdout/stderr completos ni detalles de configuración.

Antes: validationExit=1, valid=false, errorCount=1, removedKeyErrors=1.
Después: validationExit=0, valid=true, errorCount=0. Primera ejecución sandbox
recibió EPERM; reintentos aprobados fueron solo validación local, sin API/SQL.
Esto prueba una incompatibilidad local suficiente para impedir cargar el config.
Sin la respuesta del intento antiguo, no se afirma que fuera su única causa.

### Copias, ruta y argumentos comprobados

Se llamó previewMvp con env sintético y execute interceptado: --version simulado;
la operación remota construida se sustituyó por la validación **local** descrita.
Se inspeccionó options.cwd del helper, no una carpeta reconstruida a mano.

- supabase/config.toml presente y exactamente igual al archivo de origen.
- supabase/migrations/20261125000100_product_purchase_requests.sql presente,
  idéntica byte a byte; la carpeta temporal contiene exactamente una migración.
- --workdir coincide con ese temporal; argumentos construidos mantienen
  db push --dry-run y --remote explícito igual al ref sintético esperado.
  El modo JSON añade formato JSON; el manual omite ese flag. Ninguno agrega --yes.
- El SQL original no cambia: SHA256
  62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.
- No se copia README como migración ni un historial/link/proyecto alternativo.
  El finally del helper elimina las copias conocidas sin borrado recursivo.

### Pruebas y límites del historial

Se reforzó tests/mvp-dry-run.test.mjs con comprobación de copias exactas,
inventario único, local_smtp compatible, inbucket ausente y seeds/correo apagados.
node --test tests/mvp-dry-run.test.mjs tests/mvp-manual-dry-run.test.mjs:
**66/66 PASS**, solo CLI/ConPTY simulados; reintento aprobado tras spawn EPERM.
npm run typecheck: PASS web/API. git diff --check correcto.

Solo hay una migración SQL local con timestamp de 14 dígitos; no se detecta
duplicado o archivo adicional en la copia. **El historial aplicado remoto no se
inspeccionó**: faltaría comparar sus versiones con la candidata si un futuro
resultado indica conflicto. projects list y select 1 no prueban esa correspondencia.
No ejecutar repair/reset, reescribir historial, editar SQL ni aplicar para probar.

Cambios: supabase/config.toml, prueba, nota de guía, esta evidencia y tasks.md.
No se cambian helper/transporte para forzar aceptación ni se añaden --yes/--debug.
No se leen .env o el literal protegido, conecta al remoto, usa SQL Editor o
ejecuta SQL. T005 permanece pendiente de un dry-run posterior autorizado; T006
no se inicia. Con la causa local corregida, el mismo comando manual queda listo
para ese futuro intento. Si reaparece un conflicto, detenerse con categoría
sanitizada: sin consultar más, su causa remota no puede probarse localmente.

## Cierre T005 por resultado manual recibido — 2026-11-26

Fuente de evidencia: comunicación explícita del solicitante sobre la ejecución
manual autorizada de la operadora, posterior a la corrección de configuración.
No se presenta como ejecución de Codex, ni se inventa hora, run ID, ref o captura.

| Dato recibido | Resultado |
|---|---|
| Comando/manual | Dry-run autorizado con --dry-run y ref explícito; wrapper aislado preparado |
| Código de salida | 0 |
| Comparación local del argumento | argumento_destino_coincide=true |
| Aplicación de SQL | Ninguna, según confirmación explícita del solicitante |
| Salida | Filtrada; no se guarda/solicita stdout/stderr completo ni credenciales |
| Estado | T005 completada por instrucción expresa y evidencia manual recibida |

La comparación del argumento y el éxito reportado no son una verificación por
Codex del JSON del servidor, las políticas RLS o los efectos de una migración
aplicada. No consta detalle íntegro del plan de cambios en esta salida filtrada;
T006 debe confirmar el alcance previsto sin solicitar logs privados completos.
La revisión actual conserva candidata/hash identificados en T004; el wrapper no
emite una firma de revisión del SQL, por lo que no se inventa tal firma del intento.

UNIMARKET_TARGET=development sigue siendo guarda local de uso dedicado. La etiqueta
production del proyecto base Supabase, comunicada anteriormente por la operadora,
no se renombra ni se confunde con el uso exclusivo de desarrollo autorizado.

No se repite conexión, config validate, prueba de datos, dry-run o SQL. Solo se
registran resultado/estado y se prepara la revisión humana T006. T005 completa
no autoriza aplicación ni despliegue; T006 y T034 conservan sus puertas.
