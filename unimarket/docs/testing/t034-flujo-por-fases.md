# T034 — ejecutor local por fases y SQL Editor

**Revisión estática vigente, 2026-11-28:** se corrigieron recuperación de archivos
SQL, intención de borrado Auth y captura del JWT de D antes de deshabilitarlo.
La pausa técnica requiere ahora un proceso vivo y acuse local. Procedimiento
exacto, resultados de cada pausa y primera fase en
[t034-revision-estatica-fases.md](t034-revision-estatica-fases.md). El contrato
tiene remoteExecutionReady=true tras resolver la visibilidad administrativa
reportada por la operadora: SELECT y BYPASSRLS, row_security_active=false en las
tres tablas por el mismo canal Management API. Los resultados al final de esta
página son antecedentes; la verificación más reciente pasó 89 pruebas locales.

2026-11-28. **Implementado y probado con dobles locales; sin ejecución remota.**
T034 sigue pendiente, 50/69. No se creó una corrida real, cuentas ni fixtures.
La corrida anterior aborted_clean, sus UUID, copia, manifiesto y progreso son
históricos: el nuevo modo no los abre ni los reutiliza.

## Entrada vigente y puertas

```powershell
pwsh -NoProfile -NonInteractive -File .\scripts\t034-phased-manual.ps1 -Action Check -CheckOnly
```

Solo revisa hashes, constitución de la entrada y T006/T041/T069. Devuelve
localImplementationReady=true, remoteExecutionReady=true y salida 0. No pregunta
credenciales, abre red ni crea manifiestos. Check es también la acción por defecto.

El contrato scripts/t034-phased.contract.json queda habilitado localmente por
instrucción de la operadora tras la revisión y el diagnóstico reportado.
Las guardas vivas de destino, identidad, inventario y hashes permanecen intactas.
No se modifica esa puerta desde argumentos ni se ofrece un bypass. El contrato
histórico y scripts/t034-manual.ps1 siguen bloqueados: no son el nuevo recorrido.
Preparación y pruebas locales no acreditan compatibilidad operativa del proveedor.

Los comandos siguientes describen las entradas implementadas. La puerta está
habilitada; **no se ejecutaron en esta actualización**. La primera acción es New
y debe detenerse en members_wait para revisar la pausa antes de aplicar SQL:

```powershell
# Una sola creación nueva; nunca pasarle el manifiesto anterior.
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action New

# El resultado indica el nombre privado del temporal nuevo, sin referencia de proyecto.
$t034Checkpoint = Join-Path $env:TEMP '<temporal-nuevo>/checkpoint.json'
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action Continue -CheckpointPath $t034Checkpoint

# Preparar limpieza tras un fallo revisable; no ejecuta el SQL.
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action Cleanup -CheckpointPath $t034Checkpoint

# Solo después de business_wait -> auth_ready con inventario cero verificado.
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action AuthOnly -CheckpointPath $t034Checkpoint
```

## Credenciales y sesiones

New y Continue solicitan ocultamente URL, PAT, referencia confirmada, clave
publicable y las cinco contraseñas sintéticas A–E. New usa esas contraseñas al
crear las cuentas; Continue usa las mismas para iniciar sesiones nuevas sin
recrear cuentas ni restablecer contraseñas. No son passwords generados y perdidos
como en el modo histórico. Son secretos temporales de prueba, no datos reales.
Si no se conocen, detener y reconciliar; no se inventan sustitutos.

En la pausa técnica, Continue captura las sesiones con D todavía habilitado y
mantiene ese proceso esperando el SQL Editor. No reinicia sesión de D después
de deshabilitarlo. CheckTechnicalReady verifica localmente esa espera activa;
ConfirmTechnical solo envía un acuse local tras el COMMIT y la verificación.
Si se pierde/expira el JWT anterior, se detiene sin afirmar ese escenario.

Cleanup y AuthOnly solo solicitan URL/PAT/ref. No necesitan sesiones funcionales
ni clave publicable. El PAT requiere acceso al proyecto, lectura de la clave
administrativa existente de Auth y consultas SQL de lectura para inventario.
No necesita permiso de escritura SQL. La clave privilegiada solo se usa en Auth
Admin, nunca Data API. Las operaciones funcionales usan clave publicable/JWT.

Las entradas se pasan únicamente al hijo con entorno aislado; no .env, archivos,
historial de argumentos, JWT persistidos, dumps ni stdout/stderr completos.
Telemetría desactivada. Los JWT viven en memoria y se descartan al terminar cada
fase. Las contraseñas se borran de las variables temporales al salir; el operador
debe poder introducir las mismas al continuar. No se crea servidor externo.

