# UniMarket — informe final borrador del Sprint 2

Corte documental: 2026-12-04. **Borrador para revisión, no aceptación integral.**
52/69 tareas, 17 pendientes. Rama review/unimarket-sprint2, HEAD 11fdb4b;
cambios posteriores sin publicar. Sin commit/push.

## Identificación por confirmar

Autores/códigos, curso/sección/ciclo, docente, fecha oficial/formato, revisor y
firma: pendientes de confirmación humana. No usar cuentas sintéticas como datos
de estudiantes reales.

## Problema, alcance y arquitectura

UniMarket organiza intercambio universitario mediante publicaciones, solicitudes
y acuerdos trazables. Se conservan 54 RF, 29 HU, 54 CA y 47 RF de fases posteriores.
La primera fase real se concentra en sesión/productos/solicitudes/decisiones;
la UI ampliada sintética no cancela el backlog ni acredita integración completa.
Sin chat ni pasarela de pago.

React/TypeScript/Vite y una API Express/TypeScript como monolito modular limpio:
presentación, aplicación, dominio e infraestructura; ocho módulos. Dominio sin
Express/Supabase; puertos/inyección. Supabase Auth/PostgreSQL/RLS/Storage
previstos, Pages frontend y Workers API con adaptador existente; sin D1 ni
microservicios. Despliegue/DNS/CDN efectivo para Sprint 3.

## Ocho actividades: implementación, comprobación y resultado

