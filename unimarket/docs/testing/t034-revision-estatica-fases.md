# T034 — revisión estática y procedimiento operativo

## Estado vigente — puerta habilitada localmente, 2026-11-28

La operadora reportó el diagnóstico: current_user=session_user=supabase_read_only_user,
rolbypassrls=true; las tres tablas con relrowsecurity=true,
relforcerowsecurity=false, row_security_active=false y select=true. Se comparó
localmente el diagnóstico con el inventario: mismo endpoint Management API,
POST /database/query con read_only:true, Bearer PAT y verificación del mismo
proyecto dedicado. Se resuelve la duda de visibilidad, sin otorgar permisos.

remoteExecutionReady=true en el contrato por fases; el legado sigue false.
Las secciones inferiores con false describen revisiones anteriores. La guarda
de visibilidad se sigue verificando en cada inventario. T034 pendiente, 50/69;
no se inició una corrida ni se ejecutó red/SQL durante esta actualización.

Siguiente comando para la operadora (no ejecutado aquí):

```powershell
Set-Location -LiteralPath 'E:\UniMarket'
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action New
```

Compartir solo JSON sanitizado: categoria=awaiting_sql_editor, salida=0,
etapa=members_wait, accountsCreated=5, registeredMembers=0, registeredProducts=0,
registeredRequests=0, sqlFilesReady=true y lockReleased=false; F01–F11 not_run.
No ejecutar todavía members.sql; conservar checkpoint/origen/lock para revisar
esa pausa. Ante error, detenerse y compartir solo el diagnóstico filtrado,
sin repetir New ni retirar el lock. No compartir IDs, SQL privado o secretos.

2026-11-28. Solo revisión/corrección local. remoteExecutionReady=false durante
toda la revisión. Sin conexiones, SQL ejecutado, PGlite ni una corrida real.
T034 sigue pendiente, 50/69; RF/HU/CA, 21 criterios y backlog conservados.

Fuentes: t034-ruta-sql-editor.md, t034-plan-rls-fixtures.md, tareas T034–T039,
migración 20261125000100_product_purchase_requests.sql y flujo por fases local.
La candidata conserva SHA-256
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

## Segunda revisión estática posterior a las correcciones — 2026-11-28

Resultado: no se habilita la puerta; remoteExecutionReady=false. Las dos
correcciones de recuperación tienen cobertura local, pero queda sin acreditar
la visibilidad completa del canal administrativo de inventario. No se ejecutó
New ni una conexión para resolver esa duda.

| Área | Resultado de la revisión local |
|---|---|
| Pausas SQL Editor | members_wait no inserta membresías; technical_wait requiere sesión retenida y acuse; business_wait solo prepara SQL y AuthOnly exige ausencia confirmada. Los archivos registrados se verifican por hash. |
| Reanudación | Mismos UUID y claves; intención guardada antes de escrituras; una respuesta incierta sin ID detiene. No se repite cases_running ni se reabre completed. |
| JWT de D | Capturado con D habilitado, conservado solo en el proceso, comprobado después del cambio técnico. Una sesión nueva no sustituye la anterior. Perderla/caducarla detiene los casos; permite aborto, sin acreditar la prueba. |
| Aborto antes de membresías | Cinco cuentas y negocio vacío: comprobación SQL sin DELETE. La aparición posterior de filas detiene; no amplía el conjunto autorizado. |
| Limpieza | Instantánea anterior/posterior separada de verified.technical; estado mixto detiene. SQL Editor retira solicitudes, productos y membresías por UUID; solo después se habilita AuthOnly. Cinco ausencias y cero negocio permiten liberar únicamente el lock asociado. |
| Manifiesto | checkpoint atómico, origen preservado, instantánea persistente, SQL no reescrito, guardas de destino y exclusión mutua. Los cierres siguen distinguiendo passed de aborted_clean. |
| Inventario remoto | **Pendiente:** confirmar la visibilidad sin filtrado RLS del canal read_only=true que realmente usa el ejecutor. |

