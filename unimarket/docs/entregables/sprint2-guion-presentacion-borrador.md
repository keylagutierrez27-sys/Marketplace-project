# UniMarket — guion de exposición del Sprint 2

2026-12-04. Propuesta de **9 minutos**, no ensayo medido. Presentadora(s),
reparto de tiempo y datos del curso/docente pendientes. 52/69; T034/RLS e
integración real pendientes. No se ejecutó ninguna demo/prueba al redactarlo.

## Material que debe quedar abierto

- [docs/entregables/sprint2-informe-final-borrador.md](sprint2-informe-final-borrador.md)
- [docs/entregables/sprint2-ficha-revision-entrega.md](sprint2-ficha-revision-entrega.md)
- [docs/testing/evidencias/sprint2-resultados-presentacion-2026-12-04.md](../testing/evidencias/sprint2-resultados-presentacion-2026-12-04.md)
- [docs/testing/evidencias/ui-reparacion-2026-12-04.json](../testing/evidencias/ui-reparacion-2026-12-04.json)
- [docs/testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png](../testing/evidencias/ui-reparacion-2026-12-04/perfil-1440.png)
- [docs/testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png](../testing/evidencias/ui-reparacion-2026-12-04/p2p-390.png)
- [docs/testing/evidencias/sprint2-worker-estable-edge.md](../testing/evidencias/sprint2-worker-estable-edge.md)
- [docs/testing/evidencias/sprint2-k6-progresion-2026-12-04.json](../testing/evidencias/sprint2-k6-progresion-2026-12-04.json)
- Actions: ejecución reportada main/11fdb4b → All jobs → verify.

No abrir .env, tokens, cuentas reales, logs privados o archivos de la corrida.
El PPTX/PDF previo no se regeneró y puede mostrar cifras antiguas; contrastarlo
con este guion. Si no hay demo en vivo, mostrar capturas registradas y decirlo.

## Secuencia y notas para exponer

| Tiempo propuesto | Actividad/material | Qué mostrar y decir |
|---|---|---|
| 0:00–0:35 | Problema/alcance | Intercambio universitario trazable. 54 RF/29 HU/54 CA, 47 RF posteriores conservados; no prometer implementación real total. |
| 0:35–1:35 | C1/C2: arquitectura/patrón | Diagrama y composition/app.ts: API única, ocho módulos/cuatro capas y puertos/adaptadores. T062 registra 630 aserciones workerd locales; operación real condicionada. |
| 1:35–2:10 | C3: SDD | Abrir RF→HU→CA→tarea/evidencia; 52/69 no son 52 requisitos aceptados; auditoría documental no prueba proveedor real. |
| 2:10–2:55 | C4: API/OpenAPI | Mostrar contrato/Swagger: ocho operaciones, 18 pruebas validador, 133 capturas HTTP de concordancia con fuentes dobles. |
| 2:55–3:40 | C5: BD/caché | Modelo de tres tablas; autorización/revalidación antes de hit; TTL máximo 15 s. Antecedente de 23 pruebas locales; RLS/beneficio distribuido pendientes. No abrir SQL Editor. |
| 3:40–4:10 | C6: SOLID | Comparar puerto/repositorio/adaptador; dominio independiente, composición inyectable. T047: 3/3 histórico; verify actual pasa arquitectura. No certificación formal de todo SOLID. |
| 4:10–5:40 | Primera versión/adaptación | Catálogo/detalle públicos; intentar solicitar, entrar y confirmar explícitamente. Perfil PNG/JPEG o captura; P2P ficticio y seguimiento separado. UI real; proveedor de demo en memoria. |
| 5:40–7:00 | C7: Jest/cobertura/Actions | JSON local: verify 0, 676 Jest/14 suites, 25 E2E, builds correctos. Cobertura local 97.68 % líneas, 88.29 % ramas, 97.46 % funciones. Luego Actions → ejecución 11fdb4b → All jobs → verify: exitoso, 2 min 26 s, Artifacts ninguno. No CD. |
| 7:00–8:15 | C8: calidad/k6 | 9 escenarios trazados, no 9 aceptados. Antecedente 1 VU/10 s/18 GET/p95 236.50434 ms, proveedor simulado. Progresión posterior 1/2/5: 0 invocaciones k6, sin resultado válido; 2 000 VU pendiente. Recuperación local: 3 muestras/mediana 411.36 ms; no disponibilidad mensual. |
| 8:15–9:00 | Entregables/aceptación | Mostrar rutas de código organizado, versión local, OpenAPI, pruebas/cobertura y evidencia. T034/RLS, integración y aceptación humana pendientes. Despliegue/DNS/CDN Sprint 3. |

## Resultados y ubicación por actividad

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

## Demo opcional para una exposición posterior

[Procedimiento existente](sprint2-demo-ui-local.md).
Desde la carpeta unimarket de la copia integrada:

~~~powershell
node scripts/demo-ui-local.mjs --serve
~~~

Abrir http://127.0.0.1:5180/#/inicio y comprobar banda Demostración local. Usar
solo cuentas/archivos sintéticos de la guía. No inicia API/Supabase real; datos
en memoria se reinician al recargar. Mantener terminal; Ctrl+C termina ese
servidor propio. No se inicia ahora. Si falla en exposición, usar capturas y
registros, sin pruebas remotas, SQL, limpieza o carga improvisada.

## Respuestas respaldadas

| Pregunta | Respuesta |
|---|---|
| ¿CI está verde? | Sí: main/11fdb4b/verify exitoso, 146 s según captura reportada. All jobs → verify. No demuestra CI de cambios posteriores ni CD. |
| ¿Dónde descargo cobertura de CI? | Artifacts ninguno en esa ejecución. La cobertura mostrada proviene del reporte local y su evidencia, no de CI. |
| ¿Ya está integrado Supabase? | Hay adaptadores y antecedentes remotos documentados; las verificaciones actuales usan dobles. Integración funcional/RLS pendientes. |
| ¿Soporta 2 000 VU? | Pendiente, no demostrado. Hay medición histórica local de 1 VU y progresión posterior sin resultado válido. |
| ¿Procesa Yape/Plin? | No. Solo configuración/reporte de demo, sin transferir ni verificar dinero. |
| ¿Por qué T034 sigue pendiente? | Faltan validación funcional/cierre autorizados; JWT previo D irrecuperable. F03-only separado no sustituye F01–F11 ni cambia el fallo histórico. |
| ¿Está publicado? | No hay despliegue funcional acreditado; Pages/Workers previstos. Despliegue/DNS/CDN efectivo en Sprint 3. |

## Aceptación humana antes de presentar

Asignar presentadores y completar campos académicos. Ensayar los 9 minutos
propuestos y registrar observaciones, teclado/móvil y éxito/denegación. Revisar
cifras y cortes del deck, claridad de simulación y evidencia por actividad/ACC.
El ensayo y exposición siguen pendientes, no inferibles de E2E. No completa
T042/T043/T061, T034 ni los 16 criterios por documentación.
No SQL, conexiones, k6, limpieza, despliegue, commit/push ni cambios de la corrida.
