# Lote local — 2026-11-26

Autorización: ejecutar en orden tareas locales habilitadas, sin archivos privados,
proveedores externos o SQL. Este informe registra cada cierre; no prueba Supabase,
RLS, Workers ni despliegue. Checklist previo 16/16. Hooks before/after ausentes.

## T014

Actor inmutable con UUID y enabled booleano, puertos M01 y contrato público sin
repositorios ni SDK. `tests/access-adapter.test.mjs` comprueba actor y exportación
pública. Compilación API y arquitectura correctas. ACC-02/03; RF-03/HU-02/CA-03,
RF-06/HU-03/CA-06. Completa localmente.

## T015

Adaptador con fábrica por JWT, Auth getUser(jwt) y selección de membresía propia;
sin getSession, sesión compartida o credencial alternativa. Ausente/disabled,
errores Auth 400/401/reintento/503, fallo de transporte y fila ajena se prueban
con dobles. Ocho pruebas de actor/adaptador en conjunto con T014, correctas.
ACC-01/02/03 y sus RF-03/RF-06 originales. Sin cliente o proyecto real.

## T016

getSession/requireEnabled reales verifican identidad y membresía por petición.
Router real GET session y guard inyectable, sin composición final. Actor derivado
del proveedor, enabled=false consultable sin acceso comercial. Errores cerrados
se traducen en el middleware HTTP común, sin imports de proveedores en núcleo.
Verificados por los 23 casos HTTP de T066 y compilación. ACC-01/02/03/20.

## T066

Los 23 TODO originales se sustituyeron por pruebas HTTP ejecutadas con router,
guard y casos de uso M01 reales, puertos dobles y harness aislado. G07 reutiliza
el guard tras acceso habilitado y deshabilitación, sin cachear membresía. Se
comprueban DTO/no-store, 401/403/503/500, cero negocio tras denegación y orden
identidad → membresía → negocio. Sin omisiones de los 23 casos. No prueban
login/logout de interfaz ni JWT/PostgREST reales. ACC-01/02/03/20 y trazas T008.

## Primera verificación del lote

`npm run test:jest`: 407 correctas, cero fallos, 223 TODO, ocho suites.
`npm run check:architecture`: ocho módulos, 32 capas, 17 archivos TS correctos.
Jest compila API/fixture TS con configuración sintética y advierte VM Modules
experimental. Solo tráfico técnico de loopback, sin proveedores reales.

## Corrección previa a T017

T011 permanece pendiente de verificación contra T017/T018; T017 consume fixtures
ya preparados y depende de T066/T009. No requiere T011 cerrada. T012 permanece
pendiente hasta T024; T021 consume fixtures ya preparados y depende de T020/T010.
No se borran ni relajan los 61/31 casos, los 21 ACC, 54 RF/29 HU/54 CA o backlog
de 47 RF. Se corrigió el orden antes de iniciar T017. No se cambia SQL ni se
autoriza aplicar. T013 bloquea T027; las puertas remotas siguen vigentes.


## T017

Dominio puro valida cinco campos, texto U+0020 y puntos Unicode, precio por
representación decimal/BigInt sin redondeo y propietario de contexto. Sin SDK,
Express o SQL. Los 61 casos preparados T011 ejecutan las reglas a través del
caso de creación real; pruebas negativas y fronteras correctas. ACC-04/05/06.

## T018

Crear/listar/detalle y ListingReader públicos implementados con puertos. Acceso
verificado antes de negocio; cada inválido rechaza antes de INSERT y conserva
snapshots. DTO común excluye imágenes y campos privados; solo disponibles.
Los 73 casos HTTP T020 y 61 T011 ejercitan casos de uso reales. ACC-04–08.

## T019

Adaptador SDK con fábrica por JWT, cinco campos de INSERT y proyección explícita
con precio solicitado como texto (::text), no conversión intermedia float. Orden
creación descendente/id ascendente, disponibilidad explícita. Tres pruebas de
SDK real con fetch doble validan argumentos, JWT concurrente, proyección y fallos.
La compatibilidad del cast/selección y RLS en PostgREST real sigue para T035/T036.
No se afirma integrada la base remota. ACC-04/06/07/08/18.

## T020

Router y casos M02 reales, harness y puertos dobles: 73/73 contratos correctos,
sin TODO. Campos desconocidos se diagnostican como body (alias fijo seguro), sin
eco arbitrario de nombres; protegidos conocidos conservan nombre. Se amplió solo
la lista cerrada del traductor común, nunca sus mensajes/valores remotos.
Primera ejecución detectó dos fallos por 16 KiB incompatibles con 5.000 puntos
Unicode; límite del harness 64 KiB y prueba de tamaño excesivo 70.000 bytes.
Reejecución correcta; límites funcionales no cambiaron. La fuente de catálogo
simula RLS para vendedor deshabilitado, y la aplicación filtra propios ocultos;
esto no demuestra RLS remoto. ACC-04/05/06/07/08/20.

## T011

Completa por 61 casos reales a través de dominio y aplicación M02, además de 64
comprobaciones de preparación conservadas. Para cada inválido, ProductValidation
real y cero llamadas a persistencia. Propietario de contexto y normalización se
comprueban sobre resultado real, no sobre muestras esperadas. El ciclo se corrigió
antes de T017 y no se perdió cobertura. ACC-04/05/06 y sus RF/HU/CA originales.

## T021

Modelo M04 con UUID, partes distintas, estado/fecha coherentes, referencias y
proyección inmutables. No acuerdo final, venta o pago. Sus invariantes se ejercitan
con T012/T026 reales. Tipos/arquitectura correctos; las pruebas de integración
remota siguen pendientes. ACC-09/10/11/12/13/14/16/19.

## T022