Punto exacto: scripts/t034/transport.mjs exige READ_VISIBILITY_SQL con
unfiltered_select=true sobre las tres tablas antes del inventario; repite rol y
guarda en la misma consulta que lo obtiene. Exige SELECT y, con RLS habilitado,
una de estas condiciones: superusuario, BYPASSRLS o autoridad de propietario por
USAGE sin FORCE RLS. La evidencia histórica reporta supabase_read_only_user,
SELECT=true y owner_authority=false, pero no reporta unfiltered_rls ni BYPASSRLS.
Eso no demuestra que la guarda falle ni que pase. SELECT por sí solo no basta.
Con unfiltered_select distinto de true se detiene con
inventory_visibility_unconfirmed antes de crear cuentas.

Para despejarlo falta evidencia sanitizada de lectura por ese mismo canal y
destino: existencia de las tres tablas, SELECT y unfiltered_rls=true para cada
una (o el agregado equivalente de READ_VISIBILITY_SQL). No se necesita INSERT
ni DELETE por Management API, no se propone otorgarlos ni relajar la guarda.
Si no tiene visibilidad completa, habrá que diseñar/revisar una alternativa de
inventario por SQL Editor; las pausas de escritura actuales no la sustituyen.
No se realiza esa consulta ni se cambia el canal en esta revisión. T034 pendiente,
50/69; la puerta sigue cerrada y la primera fase todavía no debe iniciarse.

### Diagnóstico preparado para la operadora: solo metadatos

Comando independiente, sin manifiesto, sin New y sin F01–F11:

```powershell
Set-Location -LiteralPath 'E:\UniMarket'
pwsh -NoProfile -File .\scripts\t034-inventory-metadata-manual.ps1
```

Solicita ocultamente URL del proyecto, referencia comparada en privado con el
Dashboard y PAT de Management API. No solicita clave publicable, contraseña SQL
ni contraseñas sintéticas. Solo los pasa al proceso hijo con entorno aislado;
limpia esas variables al terminar y no carga .env. No guardar la sesión mediante
transcript. Primero GET del proyecto: exige nombre UniMarket Desarrollo, ref
coincidente y estado ACTIVE_HEALTHY; después un único POST /database/query con
read_only:true y consulta fija. No hay reintentos ni redirecciones.

La consulta solo usa pg_catalog y funciones de metadatos. Devuelve current_user,
session_user, rolbypassrls y, para las tres tablas, relrowsecurity,
relforcerowsecurity, row_security_active y SELECT efectivo. No lee filas de
negocio ni Auth; no consulta claves administrativas ni modifica objetos/permisos.
Una tabla ausente o dato no booleano detiene con metadata_unconfirmed.

Compartir solo el JSON filtrado de roles y booleanos. Si cualquier tabla tiene
row_security_active=true o select=false, conservar remoteExecutionReady=false;
no conceder privilegios para superarlo. Que rolbypassrls=false no demuestra por
sí solo filtrado: manda row_security_active para ese rol/tabla. El resultado
favorable permite revisar la puerta, no completa T034 ni acredita casos RLS.
Este diagnóstico nunca cambia el contrato, manifiestos o locks automáticamente.

Comprobación exclusivamente local sin pedir entradas:

```powershell
pwsh -NoProfile -NonInteractive -File .\scripts\t034-inventory-metadata-manual.ps1 -CheckOnly
```

Preparación verificada con ocho pruebas locales correctas, salida 0, usando
respuestas simuladas; CheckOnly ready_readonly, remoteExecuted=false. La consulta
remota y el SQL no se ejecutaron durante esta preparación.

## Hallazgos corregidos