## Estados y verificación antes de avanzar

| Estado | Trabajo implementado | Salida/continuación |
|---|---|---|
| accounts | Nueva versión de manifiesto, UUID criptográficos nuevos, lock exclusivo por destino, comprobación inicial de vacío/IDs, cinco cuentas por UUID y correo sintético. Registro inflight antes de la llamada. | Se detiene en members_wait, antes de insertar membresías. |
| members_wait | Genera members.sql y members-verify.sql privados ligados por SHA al checkpoint. Rechaza conjunto parcial/ajeno y todo fixture prematuro. | Con cero filas sigue esperando. Solo cuatro A–D habilitadas, E ausente y cero negocio permiten Continue. |
| fixtures | Inicia sesiones de las mismas cinco identidades y API local; crea una vez cuatro productos/tres solicitudes. Reconoce IDs ya persistidos en checkpoint, sin repetir POST. | Pausa technical_wait; no se han ejecutado F01–F11. |
| technical_wait | Genera technical.sql y SELECT de verificación. Continue se inicia antes del SQL para capturar los JWT con D habilitado y esperar un acuse local. | Exigir CheckTechnicalReady antes del SQL; después de COMMIT, verificar datos y usar ConfirmTechnical. El proceso vivo comprueba ambos cambios y la identidad con el JWT anterior antes de iniciar casos. |
| cases_ready / cases_running | Revalida identidad, inventario y nuevas sesiones; reutiliza las definiciones reales F01–F11 en modo functionalOnly, sin repetir preparación ni limpieza automática. | Observaciones y efectos guardados; éxito funcional pasa a business_wait. Un caso fallido o proceso interrumpido exige revisión; no replay automático. |
| business_wait | Genera cleanup.sql y verificación por IDs, orden solicitudes → productos → membresías; guardas de roles/RLS, reglas/triggers y cascadas. | Mientras hay el conjunto esperado, espera. Discrepancias o limpieza parcial detienen. Solo inventario totalmente vacío permite auth_ready. |
| auth_ready / auth_cleaning | AuthOnly comprueba cero negocio antes de cada cuenta, destino, cinco identidades y cada GET/404. Guarda intención antes de borrar; reanuda una ausencia solo si estaba registrada. | Solo con cero negocio y cinco ausencias finales marca cleanup=complete, guarda cierre y libera exclusivamente el lock asociado. |
| completed | Historial inmutable para el controlador; no permite reabrir ni volver a crear cuentas. | passed si todos F01–F11 observados y limpieza verificada; aborted_clean si se abortó antes. Ninguno cambia automáticamente tasks.md. |

El ejecutor no interpreta una confirmación escrita por el usuario como prueba de
base de datos. Continue valida los archivos SQL contra sus hashes y consulta el
inventario vivo por un canal independiente de la transacción del SQL Editor:
ver filas correctas implica que están confirmadas, no solo un NOTICE anterior
al COMMIT. El resultado manual de cada SELECT sigue siendo evidencia revisable.

## SQL Editor: única ruta para escrituras administrativas de negocio

Los SQL se generan como archivos privados, no se ejecutan por Node ni se suben
a Git. Antes de cada archivo, comprobar privadamente UniMarket Desarrollo/ref,
sesión postgres y revisar todos los UUID. Ejecutar la transacción completa y su
SELECT posterior; ante error, detener y confirmar reversión. Nunca seleccionar
solo un INSERT/UPDATE/DELETE omitiendo las guardas.

El transporte sqlEditorOnly rechaza prepareMembers/technicalChanges/cleanupBusiness
antes de construir o enviar SQL. Management API admite exclusivamente GET de
proyecto/API keys y POST de consultas read_only=true. Cada inventario exige
SELECT y visibilidad completa bajo RLS; además repite el rol/condición en la misma
consulta. SELECT sin visibilidad completa detiene con inventory_visibility_unconfirmed.
No se otorgan privilegios a service_role ni se usa una clave privilegiada para
acreditar los casos RLS. Las lecturas administrativas no sustituyen pruebas JWT.

AuthOnly de este modo puede leer inventario SQL para revalidar ausencia, pero no
ejecuta SQL de escritura ni elimina tablas. Es distinto del Auth-only histórico
ligado a una confirmación manual de la corrida anterior; no reutilizar su archivo
de confirmación para la nueva corrida.

## Persistencia, límites y recuperación

- checkpoint.json es el manifiesto v2 y el estado en una escritura atómica.
  Guarda UUID, estados, claves de intento, hashes SQL, resultados y diagnóstico
  filtrado. No guarda contraseñas, JWT, correos, respuestas completas ni datos reales.