Envío real: autorización → búsqueda propia comprador/clave → devolución/conflicto
antes de catálogo; solo intento nuevo consulta disponibilidad y crea. Ante fallo
INSERT relee primero el intento propio, sin upsert o segundo INSERT automático.
Se prueba producto ocultado, clave distinta para mismo comprador/producto, lectura
fallida y escritura incierta sin afirmar cero efectos. ACC-08/09/10/11/12.

## T023

Decisión real verifica propietario, no comprador/tercero, estado pendiente y
resultado final. Repetición compatible no escribe; incompatible conserva estado.
UPDATE nulo provoca relectura y comparación, protegiendo referencias y fecha.
Fixtures de carrera son respuestas de puerto, no concurrencia de PostgreSQL.
ACC-13/14/15/16/19.

## T024

Lectura por participante, listas por dirección y detalle con 404 uniforme, sin
join a producto oculto. La aplicación filtra dirección/participantes y ordena
creación/id; Auth/habilitación se repite. Contrato público sin repositorios.
ACC-17/18/20; historia de solicitudes parcial, no acuerdos/reservas.

## T025

Adaptador SDK por JWT: INSERT mínimo, búsqueda comprador/clave, UPDATE condicionado
id/seller/pending y solo status, lectura sin join privado. Cinco pruebas con SDK
real/fetch doble validan consultas y errores: 23505 y el mensaje/42501 exacto de
indisponibilidad de la candidata se clasifican como conflicto; los demás fallos
permanecen seguros, sin tratar todo SQL como 409. Filas inválidas/fábrica fallida
producen provider_unavailable. No logs, SQL ejecutado o conexión remota.

## T026

58/58 contratos HTTP ejecutados con router y casos M04 reales, puertos dobles y
harness: 201/200/409, cuerpos mínimos, UUID/direction, 404 uniforme, error/no-store,
participantes, fechas, relectura y snapshots. Ningún TODO de T010 queda pendiente.
Se conserva body como identificador seguro de campos desconocidos. ACC-09–17/19/20.

## T012

31/31 casos reales de dominio/aplicación M04 con proveedores dobles, además de 36
comprobaciones preparatorias conservadas. No se dobla la orquestación del negocio.
Se verifica orden, actores, clave por intento, disponibilidad, resultado incierto,
decisión final y lectura por participantes; sin unicidad comprador/producto o
acuerdo final. La separación autorizada elimina el ciclo de cierre antes de T021.
ACC-08/09/10/11/12/13/14/15/16/17/19, trazas originales conservadas.

## Verificación tras M04

npm run test:jest: 638/638 correctas, diez suites, cero TODO/omitidas.
npm run typecheck: web/API correctos. npm run check:architecture: ocho módulos,
32 capas, 28 archivos TS correctos. La aplicación final no se compone: T027
requiere T013 (SQL prohibido). Sin frontend comercial, RLS/Auth real o Workers
comerciales certificados. Los estados de preparación previos son historia.


## T053

Implementación local de caché común M02 completada tras T052/T018. Nueve pruebas
locales correctas y estrategia estricta de autorización/revalidación/TTL/capacidad/
generación; ListingReader de compra evita caché por completo. [Detalle](sprint2-cache.md).
T054 tiene evidencia local pero permanece pendiente de integración T036, sin
conversión de mocks en RLS o coherencia Workers acreditada. No se cierra CDN.

## Bloqueos y siguiente lote

T013 requiere SQL efímero, prohibido: T027/composición final y su cadena de UI,
CI/cobertura/revisión de composición quedan pendientes. T048 requiere validador
OpenAPI local fijado: no instalado ni cacheado; [bloqueo](sprint2-openapi.md),
sin red o instalación. T062 conserva el bloqueo de composición/bindings/caché
real en Workers; no se repite el spike. T054 espera T036 remota. No hay otra tarea
completable localmente con recursos actuales y sin relajar dependencias/controles.

Siguiente lote local posible al proporcionar validador: T048. Para T013 hace falta
levantar expresamente la prohibición de SQL efímero; no significa permiso remoto.
Tras T013 podrá habilitarse T027 y su cadena local. T034/SQL remoto sigue intervención
separada autorizada; no se incluye comando de aplicación ni se pide credencial.

## Comprobación final

Completadas en este lote 17 tareas: T014–T026, T066, T011, T012, T053; 30/66 en total.
Grafo explícito revisado: 112 dependencias, cero ciclos o IDs inexistentes; todas
las dependencias de tareas cerradas están completas. Conteos 54 RF/29 HU/54 CA,
47 RF posteriores preservados. SQL candidato SHA-256 sin cambio:
62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.

Jest 648/648, once suites, cero TODO; tipos web/API/tooling correctos; arquitectura
ocho módulos/32 capas/30 archivos TS; nueve pruebas node:test de arquitectura y
guardas de ejecución correctas (--test-isolation=none), sin motor SQL. No se
corrieron npm test/verify/build (incluyen SQL o carga de configuración privada).
No hubo conexiones externas, .env/!.env.example, paquetes, CLI remoto, migración
o despliegue. Solo tráfico de prueba en loopback y SDK con fetch doblado.

Las referencias históricas a T011/T012 pendientes se sustituyen por este cierre:
se mantuvieron pendientes hasta verificarlas con implementaciones reales. El
backend final aún no monta estas rutas; no se declara demo completa ni persistencia
remota probada. Los ACC y las tablas de spec/backlog no se renumeran ni se cierran
por estas pruebas locales; se conserva aceptación remota/UI cuando corresponda.

Regresión final T022: producto/clave UUID en mayúsculas se canonizan antes de comparar; el reintento en minúsculas recupera el mismo registro, sin duplicar. Sin política comercial nueva. La prueba adicional eleva el total final a 648.
