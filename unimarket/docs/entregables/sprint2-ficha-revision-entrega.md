# Sprint 2 — ficha de revisión de entrega

2026-12-04. **52/69; T034 pendiente.** No aceptación global ni calificación.
Rama review/unimarket-sprint2, base 11fdb4b; cambios locales sin publicar.
Autores/códigos, curso/sección/ciclo, docente, fecha/formato y firma pendientes.

## Paquete: implementación, resultado y evidencia

| Entregable | Implementado | Resultado comprobado | Límite | Ruta concreta |
|---|---|---|---|---|
| Código organizado | Ocho módulos/cuatro capas y React; puertos/adaptadores separados. | Tipos/builds y verify locales salida 0; base main/11fdb4b en GitHub según evidencia compartida. | Cambios posteriores sin commit/push; no integración real acreditada. | [apps/web/src/app/App.tsx](../../apps/web/src/app/App.tsx); [apps/api/src/composition/app.ts](../../apps/api/src/composition/app.ts); [docs/architecture/01-diseno-tecnico.md](../architecture/01-diseno-tecnico.md) |
| Primera versión funcional local | Catálogos/detalles públicos, acceso con retorno/confirmación, publicaciones/solicitudes; perfil/fotos/P2P/seguimiento ampliados. | 25 E2E y 58 UI offline; smoke 390/1440 px; PNG/JPEG y privacidad P2P probadas. | Memoria/dobles; sin persistencia/Storage/correo reales para ampliación. P2P no procesa ni verifica dinero. | [docs/entregables/sprint2-demo-ui-local.md](sprint2-demo-ui-local.md); [docs/testing/evidencias/ui-reparacion-2026-12-04.md](../testing/evidencias/ui-reparacion-2026-12-04.md); [docs/testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png](../testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png); [docs/testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png](../testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png) |
| OpenAPI/Swagger | Contrato canónico y assets locales para ocho operaciones. | 18 pruebas validador; concordancia 133 capturas HTTP; Swagger E2E dentro de verify. | No es ejecución contra Supabase ni 133 E2E. | [specs/002-first-delivery/contracts/openapi.yaml](../../specs/002-first-delivery/contracts/openapi.yaml); [docs/testing/evidencias/050-concordancia-openapi.md](../testing/evidencias/050-concordancia-openapi.md); [tests/e2e/offline/openapi-ui.spec.ts](../../tests/e2e/offline/openapi-ui.spec.ts) |
| Pruebas/cobertura | Jest, suites técnicas/clientes, E2E y reportes locales. | 676 Jest/14 suites, 96 técnicas/10 clientes; cobertura 97.68/88.29/97.46/97.68 %. | Cobertura solo users/catalog/agreements; no todo el frontend ni artefacto de CI. | [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json); [coverage/jest/coverage-summary.json](../../coverage/jest/coverage-summary.json); [coverage/jest/lcov.info](../../coverage/jest/lcov.info); [coverage/jest/lcov-report/index.html](../../coverage/jest/lcov-report/index.html) |
| Evidencias de calidad/carga | Nueve escenarios; recuperación local, k6 histórico y progresión detenida. | 3 muestras/mediana 411.36 ms; antecedente 1 VU/18 GET/p95 236.50434 ms; progresión sin métricas válidas. | No 2 000 VU, capacidad real Supabase o disponibilidad mensual. | [docs/testing/evidencias/sprint2-calidad.md](../testing/evidencias/sprint2-calidad.md); [docs/testing/evidencias/056-recuperacion-local.json](../testing/evidencias/056-recuperacion-local.json); [docs/testing/evidencias/sprint2-k6-validacion-12-integrada.json](../testing/evidencias/sprint2-k6-validacion-12-integrada.json); [docs/testing/evidencias/sprint2-k6-progresion-2026-12-04.json](../testing/evidencias/sprint2-k6-progresion-2026-12-04.json) |
| CI/material para exposición | Workflow raíz y resultado positivo reportado; informe/ficha/guion revisables y PPTX/PDF previo. | Actions main/11fdb4b verify exitoso, 146 s, Artifacts ninguno. Ensayo humano pendiente. | CI no cubre cambios posteriores; CD pendiente; revisar cifras del deck antiguo antes de proyectarlo. | [../.github/workflows/ci.yml](../../../.github/workflows/ci.yml); [docs/testing/evidencias/sprint2-ci-11fdb4b-reportada.json](../testing/evidencias/sprint2-ci-11fdb4b-reportada.json); [docs/entregables/sprint2-presentacion-borrador.pptx](sprint2-presentacion-borrador.pptx); [docs/entregables/sprint2-presentacion-borrador.pdf](sprint2-presentacion-borrador.pdf) |

## Ocho actividades: resultado y cierre restante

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

## Los 16 criterios, separados de C1–C8

Procedencia: **lista proporcionada por la usuaria en el chat**. No rúbrica oficial.

