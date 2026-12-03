> Estado vigente del lote 2026-11-26: T026 completa localmente: 58 contratos reales correctos. Ver [lote local](014-lote-local.md). Los estados parciales que siguen son históricos.

# T010 — preparación de contratos de solicitudes

Fecha: 2026-11-26. **Completa como preparación; verificación HTTP con router real
pendiente en T026**. Dependencia T007 satisfecha, Jest disponible por T045.
No se implementó ni ejecutó createRequestRouter, casos de uso o persistencia.

Prerrequisitos Spec Kit: funcionalidad activa 002-first-delivery. Checklist
requirements.md: 16/16 completo, sin cambios. Hooks before/after ausentes:
.specify/extensions.yml no existe. Solo T010 cambia de estado en este turno.

## Artefactos preparados

| Archivo | Contenido real |
|---|---|
| tests/fixtures/requests.mjs | 58 escenarios inmutables, actores A/B/C, UUID y bearer exclusivamente sintéticos; matriz caso/ACC/RF/HU/CA; entradas, estados, fechas, secuencia de llamadas y snapshots esperados. Doble de puerto con respuestas fijas inyectadas y diario aislado; sin autorización, idempotencia, máquina de estados o base de datos implementadas. |
| tests/helpers/request-assertions.mjs | Aserciones reutilizables: DTO de ocho campos, participante auténtico, estado/fecha, error uniforme/no-store, orden de puertos, actor/JWT, cuerpos mínimos, UPDATE condicionado, escrituras/snapshots y manejo explícito de resultado incierto. Fallos con mensajes estáticos, sin reproducir contenido observado. |
| tests/requests-contract.test.mjs | 65 comprobaciones de preparación con fixtures y alteraciones deliberadas para demostrar que las aserciones detectan incumplimientos. Declara 58 TODO explícitos para T026. No importa router, harness, SDK, configuración privada o casos de uso reales; no realiza HTTP. |

El vocabulario de puertos es de pruebas: T022–T026 definirán/adaptarán la inyección
real sin alterar los criterios. Las observaciones sintéticas prueban las aserciones,
no el comportamiento de una API. No se montó un router con respuestas comerciales
falsas ni se trató la ausencia de importación como prueba negativa.

## Matriz preparada

| Grupo | Casos/reglas previstas | ACC |
|---|---|---|
| 24 envíos | Nuevo 201; reintento 200 sin INSERT; reintento tras ocultación o resolución; misma clave/otro producto 409; autocompra 403; clave nueva/producto oculto 404; indisponibilidad durante escritura; lectura previa fallida; relectura ante respuesta incierta; anónimo/deshabilitado; obligatorios/UUID y campos protegidos/desconocidos | 09,10,11,12,19,20 |
| 23 decisiones | Aceptar/rechazar por propietario; repetición compatible sin cambiar fecha; conflicto incompatible; UPDATE sin filas con relectura compatible/incompatible; comprador 403, tercero/inexistente 404; UUID inválido; status requerido/enum y campos adicionales rechazados | 13,14,15,16,17,19,20 |
| 6 detalles | Comprador/propietario autorizados; historia tras ocultación sin leer producto; tercero/inexistente con mismo 404; UUID inválido | 17,20 |
| 5 listados | Enviadas/recibidas, vacío, direction ausente/inválido; participantes, orden descendente y repetibilidad con empate por id | 17,20 |

Orden preparado para envío: autorizar → buscar intento por comprador/clave →
devolver existente o conflicto sin disponibilidad/INSERT; solo un intento nuevo
consulta producto y escribe. Fallo de lectura no permite escribir. Ante colisión
o resultado incierto, releer el intento propio antes de repetir; no hay segundo
INSERT ni upsert. Caso send-uncertain usa estado final desconocido y exige
outcomeUnknown como observación interna de prueba: **no declara cero efectos**
ni modifica el DTO público de errores 503.

Decisión: cuerpo solo status, propietario y pending condicionan UPDATE; repetir
conserva fechas y referencias. Los dos casos updateReturnsNoRows preparan relectura
tras una decisión concurrente compatible/incompatible. El snapshot final es una
expectativa sintética del cambio concurrente, no una prueba de concurrencia ejecutada
ni afirmación de que la propia actualización modificó la fila. El contador UPDATE
registra intentos del puerto. Concurrencia real sigue en T037.

