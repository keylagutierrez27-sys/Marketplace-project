> Estado vigente del lote local 2026-11-26: T066 ejecutada con 23 contratos reales de acceso correctos; no Auth remoto. Ver [evidencia del lote](014-lote-local.md). Los estados previos que siguen son históricos.

# T008 — bloqueo local de la verificación de contratos

Fecha: 2026-11-26. **Estado vigente: T008 completa únicamente como preparación
de contratos/fixtures; T066 verificación HTTP pendiente.** El bloqueo y ajuste
que siguen son históricos; el cierre de preparación se registra al final. No se
implementó ni verificó sesión/guard real ni hay aceptación funcional por T008.

## Selección y criterio de aceptación

T008 es la primera tarea pendiente en el orden de tasks.md; su dependencia
declarada, T007, está completa. La tarea exige pruebas Jest/ESM de GET
/api/v1/session y del guard comercial: sesión válida/inválida, miembro no
habilitado, identidad no elegida por el cliente, errores/no-store y fallo de Auth
sin filtrar valores. Debe utilizar el harness de T007 y el router real con puertos
dobles; las denegaciones deben comprobar reglas, no errores de importación.

Traza de T008: ACC-01, ACC-02, ACC-03 y ACC-20; RF-03 → HU-02 → CA-03,
RF-06 → HU-03 → CA-06, RF-10 → HU-06 → CA-10, RF-32 → HU-17 → CA-32.
Esta revisión no acredita cumplimiento funcional de ninguno de esos criterios.

## Comprobaciones locales observadas

| Comprobación | Resultado real |
|---|---|
| Prerrequisitos Spec Kit | Funcionalidad activa specs/002-first-delivery. |
| Checklist requirements.md | 16/16 marcadores completos; cero pendientes, sin modificarlo. |
| Estado T007/T045 | Completas; fundamento HTTP y Jest disponibles. |
| Fuente apps/api/src/modules/users/presentation/session-routes.ts | No existe. |
| Emisión apps/api/dist/modules/users/presentation/session-routes.js | No existe. |
| tests/session-contract.test.mjs | No existe; no se crea una suite que simule el router comercial para aparentar aceptación. |
| Hooks before/after | .specify/extensions.yml ausente. |

Se inspeccionaron localmente tasks.md, contrato HTTP, especificación, plan,
modelo, constitución, harness, errores comunes, configuración Jest y fuentes
existentes de M01. Se usaron lectura/búsqueda y comprobación de existencia;
no se ejecutaron pruebas de sesión, petición HTTP ni consulta a un proveedor.
Un primer listado local en Python falló por codificación de salida cp1252 al
mostrar flechas; se repitió con salida ASCII segura y las comprobaciones de
dependencias/existencia terminaron correctamente. No afectó archivos.

## Dependencia circular identificada

- T008 exige verificar denegaciones usando el router real y prohíbe considerar
  una importación ausente como prueba de regla.
- T014 depende de T008 completa; define actor y puertos M01.
- T015 depende de T014 y T007; prepara adaptadores M01.
- T016 depende de T015, T008 y T007; implementa el caso de acceso/router real
  y ejecuta T008 hasta pasar.

Así, el cierre verificable T008 necesita T016, mientras T016 necesita el cierre
T008 a través de sus dependencias. El contrato reconoce que las pruebas se
redactan antes del router y se verifican con T016, pero la lista no distingue
preparación de pruebas y cierre de su aceptación. El harness resuelve la
dependencia de composición T027, no esta dependencia de implementación M01.

No se implementa T014/T015/T016 ni un router comercial ficticio dentro de T008.
No se agrega una suite omitida o fallida por ausencia de archivos como evidencia
de denegaciones. T008 permanece sin marcar y no se avanza a otra tarea.

## Resolución propuesta, no aplicada