| Actividad | Qué se implementó | Comprobación y resultado disponible | Limitaciones | Rutas concretas |
|---|---|---|---|---|
| C1. Estilo arquitectónico | Una API Express/TypeScript, monolito modular de ocho módulos/cuatro capas. | check:architecture en el último verify e inventario estático documental. **Verify salida 0; ocho módulos y 32 directorios de capa confirmados.** | Operación con Supabase real y aceptación humana pendientes. | [docs/architecture/00-arquitectura.md](../architecture/00-arquitectura.md); [docs/architecture/01-diseno-tecnico.md](../architecture/01-diseno-tecnico.md); [scripts/check-architecture.mjs](../../scripts/check-architecture.mjs); [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json) |
| C2. Enfoque/patrón arquitectónico | Arquitectura limpia, puertos/adaptadores e inyección; React/Vite y adaptador Express/Workers; Supabase previsto, sin D1. | Composición con dobles en verify; antecedente T062 en workerd. **T062: dos procesos workerd nuevos, 315 aserciones por proceso, 630 total, salida 0 (2026-11-27).** | Viabilidad local condicionada; no integración real, costo cloud o despliegue. | [apps/api/src/composition/app.ts](../../apps/api/src/composition/app.ts); [apps/api/src/composition/worker-bindings.ts](../../apps/api/src/composition/worker-bindings.ts); [docs/testing/evidencias/sprint2-workers-viabilidad.md](../testing/evidencias/sprint2-workers-viabilidad.md) |
| C3. Desarrollo basado en SDD | Constitución/spec/plan/tasks/backlog; RF/HU/CA conservados en la matriz de pantallas. | Auditoría documental previa y conteos estáticos, sin ejecutar tareas. **54 RF, 29 HU, 54 CA; 47 RF posteriores; 52/69 tareas. Auditoría previa: 8 pruebas offline aprobadas.** | No acepta funcionalidad remota; T042/T043/T061 y aceptación ACC/SC pendientes. | [.specify/memory/constitution.md](../../.specify/memory/constitution.md); [docs/sdd/00-trazabilidad.md](../sdd/00-trazabilidad.md); [specs/002-first-delivery/tasks.md](../../specs/002-first-delivery/tasks.md); [specs/002-first-delivery/backlog.md](../../specs/002-first-delivery/backlog.md); [docs/testing/evidencias/sprint2-entrega-auditoria-2026-12-04.json](../testing/evidencias/sprint2-entrega-auditoria-2026-12-04.json) |
| C4. API REST + OpenAPI/Swagger | Routers/casos reales, contrato canónico y Swagger con assets locales sin CDN. | check:openapi, test:openapi, concordancia HTTP y Swagger E2E en verify. **8 operaciones; 18 pruebas del validador. Concordancia registrada: 133 capturas HTTP/8 operaciones; verify salida 0.** | Fuentes sustituidas; no acredita Auth/PostgREST/RLS remoto. | [specs/002-first-delivery/contracts/openapi.yaml](../../specs/002-first-delivery/contracts/openapi.yaml); [specs/002-first-delivery/contracts/http.md](../../specs/002-first-delivery/contracts/http.md); [docs/testing/evidencias/050-concordancia-openapi.md](../testing/evidencias/050-concordancia-openapi.md); [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json) |
| C5. Base de datos y caché | Modelo de tres tablas, RLS y vista pública; caché distinta de CDN: autorización/revalidación, TTL/invalidez; Worker con bypass. | Pruebas con puertos dobles; antecedente T054 de caché y suites en verify final. **T054: 23/23 locales; TTL máximo 15 s, 100 entradas/10 MiB son límites configurados, no capacidad medida.** | T034/RLS, T036/T051/T054 integrados pendientes; beneficio distribuido no medido. Metadatos previos no prueban RLS funcional. | [specs/002-first-delivery/data-model.md](../../specs/002-first-delivery/data-model.md); [specs/002-first-delivery/contracts/cache.md](../../specs/002-first-delivery/contracts/cache.md); [docs/testing/evidencias/sprint2-cache.md](../testing/evidencias/sprint2-cache.md) |
| C6. SOLID y patrones | Dominio independiente; aplicación consume puertos; repositorios en infraestructura; controladores HTTP; composición inyectable. | Reglas de imports/pruebas de arquitectura y revisión T047 conservada. **T047: 3/3, salida 0 (2026-11-26); verify final supera check:architecture.** | No prueba formal de todo SOLID; aceptación técnica y operación real pendientes. Cinco módulos reservados no implementan negocios completos. | [docs/testing/evidencias/sprint2-arquitectura-solid.md](../testing/evidencias/sprint2-arquitectura-solid.md); [tests/architecture.test.mjs](../../tests/architecture.test.mjs); [apps/api/src/modules/catalog/application/products.ts](../../apps/api/src/modules/catalog/application/products.ts); [apps/api/src/modules/catalog/infrastructure/supabase-products.ts](../../apps/api/src/modules/catalog/infrastructure/supabase-products.ts) |
| C7. Jest, cobertura y CI/CD | Jest/gates, verificación offline y workflow raíz con verify, sin job de publicación activo. | Verify local registrado; Actions real comunicado por usuaria para main/11fdb4b. **676 Jest/14 suites. Cobertura local: líneas/sentencias 97.68 %, ramas 88.29 %, funciones 97.46 %. CI: verify exitoso, 146 s, Artifacts ninguno.** | Cobertura parcial backend, no artefacto CI. T055 integral pendiente; CD/gates de publicación T063/T064 pendientes. | [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json); [docs/testing/evidencias/sprint2-cobertura.md](../testing/evidencias/sprint2-cobertura.md); [docs/testing/evidencias/sprint2-ci-11fdb4b-reportada.json](../testing/evidencias/sprint2-ci-11fdb4b-reportada.json); [docs/testing/evidencias/sprint2-github-actions.md](../testing/evidencias/sprint2-github-actions.md); [../.github/workflows/ci.yml](../../../.github/workflows/ci.yml) |
| C8. Pruebas de calidad, E2E y k6 | Escenarios de calidad trazados, E2E agrupadas y perfiles acotados con proveedor sintético. | 25 E2E Edge finales, 58 UI offline; recuperación/k6 históricos separados de progresión fallida. **25/25 E2E; smoke 390/1440 px. Recuperación: 3 muestras, mediana 411.36 ms. k6 histórico: 1 VU/18 GET/p95 236.50434 ms; progresión sin resultado válido.** | 9 escenarios trazados, no 9 aprobados; sin 2 000 VU, capacidad productiva o RLS real. | [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json); [docs/testing/evidencias/sprint2-calidad.md](../testing/evidencias/sprint2-calidad.md); [docs/testing/evidencias/056-recuperacion-local.json](../testing/evidencias/056-recuperacion-local.json); [docs/testing/evidencias/sprint2-worker-estable-edge.md](../testing/evidencias/sprint2-worker-estable-edge.md); [docs/testing/evidencias/sprint2-k6-progresion-2026-12-04.json](../testing/evidencias/sprint2-k6-progresion-2026-12-04.json) |

## Resultados locales registrados, sin nueva ejecución en esta revisión

Fuente vigente: [JSON de la última regresión](../testing/evidencias/ui-reparacion-2026-12-04.json) y [evidencia y capturas](../testing/evidencias/ui-reparacion-2026-12-04.md).