Las denegaciones/reintentos/lecturas no producen escrituras nuevas; se comparan
snapshots completos, no solo recuentos. INSERT admite solo producto/clave; UPDATE
solo status, con propietario y estado pendiente. Las aserciones detectan cambios
en partes, producto, fechas, estado final, cuerpo extra, JWT/actor y cantidad de
llamadas. Para anónimo sin bearer no se espera siquiera invocar el puerto de Auth.

Listados verifican conjunto autorizado sin duplicados, direction, creación
descendente y desempate por id consistente/repetible sin inventar dirección
ascendente/descendente no documentada. Solicitud histórica no requiere consultar
un producto oculto; no se amplía RLS de catálogo para enriquecer su presentación.

| ACC | Pares canónicos RF/HU/CA conservados |
|---|---|
| 09,12 | RF-22/HU-13/CA-22 |
| 10,11 | RF-22/HU-13/CA-22; RF-06/HU-03/CA-06 |
| 13,14,16 | RF-23/HU-14/CA-23 |
| 15 | RF-23/HU-14/CA-23; RF-06/HU-03/CA-06 |
| 17 | RF-32/HU-17/CA-32; RF-06/HU-03/CA-06 |
| 19 | RF-22/HU-13/CA-22; RF-23/HU-14/CA-23; RF-06/HU-03/CA-06 |
| 20 | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |

## Verificaciones ejecutadas

| Comando/comprobación | Resultado observado |
|---|---|
| node --check tests/fixtures/requests.mjs | Correcto, repetido tras ajustes |
| node --check tests/helpers/request-assertions.mjs | Correcto, repetido tras ajustes |
| node --check tests/requests-contract.test.mjs | Correcto, repetido tras ajustes |
| npm run test:jest:list | Descubre cinco suites, incluida requests-contract, sin router |
| Primera ejecución npm run test:jest | 270 correctas, 2 fallos de preparación y 150 TODO; una alteración de prueba mantenía el mismo actor en los casos que ya usaban C |
| Tras corrección y ampliación de UUID/atributos/orden | 274 correctas, cero fallos, 152 TODO |
| Tras completar casos UPDATE sin filas/relectura | **276 correctas, cero fallos, 154 TODO; 5 suites correctas** |
| Inventario y traza local | 24 send + 23 decision + 6 detail + 5 list = 58; once ACC y sus RF/HU/CA comprobados contra spec.md |

El fallo inicial se corrigió eligiendo un actor realmente distinto para cada
alteración y diferenciando autorización de acceso a datos; no se relajó la
comprobación de actor/JWT ni se atribuyó el fallo a una regla comercial ejecutada.
Los 276 resultados correctos son 65 de preparación T010 más 211 anteriores.
Los 154 TODO son 58 T026, 73 T020 y 23 T066: **no ejecutados ni aprobados**.
Jest emite la advertencia esperada de VM Modules experimental. Su wrapper compila
API/fixture TS con configuración sintética. La regresión T007 solo usa SDK con
transporte doble y HTTP técnico en loopback, sin servicios externos.

## Parada y verificaciones futuras

T026 deberá sustituir los TODO por ejecución íntegra con createRequestRouter real,
el harness T007 y casos de uso/puertos dobles adecuados, recogiendo observaciones
reales del router y del doble. No necesita T027. Preparación, muestras sintéticas,
skips o fallos de importación no satisfacen aceptación funcional.

Al integrar T026 habrá que compatibilizar el traductor común con el diagnóstico
de campos protegidos/desconocidos mediante nombres fijos seguros, sin valores ni
eco arbitrario de claves recibidas, como ya se registró para productos. No se
modifica ese helper productivo aquí ni se asegura que el router inexistente pase.
RLS/persistencia/concurrencia reales mantienen T034–T037 y sus autorizaciones.

Sin lectura de .env/!.env.example, servicios externos, paquetes instalados,
navegador, CLI, SQL o migraciones; no se ejecutan npm test/verify. Ninguna fuente
productiva o SQL se modifica. Se conservan 54 RF/29 HU/54 CA y backlog de 47 RF.
T026/T034/T062/T066 permanecen pendientes. Siguiente tarea pendiente habilitada
en orden: **T011**, no iniciada en esta intervención.