| Hallazgo estático | Corrección local y comprobación |
|---|---|
| Al reanudar un DELETE Auth con respuesta perdida, recorrer una cuenta anterior ya eliminada borraba la intención pendiente de la cuenta posterior. | Se conserva la intención original hasta resolver esa cuenta por UUID. Prueba: B fue eliminado, se perdió la respuesta, A ya estaba ausente; se confirma B por GET sin volver a eliminarlo. |
| La pausa podía guardarse antes de terminar de generar ambos archivos SQL y no podía recuperarse. Una reconstrucción sin distinguir archivos registrados también podría ocultar su borrado manual. | Completar solo los archivos aún no registrados, con contenido determinista. Los registrados se cotejan por hash y no se reponen si faltan/cambian. No se vuelve a crear cuentas o fixtures. |
| El plan exige conservar un JWT de D anterior a su deshabilitación, pero Continue iniciaba sesión después del SQL. | Continue captura las sesiones con D habilitado, conserva el proceso y espera un acuse local. La operadora comprueba la espera antes del SQL. Después se valida la identidad del JWT anterior y nunca se hace otro login de D. Si se pierde/caduca, no se inicia F01–F11. |
| La reanudación de altas y los reportes de pausa no comprobaban/exponían suficientemente los límites de la primera fase. | Inventario vacío antes de continuar altas y después de las cinco cuentas; señales de éxito con conteos registrados y archivos SQL preparados. Una fila inesperada detiene antes de otra creación. |

También se añadieron postcondiciones explícitas antes del COMMIT técnico, conteo
Auth en verificaciones técnicas/limpieza y comprobación de estado/decided_at
conforme a la migración. Después de F10 observado, R_A debe seguir accepted,
R_R rejected y R_H/R_N pending antes de preparar/confirmar limpieza.

## Transiciones revisadas

### Revisión adicional: recuperación sin acreditar los casos

Se encontraron dos defectos adicionales y se corrigieron localmente. Por la
condición indicada para esta revisión, remoteExecutionReady permanece false;
las correcciones y los dobles no habilitan una corrida remota.

- Si el SQL técnico ya ocultó P_H y deshabilitó D, perder o agotar el JWT anterior
  impedía también Cleanup, que esperaba el estado previo. Ahora se valida una
  instantánea completa anterior o posterior al cambio, separada de la prueba de
  sesión: cleanupSnapshot no convierte verified.technical en true ni acredita
  F01–F11. Un estado técnico mixto o un ID inesperado sigue deteniendo el flujo.
- Abortar tras las cinco cuentas y antes de las membresías requería una salida
  segura. Con inventario completamente vacío se genera una comprobación SQL sin
  DELETE. Si aparecen filas después, se detiene sin ampliar el alcance.
- La instantánea queda en el checkpoint; repetir Cleanup tras retirar las filas
  conserva el SQL registrado y su hash. origin.json no se modifica. Solo ausencia
  de negocio y cinco ausencias Auth permiten aborted_clean y liberar el lock.

accounts → members_wait → fixtures → technical_wait → cases_ready/cases_running
→ business_wait → auth_ready/auth_cleaning → completed. Los estados intermedios
se conservan en el checkpoint atómico v2. Nunca se reabre completed/aborted_clean.

- Solo New reserva UUID nuevos y un lock por destino. Continue usa exactamente
  los mismos UUID. Un estado inflight o POST sin ID confirmado no autoriza repetirlo.
- Las membresías no se crean por Management API. SQL Editor solo A–D; E ausente.
  Con cuatro correctas la repetición revisada no duplica; un conjunto parcial detiene.
- Los cuatro productos y tres solicitudes iniciales se crean una vez mediante
  API/Data API con JWT. P_N/R_N se agregan durante sus casos; máximos 5/4.
- Ninguna escritura administrativa de negocio se ejecuta por Management API.
  El inventario de lectura exige SELECT y visibilidad completa; lectura filtrada
  o cambio de rol detiene. No se amplían privilegios ni se usa service_role en casos.
- Después de la pausa técnica, F01–F11 usan las sesiones ya capturadas. Un caso
  fallido o una interrupción de cases_running no permite replay automático.
- Limpieza comercial exclusivamente por SQL Editor: solicitudes → productos →
  membresías, con UUID conocidos y conteos exactos dentro de una transacción.
  Después, Continue solo habilita AuthOnly al comprobar negocio completamente vacío.