| Comprobación | Resultado disponible | Límite |
|---|---|---|
| npm run verify | Salida 0; 12 etapas | Perfil offline-no-sql, sin Supabase real |
| Pruebas técnicas / clientes | 96 / 10 aprobadas | Dobles y loopback |
| Jest | 676 aprobadas, 14 suites | Backend/casos/contratos con sustitutos |
| Cobertura statements / líneas | 97.68 %; 633/648 | Solo users/catalog/agreements |
| Cobertura branches | 88.29 %; 332/376 | Mismo alcance parcial |
| Cobertura functions | 97.46 %; 77/79 | Mismo alcance parcial |
| Gates locales | Prueba fallida controlada y umbral imposible producen salida 1 | No gate de despliegue o fallo real CI observado |
| E2E Edge | 25 aprobadas; 1.1m reportado | Navegador real, Auth/API sustituidos |
| UI offline adicional | 58 aprobadas, incluidas 9 nuevas | No incluidas en 676 Jest |
| Smoke adaptable | 390 y 1440 px sin desbordamiento en los recorridos probados | No ensayo humano integral |
| OpenAPI | 8 operaciones; 18 pruebas validador; concordancia 133 capturas HTTP | No 133 E2E ni consultas reales a Supabase |
| Build web/API | Ambos correctos, verify salida 0 | Archivos locales, no despliegue |

Advertencias del último registro: chunk Vite 520.33 kB y VM Modules experimental.
No se relajaron umbrales. Builds generados existentes: [web/index.html](../../apps/web/dist/index.html) y [API/app.js](../../apps/api/dist/composition/app.js).
Cobertura local: [HTML](../../coverage/jest/lcov-report/index.html),
[resumen JSON](../../coverage/jest/coverage-summary.json) y [LCOV](../../coverage/jest/lcov.info).
Son salidas generadas/ignoradas, no Artifacts de CI. Pueden no existir en otro
clon hasta ejecutar sus verificaciones; la evidencia durable es el JSON registrado.
La cobertura no corresponde a todo el sistema ni al frontend.

## GitHub Actions: resultado reportado, distinto de cobertura local

| Campo | Resultado recibido |
|---|---|
| Rama | main |
| Commit | 11fdb4b |
| Workflow/título mostrado según captura reportada | ci: verify UniMarket from repository root |
| Job | verify |
| Resultado | Exitoso |
| Duración | 2 min 26 s (146 s) |
| Artifacts | **Ninguno** |

Consultar **Actions → esa ejecución → All jobs → verify**. Ahí se consultan los
resultados de las pruebas en los logs del job; no hay artefactos descargables
de esa ejecución. Fuente: captura reportada por la usuaria; no se consultó
GitHub de nuevo ni se inventa URL del run. [Procedencia](../testing/evidencias/sprint2-ci-11fdb4b-reportada.json).

El archivo raíz es .github/workflows/ci.yml; su name local es UniMarket CI
(offline), y el título comunicado coincide con el asunto de 11fdb4b. No se
modifica el workflow. Solo tiene verify y no tiene upload-artifact. Acredita
ese job/SHA, no CI de cambios posteriores, un run de PR, gate negativo real o CD.

Las cifras detalladas de pruebas/cobertura de esta entrega proceden del reporte
**local**, no de artefactos ni cifras deducidas de Actions. T055 sigue parcial:
URL pendiente y revisión del requisito vigente de entrega/conservación de
artefactos. Su ausencia es conocida: ninguno, no un archivo por descargar.
No se rebaja su aceptación ni se cambia el checkbox. T063/T064 y CD pendientes.

## k6: antecedente válido y progresión sin resultado

[Antecedente 2026-12-03](../testing/evidencias/sprint2-worker-estable-edge.md) y [JSON intento 12](../testing/evidencias/sprint2-k6-validacion-12-integrada.json):

| Métrica histórica local | Resultado |
|---|---|
| Destino / proveedor | Worker loopback / Supabase simulado en memoria; producto sintético |
| VU / ventana configurada | 1 VU / 10 s |
| Duración reportada | 10140.8154 ms |
| GET medidos / totales | 18 / 19, incluido marcador; máximo 20 |
| Checks / errores HTTP medidos | 100 % / 0 % |
| p95 / p99 | 236.50434 / 259.118148 ms |
| RPS medidos / totales | 1.775005 / 1.873617 |

