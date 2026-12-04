**Estado vigente — 2026-12-04; 52/69 completas, 17 pendientes. Actividad C7:** CI positiva acreditada según resultado de la usuaria: título `ci: verify UniMarket from repository root`, `main`, `11fdb4b`, job `verify`, success, 2 min 26 s. El YAML raíz se llama `UniMarket CI (offline)`; el título comunicado coincide con el asunto del commit. T055 permanece parcial: faltan URL del run y registro de artefactos Jest/cobertura/build/OpenAPI. Gate de publicación T063/T064 y CD Sprint 3 pendientes; no acredita Supabase/RLS ni cambios posteriores sin publicar. [Aceptación exacta](../../docs/testing/evidencias/sprint2-github-actions.md). Ningún checkbox cambia; T034 y su corrida intactos.

**Histórico — 2026-12-03; 52/69 completas, 17 pendientes.** `npm run verify` completo pasó: salida 0, 12 etapas, 676 Jest/14 suites, cobertura/gates, 12 E2E con Edge y builds correctos. [Evidencia y matriz actual](../../docs/testing/evidencias/sprint2-verify-2026-12-03.md). Medición independiente k6 local válida: 1 VU, 10 s configurados, 18 GET medidos/19 totales, solo loopback y Supabase simulado; [resultado](../../docs/testing/evidencias/sprint2-worker-estable-edge.md). T040/T041 conservan su cierre offline; T057/T060 conservan preparación/informe con resultado local actualizado. Ningún checkbox nuevo: T034/RLS, T035–T039, T051, T054 integrado, T055/CI real, T058/T059 y aceptación integral siguen pendientes. Publicación/dominio/tokens/Secrets en Sprint 3; no se tocó Marketplace-project ni se realizaron operaciones remotas. Las entradas inferiores son históricas.

**Histórico — 2026-12-02; 52/69 completas.** T057 cerrada exclusivamente como preparación de perfil/herramienta con bloqueo operativo registrado; T060 cerrada como informe que admite resultados o bloqueo. k6 2.4.0 instalado desde fuente oficial; inspect nativo de ambos perfiles correcto. Único intento loopback: 1 VU/10 s configurados, máximo 20 GET total; abortó tras un GET de setup y cero medidos, salida k6 108. Sin percentiles/capacidad válidos. [Resultado](../../docs/testing/evidencias/sprint2-k6-local.md), [informe T060](../../docs/testing/evidencias/sprint2-k6.md). T058/T059 siguen pendientes; T034 pendiente, F03 failed/corrida blocked; integración Supabase y CI reales no acreditadas. Publicación, dominio, tokens y Secrets en Sprint 3. Ningún otro checkbox cambia; los conteos siguientes son históricos.

**Histórico previo a instalar k6 — demo visible y medición local preparada; 50/69 completas.** Lanzador visible offline y perfil separado 1 VU/10 s/20 GET medidos solo Worker loopback con proveedor en memoria. Fixture validada en Wrangler sin k6; herramienta ausente en Windows/WSL/cache Docker, sin descarga o medición nativa. No cierra T057/T058/T059 ni sus puertas remotas. [Evidencia](../../docs/testing/evidencias/sprint2-demo-medicion-local.md); [pasos de presentación](../../docs/sdd/06-cierre-sprint2-local.md). T034/RLS/integración real/CI sin cambios; ningún checkbox nuevo.


**Cierre local Sprint 2 — 2026-12-02; 50/69 completas.** Por decisión de la usuaria, Pages/Worker, protocolo Supabase con dobles, CORS y políticas de caché permanecen en Sprint 2 local. Publicación/dominio/tokens/GitHub Secrets pasan a Sprint 3 (T064 y parte remota T065); T055 conserva la CI real pendiente de repositorio Sprint 2 autorizado, sin borrar IDs o dar por cumplida su aceptación. [Plan y bloqueos](../../docs/sdd/06-cierre-sprint2-local.md); [evidencia local](../../docs/testing/evidencias/sprint2-cierre-local.md). Se avanza preparación independiente de T034; las tareas mixtas T054/T063/T065 siguen parciales. No se repite T069 ni se cambia el backlog. Seguridad/integración real siguen bloqueadas por T034; ningún checkbox cambia por esta delimitación.

**Preparación local Pages/Workers — 2026-12-02; 50/69 completas.** Se avanza únicamente preparación de T063 y cabeceras locales de T065, sin cerrar tareas: paquete Worker reutiliza T062 con CORS exacto/no-store y Swagger embebido; Pages conserva build público tras CI y añade inventario de _headers. [Evidencia local](../../docs/testing/evidencias/sprint2-cloudflare-preparacion-local.md) y [pasos operativos](../../docs/deployment/cloudflare-supabase.md). Cuenta/permisos/variables reales, runs Actions, publicación e integración Supabase pendientes. No depende de cerrar T034 para preparar artefactos; no acredita T064 ni ACC remotos. T034 pendiente, F03 failed/corrida blocked y puertas de aplicación cerradas. No cambia ningún checkbox, RF/HU/CA o backlog; no se repite T069.

**T034 — estado vigente, 2026-11-30; 50/69 completas.** Corrida Supabase conservada blocked, F03 failed, F01/F02 observed y F04–F11 not_run. El mecanismo experimental y después el archivo incremental exacto pasaron validación local aislada: migrador autorizado no superusuario, denegación/colisiones sin cambios parciales, ACL/metadatos conservados y POST/PATCH/DELETE anon 401/42501 sin efectos. [Evidencia y límites](../../docs/testing/evidencias/034-f03-postgrest-local.md). [Candidata incremental](../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql) sin cambios, fuera de migraciones activas, no aplicada ni aprobada para Supabase; autoridad/ACL reales y autorización por hash pendientes. No replay automático ni nueva corrida remota. T034 sigue pendiente; no cambian checkboxes, requisitos o backlog. Las entradas siguientes conservan estados históricos.

**T034 — corrida anterior reconciliada localmente, 2026-11-27; 50/69 completas.** Guardas prewrite correctas; original respaldado íntegramente, registro aborted_prewrite y solo lock asociado liberado. No se ejecutó el lanzador ni otra corrida o acción remota. T034 sigue pendiente; ningún checkbox cambia.

**T034 — investigación local de execution_failed, 2026-11-27; 50/69 completas.** Fallo anterior al aprovisionamiento según manifiesto; causa/subpaso y tráfico remoto no recuperables. Diagnóstico seguro ampliado y probado sin red; manifiesto/lock preservados, sin reintento ni limpieza. T034 sigue pendiente; ningún checkbox cambia.

**T034 — ejecutor dedicado implementado, 2026-11-27; 50/69 completas.** F01–F11 preparados y probados solo con dobles: 21 tests Node y 23 controles PowerShell correctos. -CheckOnly ready_for_inputs, salida 0 sin secretos/red. Ejecución real y RLS aún pendientes; autorización vigente, sin solicitarla otra vez. Ningún checkbox cambia. Las notas inferiores conservan el historial previo.

**T034 — diagnóstico corregido y lanzador preparado, 2026-11-27; 50/69 completas.** Falta ejecutor dedicado F01–F11. El lanzador se detiene antes de solicitar entradas/conectar; 20 checks locales simulados correctos. Autorización vigente, sin repetirla; F01–F11 no ejecutados. Ningún checkbox cambia.

**T034 — autorización funcional recibida, 2026-11-27; 50/69 completas.** F01–F11 aún no ejecutados: comprobación local detecta variables operativas ausentes y destino/acceso no verificables en este proceso. No se escribieron datos ni se inició limpieza; T034 sigue pendiente, sin cambiar checkboxes.

**Avance local T054 — 2026-11-27: parcial; 50/69 completas.** Tras recalcular dependencias de T062 se amplían pruebas puras de caché a 23/23 correctas. T054 espera T036 para cierre integrado y T034 conserva su puerta funcional. No se repiten T056/T057/T062; ningún checkbox cambia.

**Estado vigente — cierre local T062, 2026-11-27: 50/69 completas.** T062 completa como informe de viabilidad local condicionada para operación: Swagger/assets y transporte verificados en workerd, 315 aserciones por proceso en dos procesos nuevos. Sin servicios remotos ni SQL. T034 pendiente. Las notas inferiores conservan el historial previo y sus conteos; solo cambia el checkbox de T062.

**Avance T062 — 2026-11-27: parcial; 49/69 completas.** workerd sin sockets: 163 aserciones sobre composición real con transporte SDK en memoria; bindings/bypass verificados. Swagger/assets y fallos/ciclo de vida pendientes. T034 conserva su puerta funcional; T056/T057 no se repiten.

---
description: "Tareas verificables de la primera entrega de UniMarket"
---

# Tasks: UniMarket — primera entrega

**Avance T057 — 2026-11-27: parcial, 49/69 completas.** Perfil y guardas offline preparados; 9 pruebas locales correctas. Sin k6 disponible/validacion nativa ni aprobacion de capacidad/destino/presupuesto; T057 sigue pendiente, T058 bloqueada. No se ejecutaron conexiones, SQL, carga o preparacion de datos. [Perfil k6](../../docs/testing/evidencias/sprint2-k6-perfil.md).

**Estado vigente tras T056 — 2026-11-27: 49/69 completas.** T056 cerrada como matriz de calidad y medicion tecnica offline; no acredita los nueve escenarios ni RLS remoto. T034 sigue pendiente. T057 queda habilitada solo para preparacion local, sin iniciar. Entradas anteriores conservan su conteo historico. [Calidad T056](../../docs/testing/evidencias/sprint2-calidad.md).

**Actualización histórica de puerta T034 — 2026-11-27:** aplicación externa con salida 0 y metadatos reportados en el expediente; no repetir migración ni consultas. Falta validación funcional de RLS con cuentas/fixtures sintéticos y autorización de preparación, pruebas y limpieza. [Plan preparado para revisión](../../docs/testing/t034-plan-rls-fixtures.md), sin ejecución. T034 sigue pendiente; 48/69. No hay otra tarea de pantallas habilitada: T038 espera T037 y T039 espera T038; T063 conserva preparación local parcial. Este estado actualiza las notas históricas siguientes.

**Cierre histórico T049/T050/T040/T041 (2026-11-26):** Swagger UI 5.36.0 fijada tras
descarga npm autorizada, recursos locales y ocho operaciones verificadas. Perfil
verify offline-no-sql con salida 0. T034 permanece pendiente, sin iniciarse.
[Swagger](../../docs/testing/evidencias/049-swagger-local.md),
[concordancia](../../docs/testing/evidencias/050-concordancia-openapi.md),
[CI local](../../docs/testing/evidencias/040-ci-offline.md) y
[control final](../../docs/testing/evidencias/002-verificacion.md).

**Lote anterior (histórico):** T033/T046/T047 completas; el bloqueo de recursos
Swagger allí registrado quedó superado. T062 sigue parcial, sin cerrar.
[Evidencia histórica](../../docs/testing/evidencias/033-lote-local.md).

**Actualización T013/T067/T068 (2026-11-26):** candidata corregida localmente según
T006 y validación final en PGlite en memoria con salida 0: 67 resultados correctos,
0 fallidos (64 casos y tres grupos). T013/T067/T068 completas. T027 se completó
después con T028–T032 en alcance local. La nueva revisión no hereda el dry-run anterior ni autorización
remota. [Evidencia](../../docs/testing/evidencias/067-068-correccion-validacion-sql.md).

**Fecha**: 2026-11-25; actualización 2026-11-27. **Estado actualizado al 2026-11-27**: 49/69 tareas completas tras T056 (matriz y medición técnica local de calidad); la base tras T069 era 48/69, y T069 conserva su alcance local. T034, T062 y aceptación funcional remota pendientes. Aplicación y metadatos comunicados por la operadora constan en su expediente; no acreditan RLS funcional. Sin despliegue acreditado. Los registros anteriores son históricos. [Evidencia T056](../../docs/testing/evidencias/sprint2-calidad.md).

**Input**: [spec.md](spec.md), [plan.md](plan.md), [backlog.md](backlog.md), [research.md](research.md), [data-model.md](data-model.md), [HTTP](contracts/http.md), [UI](contracts/ui.md), [quickstart.md](quickstart.md) y [constitución](../../.specify/memory/constitution.md).

**Organization**: una sola historia P1, US1 «Tramitar interés en un producto entre usuarios de prueba». Los bloques técnicos dentro de US1 no crean historias adicionales. `001-product-purchase-flow` es su revisión anterior, no una funcionalidad paralela.

**Tests**: exigidos por spec.md y constitución. Ampliación Sprint 2: Jest para pruebas nuevas de dominio/aplicación/API; node:test conserva regresión técnica existente y PGlite; Playwright cubre frontend/E2E. No mezclar descubrimiento de runners ni afirmar que las pruebas actuales ya usan Jest. Preparar pruebas antes de implementar sus componentes y comprobar que detectan su ausencia/fallo; no confundir error de importación o fixture con una prueba válida de regla. Luego ejecutar hasta obtener resultados correctos. Integración real y E2E requieren entorno autorizado; no se sustituyen por mocks.

## Formato, alcance y reglas de ejecución

- Todas las tareas usan checkbox, identificador original conservado, `[US1]` solo en fase de historia y ruta concreta desde la raíz. `[P]` identifica trabajo en archivos distintos que puede coincidir una vez satisfechas sus dependencias; no obliga a incorporar personas.
- Cada tarea indica ACC y pares RF→HU→CA originales. En tareas técnicas, la traza indica **soporte o verificación**, no cumplimiento del CA por crear infraestructura. Los ACC locales no reemplazan CA originales.
- Conservar React/TypeScript/Vite y una API Node/Express/TypeScript con ocho módulos y cuatro capas. Solo M01 users, M02 catalog y M04 agreements incorporan negocio de fase 1; M03/M05/M06/M07/M08 permanecen. Dominio sin SDK/Express/SQL; colaboración mediante public.ts, sin importar repositorios internos ajenos.
- No abrir, leer, imprimir ni modificar `.env` ni el archivo literal `!.env.example`. En ejecución futura usar `UNIMARKET_ENV_SOURCE=process` y variables inyectadas privadamente; nunca mostrar sus valores, JWT, contraseñas o claves. No añadir secretos a ejemplos, tests, logs o evidencias.
- **No hay tarea de aplicación de migraciones.** T005 termina en dry-run y parada; T006 exige revisión humana. T034 tiene una dependencia externa explícita: SQL y datos de prueba disponibles tras intervención separada autorizada. Una lista de tareas, un checkbox o un preview no autorizan esa intervención.
- No crear chat, pasarela, imágenes, gestión de miembros, avisos, acuerdos finales, pagos, búsqueda/filtros ni edición de productos. Enmienda 2026-11-26: habilitar solo GET público de listado/detalle por una vista segura; las otras rutas siguen protegidas. La caché autenticada ADR-11 no se usa en esas lecturas públicas. Mantener **54 RF, 29 HU, 54 CA**; los 47 RF posteriores y residuos de los siete activos siguen en backlog. No modificar sus fuentes para facilitar la implementación.
- Rutas futuras nuevas descritas abajo son destinos de trabajo, no archivos o comandos comerciales ya existentes. Para cada tarea conservar un resultado verificable; marcarla completa solo con evidencia pertinente y sin adjudicarle resultados de tareas bloqueadas.

## Phase 1: Setup — configuración local

**Objetivo**: reutilizar el esqueleto, sin reinicializar proyectos ni cambiar arquitectura.

