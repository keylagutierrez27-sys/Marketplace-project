> Estado vigente del lote 2026-11-26: T012 completa localmente: 31 casos de uso reales correctos, con puertos dobles. Ver [lote local](014-lote-local.md). Los estados parciales que siguen son históricos.

# T012 — pruebas de solicitudes preparadas; aceptación pendiente

Fecha: 2026-11-26. **T012 permanece sin marcar**. T007, su dependencia declarada,
está completa. Se preparó lo posible sin implementar M04: los criterios exigen
probar reglas/casos de uso reales con puertos falsos, todavía inexistentes.
La preparación y las pruebas de aserciones no acreditan ese comportamiento.

## Archivos y alcance realizados

| Artefacto | Contenido real |
|---|---|
| tests/helpers/purchase-request-rule-contract.mjs | Inventario inmutable de 31 casos, trazas y aserciones reutilizables de resultado, participantes, orden de puertos y efectos. Función para registrar pruebas futuras con enlace a casos de uso reales, no invocada aquí. Reutiliza fixtures/observadores ya preparados por T010, sin modificarlos. |
| tests/purchase-request-rules.test.mjs | 36 comprobaciones de preparación: matriz, puertos falsos aislados y sensibilidad de aserciones ante resultados/actores/orden/estado incorrectos. Declara 31 TODO de reglas reales, sin importarlas ni sustituirlas por una implementación falsa. |

Los resultados se expresan como created/existing/resolved/read/listed y errores
semánticos de prueba, sin considerar HTTP/no-store como demostración de reglas.
El enlace futuro debe invocar el dominio/caso de uso real con proveedores dobles;
solo puede proyectar resultados/errores conocidos. No puede orquestar la regla,
fabricar respuestas esperadas o convertir una importación fallida en denegación.
Los puertos actuales solo registran argumentos y devuelven respuestas fijas
inyectadas; no implementan autorización, idempotencia ni persistencia.

## Cobertura preparada

| Casos | Criterios conservados |
|---|---|
| Nuevo, autocompra, producto oculto/oferente deshabilitado, indisponibilidad al escribir | Disponibilidad, propietario/partes auténticos y denegación sin efecto indebido: ACC-08/09/10/11 |
| Misma clave/producto, producto ocultado después del primer envío, solicitud ya resuelta, misma clave/otro producto | Identidad/habilitación → intento propio comprador/clave → devolución/conflicto sin catálogo/INSERT: ACC-12/19 |
| Lectura previa fallida, recuperación tras respuesta incierta, resultado todavía incierto | Fallo de lectura no permite escribir; releer antes de repetir; no afirmar cero efectos de escritura incierta: ACC-12 |
| Clave distinta para mismo comprador/producto | Otro intento permitido, sin inventar unicidad comprador/producto: ACC-09/12/19 |
| Aceptar/rechazar, repetición compatible, conflicto y UPDATE sin filas con relectura | Decisión definitiva, partes/fecha inmutables y control de carrera: ACC-13/14/16/19 |
| Comprador/tercero que decide, consulta de comprador/propietario/historia, listas propias | Participante auténtico, lectura restringida y no revelar solicitud ajena: ACC-15/17 |

El resultado preparado no admite acuerdos, pagos o datos adicionales: no se
genera acuerdo final ni venta por aceptar una solicitud. Las operaciones/llamadas
de escritura deben coincidir exactamente con el caso; se comprueba actor/JWT,
búsqueda por comprador/clave, identidad del producto/solicitud, cuerpo mínimo y
UPDATE condicionado al propietario y pending. Los snapshots detectan cambios
indebidos; un resultado incierto exige declaración interna outcomeUnknown y no
un falso estado final sin efectos.

La preparación de puertos/observaciones no acredita ejecución concurrente,
persistencia ni RLS; esas pruebas conservan T034–T037 y sus autorizaciones.
Las cuentas y valores usados son sintéticos, sin credenciales reales.

| ACC | RF/HU/CA canónicos conservados |
|---|---|
| 08 | RF-10/HU-06/CA-10; RF-22/HU-13/CA-22; RF-06/HU-03/CA-06 |
| 09,12 | RF-22/HU-13/CA-22 |
| 10,11 | RF-22/HU-13/CA-22; RF-06/HU-03/CA-06 |
| 13,14,16 | RF-23/HU-14/CA-23 |
| 15 | RF-23/HU-14/CA-23; RF-06/HU-03/CA-06 |
| 17 | RF-32/HU-17/CA-32; RF-06/HU-03/CA-06 |
| 19 | RF-22/HU-13/CA-22; RF-23/HU-14/CA-23; RF-06/HU-03/CA-06 |

## Verificaciones reales

| Comando/comprobación | Resultado observado |
|---|---|
| Prerrequisitos Spec Kit | Funcionalidad activa 002-first-delivery |
| Checklist requirements.md | 16/16, cero pendientes, sin cambios |
| Inventario M04 | Solo README/public.ts; reglas/modelo y casos de uso T021–T024 aún no existen |
| node --check tests/helpers/purchase-request-rule-contract.mjs | Correcto |
| node --check tests/purchase-request-rules.test.mjs | Correcto |
| npm run test:jest:list | Descubre siete suites, incluida purchase-request-rules |
| npm run test:jest | **376 correctas, cero fallos, 246 TODO; siete suites correctas** |

Las 376 comprobaciones ejecutadas incluyen 36 de preparación T012 y 340
anteriores. Los 246 TODO son 31 de reglas de solicitudes, 61 de producto,
58 contratos T026, 73 T020 y 23 T066: **no ejecutados ni aprobados**.
Las muestras esperadas/alteradas solo prueban las aserciones. No se importan
casos de uso inexistentes ni se ejecuta la función de registro contra un doble
del propio negocio. Jest conserva la advertencia esperada de VM Modules.
El wrapper compila API/fixture TS con configuración sintética; la regresión
T007 utiliza solo proveedores dobles y HTTP técnico en loopback, sin servicios
externos. La nueva suite no realiza HTTP.

## Bloqueos y parada

T012 exige demostrar comportamiento real con puertos falsos, pero el modelo y
casos de uso se implementarán en T021–T024. T021 depende de T012 y T020: existe
otro bloqueo semántico de cierre T012 → implementación → verificación T012.
Se registra, sin cambiar dependencias ni extender implícitamente a T012 el
cierre de preparación expresamente aprobado para T008/T009/T010. Para cerrar
T012 hará falta resolver esa separación/orden conservando todas las pruebas.

**El ciclo T011–T017 debe corregirse antes de iniciar T017.** T017 conserva además
su dependencia T066. Esta intervención no cambia esa puerta, no marca T011 ni
implementa dominio para evitar el bloqueo. No se inicia ninguna otra tarea.

Siguiente tarea habilitada compatible con las restricciones actuales: **T014**,
dependiente de T008 ya completa. T013 está pendiente y requiere ejecutar SQL
efímero, expresamente prohibido en esta intervención; no se ejecutó. T011/T012
siguen pendientes de aceptación real. Ninguna tarea se desbloquea por un cierre
ficticio de esas pruebas.

Sin lectura de .env/!.env.example, servicios externos, paquetes, navegador,
CLI, SQL o migraciones; no se ejecutan npm test/verify. No se modifica código
productivo, SQL, dependencias o backlog. Conservados 54 RF/29 HU/54 CA y 47 RF
posteriores. Hooks before/after ausentes (.specify/extensions.yml no existe).