Medición real de HTTP local con proveedor simulado: no mide Supabase/RLS,
CPU/RAM, despliegue o capacidad real. **2 000 VU: pendiente, no demostrado**.
No confundir VU concurrentes con cuentas registradas ni extrapolar desde 1 VU.

[Progresión posterior 1/2/5 VU](../testing/evidencias/sprint2-k6-progresion-2026-12-04.json): parada en proxy_play_preparation /
local_wrangler_exited; **0 invocaciones k6, 0 perfiles completados**. El perfil
1 no inició carga; 2 y 5 no se ejecutaron por la parada anterior. Progresión:
**sin resultado válido**, sin percentiles/RPS nuevos; no sustituirlos por el
antecedente ni estimarlos. La causa del cierre sigue desconocida;
canonical_loader_verified solo se refiere a rutas/pins. No se ejecutó carga nueva.

## Entregables existentes y rutas concretas

| Entregable | Implementado | Resultado comprobado | Límite | Ruta concreta |
|---|---|---|---|---|
| Código organizado | Ocho módulos/cuatro capas y React; puertos/adaptadores separados. | Tipos/builds y verify locales salida 0; base main/11fdb4b en GitHub según evidencia compartida. | Cambios posteriores sin commit/push; no integración real acreditada. | [apps/web/src/app/App.tsx](../../apps/web/src/app/App.tsx); [apps/api/src/composition/app.ts](../../apps/api/src/composition/app.ts); [docs/architecture/01-diseno-tecnico.md](../architecture/01-diseno-tecnico.md) |
| Primera versión funcional local | Catálogos/detalles públicos, acceso con retorno/confirmación, publicaciones/solicitudes; perfil/fotos/P2P/seguimiento ampliados. | 25 E2E y 58 UI offline; smoke 390/1440 px; PNG/JPEG y privacidad P2P probadas. | Memoria/dobles; sin persistencia/Storage/correo reales para ampliación. P2P no procesa ni verifica dinero. | [docs/entregables/sprint2-demo-ui-local.md](sprint2-demo-ui-local.md); [docs/testing/evidencias/ui-reparacion-2026-12-04.md](../testing/evidencias/ui-reparacion-2026-12-04.md); [docs/testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png](../testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png); [docs/testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png](../testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png) |
| OpenAPI/Swagger | Contrato canónico y assets locales para ocho operaciones. | 18 pruebas validador; concordancia 133 capturas HTTP; Swagger E2E dentro de verify. | No es ejecución contra Supabase ni 133 E2E. | [specs/002-first-delivery/contracts/openapi.yaml](../../specs/002-first-delivery/contracts/openapi.yaml); [docs/testing/evidencias/050-concordancia-openapi.md](../testing/evidencias/050-concordancia-openapi.md); [tests/e2e/offline/openapi-ui.spec.ts](../../tests/e2e/offline/openapi-ui.spec.ts) |
| Pruebas/cobertura | Jest, suites técnicas/clientes, E2E y reportes locales. | 676 Jest/14 suites, 96 técnicas/10 clientes; cobertura 97.68/88.29/97.46/97.68 %. | Cobertura solo users/catalog/agreements; no todo el frontend ni artefacto de CI. | [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json); [coverage/jest/coverage-summary.json](../../coverage/jest/coverage-summary.json); [coverage/jest/lcov.info](../../coverage/jest/lcov.info); [coverage/jest/lcov-report/index.html](../../coverage/jest/lcov-report/index.html) |
| Evidencias de calidad/carga | Nueve escenarios; recuperación local, k6 histórico y progresión detenida. | 3 muestras/mediana 411.36 ms; antecedente 1 VU/18 GET/p95 236.50434 ms; progresión sin métricas válidas. | No 2 000 VU, capacidad real Supabase o disponibilidad mensual. | [docs/testing/evidencias/sprint2-calidad.md](../testing/evidencias/sprint2-calidad.md); [docs/testing/evidencias/056-recuperacion-local.json](../testing/evidencias/056-recuperacion-local.json); [docs/testing/evidencias/sprint2-k6-validacion-12-integrada.json](../testing/evidencias/sprint2-k6-validacion-12-integrada.json); [docs/testing/evidencias/sprint2-k6-progresion-2026-12-04.json](../testing/evidencias/sprint2-k6-progresion-2026-12-04.json) |
| CI/material para exposición | Workflow raíz y resultado positivo reportado; informe/ficha/guion revisables y PPTX/PDF previo. | Actions main/11fdb4b verify exitoso, 146 s, Artifacts ninguno. Ensayo humano pendiente. | CI no cubre cambios posteriores; CD pendiente; revisar cifras del deck antiguo antes de proyectarlo. | [../.github/workflows/ci.yml](../../../.github/workflows/ci.yml); [docs/testing/evidencias/sprint2-ci-11fdb4b-reportada.json](../testing/evidencias/sprint2-ci-11fdb4b-reportada.json); [docs/entregables/sprint2-presentacion-borrador.pptx](sprint2-presentacion-borrador.pptx); [docs/entregables/sprint2-presentacion-borrador.pdf](sprint2-presentacion-borrador.pdf) |