| Nº / criterio | Evidencia / estado | Pendiente |
|---|---|---|
| 1. Identificación del problema y requerimientos | Documentado; aceptación pendiente; Trazabilidad 54/29/54 auditada; no renumerada | Validación humana del problema/alcance y cierre por RF/HU/CA |
| 2. Análisis y diseño del sistema | Diseñado y contrastado localmente; Diseño técnico/modelo/contratos; artefactos existentes auditados | Decisiones abiertas y concordancia con proveedor real |
| 3. Arquitectura de bajo y alto nivel | Local acreditado; integración pendiente; Monolito modular limpio, Pages/Workers previstos; sin D1 | Auth/PostgreSQL/RLS reales; no se acredita despliegue |
| 4. Desarrollo basado en SDD | Trazado; cierre integral pendiente; Constitución/spec/plan/tasks/backlog y auditoría documental | T042/T043/T061, SC/ACC y aceptación humana |
| 5. Pruebas unitarias e integración | Unitarias/integración con dobles aprobadas; Verify: 676 Jest/14 suites; 96 técnicas, 10 clientes, cobertura medida | Integración real por actor y RLS T035/T036 |
| 6. Pruebas End to End | 25 E2E locales aprobadas; Edge local, rutas/acciones UI y contratos sustituidos | T038/T039 con persistencia/proveedor real |
| 7. Interfaz y experiencia de usuario | Primera versión local verificable; Catálogo público, sesión/intención, productos, solicitudes; ampliación sintética | Validación de usuarios e integración de funciones ampliadas; sin retoques visuales en este bloque |
| 8. Escalabilidad del frontend y backend | No demostrada; Loader canónico y progresión preparados; último arranque falló antes de k6 | Runtime estable y mediciones autorizadas de recursos/multiinstancia |
| 9. Escalabilidad de base de datos | No demostrada; Modelo/índices y metadatos previos, sin carga nueva | T051, planes/pool, volumen y latencias reales |
| 10. Configuración de dominio y/o subdominio, DNS y CDN | Preparado; Sprint 3 remoto; Pages/Worker y política CDN previstos; proyecto Pages vacío no es despliegue | Dominio/subdominio, DNS/TLS, publicación y caché efectivos |
| 11. Implementación de caché | Local probado; integración pendiente; TTL/invalidez/no-store y bypass Workers; CDN es otro mecanismo | T054/T036 y T065; no se presume caché distribuida |
| 12. CI/CD | CI verify aprobada según usuaria; CD pendiente; main, 11fdb4b, verify success, 2 min 26 s; workflow raíz | T055: URL/run y aceptación de entrega de artefactos: ninguno en el run; no hay jobs de despliegue en el workflow raíz |
| 13. Pruebas de carga con k6 | Progresión sin medición válida; 1/2/5 preparados; intento de 1 falló antes de k6; antecedente mínimo anterior conservado | Sin p95/RPS nuevos ni 2 000 usuarios; T058/T059 pendientes |
| 14. Código fuente y base de datos en GitHub | Base de código/esquema en GitHub según evidencia recibida; CI de main/11fdb4b y código/SQL versionados; cambios locales posteriores no publicados | Revisión final de entrega/exclusión de secretos; no publicar filas de negocio/Auth |
| 15. Informe final | Informe/ficha consolidados, sin aprobación final; Paquete revisable con enlaces, hashes, resultados y límites | Autores, curso/docente/fecha/formato y aceptación académica |
| 16. Presentación y dominio del tema | Material preparado; exposición pendiente; PPTX/PDF, guion/notas y demo disponibles; no se regeneró el deck | Ensayo/exposición humana y revisión de cortes históricos del deck |


## Diecisiete tareas pendientes, sin cambio de estado

| Bloqueo | Tareas | Siguiente condición concreta |
|---|---|---|
| Puerta externa T034 | T034 | Revisión de cobertura D y alcance, inventario autorizado, adaptadores y evidencia funcional + disposición final |
| Integración/RLS/concurrencia | T035/T036/T037 | Dependen de T034; no basta con dobles o pins del loader |
| E2E con proveedor real | T038/T039 | T038 después de T033/T037/T069; T039 después de T038 |
| Consultas/caché integrada | T051/T054 | Planes con datos/actor y cierre integrado T036; no inferir de memoria de isolate |
| Carga con proveedor real | T058/T059 | T051/T038 y autorización específica; la progresión local no los sustituye |
| CI integral | T055 | CI positiva main/11fdb4b acreditada por usuaria, 146 s; URL/run pendiente; Artifacts ninguno, entrega de artefactos sin acreditar. Gate de publicación corresponde a T063/T064 |
| Pipeline mixto | T063 | Root verify no publica; los jobs release/deploy son plantilla histórica anidada |
| Publicación Sprint 3 | T064/T065 | Autorización operativa, destinos/orígenes y verificación efectiva CDN/CD; sin tokens ahora |
| Aceptación integral/humana | T042/T043/T061 | Cierre por ACC/SC, revisión del equipo y ensayo después de sus dependencias |

No se cierran tareas por ordenar enlaces o pasar la auditoría. La CI positiva
acredita ese job y SHA, no las 17 tareas, RLS o CD.


## Comprobación humana de entrega

- Abrir cada ruta, contrastar con el JSON local vigente; 25 E2E y cobertura
  parcial local, no atribuir esos conteos al runner sin sus logs.
- Actions → esa ejecución → All jobs → verify; main/11fdb4b/success/146 s,
  Artifacts ninguno. No pedir descargar cobertura de esa ejecución.
- Separar k6 1 VU histórico de progresión sin resultado válido y 2 000 VU pendiente.
- Ensayar demo/capturas, distinguir datos sintéticos y registrar observaciones
  por actividad y ACC/SC; no aceptar T034/RLS mediante dobles.
- Revisar el deck antiguo y completar datos académicos antes de entregar.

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