- origin.json es la copia inicial exclusiva e inmutable. El checkpoint nunca
  modifica el historial anterior. El lock por huella de destino impide otra corrida
  simultánea; phase-controller.lock impide dos comandos del mismo checkpoint.
- Los SQL se crean con exclusividad y nunca se sobrescriben si su contenido cambió.
  Una alteración manual del SQL obliga a detener y revisar, no a recalcular el hash
  silenciosamente. Todos los módulos y la candidata están fijados en contratos.
  Los archivos aún no registrados pueden completarse tras una generación
  interrumpida si su contenido coincide. Los registrados que desaparecen o
  cambian detienen; no se regeneran silenciosamente.
- Un POST de producto con respuesta perdida y sin ID conocido no se repite. Un
  intento de solicitud incierto tampoco crea otra clave. Detener y reconciliar por
  IDs/clave ya registrados. No inventar IDs ni ampliar el conjunto de limpieza.
- Un alta Auth inflight solo se recupera si el UUID existe con identidad exacta;
  si está ausente no se reintenta automáticamente. Una cuenta created se valida
  y se usa para login; no se vuelve a crear. Un DELETE incierto se verifica antes
  de repetir y una cuenta confirmada ausente que reaparece detiene.
- Los fallos de login se corrigen reintroduciendo las credenciales sintéticas
  conocidas en el mismo checkpoint, sin reset automático. Los fallos a mitad de
  F01–F11 no vuelven a ejecutar la suite. Cleanup puede preparar la retirada por
  IDs conocidos si el inventario coincide; un ID desconocido/filtrado o un estado
  parcial de cuentas necesita reconciliación específica, no un borrado global.
- Si falla la retirada local del lock al final, se restaura el checkpoint anterior
  para permitir revisar/reanudar el cierre. No se publica un cierre completo sin
  que el paso final haya terminado. El origen y el lock permanecen conservados.

Se mantienen los presupuestos autorizados: cinco cuentas, cuatro membresías,
cuatro productos y tres solicitudes iniciales; máximos cinco productos/cuatro
solicitudes con P_N/R_N. No incluye k6, concurrencia, E2E ni otra funcionalidad.
T035–T039 conservan sus dependencias; nada en esta implementación los completa.
RF/HU/CA originales, 21 criterios y 47 RF de backlog no cambian.

## Evidencia local y límites pendientes

Revisión adicional 2026-11-28: Cleanup distingue la instantánea de datos previa o
posterior al SQL técnico de la prueba del JWT anterior de D. Una sesión perdida
o caducada permite preparar el aborto si el inventario completo coincide, pero
no acredita verified.technical ni F01–F11. Un estado mixto sigue bloqueado. La
instantánea se conserva al reanudar y no se reescriben SQL registrados.
Tras cinco cuentas y cero filas de negocio se admite aborto vacío: el SQL de
comprobación no contiene DELETE y rechaza filas que aparezcan después. El cierre
Auth exige confirmar negocio vacío y las cinco ausencias; origen e historial se
conservan. Las siete regresiones nuevas pasan con dobles. Se encontraron defectos
en esta revisión y se conserva remoteExecutionReady=false conforme a la instrucción
recibida; no iniciar New.

25 pruebas del nuevo flujo correctas, incluidas las definiciones F01–F11 con un
doble independiente de políticas, checkpoints reales en temporales aislados,
reapertura por cada pausa y cierre con cinco ausencias simuladas. 120 pruebas
Node de regresión correctas, 23 controles del lanzador y 10 de diagnóstico PS
correctos. Todas las suites finalizaron con salida 0. No se ejecutó SQL (tampoco
PGlite), llamadas remotas, cuentas reales ni una corrida del proyecto.

La revisión de la candidata detectó que el trigger normalizador de productos
también participa en UPDATE: la plantilla técnica permite exactamente ese nombre,
función, tipo y estado, y rechaza otros. La primera verificación local detectó
una guarda que construía SQL antes de rechazar una ruta prohibida; se corrigió
para detener antes de renderizar y enviar. Los resultados finales anteriores
corresponden a las correcciones.

Pendientes: revisión humana de este flujo/SQL generado y posterior habilitación
explícita del contrato nuevo; permisos y disponibilidad reales de Auth/lectura,
compatibilidad de consultas y resultados contra Supabase, ejecución manual de SQL
y evidencia funcional real F01–F11. Ninguna de esas comprobaciones fue realizada
en esta etapa. T034 permanece pendiente; 50/69.