- AuthOnly vuelve a verificar destino, cero negocio y las cinco identidades;
  registra intención antes de cada DELETE y verifica ausencia tras él y al final.
  El lock solo se retira después de cinco ausencias y cero negocio. Si falla su
  retirada local, se restaura el checkpoint anterior; no se pierde la copia inicial.

## Resultados manuales exigidos por pausa

Antes de cada SQL: comparar privadamente proyecto/ref de UniMarket Desarrollo en
Dashboard; no basta que el rol se llame postgres. Revisar UUID contra checkpoint,
usar SQL Editor con current_user=session_user=postgres, ejecutar la transacción
completa y exigir COMMIT sin errores. NOTICE no demuestra confirmación.

| Pausa / archivo de verificación | Resultado manual requerido | Qué hace el ejecutor después |
|---|---|---|
| members_wait / members-verify.sql | expected_session=true; unfiltered_visibility=true; expected_enabled_members=4; scoped_members=4; member_e=0; products=0; requests=0; auth_accounts=5. Los cuatro UUID son A–D. | Continue coteja hashes y vuelve a leer identidades/inventario. Solo con esos conjuntos crea 4 productos/3 solicitudes y devuelve technical_wait. Con cero miembros sigue esperando; conjunto parcial/ajeno detiene. |
| technical_wait / technical-verify.sql | Primero capturar sesión como en la sección siguiente. expected_session=true; unfiltered_visibility=true; members=4; products=4; requests=3; auth_accounts=5; hidden=true y disabled=true. A/B/C siguen habilitados; solo P_H y D cambian. | ConfirmTechnical envía únicamente un acuse local. El proceso que retuvo los JWT comprueba ambos cambios, inventario e identidad de D; entonces inicia F01–F11. No crea otra cuenta ni otro fixture inicial. |
| business_wait / cleanup-verify.sql | expected_session=true; unfiltered_visibility=true; members/products/requests=0; auth_accounts=5. Recorrido normal previo al borrado: 4 miembros/5 productos/4 solicitudes, todos IDs exactos. Si se abortó antes, solo los conjuntos del SQL generado desde el checkpoint. | Continue comprueba ausencia viva y cinco identidades: ready_auth_only, sin borrarlas. Una acción AuthOnly posterior elimina exclusivamente esas cuentas; cinco GET/404 finales y negocio cero permiten cerrar/liberar. |

Resultados distintos, NULL, faltantes, dependencias inesperadas o error de SQL:
detener, conservar checkpoint/origen/lock, no repetir ni ampliar conjuntos.
No borrar Auth antes de confirmar la limpieza comercial.

## Pausa técnica: dos PowerShell, sin persistir JWT

Procedimiento para una ejecución futura habilitada; no se ejecutó en esta revisión.

1. Al recibir technical_wait y los archivos, **no aplicar todavía technical.sql**.
   En la primera terminal iniciar de nuevo Continue con el mismo checkpoint y
   las mismas contraseñas sintéticas. D debe seguir habilitado. El proceso queda
   esperando; no cerrar esa terminal.
2. En otra PowerShell, comprobar solo la señal local del proceso:

   ```powershell
   pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action CheckTechnicalReady -CheckpointPath $t034Checkpoint
   ```

   Exigir categoria=technical_session_ready y salida=0. Verifica controlador vivo,
   run, hash del checkpoint y SQL; no consulta Supabase. Una señal vieja no basta.
   Si no está listo, no aplicar SQL; solo puede repetirse esta comprobación local.
3. Revisar/aplicar technical.sql en SQL Editor y ejecutar technical-verify.sql.
   Exigir todos los valores de la tabla anterior y COMMIT confirmado.
4. Solo después, en la segunda terminal:

   ```powershell
   pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action ConfirmTechnical -CheckpointPath $t034Checkpoint
   ```

   technical_acknowledged confirma solo el acuse local. No ejecuta SQL ni hace
   red. La primera terminal aún valida los datos y la sesión antes de los casos;
   devolverá el resultado filtrado cuando pause en business_wait o falle.