- [X] T001 Revisar Node/npm, scripts, proxy local y cargador en `package.json`, `apps/web/vite.config.ts` y `config/environment.mjs`; registrar disponibilidad neta, responsables y uso del modo process en `docs/testing/evidencias/002-preparacion.md`. Verificar nombres de variables con configuración sintética y exclusión Git de archivos privados sin leerlos. Traza: ACC-02, ACC-03, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: ninguna. Salida: revisión sin valores, sin afirmar conexión comercial. Evidencia: [002-preparacion.md](../../docs/testing/evidencias/002-preparacion.md).
- [X] T002 Incorporar SDK Supabase compatible y fijar dependencias para web/API en `apps/web/package.json`, `apps/api/package.json` y `package-lock.json`, conservando Node24/TS y workspaces. Verificar resolución y typecheck; no conectar ni crear clientes de negocio al importar configuración. Traza de soporte: ACC-01, ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T001. Evidencia: [002-sdk-supabase.md](../../docs/testing/evidencias/002-sdk-supabase.md).
- [X] T003 Preparar Playwright, contexto aislado por actor y scripts separados offline/remotos en `package.json`, `package-lock.json` y `playwright.config.ts`; mantener la suite actual y el modo sintético de `scripts/verify.mjs`. Desactivar exportación de sesión y trazas sensibles; ninguna migración automática ni credenciales en argumentos. Verificar descubrimiento de configuración sin conexión remota. Traza de soporte: ACC-18, ACC-20, ACC-21; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T002. Evidencia: [003-playwright.md](../../docs/testing/evidencias/003-playwright.md).

## Phase 2: Foundational — requisitos bloqueantes

**Objetivo**: revisar seguridad/SQL y cerrar la puerta de preview antes de implementar US1. No posponer permisos hasta el final del recorrido.