## Qué debe mostrar la estudiante

Mostrar diagrama/capas, un puerto y su adaptador; RF→HU→CA→tarea/evidencia; YAML
y Swagger y resultado de concordancia. Mostrar catálogo/detalle públicos y un
intento privado que conserva el destino sin enviar automáticamente. Después,
perfil PNG/JPEG o captura, P2P ficticio y estados separados de solicitud,
acuerdo, pago y entrega. La demo ampliada usa memoria, sin Supabase.

Abrir el JSON local verify/cobertura, Actions → esa ejecución → All jobs →
verify y los registros k6 histórico/progresión por separado. Si no se ejecuta
demo durante la exposición, usar capturas registradas y decirlo; no improvisar
cargas, migraciones, limpieza o pruebas remotas.

## Límites y aceptación humana pendiente

- T034/RLS e integración real pendientes. Aplicación/metadatos previos no prueban
  comportamiento funcional por actor. F03 histórico failed/corrida blocked y
  F03-only aislado se conservan separados; no se confirma estado remoto actual.
- JWT previo de D irrecuperable; login nuevo no lo sustituye. F04–F11 íntegro
  bloqueado; [checklist offline existente](../testing/sprint2-operaciones-manuales-pendientes.md).
- La ampliación de perfil/fotos/servicios/tutorías/acuerdos/P2P/notificaciones
  usa memoria/dobles, no Storage/correo/persistencia reales. P2P no procesa ni
  confirma una transferencia. [Brechas de integración](../testing/ui-integracion-aceptacion-pendiente.md).
- 2 000 VU, capacidad real PostgreSQL/Workers y calidad integral: pendientes.
  Despliegue Pages/Worker, dominio, DNS/CDN efectivo, tokens/Secrets y CD para
  Sprint 3; proyecto Pages vacío no es publicación funcional.
- Confirmar autores/códigos, curso/sección/ciclo, docente, fecha/formato y firma;
  revisar ACC/SC y los 16 criterios del chat (no rúbrica oficial). Revisar T055
  ante Artifacts ninguno, sin crear evidencia inexistente ni rebajar aceptación.
- La estudiante debe ensayar tiempos, teclado/móvil, éxito/denegación y explicar
  qué es simulado. Ensayo/exposición/T042/T043/T061 pendientes; no inferibles de E2E.

**52/69, 17 pendientes.** Ningún checkbox o criterio se cierra por documentación.
No SQL, conexiones, limpieza, carga, despliegue, commit o push en esta revisión.

## Fuentes de revisión y publicación

- [docs/testing/evidencias/sprint2-resultados-presentacion-2026-12-04.md](../testing/evidencias/sprint2-resultados-presentacion-2026-12-04.md)
- [docs/testing/evidencias/sprint2-matriz.md](../testing/evidencias/sprint2-matriz.md)
- [docs/sdd/05-arquitectura-evaluacion.md](../sdd/05-arquitectura-evaluacion.md)
- [docs/entregables/sprint2-ficha-revision-entrega.md](sprint2-ficha-revision-entrega.md)
- [docs/entregables/sprint2-guion-presentacion-borrador.md](sprint2-guion-presentacion-borrador.md)

Base GitHub según evidencia compartida: Marketplace-project, código bajo
unimarket, documentación Sprint 1 conservada en raíz. No se consultó el remoto.
Código/SQL versionados no significan publicar filas Auth/negocio ni secretos.
Los cambios actuales sin commit no están cubiertos por CI de 11fdb4b.
PPTX/PDF previo conserva su corte anterior: revisar cifras antes de proyectarlo;
no fue regenerado ni ensayado. Auditorías anteriores con hashes son instantáneas
históricas, no hashes vigentes de documentos editados después.
