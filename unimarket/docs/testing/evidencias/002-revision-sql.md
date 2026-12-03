# T004 — Revisión estática del SQL candidato

**Estado vigente — 2026-11-26:** T006 completada como **revisión de políticas**,
por aprobación expresa del solicitante registrada al final. T005 completada por
resultado manual filtrado (salida 0 y argumento coincidente, sin SQL aplicado).
La migración actual no está aprobada para aplicación: necesita corregir/verificar
precio y normalización de texto, revisar permisos/funciones y resolver controles
externos. Las menciones a revisión pendiente en los apartados anteriores al
registro final conservan el estado histórico de T004/T006.

Fecha: 2026-11-25. Tarea ejecutada: **solo T004**, dependiente de T003 completada.
Checklist requirements.md: 16/16 PASS, sin cambiar sus marcadores.

**Resultado:** revisión documental completada con observaciones y bloqueos de
aprobación. No equivale a candidato aprobado, SQL validado por ejecución,
dry-run completado ni autorización humana de T006. No se aplicó ni ejecutó SQL,
siquiera en motor efímero; no se conectó Supabase ni se abrió navegador.

## Revisión identificada y fuentes

Candidato: [20261125000100_product_purchase_requests.sql](../../../supabase/migrations/20261125000100_product_purchase_requests.sql),
171 líneas, SHA-256:
`62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708`.
Los números de línea siguientes corresponden exactamente a este contenido.

Contraste con [modelo de fase 1](../../../specs/002-first-delivery/data-model.md),
[contrato HTTP](../../../specs/002-first-delivery/contracts/http.md),
[spec](../../../specs/002-first-delivery/spec.md),
[modelo SDD](../../architecture/02-datos-mvp.md), plan, investigación, quickstart,
contrato UI, constitución y tareas vigentes. Se revisó también
[config.toml local](../../../supabase/config.toml). No se sobrescribieron fuentes.
`001-product-purchase-flow` sigue siendo revisión anterior.

## Entidades, relaciones y restricciones

| Elemento | Observación estática | Alcance y límite |
|---|---|---|
| Membresía M01, L9–12 | UUID PK/FK a auth.users, ON DELETE RESTRICT; enabled NOT NULL default false. | No autoalta ni autoactivación. Existencia/configuración de Auth y operador habilitante no verificadas remotamente. |
| Productos M02, L14–25 | UUID generado, owner_id default auth.uid y FK a miembro; cinco campos requeridos, imágenes vacías reservadas, disponibilidad true, fecha de servidor. | FK acredita existencia de miembro; RLS comprueba habilitación y propiedad al insertar. No hay API de imágenes/edición. Ver discrepancias de precio y trim abajo. |
| Solicitudes M04, L27–42 | UUID; FK RESTRICT a producto/comprador/vendedor; partes distintas; coherencia status/decided_at; UNIQUE(buyer_id,idempotency_key). | FK no demuestra por sí sola que seller sea dueño: lo deriva trigger. No unicidad comprador/producto ni acuerdo, reserva o venta final. |
| Índices, L44–48 | Cinco: creación de productos disponibles, propietario, comprador/fecha, vendedor/fecha y producto solicitado. | El orden estable con desempate por id corresponde a consultas futuras; no hay EXPLAIN ni evidencia de carga. No se proponen índices nuevos aquí. |
| Transacción, L3–171 | BEGIN/COMMIT engloba creación, revocaciones y políticas; sin IF NOT EXISTS, seeds ni alteración de auth.users. | No prueba ejecución. Colisiones, versión real, privilegios del migrador e historial deben revisarse; no repetir manualmente ni aplicar para probar. |

## Grants por columna y acceso efectivo previsto

L127–133 revoca todos los privilegios de tabla a PUBLIC, anon y authenticated;
otorga SELECT a authenticated sobre las tres tablas. No concede DELETE,
TRUNCATE, REFERENCES, TRIGGER ni cambios a habilitación. Sobre las tablas nuevas
no declara grants por columna previos; la revisión de roles heredados/ACL del
destino sigue pendiente. RLS restringe filas, no sustituye estos privilegios.

| Tabla | INSERT para authenticated | UPDATE para authenticated | Campos protegidos |
|---|---|---|---|
| unimarket_demo_members | Ninguno | Ninguno | user_id y enabled; preparación solo por operador autorizado separado. |
| unimarket_products | title, description, category, price_amount, condition_description | Ninguno | id, owner_id, image_paths, is_available, created_at no son entrada comercial. |
| unimarket_purchase_requests | product_id, idempotency_key | Solo status | id, buyer_id, seller_id, created_at, decided_at; ni clave ni producto se pueden actualizar. |