Alinear el orden TDD: permitir que T008 registre pruebas preparadas antes de
M01 y que T014 pueda comenzar tras esa preparación; conservar la verificación
del contrato con router real como condición explícita de T016. Esto requiere
ajustar las dependencias/criterio de cierre del plan, conservando IDs y trazas;
no se realiza ese cambio de alcance en esta intervención de una sola tarea.

No se leyó .env ni el archivo literal !.env.example, no se conectaron servicios,
no se ejecutó/modificó SQL ni se instalaron paquetes. T005/T006 no se reabren;
T034/T062 continúan pendientes. Los 54 RF, 29 HU, 54 CA, 21 ACC y backlog de
47 RF se conservan; los archivos de requisitos y backlog no se modificaron.


## Resolución autorizada de dependencias — 2026-11-26

El solicitante autoriza separar preparación y verificación sin cambiar alcance.
T008 ahora prepara contratos, matriz de aceptación y fixtures sin router real;
T014 depende de esa preparación, T015 de T014/T007, T016 de T015/T008/T007.
Nueva T066 depende de T008/T016/T007 y ejecuta la suite completa con router/guard
reales, puertos dobles y harness T007; T017 y T027 dependen de T066. El ciclo
histórico no es un bloqueo vigente. Ninguna tarea se marca como ejecutada.

Evidencia exigida para cerrar T008: matriz caso/ACC/RF/HU/CA íntegra, fixtures
sintéticos, aserciones y preparación sintáctica/descubrimiento local verificables
sin cargar router ni entorno privado. No exige HTTP antes de la implementación
ni equivale a cumplimiento de ACC. No se eliminan casos negativos/positivos.

Evidencia exigida para cerrar T066: router/guard reales de T016 bajo /api/v1,
puertos dobles, todos los casos de T008 ejecutados/correctos sin skips/TODO,
DTO/errores seguros, no-store y denegaciones antes de invocar puerto comercial;
red/Auth distinto de credenciales inválidas. Sin composición final ni proveedor
real; registrar aquí comandos/resultados cuando se ejecuten. RLS remoto y E2E
permanecen en sus tareas y no se sustituyen por esta comprobación local.


## T008 — preparación ejecutada y completada, 2026-11-26

Alcance autorizado: solo preparación tras T007 completa. Checklist requirements.md
16/16, cero pendientes, sin cambios; prerrequisitos identifican feature 002.
La separación aprobada permite cerrar esta preparación sin router; no se ejecuta
T066, no se importa createSessionRouter ni se implementa M01/T014–T016.

### Artefactos preparados

| Archivo | Contenido real |
|---|---|
| tests/fixtures/session.mjs | 23 escenarios inmutables, dos identidades UUID sintéticas, bearers opacos sintéticos no JWT, matriz ACC/RF/HU/CA y resultados esperados. Dobles aislados verifyIdentity/readMembership/executeBusiness con registro de orden/argumentos y fallos categorizados; nunca routers o respuestas HTTP comerciales simuladas. |
| tests/helpers/session-assertions.mjs | Aserciones reutilizables de estado, no-store, DTO propio, mensajes estáticos seguros, orden identidad → membresía → negocio, JWT por petición, cero invocaciones comerciales al denegar y ausencia de llamadas duplicadas/desconocidas. Los fallos no reproducen respuestas/bearers observados. |
| tests/session-contract.test.mjs | 33 comprobaciones Jest de preparación: integridad/trazas de matriz, fixtures y aislamiento de dobles, fallos sintéticos y pruebas que alteran observaciones para demostrar que las aserciones rechazan incumplimientos. Además declara 23 TODO identificados explícitamente como contratos HTTP futuros T066. |

Los nombres de puertos de las fixtures son vocabulario de prueba, no contratos
productivos ya implementados. T014 definirá los puertos de M01 y T016/T066
adaptarán su inyección conservando las observaciones y aserciones de aceptación.
Los valores esperados y las entradas alteradas de las pruebas de aserciones no
son evidencia de respuestas de una API. No se sustituyó el router bajo prueba.