- [X] T004 Revisar sin aplicar `supabase/migrations/20261125000100_product_purchase_requests.sql` contra `specs/002-first-delivery/data-model.md`; documentar grants por columna, RLS, FK, triggers, concurrencia, dueño/search_path/EXECUTE de funciones definer y esquema privado no expuesto en `docs/testing/evidencias/002-revision-sql.md`. Confirmar o dejar bloqueados los límites técnicos candidatos, sin inventar políticas. Traza: ACC-03, ACC-06, ACC-08, ACC-10, ACC-11, ACC-12, ACC-15, ACC-16, ACC-17, ACC-19; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T003. Salida: informe de revisión, nunca SQL aplicado. Evidencia: [002-revision-sql.md](../../docs/testing/evidencias/002-revision-sql.md); revisión estática terminada con bloqueos de aprobación SQL-R01–R04, sin aprobación humana T006.
- [X] T005 **BLOQUEANTE — instalar/verificar CLI, completar dry-run y DETENERSE**: un operador habilita Supabase CLI v3 compatible con `scripts/preview-mvp.mjs`, verifica versión/ayuda y proyecto dedicado; inyecta privadamente al proceso `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` y `UNIMARKET_TARGET=development`. Ejecutar únicamente `npm run preview:mvp`, conservando aislamiento y salida segura del helper, y registrar resultado en `docs/testing/evidencias/002-dry-run.md`. Si falta CLI/variable/destino/permisos, seguir bloqueado; no usar otro proyecto ni aplicar como alternativa. Traza de soporte: ACC-03, ACC-06, ACC-11, ACC-15, ACC-17, ACC-19; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T004 y acceso operativo del operador. Éxito solo significa preview completado: **parar y entregar resultado para revisión; no aplicar SQL ni avanzar automáticamente**.
- [X] T006 Obtener revisión explícita del candidato y resultado de T005; registrar decisión, observaciones, revisión identificada y alcance permitido para continuar en `docs/testing/evidencias/002-revision-sql.md`. Una revisión pendiente no se inventa ni se marca aprobada; no emitir comando de aplicación. La continuación permitida aquí es implementación offline y pruebas con dobles; permiso/aplicación remota es intervención separada fuera de esta lista. Traza de soporte: ACC-03, ACC-06, ACC-11, ACC-15, ACC-17, ACC-19; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T005; **puerta humana, detenerse si no hay revisión**. Revisión de políticas aprobada por el solicitante el 2026-11-26; permite solo continuación offline T007. No aprueba aplicación de la candidata: corrección/verificación de precio/textos y permisos aún pendiente. Evidencia: [decisión T006](../../docs/testing/evidencias/002-revision-sql.md#t006--decisión-humana-registrada-2026-11-26).
- [X] T007 Preparar infraestructura técnica por petición en `apps/api/src/shared/infrastructure/supabase-client.ts`, traducción de errores/no-store en `apps/api/src/shared/presentation/http-errors.ts` y pruebas `tests/http-foundation.test.mjs`. Usar clave publicable y JWT explícito, sin singleton con sesión mutable, persistencia/refresco de sesión en servidor ni reglas de negocio compartidas. Verificar con dobles separación de actores, errores seguros y fallo de red distinto de credenciales inválidas. Definir además `tests/helpers/http-harness.mjs` según `specs/002-first-delivery/contracts/http.md`: montaje Express aislado bajo /api/v1, con fábrica de router real y casos de uso/puertos dobles, JSON/no-store/errores comunes, sin importar composición final, servidor, configuración privada ni clientes reales. Verificar el helper con router técnico de prueba; cerrar listener efímero si se usa. Las pruebas nuevas de fundamento HTTP usan Jest configurado en T045; el montaje aislado y los puertos dobles se mantienen. Traza: ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T006 y T045. Evidencia: [007-http-foundation.md](../../docs/testing/evidencias/007-http-foundation.md); 28/28 Jest (25 fundamento + 3 bootstrap), tipos/arquitectura correctos, solo dobles y loopback.

**Checkpoint**: T001–T007 completos y revisión recibida. Esto habilita trabajo offline de US1, no prueba persistencia remota ni autoriza SQL. Si T005/T006 están bloqueadas, parar y reportar; no saltarlas para declarar progreso funcional.

## Phase 3: US1 — tramitar interés en un producto (P1)

**Goal**: A publica; B consulta y solicita; A acepta continuar o rechaza; B consulta el estado persistido. C no puede consultar ni alterar solicitudes ajenas. Solo cuentas de prueba previamente habilitadas.

**Independent Test**: visitante sin sesión consulta listado y detalle públicos sin datos privados ni escrituras; dos operaciones sintéticas, una aceptada y otra rechazada, con A/B habilitados y contextos aislados; A/B refrescan/reingresan y conservan resultados. C, cuentas no habilitadas y visitante no acceden a solicitudes ni ejecutan acciones privadas. Comprobar reintentos/concurrencia, campos falsificados, escritorio/vista estrecha/teclado. Se acepta US1 únicamente tras los ACC y SC-001–006 pertinentes, incluidas las condiciones públicas de T069.

### Pruebas de contrato y reglas antes de implementar

T008 cierra únicamente preparación; T066 verifica acceso tras T016. T009/T010
son redacción/preparación de contratos, con ejecución verificable al cerrar
T020/T026 respectivamente. Ni preparación, skips, TODO ni importación ausente
acreditan reglas; se conserva la ejecución de todos los casos con routers reales.

Crear casos y comprobar fallos esperados con dobles/fixtures sintéticos; los contratos son los enlazados al inicio. Pruebas remotas se ejecutan solo después de T034.

- [X] T008 [P] [US1] **Preparación de contratos y fixtures de acceso, sin router real**: preparar `tests/session-contract.test.mjs` y fixtures sintéticos en `tests/fixtures/session.mjs` para GET /api/v1/session y guard comercial. Definir matriz caso → ACC → RF/HU/CA, entradas/resultados esperados, puertos/casos de uso dobles y aserciones reutilizables: sesión válida/inválida/expirada, miembro no habilitado/deshabilitado, identidad no elegida por cliente, errores/no-store y fallo de Auth sin filtrar valores. Preparar su ejecución futura con `tests/helpers/http-harness.mjs` y createSessionRouter real; no importar todavía un router inexistente ni crear respuestas comerciales falsas. Usar Jest/ESM de T045. Aceptación de preparación: fixtures exclusivamente sintéticos, coherencia de matriz/aserciones, sintaxis y descubrimiento local verificados sin proveedor, configuración privada ni router real; casos comerciales aún no ejecutados identificados explícitamente. No exigir denegaciones HTTP ni declarar ACC aprobados para cerrar esta preparación. Esas comprobaciones se conservan íntegramente en T066, después de T016. Traza de soporte, no aceptación: ACC-01, ACC-02, ACC-03, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T007. Evidencia de preparación completada: [008-session-contract.md](../../docs/testing/evidencias/008-session-contract.md); 33 comprobaciones locales correctas, sintaxis/discovery verificados. Los 23 casos HTTP se ejecutaron después y cerraron T066 en el lote local; este cierre T008 acredita solo preparación.
- [X] T009 [P] [US1] Escribir pruebas de POST/GET/lista/detalle de productos en `tests/products-contract.test.mjs`, incluidas entradas protegidas/desconocidas, producto oculto/vendedor deshabilitado, orden estable, DTO y mensajes seguros según `contracts/http.md`. Usar `tests/helpers/http-harness.mjs` con la fábrica real del router de presentación al estar disponible; no depender de T027 ni sustituir el router bajo prueba por respuestas comerciales falsas. La ejecución válida de estos contratos se completa con su router en T016/T020/T026; importación ausente no cuenta como prueba de regla. Por cada entrada inválida de producto de la matriz del modelo, exigir mensaje/campo y repositorio doble sin llamadas de inserción ni cambios en el conjunto de registros; incluir obligatorios omitidos/blancos, límites/formatos, precio negativo/no representable y campos protegidos/desconocidos. Implementar esta suite con Jest/ESM según T045, sin importarla desde node --test; conservar los ACC y las aserciones previamente definidas. Traza: ACC-04, ACC-05, ACC-06, ACC-07, ACC-08, ACC-20; RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32. Depende: T007. Evidencia de preparación: [009-products-contract.md](../../docs/testing/evidencias/009-products-contract.md); 150 comprobaciones preparatorias correctas; los 73 contratos HTTP se ejecutaron después en T020 y pasaron. Completa solo preparación; no verificación con router real ni aceptación funcional.
- [X] T010 [P] [US1] Escribir pruebas de POST/lista/detalle/decisión de solicitudes en `tests/requests-contract.test.mjs`: participantes, cuerpos mínimos, 201/200 de reintento, conflicto, dirección inválida, 404 uniforme para ajeno/inexistente y estado resuelto. Usar `tests/helpers/http-harness.mjs` con la fábrica real del router de presentación al estar disponible; no depender de T027 ni sustituir el router bajo prueba por respuestas comerciales falsas. La ejecución válida de estos contratos se completa con su router en T016/T020/T026; importación ausente no cuenta como prueba de regla. Implementar esta suite con Jest/ESM según T045, sin importarla desde node --test; conservar los ACC y las aserciones previamente definidas. Traza: ACC-09, ACC-10, ACC-11, ACC-12, ACC-13, ACC-14, ACC-15, ACC-16, ACC-17, ACC-19, ACC-20; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10. Depende: T007. Evidencia de preparación: [010-requests-contract.md](../../docs/testing/evidencias/010-requests-contract.md); 65 comprobaciones preparatorias correctas; los 58 contratos HTTP se ejecutaron después en T026 y pasaron. Completa solo preparación; no verificación con router real ni aceptación funcional.
- [X] T011 [P] [US1] Escribir pruebas de reglas de producto en `tests/product-rules.test.mjs` basadas en los campos del modelo: cada obligatorio omitido/blanco, límites candidatos, precio no representable/negativo y propietario auténtico, sin red ni SDK en dominio. Para cada dato inválido comprobar rechazo de regla; la ausencia de persistencia se prueba además en T009/T018 y en integración T035, sin atribuir acceso a base a una prueba de dominio. Implementar esta suite con Jest/ESM según T045, sin importarla desde node --test; conservar los ACC y las aserciones previamente definidas. Traza: ACC-04, ACC-05, ACC-06; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06. Depende: T017 y T018. Preparación ya documentada; el cierre requiere dominio y caso de uso reales. Cierre real del lote local: [evidencia T011](../../docs/testing/evidencias/014-lote-local.md#t011); casos reales y dobles, sin SQL/remoto. Esta evidencia posterior reemplaza el estado parcial histórico.
- [X] T012 [P] [US1] Escribir pruebas de solicitudes/casos de uso con puertos falsos en `tests/purchase-request-rules.test.mjs`: autocompra, disponibilidad, partes auténticas, reintento por intento, decisión definitiva y lectura por participante; no exigir unicidad comprador/producto ni generar acuerdo final. Probar orden: identidad/habilitación, búsqueda propia por comprador/clave, comparación y devolución existente sin invocar catálogo/INSERT; solo un intento nuevo consulta disponibilidad. Añadir producto ocultado después del primer envío, misma clave/otro producto y error de lectura que no habilita escribir. Implementar esta suite con Jest/ESM según T045, sin importarla desde node --test; conservar los ACC y las aserciones previamente definidas. Traza: ACC-08, ACC-09, ACC-10, ACC-11, ACC-12, ACC-13, ACC-14, ACC-15, ACC-16, ACC-17, ACC-19; RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06. Depende: T024. Preparación ya documentada; el cierre requiere los casos de uso reales. Cierre real del lote: [evidencia T012](../../docs/testing/evidencias/014-lote-local.md#t012); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T013 [P] [US1] Revisar/ampliar cobertura del candidato en `tests/mvp-migration.test.mjs`, conservando PGlite y roles sintéticos: membresía, grants por columna, protección de imágenes/campos, filas ajenas, historia y estado final. Ejecutar SQL solo en motor efímero; registrar que no prueba JWT/PostgREST remotos. Traza: ACC-03, ACC-06, ACC-08, ACC-10, ACC-11, ACC-12, ACC-15, ACC-16, ACC-17, ACC-18, ACC-19; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T007. Cierre final mediante T068: salida 0, 67 resultados correctos y cero fallidos en PGlite en memoria; nueva candidata identificada. Evidencia: [T067/T068](../../docs/testing/evidencias/067-068-correccion-validacion-sql.md). No acredita acceso remoto.

### Corrección local derivada de T013 / políticas aprobadas en T006

- [X] T067 [US1] Corregir únicamente la migración candidata y su matriz de pruebas para SQL-R01/R02 según T006. Referencia canónica: `data-model.md`, `public.unimarket_products.price_amount` (numeric sin escala fija, rango 0..9999999999.99 y equivalencia exacta a centavos antes de normalizar), `public.unimarket_products.title`, `public.unimarket_products.description`, `public.unimarket_products.category` y `public.unimarket_products.condition_description` (recorte U+0020 almacenado, no vacíos y máximos 160/5000/80/200 puntos Unicode). Aceptación: revisión local del SQL sin coerción previa a escala 2; nueva revisión SHA-256 fijada conscientemente en pruebas; ampliar casos positivos/negativos y permisos efectivos, sin acceso anónimo ni EXECUTE comercial del nuevo trigger. No agregar endpoints ni permisos de edición; no ejecutar remotamente. Traza: ACC-04, ACC-05, ACC-06; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06. Depende: T006 y T007. El fallo histórico de T013 motiva la tarea, pero su cierre no es prerrequisito: evitar ciclo. Evidencia de cierre: [T067/T068](../../docs/testing/evidencias/067-068-correccion-validacion-sql.md).
- [X] T068 [US1] Verificación final local de la candidata corregida mediante la suite íntegra T013 en PGlite efímero en memoria, sin URL/dataDir ni entorno privado. Aceptación: cero fallos/omisiones; inválidos rechazados sin persistencia, 1.230 equivalente a 1.23, recorte/límites Unicode y permisos efectivos/heredados/funciones correctos; conservar salida compacta, código de salida, conteos y hash antes/después. Si falla, detenerse sin autocorrección adicional y dejar T013/T068 pendientes. Si pasa, cerrar T013 y T068 como validación local de las reglas aprobadas en T006, sin trasladar el preview/aprobación del hash anterior ni conceder aplicación remota. Traza: ACC-03, ACC-04, ACC-05, ACC-06, ACC-08, ACC-10, ACC-11, ACC-12, ACC-15, ACC-16, ACC-17, ACC-18, ACC-19; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T067 y T007. T027 exige T068 además de sus dependencias existentes. La revisión humana del nuevo hash, preview y permisos remotos siguen siendo puertas separadas anteriores a cualquier aplicación/T034. Evidencia de cierre: [T067/T068](../../docs/testing/evidencias/067-068-correccion-validacion-sql.md).

### Continuación de autenticación y autorización

- [X] T014 [US1] Definir actor/habilitación y puertos de M01 en `apps/api/src/modules/users/domain/actor.ts`, `apps/api/src/modules/users/application/access-ports.ts` y `apps/api/src/modules/users/public.ts`, aplicando las definiciones de [data-model.md — public.unimarket_demo_members.user_id](data-model.md#entidades-y-propiedad) y [data-model.md — public.unimarket_demo_members.enabled](data-model.md#entidades-y-propiedad). Auth.users permanece identidad externa administrada, sin modelar registro ni autoactivación. Verificar independencia del dominio y contrato público sin repositorios exportados. Traza: ACC-02, ACC-03; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06. Depende: T008 (preparación de contratos/fixtures, no verificación HTTP final). Evidencia local: [lote local — T014](../../docs/testing/evidencias/014-lote-local.md#t014); compilación, arquitectura y pruebas offline correctas, sin proveedor real.
- [X] T015 [US1] Implementar adaptadores M01 en `apps/api/src/modules/users/infrastructure/supabase-access.ts` y pruebas con dobles `tests/access-adapter.test.mjs`: `auth.getUser(jwt)` verifica identidad; leer solo membresía propia con JWT, sin confiar en getSession/ID/rol recibido. Verificar sesiones inválidas, cuenta deshabilitada y aislamiento entre peticiones. Usar Jest para las pruebas nuevas de adaptador y mantener sus dobles sin configuración real. Traza: ACC-01, ACC-02, ACC-03; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06. Depende: T014 y T007. Evidencia local: [lote local — T015](../../docs/testing/evidencias/014-lote-local.md#t015); compilación, arquitectura y pruebas offline correctas, sin proveedor real.
- [X] T016 [US1] Implementar caso de acceso en `apps/api/src/modules/users/application/get-session.ts` y `apps/api/src/modules/users/presentation/session-routes.ts`, con guard reutilizable a través del contrato público M01. GET session devuelve solo datos propios; guard comercial exige habilitación en cada acción. Exponer createSessionRouter y el guard con dependencias inyectables y verificar construcción/tipos sin composición final ni proveedor real. Consumir los contratos preparados en T008, sin exigir T066 como prerrequisito de esta implementación; la verificación HTTP completa se realiza inmediatamente en T066 y bloquea el avance de T017/T027. No prometer revocación instantánea de JWT al salir. Traza: ACC-01, ACC-02, ACC-03, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T015, T008 y T007. Evidencia local: [lote local — T016](../../docs/testing/evidencias/014-lote-local.md#t016); compilación, arquitectura y pruebas offline correctas, sin proveedor real.
- [X] T066 [US1] **Verificación final de contratos de acceso con router real**: ejecutar íntegramente `tests/session-contract.test.mjs` preparado en T008 mediante `tests/helpers/http-harness.mjs`, con createSessionRouter y guard reales de T016, puertos/casos de uso dobles y Jest/ESM; no depender de T027 ni sustituir respuestas del router. Cubrir sesión válida/inválida/expirada, identidad derivada y no elegible por cliente, enabled=false sin acceso comercial, cuenta deshabilitada, no-store, DTO/errores sin secretos y fallo de Auth/red distinto de credenciales inválidas. Probar el guard real en ruta técnica de prueba sin implementar endpoints comerciales futuros. Aceptación: todas las aserciones de acceso ejecutadas y correctas, sin omisiones/TODO de estos casos ni fallos de importación como sustituto; comprobar que las denegaciones impiden invocar el puerto comercial, cerrar listeners efímeros y registrar resultados reales en `docs/testing/evidencias/008-session-contract.md`. No prueba Auth/RLS remotos ni login/logout de interfaz; estos permanecen en sus tareas originales. Traza: ACC-01, ACC-02, ACC-03, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T008, T016 y T007. Evidencia local: [lote local — T066](../../docs/testing/evidencias/014-lote-local.md#t066); compilación, arquitectura y pruebas offline correctas, sin proveedor real.

### Publicaciones

- [X] T017 [US1] Implementar modelo/reglas de producto sin SDK en `apps/api/src/modules/catalog/domain/product.ts`, usando [data-model.md — public.unimarket_products.title](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.description](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.category](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.price_amount](data-model.md#entidades-y-propiedad) y [data-model.md — public.unimarket_products.condition_description](data-model.md#entidades-y-propiedad). Conservar precio decimal sin inventar moneda/redondeo. Ejecutar T011 hasta pasar. Traza: ACC-04, ACC-05, ACC-06; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06. Depende: T066 y T009. Consume preparación documentada de T011, sin exigir su verificación final antes de crear el dominio. Cierre real del lote local: [evidencia T017](../../docs/testing/evidencias/014-lote-local.md#t017); casos reales y dobles, sin SQL/remoto. Esta evidencia posterior reemplaza el estado parcial histórico.
- [X] T018 [US1] Implementar crear/listar/detalle y puerto repositorio en `apps/api/src/modules/catalog/application/products.ts`; exponer `ListingReader` mediante `apps/api/src/modules/catalog/public.ts`. Derivar actor autorizado, consultar solo catálogo disponible y no escribir campos de servidor; verificar con puertos falsos creación/denegación/ausencia sin consultar internos de otro módulo. Rechazar cada entrada inválida antes de llamar al puerto de escritura; comprobar con repositorio doble cero inserciones y estado sin cambios, además del mensaje. Traza: ACC-04, ACC-05, ACC-06, ACC-07, ACC-08; RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. Depende: T017 y T009. Cierre real del lote local: [evidencia T018](../../docs/testing/evidencias/014-lote-local.md#t018); casos reales y dobles, sin SQL/remoto. Esta evidencia posterior reemplaza el estado parcial histórico.
- [X] T019 [US1] Implementar adaptador y mapeo de producto en `apps/api/src/modules/catalog/infrastructure/supabase-products.ts`, respetando [data-model.md — public.unimarket_products.id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.owner_id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.image_paths](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_products.is_available](data-model.md#entidades-y-propiedad) y [data-model.md — public.unimarket_products.created_at](data-model.md#entidades-y-propiedad). INSERT solo campos permitidos de T017; omitir reservados del cuerpo y bloquear imágenes, sin agregar Storage. Verificar por dobles JWT por petición, selección disponible/orden estable y DTO decimal; RLS remoto se prueba después. Traza: ACC-04, ACC-06, ACC-07, ACC-08, ACC-18; RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06. Depende: T018. Cierre real del lote local: [evidencia T019](../../docs/testing/evidencias/014-lote-local.md#t019); casos reales y dobles, sin SQL/remoto. Esta evidencia posterior reemplaza el estado parcial histórico.
- [X] T020 [US1] Implementar rutas de producto en `apps/api/src/modules/catalog/presentation/product-routes.ts`: validación de cuerpo/UUID y campos protegidos, DTO seguro y traducción de errores según `contracts/http.md`; usar casos de uso y guard M01. Ejecutar T009 hasta pasar, sin añadir rutas de edición/borrado. Exponer createProductRouter e inyectar guard/casos de uso; ejecutar T009 mediante el montaje aislado T007 antes de la composición final. Traza: ACC-04, ACC-05, ACC-06, ACC-07, ACC-08, ACC-20; RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32. Depende: T019, T009 y T007. Cierre real del lote local: [evidencia T020](../../docs/testing/evidencias/014-lote-local.md#t020); casos reales y dobles, sin SQL/remoto. Esta evidencia posterior reemplaza el estado parcial histórico.

### Solicitudes y decisión del propietario

- [X] T021 [US1] Implementar modelo e invariantes de solicitud en `apps/api/src/modules/agreements/domain/purchase-request.ts` conforme a [data-model.md — public.unimarket_purchase_requests.id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_purchase_requests.product_id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_purchase_requests.buyer_id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_purchase_requests.seller_id](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_purchase_requests.idempotency_key](data-model.md#entidades-y-propiedad), [data-model.md — public.unimarket_purchase_requests.status](data-model.md#estados-y-consistencia), [data-model.md — public.unimarket_purchase_requests.created_at](data-model.md#entidades-y-propiedad) y [data-model.md — public.unimarket_purchase_requests.decided_at](data-model.md#estados-y-consistencia). Conservar solicitud distinta de acuerdo/pago/venta y verificar invariantes de T012. Traza: ACC-09, ACC-10, ACC-11, ACC-12, ACC-13, ACC-14, ACC-16, ACC-19; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-06→HU-03→CA-06. Depende: T020 y T010. Consume preparación documentada de T012, sin exigir su verificación final antes de implementar. Cierre real del lote: [evidencia T021](../../docs/testing/evidencias/014-lote-local.md#t021); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T022 [US1] Implementar envío e idempotencia en `apps/api/src/modules/agreements/application/send-request.ts` y puertos en `apps/api/src/modules/agreements/application/request-ports.ts`; autenticar y validar identidad/habilitación y forma de entrada; buscar primero por comprador verificado y clave bajo JWT/RLS. Si existe, comparar producto y devolverlo sin INSERT ni consulta de disponibilidad, incluso si se ocultó después; otro producto devuelve conflicto. Solo si no existe, consumir ListingReader público, comprobar disponibilidad y rechazar autocompra antes de insertar. Ante colisión/respuesta incierta, releer primero el intento propio y comparar; si no aparece, informar error seguro. Un fallo de lectura no se trata como ausencia. Verificar 201 inicial/200 repetición compatible/conflicto de otro producto sin upsert; no imponer unicidad comprador/producto. Traza: ACC-08, ACC-09, ACC-10, ACC-11, ACC-12; RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. Depende: T021 y T018. Cierre real del lote: [evidencia T022](../../docs/testing/evidencias/014-lote-local.md#t022); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T023 [US1] Implementar decisión por propietario en `apps/api/src/modules/agreements/application/decide-request.ts` con actualización condicional, lectura autorizada ante cero filas, repetición compatible sin reescribir y conflicto incompatible; verificar comprador/tercero y estados finales con T012. Traza: ACC-13, ACC-14, ACC-15, ACC-16, ACC-19; RF-23→HU-14→CA-23, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. Depende: T022. Cierre real del lote: [evidencia T023](../../docs/testing/evidencias/014-lote-local.md#t023); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T024 [US1] Implementar consulta enviada/recibida y detalle en `apps/api/src/modules/agreements/application/read-requests.ts`; exponer casos de uso por `apps/api/src/modules/agreements/public.ts`. Verificar participación, 404 uniforme y lectura histórica independiente de join a producto oculto. Traza: ACC-17, ACC-18, ACC-20; RF-32→HU-17→CA-32, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23. Depende: T023. Cierre real del lote: [evidencia T024](../../docs/testing/evidencias/014-lote-local.md#t024); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T025 [US1] Implementar repositorio M04 en `apps/api/src/modules/agreements/infrastructure/supabase-requests.ts` y pruebas de adaptador en `tests/request-adapter.test.mjs`: INSERT mínimo, recuperación de clave propia, UPDATE condicionado a pendiente/actor, lectura por participación, errores y JWT por petición. Mantener protección atómica del trigger del candidato; no tocar repositorios M02 ni sobrescribir partes/fechas. Buscar por comprador real/clave antes de INSERT y recuperar de la misma forma ante carrera/respuesta incierta, sin depender de un join a producto visible ni consultar disponibilidad para devolver un intento existente. Usar Jest para la suite nueva de adaptador; las pruebas SQL aisladas existentes permanecen separadas. Traza: ACC-09, ACC-11, ACC-12, ACC-13, ACC-14, ACC-15, ACC-16, ACC-17, ACC-18, ACC-19; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10. Depende: T024. Cierre real del lote: [evidencia T025](../../docs/testing/evidencias/014-lote-local.md#t025); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T026 [US1] Implementar rutas M04 en `apps/api/src/modules/agreements/presentation/request-routes.ts` según `contracts/http.md`, rechazando campos desconocidos/protegidos y direction/UUID inválidos; ejecutar T010 hasta pasar y no exponer rutas de borrar/reabrir ni notificaciones ficticias. Exponer createRequestRouter con guard/casos de uso inyectables y ejecutar T010 con el montaje aislado T007 antes de T027. Traza: ACC-09, ACC-10, ACC-11, ACC-12, ACC-13, ACC-14, ACC-15, ACC-16, ACC-17, ACC-19, ACC-20; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10. Depende: T025, T010 y T007. Cierre real del lote: [evidencia T026](../../docs/testing/evidencias/014-lote-local.md#t026); reglas/casos/HTTP o adaptadores ejecutados offline. Reemplaza el estado parcial histórico sin acreditar persistencia remota.
- [X] T027 [US1] Inyectar adaptadores y montar rutas en la única API mediante `apps/api/src/composition/app.ts` y `apps/api/src/composition/server.ts`, con dobles inyectables para pruebas y guard/no-store de todas las rutas privadas. Registrar suites nuevas en `package.json`; ejecutar unitarias/HTTP y arquitectura, sin usar un SDK en dominio ni un backend por módulo. Reutilizar las fábricas verificadas por montaje aislado en T066/T020/T026 y añadir smoke test de composición final en `tests/api-smoke.test.mjs`; no desplazar hacia aquí la primera ejecución de contratos HTTP. Pasar las suites comerciales Jest y la regresión node:test por comandos separados; conservar el smoke técnico existente y no importar un runner dentro del otro. Traza: ACC-01, ACC-02, ACC-03, ACC-06, ACC-11, ACC-15, ACC-17, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-10→HU-06→CA-10. Depende: T016, T066, T020, T026, T013 y T068. Evidencia local: [T027](../../docs/testing/evidencias/027-032-api-interfaz-local.md). Sin proveedor remoto verificado.

### Interfaz integrada

- [X] T028 [US1] Implementar Auth web y cliente de nuestra API en `apps/web/src/infrastructure/supabase-auth.ts` y `apps/web/src/infrastructure/api-client.ts`, reutilizando configuración pública seleccionada y proxy existente. Verificar con `tests/web-clients.test.mjs` propagación de bearer, cancelación de sesión local, errores y ausencia de cache/logs sensibles; negocio no accede a tablas directamente. Preparar contrato de API base local/remota: proxy /api/v1 solo en desarrollo; Pages usa VITE_API_BASE_URL pública validada para API HTTPS aprobada, nunca localhost del visitante. No introducir valores privados. Traza: ACC-01, ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T027. Evidencia local: [lote T027-T032](../../docs/testing/evidencias/027-032-api-interfaz-local.md). No acredita recorrido remoto.
- [X] T029 [US1] Implementar login/logout y estado de sesión en `apps/web/src/features/access/AccessView.tsx` y `apps/web/src/app/session.tsx`; comprobar habilitación con API, limpiar datos privados al salir/cambiar identidad y no afirmar cierre confirmado por Auth si falla la red. Traza: ACC-01, ACC-02, ACC-03, ACC-20, ACC-21; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T028. Evidencia local: [lote T027-T032](../../docs/testing/evidencias/027-032-api-interfaz-local.md). No acredita recorrido remoto.
- [X] T030 [US1] Implementar formulario mínimo en `apps/web/src/features/catalog/ProductForm.tsx` con validación por campo acorde a modelo/contrato, propietario no elegible, carga y éxito solo confirmado; verificar valores inválidos y conservación tras respuesta/refresco con API simulada. Traza: ACC-04, ACC-05, ACC-06, ACC-18, ACC-21; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06, RF-03→HU-02→CA-03, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T029. Evidencia local: [lote T027-T032](../../docs/testing/evidencias/027-032-api-interfaz-local.md). No acredita recorrido remoto.
- [X] T031 [US1] Implementar listado/detalle en `apps/web/src/features/catalog/CatalogView.tsx` y `apps/web/src/features/catalog/ProductDetail.tsx`, con tarjetas, datos mínimos, vacío/carga/error y producto ya no visible; no imágenes ni búsquedas/filtros. Verificar que renderiza texto sin HTML ejecutable ni datos privados de otras fases. Traza: ACC-07, ACC-08, ACC-20, ACC-21; RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32, RF-03→HU-02→CA-03, RF-07→HU-04→CA-07, RF-23→HU-14→CA-23. Depende: T030. Evidencia local: [lote T027-T032](../../docs/testing/evidencias/027-032-api-interfaz-local.md). No acredita recorrido remoto.
- [X] T032 [US1] Implementar envío y vista enviada/recibida con decisión en `apps/web/src/features/requests/RequestAction.tsx` y `apps/web/src/features/requests/RequestsView.tsx`; guardar una clave por intento para reintentos, mostrar estado real tras conflicto y permitir decidir solo al propietario pendiente. Verificar red incierta sin duplicar acción, historia sin depender de detalle oculto y ausencia de chat/avisos/pagos. Traza: ACC-08, ACC-09, ACC-10, ACC-12, ACC-13, ACC-14, ACC-15, ACC-16, ACC-17, ACC-18, ACC-19, ACC-20, ACC-21; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-07→HU-04→CA-07, RF-03→HU-02→CA-03. Depende: T031. Evidencia local: [lote T027-T032](../../docs/testing/evidencias/027-032-api-interfaz-local.md). No acredita recorrido remoto.
- [X] T033 [US1] Integrar navegación corta y estilos en `apps/web/src/app/App.tsx` y `apps/web/src/shared/styles.css` según `docs/sdd/03-sistema-visual.md`; comprobar labels, foco visible, mensajes asociados, estados sin depender solo del color y escritorio/estrecho según contrato UI. No incorporar enlaces a funciones pendientes ni publicaciones del prototipo como datos reales. Traza: ACC-21; RF-03→HU-02→CA-03, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32; complementa AC-05/ESC-09/CQ-09. Depende: T032. Cierre local: 9/9 navegador sobre Vite ya activo, teclado/dos tamanos; evidencia docs/testing/evidencias/033-interfaz-local.md.

### Integración real, permisos/RLS y pruebas del recorrido

- [X] T069 [US1] **Implementación local de la enmienda ya especificada**: consumir las versiones vigentes de `spec.md`, `contracts/http.md` y `data-model.md` que ya incorporan la lectura pública y el objetivo de 10 000 cuentas registradas; no volver a diseñar ni reescribir esos tres documentos. Sincronizarlos al checkout cuando esté disponible. Completar solo los artefactos faltantes del repositorio: `contracts/openapi.yaml`, `contracts/ui.md`, candidata `supabase/migrations/20261125000100_product_purchase_requests.sql`, rutas/DTO/pruebas API/UI y evidencia SDD. Visitantes leen listado/detalle; publicar, solicitar y demás procesos requieren cuenta y membresía habilitada. La meta de 10 000 cuentas no es simultaneidad ni está probada todavía. Añadir una proyección DB de solo lectura limitada a `id,title,description,category,price_amount,condition_description,created_at`, solo para productos disponibles de oferentes habilitados; anon no lee tablas base/membresías/solicitudes. Revisar dueño, modo de seguridad, RLS/ACL y exposición Data API de la vista; no usar service-role, no ampliar datos privados ni crear workflow comercial. API pública usa solo la proyección; oculto/inexistente produce respuesta uniforme, listado con límite/paginación y no-store. Las dos rutas públicas omiten caché autenticada ADR-11. Añadir pruebas de contrato/anon/DTO/filtrado/caché y visitante UI; sin conexión Supabase, dry-run, ejecución SQL o aplicación de migración. Fijar nueva candidata/hash/evidencia para futura revisión humana y autorización. Traza: ACC-07/08, ACC-S2-04/05/06/11; RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, ACC-01/03/20/21 como soporte. Depende: T006, T027, T033, T048, T050, T052 y T053. Salida local; sin resultados remotos. Cierre local: verify salida 0, 662 Jest y 12 navegador; SQL/vista solo preparados, sin resultados de motor. [Evidencia](../../docs/testing/evidencias/069-catalogo-publico.md).
- [ ] T034 [US1] **PUERTA EXTERNA — no reaplicar la migración**: registrar en `docs/testing/evidencias/002-entorno-remoto.md` evidencia de revisión humana y nuevo dry-run de la candidata exacta de T069, disponibilidad de SQL en el proyecto dedicado, cuentas/membresías sintéticas y fixtures preparados por operador autorizado. Confirmar permiso separado para escrituras de prueba y limpieza revisada, sin crear datos ni alterar disponibilidad desde esta tarea. Si no existen, detener las suites remotas; no usar PGlite como sustituto. Recibir también fixture de solicitud propia creada antes de ocultar producto y su clave disponible privadamente al comprador. La preparación corresponde a intervención externa autorizada. T069/T034 no aplican SQL; el dry-run anterior no cubre la vista nueva. Traza: ACC-01, ACC-03, ACC-08, ACC-17–20 y ACC-S2-05/06; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-32→HU-17→CA-32, RF-07→HU-04→CA-07, RF-23→HU-14→CA-23. Depende: T006, T041, T069 y preparación remota externa autorizada. No incluir contraseñas ni identificadores sensibles en evidencia. Estado 2026-11-27: aplicación externa salida 0 y metadatos reportados; falta preflight funcional externo de RLS y fixtures autorizados, sin exigir cierre de T036 para evitar un ciclo. Autorización expresa F01–F11/preparación/limpieza vigente desde 2026-11-27; no se vuelve a pedir. Ejecutor exclusivo implementado en scripts/t034-rls-preflight.mjs y módulos, con manifiesto/guardas/limpieza por IDs y sin usar integration-remote que exige T034 completa. Verificación offline: 21 tests Node y 23 controles PowerShell correctos; -CheckOnly ready_for_inputs, salida 0 sin entradas ni red. Solicita solo URL, clave publicable y PAT, más cotejo privado de ref; no contraseña SQL ni CLI. F01–F11 reales aún sin ejecutar, por lo que no se marca completa. [Procedimiento](../../docs/testing/t034-ejecucion-manual.md). Investigación local posterior de execution_failed: manifiesto preparation/failed, cinco planned y ningún F ejecutado; subpaso/tráfico remoto antiguo no confirmables por falta de diagnóstico persistido. Se amplía diagnóstico seguro (paso/HTTP/códigos/contadores), verificado solo con dobles. Reconciliación local posterior expresamente autorizada: todas las guardas prewrite verificadas; copia original íntegra, outcome aborted_prewrite y solo lock asociado liberado. Sin consultas/limpieza remotas ni nueva corrida; no se declara éxito de F01–F11. La limpieza final autorizada impide suponer fixtures disponibles después para T035–T039. [Plan y bloqueo](../../docs/testing/t034-plan-rls-fixtures.md). No se marca completa.
- [ ] T035 [US1] Crear/ejecutar integración opt-in Auth→API→PostgREST en `tests/integration/first-delivery.test.mjs` con configuración del proceso y cuentas autorizadas; comprobar login real, producto persistido, solicitud, ambos desenlaces y dos nuevas lecturas/accesos por participante. Registrar resultados seguros en `docs/testing/evidencias/002-integracion.md`, sin secretos ni cleanup automático destructivo. Para cada entrada inválida de producto de la matriz T009/T011, enviar también a API y exigir error/campo más cero registros nuevos persistidos: comparar antes/después el conjunto de IDs de productos del actor con su JWT en fixture aislado sin escrituras concurrentes. Incluir cada obligatorio omitido/blanco, límites/formatos, precio negativo/no representable y campos protegidos/desconocidos; no usar clave privilegiada ni limitar evidencia al mensaje. Traza: ACC-01, ACC-04, ACC-05, ACC-07, ACC-09, ACC-13, ACC-14, ACC-18; RF-03→HU-02→CA-03, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T034, T027.
- [ ] T036 [US1] Crear/ejecutar matriz de permisos RLS remota y contrastarla con API en `tests/integration/rls.test.mjs`; probar anon: SELECT permitido solo en `unimarket_public_products`, denegado en tablas base/membresías/solicitudes; confirmar vista filtra producto oculto y propietario deshabilitado. Probar A/B/C, no habilitado/deshabilitado, autoactivación, dueño/partes falsas, columnas protegidas, UPDATE/DELETE prohibidos y solicitud histórica con producto oculto. Usar clave publicable y JWT reales, nunca propietario de tabla/service-role para acreditar acceso. Registrar cero filtraciones/cambios ajenos en `docs/testing/evidencias/002-rls.md`. Traza: ACC-02, ACC-03, ACC-06, ACC-08, ACC-10, ACC-11, ACC-15, ACC-17–20, ACC-S2-05/06; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T034, T035 y T069.
- [ ] T037 [US1] Crear/ejecutar concurrencia real en `tests/integration/request-concurrency.test.mjs`: tres envíos simultáneos del mismo intento generan una fila, misma clave/otro producto no sustituye, dos decisiones incompatibles producen como máximo una transición y repetir decisión no reescribe fecha/partes. Registrar filas/estados autorizados sin tokens en `docs/testing/evidencias/002-concurrencia.md`. Con el fixture autorizado de T034, repetir comprador/clave/producto después de haberse ocultado el producto: devuelve el mismo id/estado sin duplicar; clave nueva no crea solicitud y misma clave/otro producto conserva conflicto. La suite no cambia disponibilidad: requiere evidencia previa de creación seguida de ocultación por operador autorizado. Traza: ACC-12, ACC-16, ACC-19; RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-06→HU-03→CA-06. Depende: T036.
- [ ] T038 [US1] Crear/ejecutar E2E con contextos separados en `tests/e2e/first-delivery.spec.ts`: visitante sin sesión navega listado y detalle; A publica, B consulta/solicita, A acepta y B ve estado; repetir con rechazo, refrescar/reingresar dos veces y comprobar que visitante/C/logout no acceden a operaciones ni solicitudes privadas. Registrar recorridos sin sesiones/cabeceras en `docs/testing/evidencias/002-e2e.md`; detener si el entorno falla, no simular éxito. Traza: ACC-01–04, ACC-07–09, ACC-13–15, ACC-17–18, ACC-20; ACC-S2-05/06; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T033, T037 y T069. Bloqueo vigente 2026-11-27: T037 pendiente; faltan concurrencia real de tres envíos, decisión única y reintento histórico, precedidos por T035/T036 y los fixtures/validación de T034. No basta aplicación/metadatos.
- [ ] T039 [US1] Crear/ejecutar escenarios de interfaz en `tests/e2e/usability.spec.ts`: invalidación de cada campo, red/carga/vacío/error, teclado y ambos desenlaces en tamaños del contrato UI, sin depender solo de color. Registrar capturas sintéticas sanitizadas y obstáculos en `docs/testing/evidencias/002-usabilidad.md`, sin contraseña visible ni exportar sesión. Por cada entrada inválida, comprobar mensaje asociado y ausencia de producto nuevo persistido mediante lectura autorizada de IDs antes/después en fixture aislado; T035 verifica además rechazo al enviar directamente a API, aunque UI impida el envío. Traza: ACC-05, ACC-20, ACC-21; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06, RF-03→HU-02→CA-03, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32; complementa AC-05/ESC-09/CQ-09. Depende: T038. Bloqueo vigente 2026-11-27: T038 pendiente; requiere recorrido E2E real previo y prueba de invalidación con cero persistencia, teclado y dos tamaños, sin sustituirlos por dobles.

**Checkpoint US1**: no declarar completa antes de pruebas reales y ambos desenlaces. Test/fixture incompleto, SQL sin aplicar con permiso o fallo de red deja aceptación bloqueada, nunca aprobada por documentación.

## Phase 4: Verificación offline y cierre transversal

Los IDs se conservan por trazabilidad; el orden numérico no impone dependencias.
T040/T041 son el control local/offline y se ejecutan antes de T034 sin esperar
integración remota/E2E. T042/T043 cierran después de T039, con nueva comprobación
local final. Esta sección agrupa dos momentos; seguir el grafo y las dependencias.

- [X] T040 Integrar suites offline en `package.json`, `scripts/verify.mjs` y `.github/workflows/ci.yml`; mantener suites remotas/E2E separadas y opt-in, sin migrar ni usar secretos en PR. Verificar workflow/build y registrar resultado GitHub solo si se ejecutó realmente; configuración no equivale a CI aprobada. Esta tarea integra y ejecuta CI/verificación offline con configuración sintética y servicios dobles, sin exigir T034–T039; mantener descubrimiento y ejecución remota separados. Incorporar incrementalmente las pruebas locales de interfaz al estar listas. Integrar además Jest/cobertura de T045/T046, validación OpenAPI de T050 y límites arquitectónicos de T047; CI offline no ejecuta k6 ni requiere disponibilidad de servicios Cloudflare. La publicación Pages se prepara por T063 con job needs: verify del mismo workflow; este control CI no publica ni depende de despliegue cloud. Traza de soporte: ACC-02, ACC-20 y cobertura offline de ACC-01 a ACC-21; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T027, T046, T047 y T050. Cierre local: verify sin SQL salida 0; workflow validado, no ejecutado en GitHub. [Evidencia](../../docs/testing/evidencias/040-ci-offline.md).
- [X] T041 Ejecutar `npm run verify` y revisar límites con `scripts/check-architecture.mjs`/`tests/architecture.test.mjs`; registrar ocho módulos/cuatro capas, tipos/build/pruebas y revisión de logs/DTO/no-store en `docs/testing/evidencias/002-verificacion.md`. Corregir fallos dentro de la tarea correspondiente y repetir solo checks afectados; no confundir chequeo offline con integración. Completar este control local antes de abrir T034; no requiere tablas, cuentas ni suites remotas disponibles. La puerta previa T005/T006 se conserva y no equivale a aplicación de SQL. Traza: ACC-02, ACC-06, ACC-11, ACC-15, ACC-17, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32, RF-10→HU-06→CA-10. Depende: T033 y T040. Cierre: verify final salida 0, sin SQL/servicios/entorno privado. [Evidencia](../../docs/testing/evidencias/002-verificacion.md).
- [ ] T042 Consolidar evidencia por ACC/SC/RF/HU/CA en `docs/testing/evidencias/002-aceptacion.md` y actualizar comandos/limitaciones realmente observados en `specs/002-first-delivery/quickstart.md`. Confirmar los conteos de `docs/sdd/00-trazabilidad.md` y `specs/002-first-delivery/backlog.md` sin eliminar requisitos ni marcar como completos CA parciales; separar pendiente/bloqueado/probado. Después del E2E repetir `npm run verify` y comprobaciones locales afectadas como control final; registrar el resultado separado del control offline previo T041 y de los resultados remotos. Este cierre conserva aceptación funcional de F1; no declara completa toda la rúbrica de Sprint 2, cuyo cierre separado es T061. Traza: ACC-01 a ACC-21, SC-001 a SC-006; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T039 y T041.
- [ ] T043 Ensayar la guía y revisar la aceptación con el equipo en `docs/testing/evidencias/002-aceptacion.md`: verificar seis SC con evidencia, fallos abiertos, disponibilidad real y exclusiones; registrar aprobado/parcial/bloqueado sin inventar aprobación. Mantener metas globales no medidas como pendientes; Sprint 2 planifica k6 en T057–T060 y caché autenticada por ADR-11 en T052–T054. Pages/CDN siguen con configuración y despliegue pendientes; DNS personalizado espera dominio y Workers espera T062. La aceptación funcional no cierra automáticamente la rúbrica. Traza: ACC-01 a ACC-21, SC-001 a SC-006; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T042. Salida: decisión revisable y demo solo si pasó criterios; ninguna función se considera hecha por esta lista.

## Dependencies & Execution Order

### Puertas y fases

```text
T001 → T002 → T003 → T004 → T005 [dry-run; STOP]
                                   ↓ revisión humana
                                 T006 → T007 [montaje aislado]
                                          ↓
                     T008 / T009 / T010 / T011 / T012 / T013
                                          ↓ según dependencias
T008 [preparación] → T014 → T015 → T016 → T066 [verificación] → T017 → T018 → T019 → T020
                                          ↓
T021 → T022 → T023 → T024 → T025 → T026 → T027
                                          ├→ T040 [CI/offline]
                                          └→ T028 → T029 → T030 → T031 → T032 → T033
T033 + T040 → T041 [verify local, antes de pruebas remotas]
                  ↓ + preparación remota externa autorizada
T069 [X: cierre local y evidencia] → T034 [revisión humana, nuevo dry-run autorizado y preparación externa] → T035 → T036 → T037 → T038 → T039
                                                    ↓ + T041
                                     T042 [verify final] → T043
```

Las dependencias exactas son las declaradas en cada tarea; las flechas largas solo resumen bloques. T040 puede iniciar al terminar T027; T041 espera además T033 y no tiene dependencia de T034–T039. T069 ya cerró la alineación e implementación local; T034 exige el control offline T041, revisión humana de la candidata exacta, nuevo dry-run autorizado y preparación externa. T038 requiere interfaz y verificación remota. T005/T006 bloquean inicio de US1. T034 bloquea pruebas reales, no el trabajo offline ya autorizado. Si la intervención remota externa no está autorizada/disponible, terminar lo permitido offline y reportar aceptación pendiente; nunca añadir aplicación automática para completar esta lista.

### User Story Dependencies

US1 es la única historia y constituye todo el MVP de esta entrega. No depende de implementar F2–F5 ni de ejecutar `001` como funcionalidad separada. Configuración → catálogo público de solo lectura → identidad/autorización → publicaciones → solicitudes → integración/UI y pruebas conforman una sola historia, sin recortar RLS. Los permisos se diseñan en T004, se revisan localmente en T069 y se verifican en T013/T036; no se dejan para corregirlos tras la demo.

### Paralelismo permitido

T008–T013 están marcadas `[P]`: después de T007 pueden prepararse en archivos distintos y con dobles/SQL efímero, sin depender entre sí. Por ejemplo, contratos de sesión en `tests/session-contract.test.mjs` y contratos de producto en `tests/products-contract.test.mjs`; en otro par, reglas de producto y solicitud en sus archivos separados. No lanzar implementación hasta tener sus pruebas y dependencias; no modificar simultáneamente composición, package.json ni lockfile desde tareas distintas.

La base sigue siendo una persona: ejecutar secuencialmente esos trabajos es válido. `[P]` no reduce horas-persona ni presume un segundo integrante. No hay historias paralelas adicionales.

## Implementation Strategy

1. Completar preparación/revisión y detenerse tras preview para revisión explícita. No convertir esa revisión en permiso de aplicar SQL.
2. Con continuación offline autorizada, preparar pruebas y luego identidad, productos y solicitudes mediante puertos/adaptadores, manteniendo una API.
3. Conectar interfaz mínima e integrar CI offline en T040; pasar T041 antes de pruebas remotas, sin esperar disponibilidad de sus fixtures. Cada bloque puede mostrar evidencia local parcial, sin llamarlo primera entrega terminada.
4. Cuando la dependencia remota externa esté autorizada y lista, ejecutar integración, RLS directo, concurrencia y E2E. Persistencia real y negativos no son recortables.
5. Tras E2E repetir verificación local en T042 y revisar evidencia y seis SC; demostrar solo lo implementado/probado. Conservar intactos 47 RF posteriores y partes residuales. No añadir funciones para eludir fixtures pendientes.

## Resumen y revisión de esta lista

**69 tareas**: se conservan los IDs anteriores y se añaden T066–T069 como tareas complementarias sin renumerar. T069 completada en su alcance local según reporte de cierre 2026-11-26; estado actualizado: 48/69 (base previa 47/68). Añade catálogo público seguro, candidata actualizada localmente y criterio de 10 000 cuentas registradas con crecimiento futuro. La candidata no se aplicó y la capacidad no se declara probada; T034 sigue como puerta externa. T005/T006/T007/T008/T013/T027–T033/T040/T041/T048–T050/T052/T053/T067/T068 conservan sus estados y evidencias; T069 enlaza su nueva evidencia local. T062 sigue parcial; sin persistencia remota ni despliegue acreditados. Los demás destinos de evidencia se crean al ejecutar cada tarea. Estado actualizado: T005 completada por reporte manual (salida 0, argumento coincidente, sin aplicar SQL); T006 completa como revisión de políticas, sin aprobación de aplicación SQL; T007 completa como fundamento HTTP local; T008 preparación completa y T066 verificación local completa; T001, T002 y T003 tienen evidencia local y T004 informe de revisión estática con bloqueos de aprobación; T044 matriz documental inicial completada; T045 infraestructura Jest verificada; T052 contrato de caché documentado; T062 sigue sin marcar: runtime técnico verificado y destino aprobado; integración técnica de bindings/caché pendiente. Las demás tareas no se ejecutaron en esta intervención. La evidencia disponible para T069 está enlazada; los demás destinos se crearán al cerrar cada tarea.

La base funcional conserva **24–42 horas-persona para una persona**. La ampliación Sprint 2 añade **18–33** de esfuerzo técnico incremental propuesto: subtotal previo **42–75**. La viabilidad/entrega Cloudflare añade **6–12**: total previo **48–87**, sin esperas externas ni despliegue de API aprobado. El esfuerzo real de T069 no fue cuantificado; no se infiere desde el número de pruebas ni representa fecha o máximo garantizado. La meta de 10 000 cuentas registradas no está probada y no implica simultaneidad. No suma una segunda vez pruebas o revisión ya incluidas. Espera de operador/revisión/preparación remota no es tiempo productivo y aumenta duración transcurrida. No hay presupuesto de horas ni compromiso de calendario para F2–F5.

Los veinte campos propios del modelo están citados explícitamente en tareas implementadoras: membresía en T014, campos comerciales del producto en T017, campos derivados/reservados del producto en T019 y solicitud en T021. Auth.users es referencia administrada externa, no tabla que implemente esta fase. Los enlaces resuelven a las secciones canónicas; las restricciones no se duplican ni se reinterpretan como políticas aprobadas.

La generación original creó tasks.md; esta revisión documental corrige únicamente E1/U1/U2/I1. No instala CLI/SDK, ejecuta pruebas de aplicación, conecta servicios, modifica SQL ni lee archivos privados. Las discrepancias de T05/README, ratificación constitucional y políticas abiertas conservan su registro en plan/spec; no se resuelven silenciosamente.

Antecedente de validación antes de Sprint 2: 43 checkboxes/IDs conservados, etiquetas US1 solo en su fase, rutas concretas y trazas en cada tarea, referencias a los 21 ACC, enlaces/anclas locales válidos, veinte citas de campos y dependencias verificadas por grafo en aquella revisión, sin ciclos; T034→T041 conserva los IDs e impone ejecución offline anterior a la verificación remota. La revisión Sprint 2 añade dependencias de configuración Jest/OpenAPI y se vuelve a analizar al terminar. Se compararon hashes de diez fuentes de diseño/constitución/backlog/SQL antes y después: intactas. Se comprobó antes y después que `.specify/extensions.yml` no existe; no hay hooks que despachar. Estas verificaciones no ejecutan las tareas ni acreditan funciones comerciales.

## Phase 5: Sprint 2 — entregables técnicos y puertas de evaluación

Esta fase agrega tareas transversales, sin nuevas historias ni RF. ADR-11 define caché para el catálogo autenticado y añade ACC-S2-01–10; la enmienda T069 delimita lectura pública y agrega ACC-S2-11 sin cambiar los 21 ACC originales. C1–C8 son las
filas de rúbrica de plan.md. T001–T043 conservan su función y sus correcciones;
los IDs no determinan el orden. Los reportes y archivos técnicos siguientes son
destinos futuros, no entregables creados por esta edición.

- [X] T044 Registrar matriz C1–C8, estado inicial, responsables y decisiones de alcance/capacidad en `docs/testing/evidencias/sprint2-matriz.md`, usando `specs/002-first-delivery/plan.md` como propuesta. Confirmar 54 RF/29 HU/54 CA, 21 ACC, 47 RF posteriores y E1/U1/U2/I1 corregidos; no afirmar aprobación ni ejecución. La matriz original cubre diez ACC-S2; T069 agrega ACC-S2-11 para base de 10 000 cuentas registradas y escalado futuro, pendiente de registrar/evaluar. Separar estados de CI, Pages, CDN, caché y Workers. Traza: C1–C8; ACC-01 a ACC-21; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: ninguna. Salida original: cobertura planificada, sin aprobación de rúbrica ni ejecución remota.
- [X] T045 Preparar Jest compatible con Node24/ESM y TypeScript compilado en `jest.config.mjs`, `package.json` y `package-lock.json`; crear prueba mínima sintética `tests/jest-bootstrap.test.mjs`. Definir comando Jest separado de regresión node:test/PGlite; descubrir T007–T012 y adaptadores T015/T025 solo con Jest. Verificar ejecución aislada antes de comenzar esas suites; fijar versiones/opciones ESM y documentar interpretación de mapas de fuente en `docs/testing/evidencias/sprint2-jest.md`. No mezclar Vite ni forzar Jest en frontend. Traza: C7, C2; soporte ACC-02, ACC-05, ACC-06, ACC-11, ACC-15, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T003 y T044. Evidencia: [sprint2-jest.md](../../docs/testing/evidencias/sprint2-jest.md); bootstrap ESM/TypeScript 3/3 y descubrimiento aislado verificados, sin cobertura ni negocio.
- [X] T046 Configurar cobertura de Jest en `jest.config.mjs` y scripts de `package.json`; producir `coverage/jest/lcov.info`, HTML y resumen por capa/módulo activo. Incluir archivos no importados de users/catalog/agreements, declarar exclusiones y JS emitido versus TS; medir líneas/ramas/funciones/sentencias sin presentar frontend ni módulos futuros como cubiertos. Proponer umbral tras primera medición y registrar aprobación o pendiente, sin inventar mínimo docente. Verificar que fallo de test/umbral aprobado produce salida no cero. Evidencia: `docs/testing/evidencias/sprint2-cobertura.md`. Traza: C7; soporte ACC-01 a ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T027 y T045. Cierre local: 648/648 y puertas negativas; umbral propuesto pendiente de aprobacion, evidencia sprint2-cobertura.md.
- [X] T047 Revisar implementación de capas, SOLID y patrones con `scripts/check-architecture.mjs` y `tests/architecture.test.mjs`; documentar regla→archivo→prueba en `docs/testing/evidencias/sprint2-arquitectura-solid.md`. Demostrar responsabilidades separadas, repositorio detrás de puerto, inyección y adaptadores; dominio sin Express/SDK y colaboración por public.ts. No añadir patrones decorativos ni implementar los cinco módulos reservados. Conservar separación de entrypoints Node/Worker y verificar que cualquier adaptador técnico no introduce otro backend ni dependencias Cloudflare en dominio. Traza: C1, C2, C6; ACC-06, ACC-11, ACC-15, ACC-17; RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T027. Salida: check y revisión de código, no solo dibujo. Cierre local: arquitectura 3/3 y revision codigo, evidencia sprint2-arquitectura-solid.md.
- [X] T048 Crear `specs/002-first-delivery/contracts/openapi.yaml` OpenAPI 3.0.3 derivado de contratos HTTP/modelo vigentes: rutas session/products/requests/decision, entradas/salidas/errores, UUID, precio decimal string, bearer, operationId y ejemplos sintéticos. La validación cerrada el 2026-11-26 describe ocho operaciones con autenticación según contrato de ese momento; T069 debe añadir seguridad `anon` solo a los dos GET del catálogo, PublicProduct y la vista pública sin invalidar la evidencia histórica. La validación anterior se conserva como válida para su versión, sin afirmar que prueba la enmienda. No inventar endpoint Auth propio. Traza: C4, C3; ACC-01 a ACC-20, ACC-S2-05/06; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T006 y T044. Cierre local 2026-11-26 anterior conservado en evidencia; no acredita el cambio público.
- [X] T049 Servir especificación y Swagger UI locales desde `apps/api/src/composition/openapi-docs.ts` e inyectarlos en `apps/api/src/composition/app.ts`, mediante /api/openapi.json y /api/docs. Recursos locales, sin tokens reales/autorization persistida ni envío a validador externo; vista no concede acceso comercial. Verificar documento cargado y seguridad de configuración con `tests/openapi-docs.test.mjs`, usando Jest. Traza: C4; soporte ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T048 y T027. Cierre: Swagger UI 5.36.0 fijada; assets locales y navegador correctos. [Evidencia](../../docs/testing/evidencias/049-swagger-local.md).
- [X] T050 Añadir prueba Jest de concordancia en `tests/openapi-contract.test.mjs`: rutas/métodos, cuerpos, DTO, códigos, security y respuestas reales del montaje aislado contra OpenAPI. Comprobar error/campo más cero inserciones por producto inválido y reintento previo a disponibilidad aun con producto oculto; no contar el YAML como implementación. Registrar validación en `docs/testing/evidencias/sprint2-openapi.md`. Añadir ACC-S2-04: no-store/bypass previsto para toda API autenticada aunque se reutilice DTO común interno; las pruebas CDN reales corresponden a T065. Traza: C4, C7; ACC-02, ACC-05, ACC-06, ACC-08, ACC-12, ACC-15, ACC-17, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T048, T049 y T027. Cierre: 133 capturas/8 operaciones; 650 Jest correctas. [Evidencia](../../docs/testing/evidencias/050-concordancia-openapi.md).
- [ ] T051 Revisar consultas del catálogo/solicitudes e índices existentes mediante `tests/integration/query-plans.test.mjs`; registrar volumen sintético, predicados, planes y mediciones en `docs/testing/evidencias/sprint2-consultas-indices.md`. Contrastar motor efímero y Supabase autorizado con actor/RLS, sin extrapolar planes de datos mínimos a gran escala; si se usa EXPLAIN ANALYZE, solo SELECT autorizados. Proponer cambios de índices por separado, sin modificar/aplicar el SQL candidato ni ejecutar DDL. Traza: C5, C8; ACC-07, ACC-17, ACC-18; RF-10→HU-06→CA-10, RF-32→HU-17→CA-32, RF-06→HU-03→CA-06; AC-06/ESC-04/CQ-04. Depende: T034, T035 y T036.
- [X] T052 Mantener el contrato técnico de caché autenticada en `specs/002-first-delivery/contracts/cache.md` y ADR-11. Enmienda: aplica a rutas autenticadas; las dos lecturas públicas consultan la vista segura y omiten esta caché. No cachear respuestas públicas en CDN/HTTP; todas conservan no-store/bypass. La estrategia T052 está completada históricamente; T069 actualiza el límite entre ambas vías sin alterar su prueba de coherencia autenticada. Evidencia original: [sprint2-cache-contrato.md](../../docs/testing/evidencias/sprint2-cache-contrato.md).
- [X] T053 Implementar puerto/adaptador de caché autenticada en `apps/api/src/modules/catalog/application/catalog-cache.ts` y `apps/api/src/modules/catalog/infrastructure/catalog-cache.ts` según [ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md#caché-de-aplicación-del-catálogo-autenticado). Autenticar/habilitar antes del lookup; usar solo proyección común y revalidar fuente bajo JWT/RLS antes del hit, sin privilegiadas. Invalidar después de persistir creación/edición/ocultación/visibilidad u oferente deshabilitado; proteger fills por generación. Aplicar TTL/límites/fallos de ADR-11 y sus diez ACC-S2, sin stale sensible ni datos de sesiones/solicitudes/comprobantes/enlaces. No crear endpoints RF-09. Memoria compartida de único proceso local no demuestra coherencia Workers. Traza: C5, C6; soporte ACC-07, ACC-08, ACC-20; RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32. Depende: T052 y T018. La implementación local verifica el contrato autenticado original; T069 añade prueba separada de exclusión de la ruta pública. Evidencia: [sprint2-cache.md](../../docs/testing/evidencias/sprint2-cache.md); implementación local y nueve pruebas correctas; no coherencia Workers/remota acreditada.
- [ ] T054 Probar caché autenticada con Jest en `tests/authenticated-catalog-cache.test.mjs` e integración opt-in en `tests/integration/authenticated-catalog-cache.test.mjs`. Cubrir ACC-S2-04–08: A/B habilitados comparten DTO tras verificaciones, visitante/JWT inválido/deshabilitado generan cero lookups a la caché autenticada; además los GET públicos van por la vista y nunca la invocan. Proyección autenticada excluye filas ocultas/datos privados; clave publicable+JWT/RLS sin bypass; invalidación, fill concurrente, TTL/límites y errores sin stale. Cambios externos usan fixtures autorizados; no RF-09 nuevo ni cambios SQL. Registrar por separado evidencia pública y caché autenticada. Depende: T053, T036 y T069 para cierre integrado; preparación/pruebas locales posibles sin servicios remotos. Avance local 2026-11-27 tras T062: 23 pruebas Jest puras correctas (9 conservadas y 14 casos nuevos), sin HTTP/SQL/servicios; orden de autorización, proyección vigente por solicitante, fill asíncrono, fallos y TTL comprobados. T036 sigue pendiente para cierre integrado; no marcar completa. [Evidencia](../../docs/testing/evidencias/sprint2-cache.md).
- [ ] T055 Obtener ejecución real del workflow `.github/workflows/ci.yml` en repositorio/commit autorizados y registrar URL de run, SHA, jobs, conclusiones y artefactos Jest/cobertura/build/OpenAPI en `docs/testing/evidencias/sprint2-github-actions.md`. Conservar permisos mínimos, suites remotas/k6 opt-in fuera de PR, sin migraciones ni secretos. Publicación del código requiere contexto autorizado; si no hay acceso/run, registrar bloqueo, no simular evidencia. Documentar entrega local del build y despliegue futuro pendiente, sin afirmar CD productivo. Registrar CI de ACC-S2-01; el job de publicación y sus evidencias corresponden a T063/T064, no confundir build local con CD realizado. Traza: C7; soporte ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T041, T046, T050 y repositorio/permisos externos. Avance documental 2026-12-04: resultado positivo real comunicado para main/11fdb4b, verify success, 146 s; ejecución acreditada, URL y registro de artefactos pendientes. Sin cierre integral; [evidencia de aceptación](../../docs/testing/evidencias/sprint2-github-actions.md).
- [X] T056 Crear matriz ESC-01–ESC-09→CQ originales→prueba/evidencia o fase pendiente en `docs/testing/evidencias/sprint2-calidad.md`. Vincular T039 a ESC-09 y T057–T060 a ESC-04; documentar ESC-01/02/03/05/06 pendientes de pagos/comprobantes/tutorías/correo, sin sustituirlos por analogías. Medir recuperación local y separar de disponibilidad mensual; registrar ESC-08/costo/DNS/CDN como documental pendiente. Vincular ACC-S2-01–11 a CI/CD/caché/viabilidad/capacidad de cuentas y conservar pendientes los ESC de funciones futuras; Pages publicado no completa nueve escenarios. Traza: C8; ACC-18, ACC-21, ACC-S2-11; RF-03→HU-02→CA-03, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32; AC/ESC/CQ originales sin cierre ficticio. Depende: T041 y T069. Salida: cobertura parcial explícita de los nueve escenarios, no nueve pruebas aprobadas. Cierre 2026-11-27: nueve ESC/CQ y once ACC-S2 trazados con evidencia/fases pendientes; medicion local sin red de tres reinicios de composicion real, mediana 411.360 ms, sin RTO productivo ni disponibilidad mensual acreditados. [Evidencia T056](../../docs/testing/evidencias/sprint2-calidad.md), [medicion](../../docs/testing/evidencias/056-recuperacion-local.json).
- [X] T057 Preparar `tests/load/catalog.k6.js` y `tests/load/README.md` según perfil propuesto de plan.md; revisar herramienta/versión, executor, escalones, pacing, mezcla de GET públicos/autenticados, pool JWT por proceso, métricas por etapa, abortos y presupuesto del generador/API/Supabase. Definir además dataset sintético de 10 000 cuentas registradas, separado del conteo de VUs, y documentar límites y vía de escalado futuro. Validar sintaxis/guardas offline sin cargar archivos privados; no llamar al entorno real ni permitir destino por defecto. Documentar aprobación o bloqueo de capacidad/destino en `docs/testing/evidencias/sprint2-k6-perfil.md`, antes de carga remota. Traza: C8; ACC-07, ACC-08, ACC-20, ACC-S2-11; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-22→HU-13→CA-22, RF-32→HU-17→CA-32; AC-06/ESC-04/CQ-04. Depende: T044, T056 y T069. Cierre de preparación 2026-12-02: k6 2.4.0 oficial fijado por versión/hash; inspect nativo aislado de ambos perfiles salida 0 y siete pruebas de guardas afectadas correctas. Nueve pruebas anteriores del perfil no repetidas. Capacidad/destino real/pool/monitor/presupuesto explícitamente bloqueados, cumpliendo la salida aprobación o bloqueo sin autorizar carga remota. T058 sigue bloqueada por T051/T038 y permiso específico. El intento independiente loopback abortó en setup (un GET total, cero medidos), sin rendimiento acreditado. [Evidencia](../../docs/testing/evidencias/sprint2-k6-perfil.md). Actualización 2026-12-03: medición diagnóstica independiente del Worker loopback completada con 1 VU/10 s y proveedor en memoria; 18 GET medidos/19 totales, sin convertirla en T058/T059 ni acreditar capacidad real. [Evidencia](../../docs/testing/evidencias/sprint2-worker-estable-edge.md).
- [ ] T058 Ejecutar solo smoke k6 aprobado de 1 VU/30 s y 5 VU/60 s con `tests/load/catalog.k6.js`, sobre API local y Supabase dedicado autorizado, tras E2E y revisión de consultas. Registrar checks, errores, destino/recursos sin secretos en `docs/testing/evidencias/sprint2-k6-smoke.md`. Si falta pool/capacidad/permiso o hay fallo, parar; no avanzar ni usar otro proyecto. Traza: C8; ACC-07, ACC-08, ACC-20; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-22→HU-13→CA-22, RF-32→HU-17→CA-32. Depende: T057, T051, T038 y autorización expresa de carga.
- [ ] T059 Ejecutar perfil progresivo aprobado de `tests/load/catalog.k6.js` hacia 50/100/250/500/1.000/1.500/2.000 VU con tiempos/guardas de plan.md; medir etapa 500 frente a CQ-04, sin presentar 2.000 como SLA original. Parar ante guardas o capacidad insuficiente; conservar series/resumen sanitizados en `docs/testing/evidencias/sprint2-k6-resultados/`. Distinguir VU alcanzados, identidades registradas y RPS: las 10 000 cuentas registradas son un objetivo de base de datos, no VUs ni simultaneidad; documentar margen de escalado futuro. No afirmar 2.000 VU sin evidencia ni forzar carga al proveedor. Traza: C8; ACC-07, ACC-20; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32; AC-06/ESC-04/CQ-04. Depende: T058 y aprobación de capacidad para cada escalón.
- [X] T060 Consolidar script/revisión, perfil, p50/p95/p99, errores/checks/RPS, recursos, identidades/VU, máximo sostenido y razones de parada en `docs/testing/evidencias/sprint2-k6.md`. Adjuntar evidencia de T058/T059 si existió; si hubo bloqueo registrar pendiente, sin inventar mediciones, extrapolar mocks ni marcar T059 completa. Separar requisito original 500 de objetivo rúbrica 2.000 y documentar limitaciones del entorno. Traza: C8; soporte ACC-07, ACC-20; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-32→HU-17→CA-32; ESC-04/CQ-04. Depende: T057 y resultado o bloqueo registrado de la ejecución de carga. Cierre documental 2026-12-02: informe con versión/revisiones, perfil, métricas no disponibles, intento local abortado, recursos no medidos y bloqueos T058/T059. No certifica CQ-04, 500/2000 VU ni 10000 cuentas. [Evidencia T060](../../docs/testing/evidencias/sprint2-k6.md). Actualización 2026-12-03: informe ampliado con medición local válida y límites, conservando abortos históricos; no cierra T058/T059. [Verify y estado vigente](../../docs/testing/evidencias/sprint2-verify-2026-12-03.md).
- [ ] T061 Revisar la matriz `docs/testing/evidencias/sprint2-matriz.md` con evidencia de cada C1–C8 y referencias a T047–T060, más aceptación funcional T043 y enmienda T069. Registrar implementado/probado/documentado/parcial/bloqueado por criterio y autorizaciones faltantes; verificar backlog/fases intactos. Repetir checks locales afectados sin migrar. Si caché/GitHub/Pages/CDN/k6 no se ejecutaron, informar parcial. Incluir T062–T065 y ACC-S2-01–11; distinguir base de 10 000 cuentas registradas de usuarios concurrentes y documentar crecimiento futuro sin afirmar prueba productiva no realizada. Repetir verify y privacidad después de cambios; no declarar demo remota completa por servir estáticos. Traza: C1–C8; ACC-01 a ACC-21, ACC-S2-11 y SC-001–SC-006; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23, RF-32→HU-17→CA-32. Depende: T043, T044, T060 y T069; recoger ramas condicionales sin convertir un bloqueo en aprobación.

### Grafo adicional de Sprint 2

```text
T044 + T003 → T045 → T007 → suites/módulos → T027
T006 + T044 → T048 → T049 (+T027) → T050
T027 → T046 (+T045) / T047
T027 + T046 + T047 + T050 → T040 → T041 (+T033)
T069 [X: actualización local de OpenAPI, UI, candidata y pruebas; capacidad 10k aún no acreditada]
T041 + T069 → T034 [revisión, nuevo dry-run y preparación externa] → T035 → T036 → T051
T041 + T046 + T050 → T055 [GitHub/permisos]
T044 → T052 [caché autenticada; público fuera de ella]
T052 + T018 → T053 → T054 [local; público omitido; integración tras T036]
T041 → T056 → T057 (+T044)
T057 + T051 + T038 + permiso de carga → T058 → T059
T057 + resultados o bloqueo de carga → T060
T043 + T044 + T060 + estados de C1–C8 → T061
```

La dependencia T007→T045 exige que Jest esté preparado antes de los contratos;
T045 depende solo de setup y matriz, no de módulos comerciales, por lo que no forma
ciclo. T040 espera configuración/cobertura/OpenAPI/límites locales, nunca T034–T039,
T054, T055 o T059. T042 mantiene su comprobación final después del E2E.
La rama caché requiere contrato T052 y código/pruebas; S2-D01 ya no bloquea por
acceso público. T054 solo cierra integración tras T036 y no bloquea CI offline
inicial. Su ausencia de implementación/evidencia impide declarar C5 completo. T060/T061 pueden informar bloqueos; no los
transforman en resultados exitosos ni autorizan saltar puertas.

Preparación paralela posible tras sus dependencias: T048 (OpenAPI) y T045
(configuración Jest) en archivos distintos; después de T027, T046 (cobertura) y T047
(revisión arquitectónica). No ejecutar tareas que comparten package.json, lockfile
o composición simultáneamente. Con una persona se prioriza secuencia y revisión,
sin sumar personal ni dividir automáticamente horas.

## Phase 6: Cloudflare — viabilidad y entrega condicionada

La matriz original incorporó ACC-S2-01–10; T069 agrega ACC-S2-11 sin renumerar los 21 ACC funcionales. La decisión
de usar Pages después de CI está aprobada como diseño, no como despliegue ejecutado.
API Workers no está aprobada por una selección de proveedor ni por este documento.

- [X] T062 Revisar viabilidad de la API única Express en Workers y producir `docs/testing/evidencias/sprint2-workers-viabilidad.md`, usando servidor/manifiestos/lockfile y fuentes de ADR-11. Inventariar Express y dependencias runtime/transitivas/SDK futuras fijadas; revisar listen con host, señales, configuración/bindings, Node APIs, fetch/WebCrypto, entrada httpServerHandler, flags/compatibility_date, límites, costos y coherencia de caché multiinstancia. La revisión estática puede iniciar ya, sin CLI Supabase ni conexión. Con implementación de spike local posteriormente autorizada, probar runtime con configuración sintética/puertos dobles y preservar ocho módulos/capas; no desplegar ni adoptar D1. Si falta SDK fijado o prueba suficiente, concluir condicionado/no aprobado y registrar qué falta; solo aprobar destino con evidencia completa y revisión explícita. Traza: C1, C2, C7; ACC-S2-09; soporte ACC-02, ACC-06, ACC-11; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-22→HU-13→CA-22. Depende: ninguna para iniciar; el veredicto final exige evidencia de las dependencias efectivamente fijadas. No autoriza publicación de API. Cierre local 2026-11-27: revisión de viabilidad completa con veredicto condicionado para operación; Swagger/OpenAPI/assets empaquetados y fallos/timeout/ciclo de vida verificados en workerd sin sockets. Dos procesos nuevos, 315 aserciones cada uno (630 total), salida 0; bypass explícito y transporte SDK en memoria. No acredita despliegue, RLS/Supabase reales, capacidad ni costos operativos; pendientes en sus tareas, T034 sin cerrar. [Evidencia actualizada](../../docs/testing/evidencias/sprint2-workers-viabilidad.md).
- [ ] T063 Preparar job deploy-pages dependiente de verify en `.github/workflows/ci.yml` y contrato de build Vite en `apps/web/vite.config.ts`/`config/environment.mjs` para VITE_API_BASE_URL pública cuando corresponda. Como verify genera build sintético, preparar después build de release del mismo SHA con configuración pública aprobada y modo process, validar ausencia de fixtures/archivos privados y smoke estático sin conectar servicios; ese artefacto identificado de apps/web/dist es el único publicable. No reconstruir en deploy-pages. Usar artefacto del mismo SHA verificado, secretos operativos de Cloudflare solo en GitHub y entorno/rama autorizados; PR/fork no publica y no activar un deploy Git paralelo que salte CI. Probar gate negativo de test/build/cancelación sin publicación, más configuración pública de API HTTPS/orígenes exactos. Documentar en `docs/testing/evidencias/sprint2-pages-pipeline.md`; ningún valor privado en frontend. Traza: C7; ACC-S2-01, ACC-S2-02, ACC-S2-10; soporte ACC-01, ACC-02, ACC-20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T040 y T052. Configurar código local no equivale a publicar; la prueba cloud requiere contexto autorizado. Avance local parcial: jobs/gates y build de release preparados; 4 pruebas offline y smoke Vite con configuracion ficticia correctos. Configuracion real HTTPS/origenes, controles GitHub y prueba cloud pendientes; no publica ni cierra T063. Evidencia: [pipeline Pages](../../docs/testing/evidencias/sprint2-pages-pipeline.md). Avance local 2026-12-03: smoke en Edge del build Vite temporal, catálogo/detalle públicos en dos tamaños, acciones privadas ausentes y toda API interceptada; 7 pruebas locales y smoke salida 0. No completa aceptación cloud ni cambia checkbox. [Evidencia de interfaz del build](../../docs/testing/evidencias/063-smoke-interfaz-build.md). Entregable visual local 2026-12-03: cuatro capturas del build en Edge y un índice SHA-256, catálogo/detalle escritorio/móvil con API interceptada; 9 pruebas y exportación salida 0. No acredita ensayo humano ni cierre cloud. [Capturas y límites](../../docs/testing/evidencias/063-capturas-presentacion.md).
- [ ] T064 Ejecutar publicación Pages solo con autorización operativa, CI verde y proyecto/secretos GitHub disponibles; registrar run/SHA/artefacto/checksum/deployment ID/URL y verificación del frontend en `docs/testing/evidencias/sprint2-pages-despliegue.md`. Demostrar ACC-S2-01/02 sin publicar desde CI fallida y que no hay mecanismo alternativo de bypass. Para ACC-S2-10 usar API HTTPS y CORS/Auth exactos aprobados; si falta destino de API, registrar solo estáticos publicados y demo funcional remota pendiente, nunca localhost del visitante o Workers aprobado sin T062. Traza: C7; ACC-S2-01, ACC-S2-02, ACC-S2-10; soporte ACC-01, ACC-04, ACC-07, ACC-09, ACC-13, ACC-14; RF-03→HU-02→CA-03, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22, RF-23→HU-14→CA-23. Depende: T063, T055 y cuenta/proyecto/permisos externos. Publicación de API no forma parte de esta tarea.
- [ ] T065 Preparar política de assets en `apps/web/public/_headers` y prueba `tests/e2e/cloudflare-cache.spec.ts`; verificar tras publicación ACC-S2-03/04: assets versionados aprobados reutilizables, HTML revalidado y toda la API (incluido el catálogo público) excluida de CDN con no-store/bypass y sin HIT ni reutilización de respuestas. Revisar reglas efectivas para el hostname real y evidencia sanitizada de origen; _headers estático no configura API/Workers. Registrar en `docs/testing/evidencias/sprint2-cloudflare-cache.md`; separar caché de aplicación T054 y documentar bloqueo si API remota no existe. Traza: C5, C7; ACC-S2-03/04; soporte ACC-02, ACC-07/08/17/20; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32. Depende: T064 y T054; cabeceras locales pueden prepararse tras T063.

### Dependencias adicionales de Cloudflare

```text
Revisión local de servidor/dependencias → T062 [viable/condicionado/no viable; no deploy]
T069 [X, alcance local] → T034 [revisión humana y nuevo dry-run autorizados, pendiente] → T035 → T036 → T037 → T038
T040 + T052 → T063 [job necesita CI verde] → T064 (+T055, permisos Cloudflare)
T064 + T054 → T065 [CDN estática / API auth excluida]
T061 recoge estados/evidencias T062–T065; si faltan, Sprint 2 sigue parcial.
```

La decisión de caché está resuelta; tareas pendientes no equivalen a decisión
pendiente. T062 puede iniciarse sin servicios y su resultado condicionado no
aprueba un destino. T063/T064 no cambian las capas ni despliegan otra API.
No ejecutar Workers/Pages/SQL durante la planificación. Para implementación del
recorrido, T001 sigue siendo la primera tarea sin dependencias; para estudiar
el nuevo destino, T062 está lista para comenzar la revisión local.

## Registro de ejecución acotada — T001 y T062

2026-11-25: T001 se marca completada únicamente por su revisión técnica y
registro en [002-preparacion.md](../../docs/testing/evidencias/002-preparacion.md).
Disponibilidad neta y responsables humanos no identificados quedan anotados como
pendientes, sin inventar capacidad ni autorización remota.

T062 tiene spike aislado y [evidencia de viabilidad](../../docs/testing/evidencias/sprint2-workers-viabilidad.md):
bundle y smoke Node correctos, runtime Workers bloqueado por workerd local ausente.
Permanece sin marcar; destino no aprobado. No se interpreta Node como Workers ni
se descargan herramientas para suplir el bloqueo. T005/T006/T034 y los restantes
identificadores/estados se conservan sin ejecutar. Los 54 RF/29 HU/54 CA y el
backlog de 47 RF no cambian. Esta intervención no acredita funcionalidad comercial.

## Registro de ejecución acotada — T002

2026-11-25: seleccionada como primera tarea pendiente después de T001, con su
única dependencia satisfecha. SDK Supabase 2.118.0 fijado en web/API e instalado
offline desde caché, sin scripts ni red. Resolución, importación sin conexiones
y tipos de ambos workspaces correctos; [evidencia](../../docs/testing/evidencias/002-sdk-supabase.md).
Solo T002 cambia de pendiente a completada en esta intervención. T062 continúa
bloqueada y sin marcar; no se ejecutan T003 ni T005/T006/T034 ni otra tarea.

## Registro de ejecución acotada — T003

2026-11-25: primera pendiente tras T002, dependencia satisfecha. Playwright
1.65.1 instalado sin navegadores; configuración offline/remota, tres contextos
por actor y guardas preparadas. Tipos web/API/tooling, seis pruebas locales
y descubrimiento offline correctos. Comandos remotos bloqueados por autorización
y T005/T006/T034, sin conectar servicios. Véase [evidencia T003](../../docs/testing/evidencias/003-playwright.md).
No se ejecutó navegador real, suite SQL ni recorrido comercial. Solo T003 cambia
de estado; T062 y las puertas siguen pendientes. No se continúa con otra tarea.

## Registro de ejecución acotada — T004

2026-11-25: seleccionada tras T003 completada. Revisión estática del SQL candidato
contra modelo/contratos: tres tablas con RLS, seis políticas, cuatro funciones
definer, dos triggers y cinco índices; grants por columna y concurrencia
inspeccionados. Informe en [002-revision-sql.md](../../docs/testing/evidencias/002-revision-sql.md).
Se detectan SQL-R01 (conversión decimal previa al CHECK) y SQL-R02 (semántica
de trim/longitud pendiente), junto con verificaciones externas SQL-R03/R04.
T004 completa solo el informe; el candidato no se declara aprobado ni probado.
No se modifica ni ejecuta SQL; no se conecta Supabase ni se leen archivos privados.
T005/T006/T034 y T062 permanecen sin marcar. No se continúa con otra tarea.

## Registro de ejecución acotada — T044

2026-11-25: T005 no ejecutada por requerir conexión y acceso operativo fuera
del alcance actual; T006/T034 y las decisiones SQL-R01–R04 permanecen pendientes.
Por instrucción expresa se selecciona la siguiente independiente T044, sin
dependencias. Matriz C1–C8/estados/responsables pendientes en [sprint2-matriz.md](../../docs/testing/evidencias/sprint2-matriz.md).
Conteos previos a T069: 54 RF/29 HU/54 CA, 21 ACC, 10 ACC-S2 y 47 RF posteriores; T069 añade un ACC-S2 técnico, sin renumerar requisitos
(F2/F3/F4/F5: 15/16/7/9), sin asociaciones HU/CA alteradas. Correcciones
E1/U1/U2/I1 conservadas como especificación, sin atribuir pruebas funcionales.
S2-D01 resuelto normativamente; CI/Pages/CDN/caché pendientes y Workers
condicionado. No se leen archivos privados ni conectan servicios, instalan
paquetes o ejecutan SQL. Solo T044 cambia de estado. T062 sigue sin completar;
T045 queda habilitada por T003/T044, pero no se inicia. Parada tras el informe.

## Registro de ejecución acotada — T045

2026-11-25: T003/T044 completadas; Jest 30.5.2 fijado con lockfile, entorno
Node24/ESM, tsc previo y bootstrap sintético 3/3 PASS. Descubrimiento Jest
separado de node:test/PGlite y Playwright; regresión tooling 6/6 y arquitectura
3/3 correctas. Evidencia en [sprint2-jest.md](../../docs/testing/evidencias/sprint2-jest.md).
No se configura cobertura T046 ni se implementan suites comerciales. Scripts
previos, SQL, workflow y fuentes conservados; sin lectura de archivos privados,
conexión Supabase, SQL, preview o despliegue. T005/T006/T034 y T062 permanecen
pendientes. Solo T045 cambia de estado; detenerse sin iniciar otra tarea.

## Registro de ejecución acotada — T052

2026-11-25: siguiente pendiente con dependencia satisfecha T044; T005 mantiene
su requisito operativo no acreditado, T007/T046 esperan otras dependencias.
Contrato [cache.md](contracts/cache.md) creado conforme ADR-11, con enlace desde
arquitectura y [evidencia documental](../../docs/testing/evidencias/sprint2-cache-contrato.md).
JWT/habilitación antes del lookup, revalidación JWT/RLS, proyección común,
claves/TTL/límites/generación/invalidation y casos ACC-S2-05–08 especificados.
Sin implementación ni pruebas comerciales; no se conectan servicios, leen
archivos privados o ejecutan/aplican SQL. SQL-R01–R04 y T005/T006/T034/T062
permanecen pendientes. Solo T052 cambia de estado; no se inicia T053 ni otra tarea.

## Registro de bloqueo — T005 (sin ejecución de preview)

2026-11-25: revisión de siguiente pendiente tras T052. T004 completada como
informe; acceso operativo no acreditado. Get-Command confirma que supabase no
está disponible en PATH de esta sesión. No se inspeccionan variables privadas,
no se instala CLI ni se ejecuta preview. [Evidencia T005](../../docs/testing/evidencias/002-dry-run.md).
T005 permanece sin marcar; SQL-R01–R04 y las puertas T006/T034 conservan sus
pendientes. Ningún checkbox cambia; T062 no se completa ni se reintenta.
No se inicia otra tarea, lee .env, conecta servicio o ejecuta/aplica SQL.

## Continuación acotada — T062, runtime local

2026-11-25: workerd 1.20261125.1 descargado/fijado en manifiestos propios del
spike, sin scripts de instalación. Prueba en workerd real salida 0: salud/404,
no-store, egress denegado, WebCrypto y SDK 2.118.0 con fetch simulado correctos.
[Evidencia y límites actualizados](../../docs/testing/evidencias/sprint2-workers-viabilidad.md).
El bloqueo de runtime ausente queda resuelto; T062 sigue sin marcar por falta
de evidencia integral y revisión explícita del destino, no por ausencia de binario.
No equivale a Auth/RLS comercial, coherencia multiinstancia o despliegue aprobado.
Manifiestos raíz, aplicación, SQL y backlog intactos; sin lectura de .env,
conexión Supabase o SQL. No se continúa con otra tarea ni se omiten T005/T006/T034.

## Continuación exclusiva T062 — decisión y revisión de aceptación (2026-11-26)

Destino aprobado por el solicitante: Pages/CDN, API Express Workers y CI/CD
GitHub Actions. No autoriza despliegue. Fuentes SDD/arquitectura/constitución
1.2.0 actualizadas conservando RF/HU/CA y backlog. workerd real pasa salud/404,
egress, SDK simulado/WebCrypto, bindings negativos, fallos y bypass técnico
en dos isolates. Inventario runtime fijado: 78 paquetes; límites/costos revisados.
Matriz completa de criterios y resultados en [evidencia T062](../../docs/testing/evidencias/sprint2-workers-viabilidad.md).
T062 sigue sin marcar: falta demostrar bypass/coherencia y configuración por
bindings en la composición comercial real, aún ausente. El doble técnico no
certifica T053/T054. No se añaden esas implementaciones ni se cambian puertas
T005/T006/T034. Sin Supabase, SQL, lectura de .env o despliegue; parar aquí.

## Reanudación exclusiva T005 — 2026-11-26, preview no ejecutado

Instrucción vigente: no usar db push, ni siquiera con --dry-run. El helper
preview:mvp actual lo invoca y no se ejecuta. CLI ausente en PATH y rutas locales
comprobadas; faltan en el proceso SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN,
SUPABASE_DB_PASSWORD y UNIMARKET_TARGET (solo nombres comprobados, sin valores).
[Evidencia T005 actualizada](../../docs/testing/evidencias/002-dry-run.md).
Se requiere operador con CLI/variables/destino dedicado y un mecanismo de
preview revisado que cumpla la prohibición; no se inventa equivalencia con
list/diff/pull. T005 permanece sin marcar, sin conexión, SQL o lectura de .env.
No se avanza a T006 ni se repite T062; ningún estado de tarea cambia.

## Reanudación T005 — CLI local lista, variables pendientes (2026-11-26)

La instrucción vigente permite exclusivamente db push --dry-run con ref explícito
del desarrollo dedicado; reemplaza la prohibición amplia anterior. Valor permitido
UNIMARKET_TARGET=development. CLI 3.4.0 instalada como devDependency exacta,
versión/ayuda verificadas en carpeta aislada. Helper resuelve binario local
Windows; cuatro pruebas con dobles y typecheck pasan. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
Faltan en el proceso SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN,
SUPABASE_DB_PASSWORD y UNIMARKET_TARGET; destino dedicado no confirmado.
No se ejecuta dry-run remoto ni se aplica SQL. Operador debe inyectar variables
privadamente y confirmar ref dedicado antes de consultar. T005 sigue pendiente;
no se avanza a T006, despliega, lee .env ni repite T062.

## Revisión local de diagnóstico T005 — 2026-11-26

Usuario informa fallo remoto genérico; no se repite conexión. Helper distingue
etapas CLI/configuración/destino/ejecución y autenticación/acceso solo ante
datos estructurados reconocidos; salida/categorías cerradas, sin valores o logs
remotos completos. --dry-run/ref se conservan; se solicita formato JSON. Pruebas
con CLI simulada: 14/14 PASS; typecheck correcto. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
La causa del intento previo no se atribuye sin datos; comprobar credenciales,
permisos, destino dedicado y conectividad antes de reintentar de forma autorizada.
Sin .env, SQL o CLI real. T005 permanece sin marcar; no se avanza a T006.

## T005 — clasificación local ampliada, sin reintento remoto (2026-11-26)

Auditados argumentos exactos: db push --dry-run, ref explícito del proceso,
workdir aislado y salida JSON; sin --debug. Clasificación en memoria de token,
contraseña PostgreSQL, permisos, destino, red e historial de migraciones, con
ambigüedad/causa desconocida explícitas y sin streams/secretos en salida o disco.
Pruebas CLI simulada: 27/27 PASS; typecheck correcto. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
execution/salida=1 no determina por sí solo el origen del incidente previo.
T005 sigue sin marcar; no se ejecutan CLI real, remoto, SQL ni despliegue,
no se lee .env ni se avanza a T006.

## T005 — JSON y destino comparado sin exponer ref (2026-11-26)

Diagnóstico local: JSON usa solo error.category permitida y resultado de igualdad
target.project_ref/SUPABASE_PROJECT_ID; muestra true/false/unknown, sin refs ni
streams completos. Sin JSON conserva patrones permitidos o mensaje genérico.
No se aceptan previews con destino distinto/no confirmado. Comando sigue
--dry-run/ref explícito, sin --yes o --debug. CLI simulada 40/40 PASS y tipos
correctos; [evidencia](../../docs/testing/evidencias/002-dry-run.md).
No se reconstruye la causa previa con solo salida=1; no se repite remoto, lee
.env o aplica SQL. T005 sigue pendiente y T006 no se inicia.

## T005 — consentimiento hosted, sin conexión nueva (2026-11-26)

Diagnóstico añade nombres exactos HostedMutationConsentRequiredError,
HostedMutationDeclinedError y CliConfigValueError, sin mensajes/ref/credenciales.
CLI simulada 47/47 PASS; tipos correctos. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
No hay respuesta previa para confirmar causa. No se conmutó automáticamente
a texto/TTY: los agentes no reciben prompts, incluso con terminal. Si se confirma
consentimiento requerido, revisión manual de dry-run texto aislado; cancelar
cualquier petición de aplicar. Sin --yes, SUPABASE_YES, SQL ni lectura de .env.
T005 sigue pendiente, sin reintento remoto ni avance a T006.

## T005 — comando manual independiente preparado (2026-11-26)

PowerShell humana: scripts/preview-mvp-manual.ps1, sin argumentos/secretos.
Reutiliza temporal del helper; ConPTY con texto, --dry-run/ref explícito y
ningún --yes/JSON/--debug. No se reenvían teclas de aceptación; prompts
reconocidos y Ctrl+C cancelan. Variables/development/agente/TTY validados.
node-pty 1.1.0 local, pruebas simuladas 57/57 PASS, tipos y probe ConPTY
sintético correctos. [Guía](../../docs/testing/t005-manual.md) y
[evidencia](../../docs/testing/evidencias/002-dry-run.md).
No se ejecutó conexión remota ni se leyó .env/aplicó SQL. T005 sigue sin marcar
hasta recibir/revisar resultado manual; no se avanza a T006.

## T005 — guarda local del argumento remoto (2026-11-26)

Comparación previa --remote/SUPABASE_PROJECT_ID en helper y antes de ConPTY,
independiente de salida de texto. Resumen manual argumento_destino_coincide
booleano, sin refs; clasificación salida 1 ampliada con patrones cerrados.
65/65 pruebas simuladas y tipos correctos. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
unknown anterior no probaba un argumento erróneo; causa histórica aún desconocida.
No se repite conexión/CLI real, lee .env o aplica SQL. T005 sigue sin marcar;
no se avanza a T006. Mismo comando manual queda preparado para futuro intento.

## T005 — temporal verificado, intento detenido antes del remoto (2026-11-26)

Operadora comunica proyecto base dedicado con etiqueta Supabase production;
uso exclusivo de desarrollo y guarda local UNIMARKET_TARGET=development son
conceptos distintos. Config/migración del temporal comprobados byte a byte.
Faltan las cuatro variables operativas en este proceso; preflight con ejecutor
local simulado termina configuration/missing_variables, sin CLI o conexión real.
No se reintenta ni se usa otro destino. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
T005 sigue pendiente; no se aplica SQL ni se avanza a T006.

## T005 — incompatibilidad local CLI v3 corregida (2026-11-26)

Config temporal reproducía [inbucket], retirado en CLI3. Validación local sin
API/resolve-env: salida 1, una clave retirada; corregido a [local_smtp] disabled,
salida 0 y cero errores. Copias config/SQL idénticas al origen, una candidata,
--workdir y --dry-run/ref explícitos verificados mediante ejecutor interceptado.
66/66 pruebas simuladas y tipos correctos. [Evidencia](../../docs/testing/evidencias/002-dry-run.md).
No se reintenta remoto ni se piden credenciales. SQL intacto; historial remoto
no consultado. T005 sigue pendiente de resultado manual posterior autorizado;
no se inicia T006, agrega --yes o lee .env.

## Cierre T005 e inicio exclusivo de revisión T006 — 2026-11-26

El solicitante confirma dry-run manual autorizado con salida=0 y
argumento_destino_coincide=true; no aplicó SQL. Salida filtrada, sin logs
completos/ref/credenciales almacenados. [Evidencia T005](../../docs/testing/evidencias/002-dry-run.md).
T005 se marca completa por esa evidencia manual recibida, sin nueva conexión.
T006 presenta [puntos de aprobación](../../docs/testing/evidencias/002-revision-sql.md):
precio/precisión SQL-R01, trim/límites SQL-R02, dueño/ACL/esquema SQL-R03,
destino/historial/alcance del preview SQL-R04 y alcance permitido para continuar.
El cierre T005 no resuelve esos puntos ni autoriza aplicar. T006 sigue sin
marcar hasta revisión humana explícita; T007 y otras dependientes no se inician.
SQL/hash y fuentes funcionales conservados; no conexión, ejecución SQL o despliegue.


## T006 — aprobación de políticas recibida (2026-11-26)

La nota histórica “mínimo privilegio/sin anónimo” se refiere al candidato original sin vista pública. T069 añade una excepción estricta para SELECT anónimo sobre la proyección segura; no abre tablas base ni modifica otras reglas RLS.

T006 completa por decisión expresa del solicitante; [registro vigente](../../docs/testing/evidencias/002-revision-sql.md).
Precios no negativos exactos en centavos (1.230 equivale a 1.23; 1.231 y negativos
rechazados antes del redondeo); recorte U+0020, no vacíos y límites por puntos de
código Unicode 160/5000/80/200 aprobados. Mínimo privilegio/sin anónimo; revisar
herencia, funciones y esquema privado. La candidata requiere corrección y
verificación antes de aplicar; el dry-run filtrado no confirma detalle ni
historial remoto. Se habilita únicamente T007 local con dobles, pues T045 ya
está completa. No se autoriza SQL, conexión, despliegue o avance a otra tarea.
T034/T062 permanecen pendientes. Las entradas anteriores son historial.


## T007 — fundamento HTTP completado localmente (2026-11-26)

Dependencias T006/T045 satisfechas. Cliente por petición con clave publicable y JWT
explícito, sin sesión persistida/refresco; errores seguros y no-store; harness de
router bajo /api/v1 sin composición final/configuración privada/proveedores reales.
[Evidencia](../../docs/testing/evidencias/007-http-foundation.md): 28/28 Jest,
typecheck web/API, arquitectura y 3/3 pruebas de límites de módulos correctos.
Sin SQL, conexión externa ni rutas comerciales. No se continúa T008 ni otra tarea;
T034/T062 pendientes. Candidato SQL requiere corrección/verificación antes de aplicar.


## Histórico T008 — bloqueo local registrado, superado por corrección posterior (2026-11-26)

Primera tarea pendiente con dependencia declarada T007 satisfecha. Su aceptación
exige comprobar denegaciones mediante el router real M01, todavía inexistente.
T014 depende de T008 y T016 depende de T015/T008/T007; el cierre verificable
forma un ciclo. [Detalle y resolución propuesta](../../docs/testing/evidencias/008-session-contract.md).
T008 sigue sin marcar. No se simula el router comercial ni se implementan otras
tareas; no se cambian dependencias ni criterios en esta intervención. La propuesta
es separar preparación TDD de T008 y verificación final con router en T016.
Sin conexión, lectura de archivos privados, SQL o cambios de estado adicionales.


## Corrección autorizada del ciclo de acceso — 2026-11-26

T008 se limita a preparación de contratos/fixtures sin router. Nueva T066 separa
su verificación completa tras T016; T014 necesita solo T008 preparada. Cadena:
T007 → T008 → T014 → T015 → T016 → T066 → T017; T027 exige también T066.
El bloqueo histórico de T008 queda resuelto documentalmente, no por ejecución:
T008 y T066 permanecen pendientes. Los casos/ACC/RF/HU/CA no se eliminan ni
se relajan; ninguna preparación se cuenta como aceptación funcional. T009/T010
siguen preparatorias y T020/T026 conservan su ejecución final. Se preservan todos
los IDs T001–T065 y se añade T066 (66 tareas); no es una funcionalidad nueva.
No cambia el esfuerzo funcional ni se promete fecha; la separación administrativa
no añade funcionalidad o acceso remoto. Se mantiene SQL pendiente de corrección
/revisión y autorización separada; T034/T062 no cambian.

[Evidencia del ajuste documental y cobertura](../../docs/testing/evidencias/002-ajuste-contratos.md).


## T008 — preparación completada (2026-11-26)

Solo preparación autorizada, dependiente de T007 completa. Fixtures/matriz de 23
casos sintéticos, dobles aislados y aserciones reutilizables sin importar router
ni configuración privada. Sintaxis y descubrimiento Jest correctos; 33 pruebas
de preparación correctas, regresión total 61 correctas y 23 TODO de T066.
[Evidencia real](../../docs/testing/evidencias/008-session-contract.md).
Se marca solo T008; los TODO no acreditan reglas HTTP ni ACC. T066 queda pendiente
hasta T016 y su ejecución final sin omisiones. No se implementó funcionalidad ni
se ejecutó SQL/conexión remota. Siguiente pendiente en orden T009; T014 queda
habilitada por esta preparación. Ninguna otra tarea se inicia ni cambia de estado.


## T009 — preparación de contratos de productos completada (2026-11-26)

Dependencia T007 satisfecha. Preparados 73 casos sintéticos (11 creación válida,
54 entradas inválidas y 8 lecturas) y aserciones de DTO/errores/no-store, visibilidad,
orden, precio/texto aprobados, creación confirmada y cero escrituras para cada
inválido. [Evidencia](../../docs/testing/evidencias/009-products-contract.md).
Sintaxis/discovery correctos; 150 comprobaciones de preparación T009 correctas;
Jest completo 211 correctas y 96 TODO (73 T020 + 23 T066), cero fallos.
T009 se cierra solo como preparación, según la separación vigente; router real
T020, persistencia y RLS no ejecutados ni aprobados. Se registra compatibilidad
pendiente del diagnóstico de campos al integrar T020, sin tocar código productivo.
Solo T009 cambia de estado; no se inicia T014, T010 u otra tarea. Sin SQL,
archivos privados, paquetes o servicios externos. Siguiente pendiente en orden T010.


## T010 — preparación de contratos de solicitudes completada (2026-11-26)

Dependencia T007 satisfecha. Fixtures/matriz de 58 casos sintéticos (24 envíos,
23 decisiones, 6 detalles, 5 listas) y aserciones de participantes, cuerpo mínimo,
201/200/409, orden seguro de reintento, cero efectos cuando corresponde, resultado
incierto sin prometer cero efectos, fechas/estado final, direction/UUID, 404 uniforme,
DTO y no-store. [Evidencia](../../docs/testing/evidencias/010-requests-contract.md).
Sintaxis/discovery correctos; 65 comprobaciones de preparación T010 correctas.
Regresión Jest total: 276 correctas, cero fallos y 154 TODO (58 T026 + 73 T020 +
23 T066). Se marca únicamente T010 como preparación; contratos con router real,
RLS y persistencia no ejecutados. Sin SQL, archivos privados o servicios externos.
No se inicia otra tarea. Siguiente pendiente habilitada en orden T011.


## T011 — preparación parcial y bloqueo de aceptación (2026-11-26)

Dependencia declarada T007 satisfecha. Preparados inventario/aserciones de 61 casos
para reglas de producto; 64 comprobaciones locales de preparación correctas.
Jest completo: 340 correctas, cero fallos y 215 TODO, sin reglas reales ejecutadas.
[Evidencia](../../docs/testing/evidencias/011-product-rules.md).
T011 sigue sin marcar: falta demostrar rechazo contra dominio real, aún ausente.
T017 creará ese dominio pero depende de T011 y T066; se registra el ciclo semántico
restante, sin modificar dependencias ni implementar T017. No se extrapola a T011
la separación de preparación expresamente aprobada para T008/T009/T010.
No cambia ningún checkbox ni se inicia otra tarea. T012 permanece habilitada
independientemente por T007. Sin archivos privados, servicios externos o SQL.


## T012 — preparación parcial, aceptación pendiente (2026-11-26)

Dependencia T007 satisfecha. Preparados 31 casos y aserciones para reglas/casos de
uso de solicitudes, sin implementarlos; 36 comprobaciones de preparación correctas.
Jest total: 376 correctas, cero fallos, 246 TODO. [Evidencia](../../docs/testing/evidencias/012-purchase-request-rules.md).
T012 permanece sin marcar: el comportamiento real con puertos falsos aún no se
ha demostrado. T021 depende de T012 y creará reglas necesarias para su verificación;
se registra el bloqueo semántico, sin ajustar dependencias o criterios aquí.
El ciclo T011–T017 debe corregirse antes de iniciar T017; T066 sigue siendo puerta.
No cambia ningún checkbox ni se inicia otra tarea. Siguiente habilitada compatible
con no ejecutar SQL: T014 (depende de T008 completa); T013 requiere SQL y no se ejecuta.
Sin archivos privados, servicios externos, SQL o modificaciones productivas.


## Lote local autorizado — separación de pruebas e implementación (2026-11-26)

El solicitante autoriza continuar por dependencias sin SQL/remoto. T014/T015/T016/
T066 completas con 23 contratos de acceso reales offline; [evidencia del lote](../../docs/testing/evidencias/014-lote-local.md).
Antes de ejecutar T017 se elimina el ciclo semántico: la preparación T011 ya
registrada sirve de entrada, T017 depende de T066/T009 y T018 de T017/T009;
T011 queda pendiente hasta verificar dominio y caso de uso reales (T017/T018).
Análogamente, T021 depende de T020/T010 y consume preparación T012; T012 se
verifica al existir T024, sin ser prerrequisito de su propia implementación.
Se preservan los 61/31 casos y todos sus ACC/RF/HU/CA, sin relajar reglas o puertas.
No hay tarea nueva ni SQL autorizado; T013 bloquea T027 y sus dependientes.


## Cierre del lote local — 2026-11-26

Completas con evidencia por tarea: T014–T026, T066, T011, T012 y T053.
T011/T012 se mantuvieron pendientes hasta ejecutar 61/31 casos reales de dominio
/aplicación, sin sustituir la orquestación por mocks. Las dependencias se corrigieron
antes de T017/T021; todos los IDs/casos/trazas se conservaron. Ver [lote](../../docs/testing/evidencias/014-lote-local.md).
T013 se omite por SQL prohibido; bloquea T027, interfaz T028–T033, CI/cobertura/
composición y demás dependientes. T048 se omite por validador local ausente y sin
paquete cacheado, sin acceder al registro. T054 tiene nueve pruebas locales pero
no se cierra sin T036. T062 no se repite: falta composición comercial real.
No se aplicó SQL, leyó .env o conectó servicios. Restan puertas externas y SQL.


## T048 — OpenAPI validado localmente (2026-11-26)

Solo T048 se marca completa: seis paths/ocho operaciones/diez schemas, 60 ejemplos
/118 fixtures correctos y 18 pruebas de validador. Herramienta local de perfil
1.0.0 con PyYAML/jsonschema/dependencias fijadas; soporte acotado y límites declarados,
sin descarga, red o SQL. [Evidencia](../../docs/testing/evidencias/sprint2-openapi.md).
T049/T050 permanecen pendientes: T027 sigue bloqueada por T013. No se monta Swagger
UI, modifica API ni elude esa dependencia. T013 solo se inspeccionó en texto;
[SQL y controles para una futura autorización](../../docs/testing/evidencias/013-alcance-sql-local.md).
El bloqueo histórico de T048 por falta de paquete especializado queda superado
por la herramienta local del repositorio, sin atribuirle certificación universal.


## T013 — preparación ampliada sin ejecutar SQL (2026-11-26)

Se amplía únicamente tests/mvp-migration.test.mjs: 1.23/1.230 válidos, 1.231 y
negativos rechazados sin persistencia; vacío/espacios, normalización U+0020 y
límites Unicode; permisos efectivos de roles/columnas/esquema/funciones y herencia.
Helper común conserva PGlite nuevo en memoria, cierre por contexto y hash fijado
antes del motor. [Evidencia](../../docs/testing/evidencias/013-preparacion-pruebas-sql.md).
Solo sintaxis revisada con node --check: correcta. No se importó/instanció PGlite
ni ejecutó SQL. T013 y T027 siguen pendientes, sin ningún checkbox modificado.
Comando propuesto, no ejecutado: node --test --test-isolation=none tests/mvp-migration.test.mjs.
**T034 — cierre de corrida y nueva ruta en revisión, 2026-11-27; 50/69 completas.** Auth-only terminó aborted_clean: cinco ausencias registradas, copia original íntegra y lock asociado ausente, confirmados localmente sin nuevas conexiones. F01–F11 siguen not_run; ningún checkbox cambia. El INSERT histórico por Management API no tiene permiso/rol de escritura demostrado; diagnóstico INSERT preparado pero no ejecutado. Nuevos arranques bloqueados por sql_editor_plan_pending hasta revisar e implementar la [ruta SQL Editor](../../docs/testing/t034-ruta-sql-editor.md), incluidas pausas, continuidad y limpieza.