SELECT es de tabla completa: incluye image_paths en productos aunque esté
reservado vacío y la UI no lo utilice. Los DTO deben excluirlo y la caché usar
proyección explícita; no introducir rutas privadas en esa columna sin revisar
permisos antes de habilitar imágenes en una fase posterior. La migración actual
no crea buckets ni políticas Storage.

## RLS: seis políticas, tres tablas habilitadas

L50–52 habilita RLS en las tres tablas. No añade FORCE RLS. Las restricciones
se evalúan bajo JWT/rol de usuario; probar como dueño o rol con bypass no
acredita autorización. PostgreSQL permite normalmente al propietario de tabla
eludir RLS; debe verificarse el rol efectivo del runtime y de las funciones.
[Referencia PostgreSQL 17](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

| Política / líneas | Condición estática | Consecuencia prevista, aún no ejecutada |
|---|---|---|
| demo_member_read_self, L135–136 | SELECT user_id=auth.uid. | Cada autenticado ve solo su fila si existe, incluso enabled=false; nunca miembros ajenos. |
| product_read_available, L138–143 | Solicitante habilitado AND (disponible OR propio) AND oferente habilitado. | Catálogo disponible para habilitados; dueño habilitado puede leer su producto oculto por Data API. Express debe filtrar disponibles en listado/detalle y caché común. No ampliar RLS para enriquecer historial. |
| product_insert_self, L145–148 | WITH CHECK miembro habilitado, owner=auth.uid, disponible. | Inserción auténtica con defaults; no permite escoger otro dueño ni activar una cuenta. |
| request_read_participant, L150–153 | Miembro habilitado AND comprador o vendedor. | Tercero conocido-ID no ve solicitud; participante habilitado conserva historia aunque producto se oculte. Deshabilitado no lee negocio. |
| request_insert_buyer, L155–159 | WITH CHECK miembro habilitado, comprador=auth.uid, partes distintas, pending y decided_at nulo. | Segunda defensa tras trigger de inserción; disponibilidad y vendedor auténtico provienen de ese trigger, no solo de esta política. |
| request_decide_seller, L161–166 | USING vendedor habilitado y estado anterior pending; WITH CHECK mismo vendedor y nuevo accepted/rejected. | Comprador/tercero no decide; no reabre ni reescribe una resuelta. Trigger protege partes/fecha. |

No hay política/grant de escritura para anónimo, de borrado comercial ni de
actualización de productos/membresías. Los errores por acceso directo deben
traducirse a respuestas seguras de API; el SQL no proporciona por sí solo el
404 uniforme para solicitud ajena/inexistente ni mensajes por campo.

## Triggers y funciones privilegiadas

Las cuatro funciones son SECURITY DEFINER, con `search_path=''` y referencias
explícitas a tablas/esquemas. No hay SQL dinámico ni argumentos de identificador
de objeto. El propietario no se fija con ALTER OWNER: será el creador efectivo
al aplicar, **aún desconocido**. No asumir que sea postgres ni otorgar bypass al
runtime. La revisión debe determinar un dueño controlado con permisos suficientes
para las comprobaciones internas; cambiar owner/FORCE RLS sin evaluar su efecto
podría impedir leer la habilitación del oferente o el producto desde el trigger.

| Función / líneas | Responsabilidad | EXECUTE para roles comerciales |
|---|---|---|
| is_demo_member(), L56–63 | Comprueba auth.uid no nulo y enabled de miembro propio. STABLE. | Revocado PUBLIC/anon/authenticated y concedido solo authenticated, L115–116. |
| product_owner_is_enabled(uuid), L89–95 | Comprueba solicitante habilitado y existencia de oferente habilitado. STABLE. | Misma revocación y grant selectivo, L117–118. No devolver membresía completa. |
| guard_request_insert(), L65–87 | Valida habilitación, bloquea producto FOR SHARE, rechaza oculto/autocompra/oferente deshabilitado; deriva partes, pending, creación y fecha de decisión nula. | Revocado a PUBLIC/anon/authenticated, L119; uso controlado como trigger L122–123, no RPC comercial. |
| guard_request_decision(), L97–113 | Comprueba vendedor habilitado, OLD pending y NEW accepted/rejected; impide cambiar identidad, producto, partes, clave y creación; fija decided_at. | Revocado a PUBLIC/anon/authenticated, L120; trigger BEFORE UPDATE L124–125. |

Revocar EXECUTE a PUBLIC en la misma transacción evita dejar el permiso
predeterminado abierto tras crear funciones. SECURITY DEFINER utiliza los
privilegios del propietario; revisar propietario, ACL efectiva e herencia
antes de habilitar datos. No cambiar esas propiedades en esta tarea.
[Referencia CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html).

Esquema privado L5–7: revoca ALL a PUBLIC/anon/authenticated y concede solo USAGE
a authenticated, sin CREATE. USAGE permite resolver helpers en políticas; no
equivale a exponerlos como RPC. `supabase/config.toml` declara únicamente
`schemas=["public"]`: exclusión local observada. No demuestra configuración
remota. **Bloqueo de aprobación:** confirmar que unimarket_private no se expone
en Data API y que no hay grants heredados adicionales. Si se expusiera,
product_owner_is_enabled(uuid) permitiría consultar un booleano por UUID desde
authenticated; su exclusión de API es parte de la defensa requerida.

## Concurrencia e idempotencia: diseño, sin prueba de ejecución

UNIQUE comprador/clave (L41) limita filas del mismo intento. No implementa una
respuesta idempotente HTTP: Express debe autenticar/habilitar, buscar intento
propio y comparar producto antes de consultar disponibilidad. Si ya existe,
devuelve el mismo resultado sin INSERT, incluso tras ocultación; mismo intento
con otro producto es conflicto, no sustitución. Solo intento nuevo comprueba
catálogo e inserta. Un fallo de lectura no se interpreta como ausencia.

El trigger de INSERT comprueba disponibilidad **antes** de que un nuevo INSERT
resuelva su colisión de unicidad: reenviar SQL a ciegas o hacer upsert no sustituye
ese orden de API. Tras carrera o respuesta incierta debe releerse primero el
intento propio bajo JWT/RLS. Historial no depende de SELECT sobre el producto,
por lo que no necesita abrir productos ocultos a compradores/terceros.

FOR SHARE (L74) protege la fila de producto durante la inserción frente a cambio
concurrente de disponibilidad; no bloquea las filas de membresía. No se garantiza
revocación instantánea de habilitación frente a operaciones ya en curso ni se
inventa una política temporal. El comportamiento concurrente debe medirse.

La actualización condicional a pending, la política y el trigger de decisión
constituyen defensa para una única transición final. Aislamiento y revaluación
de filas tras esperas deben comprobarse con dos decisiones incompatibles reales;
el resultado puede exigir releer/gestionar conflicto o error de serialización,
no asumir siempre éxito de ambas. Repetición compatible devuelve lectura sin
UPDATE y conserva decided_at. [Aislamiento PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html).

No se ejecutaron pruebas simultáneas, JWT/PostgREST ni SQL aislado en esta revisión.
T013 contempla pruebas efímeras; T035–T037 pruebas remotas tras T034. Son trabajo
posterior, no evidencia obtenida por T004.

## Discrepancias y límites pendientes

| ID de revisión | Hallazgo y evidencia | Estado / resolución requerida |
|---|---|---|
| SQL-R01 — alta | L20 usa numeric(12,2), que convierte/redondea a la escala declarada antes del CHECK. Por análisis del tipo, 1.239 puede convertirse en 1.24 y -0.001 en 0.00, que cumple >=0. No equivale a rechazar entrada con precisión excesiva ni todo negativo original. Ejemplos sintéticos inferidos, no ejecutados. | **Bloquea aprobación del candidato respecto al contrato estricto y acceso directo.** Validación futura de API debe rechazar sin persistir, pero no basta para Data API directa. Requiere decisión/revisión separada de cómo garantizar la invariante en base y pruebas antes de aprobar; no modificar SQL ni inventar redondeo comercial aquí. |
| SQL-R02 — media | L17–21 usan btrim sin conjunto explícito de caracteres; el contrato/modelo dicen trim/blanco sin acordar semántica uniforme. No se debe suponer equivalencia con trim de JavaScript, conteo UTF-16 o límite en bytes. | **Límite bloqueado para aprobación uniforme.** Acordar caracteres considerados blancos y longitud (caracteres SQL frente al cliente); probar tabulaciones/saltos y caracteres no BMP antes de implementar validadores. No ampliar ni cambiar política de texto unilateralmente. |
| SQL-R03 — control externo | Propietario efectivo/ACL heredadas de cuatro definer y configuración de esquemas expuestos no verificables desde el SQL ni config local. | **Pendiente de operador/revisión T006** con evidencia del destino dedicado; no suponer propietario ni cambiar roles. |
| SQL-R04 — control externo | Historial/collisions, versión real, auth.uid, privilegios y roles del proyecto remoto desconocidos. | T005 completada por resultado manual recibido el 2026-11-26; el dry-run no demuestra RLS/triggers ni resuelve SQL-R01/R02. Metadatos del destino/historial aún no verificados por esta revisión. Aplicación remota permanece sin autorización. |

La conversión de escala antes de almacenar un numeric está documentada en
[tipos numéricos PostgreSQL 17](https://www.postgresql.org/docs/17/datatype-numeric.html).
La semántica de btrim por defecto elimina espacios de los extremos, no una
definición comercial general de blanco; véase
[funciones de texto PostgreSQL 17](https://www.postgresql.org/docs/17/functions-string.html).

Los límites 1–160/5000/80/200, numeric(12,2), categoría libre y precio sin moneda
se **confirman solo como contenido del candidato**, no como decisiones ratificadas.
Permanecen pendientes de confirmación técnica/humana. No se fija moneda,
redondeo, retención, caducidad, cancelación, bloqueo institucional ni pagos.
No hay imágenes, chat o pasarela de pago en este recorrido.

## Trazabilidad de la revisión

| ACC de T004 | Defensa inspeccionada / comprobación todavía pendiente | RF → HU → CA |
|---|---|---|
| ACC-03 | Membresía y políticas habilitadas; validar denegación real por actor. | RF-06 → HU-03 → CA-06 |
| ACC-06 | Default owner, grant por columna y CHECK RLS; probar suplantación. | RF-07 → HU-04 → CA-07; RF-06 → HU-03 → CA-06 |
| ACC-08 | Política de catálogo/trigger y habilitación de oferente; probar ocultos/deshabilitados. | RF-10 → HU-06 → CA-10; RF-22 → HU-13 → CA-22; RF-06 → HU-03 → CA-06 |
| ACC-10/11 | Partes distintas/derivadas y columnas protegidas; probar autocompra/suplantación. | RF-22 → HU-13 → CA-22; RF-06 → HU-03 → CA-06 |
| ACC-12 | Unicidad y orden de relectura futuro; probar reenvío y producto ocultado. | RF-22 → HU-13 → CA-22 |
| ACC-15/16 | Vendedor pendiente/estado final, trigger y actualización condicional futura; probar concurrencia. | RF-23 → HU-14 → CA-23; RF-06 → HU-03 → CA-06 |
| ACC-17 | RLS participantes e historia independiente de producto; probar tercero con ID. | RF-32 → HU-17 → CA-32; RF-06 → HU-03 → CA-06 |
| ACC-19 | Referencias RESTRICT, columnas y estado inmutables; probar intentos incompatibles. | RF-22 → HU-13 → CA-22; RF-23 → HU-14 → CA-23; RF-06 → HU-03 → CA-06 |

Esta matriz acredita inspección de defensas, **no aprobación de los ACC/CA**.
Los 54 RF, 29 HU y 54 CA originales, y el backlog de 47 RF, se conservan.

## Verificaciones realizadas y parada

Se ejecutaron comprobación de prerrequisitos de Spec Kit, conteo de checklist,
lectura estática de las fuentes indicadas, numeración/búsqueda del SQL,
`git rev-parse --git-dir`, revisión de `.gitignore` y hashes SHA-256.
Consulta de documentación pública PostgreSQL; no se accedió a un proyecto.
No se ejecutaron `npm test`, `verify`, preview, CLI Supabase, SQL ni navegadores.
No se instalaron paquetes ni se escribió código. Archivos privados de entorno
no abiertos, leídos, modificados ni impresos.

Únicos cambios de esta intervención: este informe y registro/estado T004 en
tasks.md. Hashes del SQL, modelo, constitución y backlog conservados. No se
modifican contratos, arquitectura, código o migración. Hooks before/after no
presentes: `.specify/extensions.yml` ausente.

**T004 completada como informe con bloqueos explícitos. T005/T006/T034 pendientes;
T062 sin completar.** No se registra una decisión humana ni un resultado de
dry-run que no existe. Detenerse aquí; cualquier resolución del candidato,
preview o implementación posterior exige su intervención correspondiente.

## T006 — expediente para revisión humana, 2026-11-26

Dependencia T005 satisfecha por [resultado manual filtrado](002-dry-run.md):
salida 0 y coincidencia local del argumento, sin SQL aplicado. Esta sección
presenta observaciones para decisión humana, **no registra una aprobación que
aún no se ha dado**. No se ejecutó conexión o SQL; no se alteró el candidato.

Revisión identificada: 20261125000100_product_purchase_requests.sql, SHA-256
62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.
Hash actual comprobado localmente; coincide con T004. Las líneas de T004 siguen
vigentes. Config local ya usa local_smtp deshabilitado, compatible con CLI3;
esa corrección no resuelve las observaciones del SQL.

### Decisiones/evidencias que requieren aprobación antes de aplicar

| Punto | Qué debe revisar/decidir la persona autorizada | Estado actual |
|---|---|---|
| SQL-R01, precio | Definir y aprobar una corrección que rechace entrada negativa y precisión no representable antes de perderla por conversión numeric(12,2), también por acceso directo. No aprobar redondeo silencioso ni confiar solo en UI/API. Tras corregir: nueva revisión, pruebas adecuadas y nuevo preview si cambia el candidato. | Bloqueante para aprobación del candidato; sin corrección autorizada o aplicada aquí |
| SQL-R02, texto/límites | Acordar blancos/trim y longitud uniforme entre SQL/TypeScript, incluyendo tabulaciones, saltos y Unicode; confirmar límites técnicos 160/5000/80/200 y representación decimal. No se decide moneda o catálogo administrativo por esta revisión. | Decisión técnica pendiente |
| SQL-R03, funciones/esquema | Confirmar dueño efectivo de las cuatro SECURITY DEFINER, permisos mínimos, search_path vacío y EXECUTE solo de helpers necesarios; esquema unimarket_private excluido de Data API, sin grants heredados que amplíen acceso. | Evidencia efectiva del destino pendiente, no inferida de config local |
| SQL-R04, destino/historial | Confirmar proyecto dedicado, versión PostgreSQL y objetos/historial compatibles; correlacionar candidata revisada con plan del dry-run filtrado y confirmar que no añade seeds u otras migraciones. La etiqueta production del proyecto base no cambia su dedicación exclusiva a desarrollo. | Preview recibido; detalle/compatibilidad y aprobación pendientes |
| Permisos e invariantes | Revisar grants por columna/RLS de las tres tablas, dueño/partes derivados, prohibiciones anónimas/autoactivación, FK RESTRICT, triggers y acceso solo a participantes; ninguna clave privilegiada en negocio. | Revisado estáticamente en T004; sin prueba remota |
| Reintentos/concurrencia | Confirmar lectura previa por comprador/clave, devolución sin INSERT tras ocultación, conflicto por otro producto, y decisión única sin reabrir ni reescribir fecha. Aprobar plan de pruebas con casos positivos/negativos; no afirmar que el dry-run los ejecutó. | Diseño trazado, implementación y pruebas posteriores pendientes |
| Datos/pruebas operativas | Acordar responsable, cuentas/fixtures sintéticos, preparación y limpieza revisadas, evidencia de aplicación separada y pruebas directas JWT/RLS antes de demo. No introducir panel administrativo ni usar producción/otro curso. | Preparación externa T034 y permisos de prueba pendientes |
| Alcance permitido tras T006 | Registrar si se permite continuar solo con implementación offline/dobles y bajo qué observaciones, o si se requiere corregir/revisar primero el candidato. Separar esa decisión de cualquier permiso para aplicar SQL. | Sin decisión humana explícita todavía |

El cambio de un candidato exige identificar su nueva revisión: no se mantiene
una aprobación sobre un hash anterior ni se marca un nuevo SQL como probado
con el preview recibido de esta versión. No se ejecuta ni se propone comando
de aplicación en este expediente. Los 54 RF/29 HU/54 CA, 21 ACC y backlog de
47 RF siguen intactos; fase 1 no incluye chat, pasarela o imágenes.

### Registro de decisión humana (aún pendiente)

- Revisor/autoridad: no identificado nominalmente en la comunicación recibida;
  no se inventa nombre ni firma.
- Resultado: **pendiente de aprobación/rechazo/solicitud de corrección explícita**.
- Observaciones abiertas: SQL-R01/R02 y verificaciones SQL-R03/R04.
- Continuación permitida: ninguna nueva tarea dependiente iniciada en este turno.
- Autorización de aplicación: **no concedida**. No deducirla del cierre T005.

T006 continúa sin marcar; T007 y otras dependientes no se desbloquean por este
expediente. Registrar la respuesta humana con revisión identificada y alcance
permitido antes de cambiar ese estado. Incluso una futura revisión favorable
para continuar offline no concede aplicación, despliegue o preparación remota.


## T006 — decisión humana registrada, 2026-11-26

Autoridad: solicitante del proyecto, mediante instrucción expresa en esta sesión;
no se inventa nombre ni firma. Revisión identificada: candidata
`20261125000100_product_purchase_requests.sql`, SHA-256
`62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708`.
Resultado: **T006 completa como revisión de políticas**. Esta decisión prevalece
sobre el estado pendiente de los apartados históricos; no certifica SQL corregido,
permisos efectivos ni pruebas remotas.

| Punto | Regla aprobada | Trabajo pendiente antes de aplicar |
|---|---|---|
| SQL-R01, precio | Aceptar precios no negativos representables exactamente en centavos. `1.230` equivale a `1.23`; `1.231` y valores negativos se rechazan antes de cualquier redondeo. No redondeo silencioso. | Corregir/verificar validación antes de perder precisión en API y base, incluido acceso directo. El actual numeric(12,2) no garantiza el rechazo de la entrada original. Probar casos aprobados y negativos, sin persistencia para inválidos. |
| SQL-R02, textos | Recortar solo espacio ASCII U+0020 al inicio/final y rechazar resultado vacío. Límites tras recorte, contando puntos de código Unicode: title 160, description 5000, category 80, condition_description 200; mínimo 1. No sustituir por trim general de JavaScript ni contar unidades UTF-16/bytes. | Implementar/contrastar normalización y conteo uniformes en API/base; el candidato comprueba btrim pero aún no normaliza el valor almacenado. Tabs/saltos/otros espacios no se incorporan al conjunto de recorte. |
| SQL-R03, permisos/funciones | Permisos mínimos de tabla/columna, sin acceso anónimo; revisar ACL/herencia, dueño de las cuatro SECURITY DEFINER, search_path vacío, EXECUTE selectivo y esquema privado fuera de Data API. Ninguna clave privilegiada para omitir RLS. | Verificar acceso efectivo y exposición del destino; corregir lo necesario y probar actores autorizados/denegados antes de aplicar/habilitar. Esa verificación no ocurrió aquí. |
| SQL-R04, preview/historial | Aceptar T005 únicamente como dry-run manual reportado con salida 0 y argumento coincidente, sin SQL aplicado. | La salida filtrada no permitió confirmar detalle del dry-run, operaciones pendientes, correspondencia exacta del plan con el hash ni historial remoto/colisiones. No inferir compatibilidad de objetos, roles o versión remota. |

Continuación autorizada: exclusivamente T007 local/offline con dobles, dadas
T006 y T045 satisfechas. No se autoriza corregir/modificar/ejecutar SQL en esta
intervención, conexión, despliegue o T034. La corrección de la candidata requerirá
nueva revisión identificada, pruebas pertinentes y preview autorizado de la
revisión nueva; el resultado previo no se traslada a otro hash. Aplicación remota
requiere autorización separada explícita y controles anteriores resueltos.

Sin modificación ni ejecución SQL, conexión Supabase o lectura de archivos privados.
54 RF, 29 HU, 54 CA, 21 ACC y backlog de 47 RF conservados. Aprobación de políticas
no equivale a cumplimiento de criterios funcionales ni aprobación de aplicación.

## Seguimiento local T067/T068 — 2026-11-26

El solicitante autorizó corregir SQL-R01/R02 conforme a estas políticas y probar
solo en PGlite. Nueva candidata SHA-256:
`fd1cc09d6fc1fe75634c7405d9073eb3c9ffe7e1242b4542bea9f8128b548396`.
[Corrección y evidencia local](067-068-correccion-validacion-sql.md): numeric sin
escala fija valida antes de normalizar, trigger INVOKER almacena recorte U+0020,
permisos no ampliados; 67 resultados correctos, cero fallidos, salida 0.
T006 sigue completa como revisión de políticas; no representa aprobación humana
de esta nueva revisión ni autorización remota. SQL-R03/R04 remotos y un nuevo
preview autorizado permanecen pendientes; T005 de salida filtrada corresponde
al hash anterior y no prueba detalle de operaciones ni historial del nuevo.