La espera local tiene límite de 5 minutos. Si vence sin SQL aplicado, revisar
antes de rearmar el mismo checkpoint. Si el SQL ya se aplicó pero se perdió el
proceso o el JWT anterior, se detiene con pre_disable_session_lost/expired: no se
sustituye por un JWT nuevo ni se rehabilita D automáticamente. Corresponde
reconciliar/limpiar; ese escenario no queda demostrado.

Los archivos technical-ready/ack son control local sin contraseñas/JWT. Están
vinculados a una activación, checkpoint, SQL y controlador concretos; no se deben
editar, copiar entre corridas ni compartir como evidencia pública.

## Primera fase exacta y señales de éxito

**Ahora:** mantener remoteExecutionReady=false y ejecutar únicamente:

```powershell
Set-Location -LiteralPath 'E:\UniMarket'
pwsh -NoProfile -NonInteractive -File .\scripts\t034-phased-manual.ps1 -Action Check -CheckOnly
```

Esperado: categoria=local_ready_remote_review_required, salida=0,
localImplementationReady=true, remoteExecutionReady=false. No secretos, red ni
corrida. New permanece bloqueado antes de pedir credenciales; esta revisión no
cambia esa puerta ni aprueba ejecución remota.

**Solo después de habilitación expresa de una ejecución revisada:**

```powershell
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action New
```

No pasar checkpoint anterior ni -NonInteractive. Introducir ocultamente URL, PAT,
referencia de desarrollo confirmada, clave publicable y cinco contraseñas
sintéticas conocidas A–E. No se leen .env ni se guardan secretos. La fase verifica
destino, vacío inicial/UUID ausentes, crea las cinco cuentas una vez, comprueba
identidades e inventario vacío y se detiene antes de insertar membresías.

Éxito obligatorio: categoria=awaiting_sql_editor, salida=0, etapa=members_wait,
accountsCreated=5, registeredMembers=0, registeredProducts=0, registeredRequests=0,
sqlFilesReady=true, lockReleased=false; F01–F11 not_run. En el temporal informado
deben existir checkpoint.json, origin.json, members.sql y members-verify.sql.
El lock retenido es correcto: impide una segunda New.

Compartir únicamente la línea JSON filtrada, pudiendo omitir temporal. Campos
relevantes de ejemplo, **no un resultado real obtenido**:

```json
{"categoria":"awaiting_sql_editor","salida":0,"etapa":"members_wait","accountsCreated":5,"registeredMembers":0,"registeredProducts":0,"registeredRequests":0,"sqlFilesReady":true,"lockReleased":false}
```

registered cuenta los IDs del manifiesto; antes de esa pausa también se verifica
inventario remoto vacío. No compartir SQL con UUID, checkpoint, correos, referencia,
claves, contraseñas ni logs. Ante error: conservar todo, compartir solo la salida
sanitizada y detenerse, sin repetir New o retirar locks. La corrida anterior
aborted_clean permanece histórica y no se reabre.

## Verificación local de las correcciones

44 pruebas del flujo y 37 regresiones pertinentes: 81 correctas, 0 fallidas,
salida 0. Dobles independientes, SQL tratado solo como texto y temporales propios.
Incluyen JWT de D anterior al cambio, sesión perdida/caducada, acuse local ligado
al controlador, respuesta perdida de DELETE B, generación SQL interrumpida y
rechazo de archivos registrados faltantes. La red global de la suite de fases
está bloqueada; los transportes de prueba son inyectados.

Incluyen siete regresiones adicionales: limpieza con sesión D perdida/caducada,
aborto vacío antes de membresías, rechazo de ampliación del inventario vacío,
rechazo de cambio técnico parcial, persistencia separada de la instantánea y
repetición de limpieza sin reescribir SQL. Una comprobación intermedia detectó
dos desajustes de hashes del contrato; se sincronizaron con los archivos locales
y la ejecución final de las 81 pruebas terminó con salida 0.

CheckOnly: salida 0 y remoteExecutionReady=false. No se ejecutó SQL, PGlite,
conexiones, aprovisionamiento ni corrida real. Revisión estática y dobles no
acreditan RLS remoto; T034 continúa pendiente, 50/69.