### Matriz de escenarios → aceptación → fuentes originales

| Escenarios | Regla preparada | ACC |
|---|---|---|
| S01–S02 | Sesión propia de A/B habilitados, aislamiento de identidad | 01,20 |
| S03–S04 | Consulta del propio estado enabled=false para no habilitado/deshabilitado | 03,20 |
| S05 | Identidad verificada por proveedor distinta del contenido aparente del bearer | 02,20 |
| S06–S09 | Ausente, esquema mal formado, inválido y expirado: 401 | 02,20 |
| S10–S11 | Fallo de Auth/membresía: 503, distinto de credenciales inválidas | 02,20 |
| S12 | Excepción inesperada: 500 seguro | 02,20 |
| G01–G02 | Guard permite actor A/B habilitado y entrega actor verificado al puerto técnico | 01,20 |
| G03–G05 | Ausente/inválido/expirado: 401, cero invocaciones comerciales | 02,20 |
| G06–G07 | No habilitado/deshabilitado: 403, cero invocaciones comerciales | 03,20 |
| G08 | user_id/role/enabled falsos no habilitan acceso | 02,03,20 |
| G09–G10 | Auth/membresía inaccesible: 503, cero invocaciones comerciales | 02,20 |
| G11 | Excepción inesperada: 500 sin detalle privado ni invocación comercial | 02,20 |

Cada caso incluye no-store y DTO/error mínimo seguro. G07 conserva relación after
G01: T066 deberá reutilizar el guard entre acceso habilitado y deshabilitación
con el mismo bearer para comprobar verificación vigente por petición, sin caché
de habilitación. El 204 de G01/G02 es la respuesta prevista de un callback técnico
del harness, no un endpoint de negocio nuevo ni una respuesta GET /session.

| ACC | Pares RF/HU/CA exactos de la matriz canónica |
|---|---|
| ACC-01 | RF-03/HU-02/CA-03 |
| ACC-02 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06 |
| ACC-03 | RF-06/HU-03/CA-06 |
| ACC-20 | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |

Los casos preparan solo la parte de sesión/guard: login/logout de interfaz,
autoactivación por Data API, persistencia, caché comercial y RLS remoto conservan
sus tareas originales. Ningún RF/HU/CA ni ACC se declara cumplido por este cierre.
54 RF/29 HU/54 CA y backlog de 47 RF intactos.

### Verificaciones realmente ejecutadas

| Comando | Resultado |
|---|---|
| node --check tests/fixtures/session.mjs | Sintaxis correcta |
| node --check tests/helpers/session-assertions.mjs | Sintaxis correcta |
| node --check tests/session-contract.test.mjs | Sintaxis correcta |
| npm run test:jest:list | Descubre session-contract.test.mjs y las dos suites existentes; no requiere router |
| npm run test:jest | 3 suites correctas; 61 pruebas ejecutadas/correctas (33 preparación T008 + 28 regresión); 23 TODO explícitos T066, sin ejecución HTTP comercial |

Tras reforzar aserciones contra llamadas duplicadas/desconocidas y relación
G01/G07, se repitió Jest: mismo resultado 61 correctas / 23 TODO, cero fallos.
El wrapper compila API y fixture TypeScript con configuración sintética; la
regresión T007 usa solo SDK con transporte doble y HTTP técnico en loopback.
La suite T008 no hace peticiones HTTP ni importa harness, router, SDK, servidor
o cargador de configuración. Sin acceso a servicios externos.

No se ejecutaron npm test/verify, CLI Supabase, SQL, navegador, migraciones o
T066. Sin paquetes instalados ni lectura de .env/!.env.example. Hooks before/after
no presentes (.specify/extensions.yml ausente). Se registra T008 completa por
preparación verificable, no por importación fallida, skips como éxito comercial
o respuestas falsas. T066/T034/T062 siguen pendientes. Siguiente pendiente en
orden: T009; T014 también queda desbloqueada por T008. No se inicia ninguna.
