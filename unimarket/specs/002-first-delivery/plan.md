**Plan del incremento Inicio — 04/12/2026:** [alcance/pruebas y revisión SQL](../../docs/sdd/08-inicio-productos-api.md). UI → casos/puertos → SDK bajo JWT → pruebas locales → revisión humana de candidatas/dependencias → eventual autorización remota separada. Sin estados nuevos de T034.

**Incremento 04/12/2026:** [Auth público y Storage](../../docs/architecture/06-auth-publico-storage.md). Orden: contratos/dobles → Auth/UI → fotos → candidata independiente → pruebas locales → revisión humana SQL/ACL → eventual autorización remota separada. No ejecutar helpers históricos ni avanzar T034 por inferencia.

# Implementation Plan: UniMarket — primera entrega

**Prioridad vigente, 2026-12-02:** cerrar primero entregables locales Sprint 2
sin esperar T034: UI/regresión, paquete Worker real con Wrangler/workerd, conexión
prevista SDK Supabase con dobles, CORS/no-store y assets Pages seguros. Conservar
el monolito modular y las puertas remotas. Publicación real/dominio/tokens/Secrets
quedan para Sprint 3; CI real sigue pendiente del repositorio Sprint 2 autorizado.
No se cambia ningún criterio para convertir un mock en prueba de RLS o cerrar
tareas mixtas. [Plan operativo local](../../docs/sdd/06-cierre-sprint2-local.md)
y [resultados](../../docs/testing/evidencias/sprint2-cierre-local.md). Las estimaciones
históricas inferiores no son una promesa de cierre integral hoy.

**Feature**: `002-first-delivery` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Branch**: Git permanece en `main`; `002-first-delivery` es el identificador devuelto por setup-plan según la funcionalidad activa, no una rama creada. **Estado**: diseño propuesto; implementación y aceptación pendientes. Ampliación documental: rúbrica de Sprint 2 solicitada el 2026-11-25; no representa ejecución.

**Input**: [spec.md](spec.md), [backlog.md](backlog.md), [constitución](../../.specify/memory/constitution.md), [arquitectura](../../docs/architecture/00-arquitectura.md), [diseño técnico](../../docs/architecture/01-diseno-tecnico.md) y [datos candidatos](../../docs/architecture/02-datos-mvp.md).

## Summary

Una fase permite iniciar/cerrar sesión con cuentas sintéticas habilitadas, crear y consultar productos, solicitar una compra y aceptar para continuar o rechazar por el propietario. PostgreSQL persiste los datos; API y RLS protegen cada acción. Aceptar no crea acuerdo, pago, venta ni aviso automático.

`001-product-purchase-flow` es una revisión anterior de esta misma entrega, conservada como antecedente. Se mantienen **54 RF, 29 HU y 54 CA** originales. Solo se planifican RF-03/06/07/10/22/23/32 con la cobertura parcial de spec.md. Los **47 RF restantes** y los residuos de los siete siguen en backlog: F2 (15), F3 (16), F4 (7), F5 (9). No se cancelan, reestiman ni cierran aquí. Sprint 2 añade entregables técnicos verificables al mismo recorrido, sin activar los RF de F2–F5 ni crear otra funcionalidad. Superar un ACC parcial no cierra todo su CA original. Los nueve escenarios de calidad permanecen sin afirmarlos medidos.

## Technical Context

**Language/Version**: TypeScript 5.9.3, Node.js 24 y npm 11 según el esqueleto; SQL PostgreSQL. Comprobar versión remota antes de aplicar: PG17 en configuración local no acredita la remota.

**Primary Dependencies**: React/TypeScript/Vite y Node.js/Express/TypeScript, conservando lockfile. Proponer `@supabase/supabase-js` para Auth/Data API y Playwright para E2E; fijar versiones compatibles al implementar. No instalar ahora ni añadir ORM/otro backend.

**Storage**: Auth/PostgreSQL del proyecto Supabase dedicado de desarrollo. Storage conserva su lugar arquitectónico, sin uso ni buckets nuevos en fase 1. Conexión SQL directa de aplicación y DATABASE_URL siguen pendientes.

**Testing**: se conserva node:test y T045 ya acredita preparación de Jest/ESM; T007 acredita fundamento HTTP offline. Cobertura Jest de negocio T046 y contratos comerciales siguen pendientes. Conservar node:test/PGlite para regresión técnica existente; las pruebas nuevas de dominio/aplicación/API de T007–T026 usarán Jest mediante T045/T046, con configuración ESM/TypeScript explícita y descubrimiento separado. Mantener Playwright para frontend/E2E, sin forzar Jest dentro de Vite. Planificar integración Auth/PostgREST/RLS real opt-in. Los dobles y PGlite no sustituyen la integración remota. T007 prepara montaje HTTP aislado con routers reales y puertos dobles; T008 prepara contratos/fixtures de acceso; T016 implementa su router y T066 verifica íntegramente esos contratos antes de T017/T027. T020/T026 pasan los demás contratos antes de T027, sin arrancar servidor ni cargar configuración privada.

**Target Platform**: web/API locales en laptop, navegador escritorio/vista estrecha, red a Supabase. Reutilizar proxy Vite `/api/v1` hacia Express ya configurado para un origen local; no CORS comodín. Cloudflare Pages publicará Vite solo tras CI verde; Workers es el destino aprobado de la API (2026-11-26), con aceptación técnica T062 pendiente. CDN estática/API excluida según ADR-11; implementación/despliegue pendientes y DNS personalizado sujeto a dominio.

**Project Type**: aplicación web y una API REST `/api/v1`, monolito modular con arquitectura limpia.

**Performance Goals**: SC-001 a SC-006 son objetivos pendientes. No se acreditan 500 concurrentes, p95 <300 ms, disponibilidad, recuperación ni presupuesto originales. Sprint 2 incorpora preparación y ejecución condicionada de k6 progresivo hasta 2.000 VU: objetivo de prueba, no capacidad lograda ni sustitución del escenario original de 500 concurrentes/p95 <300 ms. S2-D01 queda resuelto: T05 se planifica para catálogo autenticado/habilitado, con comprobaciones por petición y JWT/RLS; no hay acceso público nuevo. CDN solo para estáticos/públicos aprobados, con API auth no-store/bypass. Pages tras CI es el destino frontend diseñado; Workers espera viabilidad T062. No hay configuración o despliegue acreditados.

**Constraints**: sin chat ni pasarela; datos sintéticos; API con contexto JWT del usuario y clave publicable, sin service-role comercial. Revisión/permiso separado antes de aplicar SQL. Pérdida de red produce error sin fingir persistencia.

**Scale/Scope**: A propietario, B comprador, C tercero, cuentas no habilitadas/deshabilitadas para negativos. Tres tablas candidatas. M01/M02/M04 activos; cinco módulos restantes conservados sin negocio nuevo.

## Constitution Check

Puerta previa a investigación y repetida tras diseño. PASS indica conformidad documental, no pruebas ejecutadas ni aprobación de migración.

| Principio | Antes | Después | Evidencia / condición de ejecución |
| --- | --- | --- | --- |
| I. SDD y trazabilidad | PASS | PASS | Fuentes conservadas; bloques y ACC vinculados; aceptación pendiente. |
| II. Monolito y capas | PASS | PASS | Una API, ocho módulos, puertos públicos y adaptadores; dominio independiente. |
| III. Identidad y RLS | PASS | PASS | JWT verificado, contexto por petición, grants/RLS y pruebas REST directas. |
| IV. Pruebas sintéticas | PASS | PASS | 21 ACC, negativos, concurrencia y persistencia real planificados. |
| V. SQL revisado | PASS | PASS | Candidato inalterado, bloqueos y autorización remota separada. |

Sin excepciones propuestas. La enmienda constitucional 1.1.0, registrada antes de este análisis por instrucción expresa, autoriza CI→Pages y caché autenticada; Workers sigue pendiente de viabilidad, sin cambiar capas/módulos. La fecha de ratificación constitucional pendiente se conserva; no se inventa aprobación. Los bloqueos operativos impiden acreditar integración, aunque el diseño cumpla las puertas.

## Project Structure

### Documentation (this feature)

```text
specs/002-first-delivery/
  spec.md                    # fuente conservada
  backlog.md                 # fuente conservada
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/http.md
  contracts/ui.md
  checklists/requirements.md # existente
```

La planificación original produjo T001–T043. [tasks.md](tasks.md) incorpora ahora T044–T061 para la rúbrica de Sprint 2, conservando los IDs anteriores y las correcciones E1/U1/U2/I1.

### Source Code (repository root)

Estructura existente a extender posteriormente, sin crear código ahora:

```text
apps/web/src/{app,features,infrastructure,shared}/
apps/api/src/composition/
apps/api/src/modules/
  users/          # M01 identidad/permisos
  catalog/        # M02 productos
  tutoring/       # M03 servicios/reservas, reservado
  agreements/     # M04 solicitudes, luego acuerdos
  payments/       # M05 seguimiento P2P, reservado
  trust/          # M06 reputación/incidencias, reservado
  notifications/  # M07 avisos/correo, reservado
  administration/ # M08 gestión/reportes, reservado
apps/api/src/shared/
config/
supabase/migrations/
tests/
.github/workflows/ci.yml
```

**Structure Decision**: reutilizar workspaces. Cada módulo conserva `presentation`, `application`, `domain`, `infrastructure`, `public.ts`. Presentación llama aplicación; aplicación depende de dominio y define puertos; infraestructura los implementa; composición inyecta adaptadores. Dominio no importa Express, Supabase ni SQL; frontend no importa internos de backend.

M01 posee acceso/membresía y expone autorización pública. M02 posee productos y expone `ListingReader` a M04. M04 posee solicitudes/decisiones y consume esos contratos, sin acceder a repositorios internos ajenos. El trigger SQL revalida disponibilidad/propietario atómicamente; una lectura previa de catálogo no sustituye esa protección. Cinco módulos restantes mantienen responsabilidades originales sin implementarlas. No hay despliegues independientes ni segundo backend.

## Trabajo secuenciado y estimación

Propuesta para **una persona**, reutilizando esqueleto y SQL candidato. Horas restantes, sin contar trabajo ya hecho como negocio implementado. B/C/D incluyen pruebas de componente; E cubre verificación transversal y correcciones, sin volver a sumar las mismas pruebas.

| Bloque en orden | Trabajo y salida revisable | RF → HU → CA originales | Dependencias | Horas-persona |
| --- | --- | --- | --- | ---: |
| A. Preparación/SQL | Revisar RLS, grants, triggers, propietario de funciones, límites técnicos y destino; resolver CLI/variables, preview y revisión del diff; obtener permiso separado antes de aplicación posterior. | RF-06→HU-03→CA-06; soporte a los siete RF | Operador/revisor identificados; B1/B2 para preview | 2–4 |
| B. Sesión/acceso | Auth de cuentas preparadas, logout, JWT verificado y membresía; pruebas unitarias/HTTP. | RF-03→HU-02→CA-03; RF-06→HU-03→CA-06 | A para integración real | 4–7 |
| C. Productos | Crear/listar/detalle, adaptador, campos/propietario y UI adaptable; pruebas de componente. | RF-07→HU-04→CA-07; RF-10→HU-06→CA-10; RF-06→HU-03→CA-06 | B, tablas autorizadas | 5–8 |
| D. Solicitudes | Enviar/consultar propias, aceptar/rechazar, reintento y decisión única, historial parcial; UI y pruebas. | RF-22→HU-13→CA-22; RF-23→HU-14→CA-23; RF-32→HU-17→CA-32; RF-06→HU-03→CA-06 | B/C y puerta SQL | 5–9 |
| E. Verificación | Integración real, RLS directo, concurrencia, E2E ambos desenlaces, refrescos y correcciones. CI/local se prepara antes de remoto y se comprueba otra vez al final, sin secretos. | Siete pares originales según ACC-01 a ACC-21 | B/C/D y entorno autorizado | 6–10 |
| F. Evidencia/ensayo | Consolidar ACC/SC/CA, escritorio/estrecho/teclado, revisar logs y actualizar SDD solo según resultados. | Siete pares; AC-05/ESC-09/CQ-09 para usabilidad | E corregido | 2–4 |
| **Total propuesto** | **Solo fase 1** | Cobertura parcial explícita | Esperas externas excluidas | **24–42** |

Rango preliminar, no máximo garantizado. Una persona a 4/6/8 horas netas por jornada supone 6–10,5 / 4–7 / 3–5,25 jornadas equivalentes. No se promete fecha ni se impone día y medio. Confirmar dedicación neta, interrupciones y disponibilidad de operador/revisor; las esperas aumentan tiempo transcurrido. No dividir automáticamente si se suma otra persona. Fallos de acceso, SQL o integración requieren reestimar; no se recortan seguridad, persistencia ni los dos desenlaces para encajar un calendario.

## Seguridad y verificación previstas

Todos los resultados están **pendientes**. Detalles en [datos](data-model.md), [HTTP](contracts/http.md), [UI](contracts/ui.md) y [guía](quickstart.md).

| ACC | Prueba / evidencia prevista |
| --- | --- |
| 01–03 | Auth real, logout en interfaz, token ausente/inválido y miembros no habilitados/deshabilitados: denegación y cero efectos. No prometer revocación instantánea de todos los JWT. |
| 04–06 | Cada entrada inválida de la matriz: mensaje/campo y ausencia de registros nuevos mediante comparación autorizada antes/después en fixture aislado sin escrituras concurrentes; también propietario falso y creación válida con actor real. |
| 07–08 | Catálogo/detalle disponible; producto oculto/inexistente y vendedor deshabilitado no contratables, sin datos privados filtrados. |
| 09–12 | Solicitud válida, autocompra, participantes/estado falsos, triple reintento y misma clave/otro producto. Autenticar/habilitar → buscar intento propio → devolver existente o conflicto → solo para intento nuevo comprobar disponibilidad. Incluir producto ocultado después del primer envío; recuento autorizado consistente. |
| 13–16, 19 | Ambos desenlaces, comprador/tercero que decide, dos decisiones simultáneas, campos inmutables y borrado por REST: máximo una transición. |
| 17–18 | C con ID conocido no accede; A/B sí; dos refrescos/nuevos accesos por participante; historia visible aunque producto se oculte. |
| 20 | DTO, errores, logs y no-store sin claves/tokens/archivos privados; artefactos sanitizados. |
| 21 | Ambos desenlaces en escritorio/estrecho, teclado, etiquetas y estados carga/vacío/error; obstáculos documentados. |

Unitarias/HTTP con dobles prueban reglas/contratos; PGlite prueba SQL aislado. Integración con JWT A/B/C y acceso anónimo/no habilitado prueba Auth/PostgREST/RLS real, incluyendo Data API directa: no basta ocultar botones o autorizar Express. No usar propietario de tablas ni service-role para demostrar derechos del usuario. Concurrencia exige peticiones simultáneas.

Evidencia futura por revisión: entorno/categoría de actor, ACC/SC y RF/HU/CA, pasos/comando, esperado/obtenido y reporte sanitizado. No guardar contraseñas, JWT, storageState, HAR o trazas sensibles en CI. `npm run verify` es la base existente; ampliar CI offline/build. Integración remota será opt-in autorizada, sin migrar automáticamente ni usar secretos en PR. Configurar CI no acredita ejecución en GitHub hasta tener resultado.

## Orden de pruebas y verificaciones corregido

- **U1**: `tests/helpers/http-harness.mjs` recibe fábrica de router y casos de uso/puertos dobles; usa JSON, guard y errores/no-store comunes sin importar servidor/configuración real. Las fábricas createSessionRouter/createProductRouter/createRequestRouter se ejecutan en los contratos de sus módulos antes de la composición final. T027 añade smoke de composición; no bloquea las pruebas HTTP aisladas. Detalle en [contrato HTTP](contracts/http.md#montaje-aislado-de-pruebas-http).
- **E1**: para cada entrada inválida de producto, las pruebas de contrato comprueban mensaje y cero inserciones en el repositorio doble; la integración T035 y el ensayo T039 comprueban también cero registros persistidos con lecturas autorizadas antes/después. No basta una notificación de error.
- **I1**: conservar IDs. T040 depende de T027; T041 depende de T033/T040 y ejecuta verificación local con configuración sintética sin depender de T034–T039. T034 espera T041 y preparación remota externa. Después de T039, T042 repite verificación local y consolida evidencia, y T043 revisa aceptación. Las puertas previas T005/T006 siguen vigentes: offline no significa omitir revisión ni aplicar SQL.

El rango 24–42 horas-persona conserva las verificaciones ya presupuestadas, ahora ordenadas explícitamente. Reestimar si las correcciones al ejecutar cambian supuestos; no se añade una fecha ni se recortan criterios.

## Bloqueos y puerta remota

| ID | Estado registrado | Resolución propuesta, no ejecutada |
| --- | --- | --- |
| B1 | Dry-run remoto **no completado** porque no estaba disponible Supabase CLI. | Operador habilita CLI v3 compatible con helper, comprueba versión/ayuda y revisa diferencias; no se instala ahora. |
| B2 | El proceso no recibió `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`. | Operador inyecta privadamente esas variables al proceso y `UNIMARKET_TARGET=development`; confirma destino dedicado y ejecuta `npm run preview:mvp` en contexto autorizado. No leer archivos privados ni mostrar valores. |

La [evidencia previa](../../docs/testing/evidencias/mvp-acotado.md) no registra preview remoto completado ni aplicación. Las variables públicas de la app no sustituyen las operativas; no agregar credenciales operativas al frontend ni al ejemplo público. El helper aísla CLI en carpeta temporal y muestra resumen seguro. Un dry-run exitoso enumera cambios, no ejecuta SQL ni valida RLS/integración.

Puerta: confirmar proyecto/permisos → revisar SQL/propietarios `SECURITY DEFINER`/límites y esquemas expuestos → resolver B1/B2 → preview y revisión del diff → **autorización explícita separada para aplicar** → aplicación en otra tarea autorizada → preparación autorizada de cuentas/membresías → pruebas reales. Esta tarea no ejecuta esos cambios. Con dobles puede prepararse código tras autorizar implementación, sin acreditar aceptación integrada.

## Pendientes y discrepancias conservadas

- Revisar contratos y decisiones técnicas propuestas, límites de campos del SQL y dedicación; identificar revisor/operador y autorización remota. No se inventa aprobación del equipo ni docente.
- S2-D01 resuelto por ADR-11/enmienda 1.1.0: T05 planificada para catálogo autenticado con identidad/habilitación antes de caché y revalidación JWT/RLS. No se abre catálogo anónimo ni se declara implementación.
- README usa conexión pendiente en general; existe evidencia previa de salud de Auth. Salud no acredita login comercial, DB, RLS ni Storage. No se da por conectado todo el recorrido.
- Configuración local `unimarket-local` no identifica ni prueba la configuración del proyecto remoto dedicado. Comprobarla sin divulgar valores.
- Retención, dominio institucional, plazos/bloqueos, cancelación, devolución, archivos/enlaces, correo y moneda/cotización siguen pendientes. No se inventa símbolo de moneda.
- Pages tras CI y CDN de estáticos se planifican con configuración pendiente; DNS personalizado espera dominio. Workers depende de T062. Tunnel/Quick Tunnels siguen separados y no acreditan producción. CDN difiere de T05; ninguna caché almacena sesiones, solicitudes, pagos, comprobantes o enlaces privados.

## Complexity Tracking

Sin violaciones propuestas. SQL y API son defensas complementarias. El flujo termina en diseño de fase 1, sin código ni migraciones ejecutadas.

## Revisión documental de esta planificación

El 2026-11-25 se comprobaron los seis artefactos generados: enlaces locales válidos, ausencia de placeholders, bloques de formato cerrados y suma de estimaciones 24–42 horas-persona. La matriz fuente contiene 54 RF, 29 HU y 54 CA; la tabla de backlog posterior mantiene 47 filas de RF. La cobertura prevista de los 21 ACC se revisó contra spec.md, sin darla por ejecutada.

Se compararon hashes antes/después de README, constitución, spec, backlog, tres documentos de arquitectura y SQL candidato: sin cambios. No se modificaron las fuentes SDD ni la revisión 001. No hay `.specify/extensions.yml`, por lo que no hay hooks previos/posteriores que despachar. Git continúa en `main`. No se ejecutaron verificaciones de aplicación, conexiones, preview ni migraciones; no se abrieron archivos privados. Los resultados de pruebas anteriores se citan como antecedentes, no como resultados nuevos.

## Sprint 2 — cobertura técnica de los ocho criterios

La fuente de esta ampliación es la rúbrica pegada por la usuaria. Sus ocho criterios
se registran como C1–C8 de evaluación, no como nuevos RF/HU/CA ni como ocho historias.
La primera funcionalidad conserva 21 ACC, nueve FR y seis SC; los 47 RF de F2–F5 y
los residuos de F1 permanecen en backlog. Las correcciones E1/U1/U2/I1 ya realizadas
se conservan; no se repiten como defectos pendientes. La revisión ADR-11 sincroniza constitución, especificación, contratos, arquitectura,
SDD y tareas; los destinos de código/evidencia siguientes son trabajo futuro.

### Matriz criterio → tarea → evidencia prevista

| Criterio | Tareas existentes y nuevas | Evidencia que debe producirse, aún pendiente |
| --- | --- | --- |
| C1. Estilo arquitectónico | T014–T027, T041, T047 | Código funcional en ocho módulos conservados, árbol por capas, reporte de límites y revisión de dependencias. |
| C2. Enfoque arquitectónico | T007, T014–T027, T047 | Casos de uso/puertos/adaptadores, composición única, pruebas del dominio sin Express/SDK y decisiones justificadas. |
| C3. SDD | T001, T004–T006, T042–T044, T061 | Especificación/plan/tareas trazados, E1/U1/U2/I1 conservados, matriz de 21 ACC, 47 RF posteriores y estados reales. |
| C4. REST + OpenAPI/Swagger | T016, T020, T026–T027, T048–T050 | Endpoints reales, contracts/openapi.yaml validado, vista /api/docs y pruebas de concordancia con routers. Un YAML solo no acredita endpoints. |
| C5. BD y caché | T004–T006, T013, T034–T037, T051–T054 | SQL revisado y preview; evidencia externa de aplicación autorizada, persistencia/RLS real, consultas/índices y caché de catálogo autenticado con invalidación, TTL y controles previos por JWT/RLS. |
| C6. SOLID y patrones | T014–T027, T047 | Mapa concreto responsabilidad→archivo→prueba: repositorio por interfaz, inyección y adaptadores; sin patrones ficticios ni clases sin necesidad. |
| C7. Jest, cobertura y CI/CD | T045–T046, T040–T041, T055, T062–T065 | Jest/cobertura/build en CI, URL/commit/jobs reales; Pages del artefacto verde, evidencia de gate negativo, URL/deployment/CDN, viabilidad API Workers antes de aprobar destino. |
| C8. Calidad, E2E y k6 | T035–T039, T056–T060 | Recorrido E2E real, matriz ESC/CQ, perfil/script/reporte por escalón hasta objetivo 2.000 VU, métricas y límites del entorno; objetivo no alcanzado se informa como tal. |

### Estado real de partida y alcance de pruebas

El package.json revisado ejecuta node --test; no acredita Jest. El workflow existente
define npm ci/verify/build, pero no se ha consultado ni confirmado una ejecución real
en GitHub. Salud previa de Auth no acredita login comercial, PostgreSQL, RLS o Storage.
El SQL continúa candidato sin aplicación remota acreditada. No existen evidencias
nuevas de endpoints, cobertura, caché, E2E ni 2.000 VU por esta edición documental.

Jest se añade para pruebas nuevas de dominio/aplicación/API del backend. T045 propone
probar el JavaScript ESM emitido por tsc y usar las opciones ESM compatibles con la
versión elegida; fijar versión y comprobar un caso mínimo antes de ampliar suites.
Documentar mapas de fuente y si la cobertura se interpreta sobre JS emitido o TS.
Conservar node:test/PGlite existentes como regresión separada, sin descubrir suites
Jest con node --test ni ejecutar tests de un runner dentro del otro. Playwright cubre
la UI Vite; no se exige integrar Jest con el transformador Vite ni añadir Vitest.
T046 informa líneas, ramas, funciones y sentencias de los módulos activos completos,
incluidos archivos no importados, exclusiones justificadas y reportes LCOV/HTML.
No se inventa un mínimo docente de cobertura: proponer un umbral con la primera
medición y revisarlo antes de convertirlo en gate; las negativas de seguridad son
obligatorias aunque el porcentaje sea alto.

OpenAPI propuesto: 3.0.3 en specs/002-first-delivery/contracts/openapi.yaml, tomando
contracts/http.md como comportamiento canónico, con DTO, errores, bearer security,
operationId y ejemplos sintéticos sin tokens. Swagger UI local sirve el documento
en /api/docs y /api/openapi.json, fuera de /api/v1 comercial. Por defecto no conserva
autorización ni envía la especificación a validadores remotos; recursos servidos
localmente. Cualquier prueba interactiva comercial requiere cuenta/entorno autorizado.
T050 comprueba esquemas/respuestas de routers reales mediante el montaje aislado.

### Resolución S2-D01 — CI/Pages y caché autenticada

**Resuelto como diseño por instrucción expresa del 2026-11-25.** Fuente vigente:
[ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md) y constitución 1.1.0.
No se requiere acceso público al catálogo para la caché de aplicación. Se conservan
FR-004 autenticado, los 21 ACC originales y el backlog de 47 RF. Diez ACC-S2
adicionales fijan evidencia técnica de CI, despliegue, caché y viabilidad.

- GitHub Actions ejecuta pruebas/Jest/cobertura/tipos/build; Pages solo publica el
  artefacto del SHA verificado, con job dependiente y sin despliegue Git paralelo.
  Como verify fuerza configuración sintética, el mismo job debe preparar y validar
  después un build de release del mismo SHA con configuración pública aprobada y
  modo process. No publicar la salida fixture ni recompilar en el job deploy-pages.
- Pages es el destino frontend de diseño. API Express única permanece local hasta
  aprobar un destino HTTPS; Workers se estudia por T062, no se aprueba por esta edición.
  Adaptaciones solo en entrada/composición/infraestructura, sin cambiar módulos/capas.
- CDN solo para assets versionados/públicos aprobados; API autenticada excluida con
  bypass y no-store. DNS personalizado pendiente no impide probar URL Pages.
- Caché M02 de proyección común del catálogo autenticado; JWT e habilitación actuales
  antes de lookup y revalidación de fuente bajo JWT/RLS antes de servir hit.
  No cachear sesión, solicitudes, permisos, pagos, comprobantes o enlaces privados.
- Invalidar crear/editar/ocultar/disponibilidad/cuenta de oferente tras persistir,
  con generación contra fill obsoleto; TTL de respaldo 15 s y límites 100 entradas/
  10 MiB. No introducir endpoints RF-09. Cambios externos con fixtures autorizados.
- El candidato no tiene updated_at/versionado: fallback seguro compara proyección
  actual autorizada, aun si reduce ahorro de DB. No cambiar SQL ni saltar RLS.
- Memoria compartida del único proceso es base local; Workers debe demostrar
  coordinación entre isolates o bypass seguro. Una variable global no acredita
  invalidación distribuida.

T052 registra y traduce la decisión ya aprobada a contrato técnico; no es permiso
pendiente para hacer catálogo público. T053/T054 implementan/prueban la caché
autenticada al completar sus dependencias, sin nuevo permiso normativo de acceso.
La evidencia cloud y autorización operativa de publicar siguen separadas.

### k6: perfil propuesto y aprobación del entorno

T057 debe fijar y revisar perfil, presupuesto de peticiones/costo y destino dedicado
antes de ejecutar T058/T059. No usar producción, otro curso ni GitHub runner como
generador de alta carga sin permiso/capacidad revisados. No se usa /health para
simular rendimiento del catálogo. Objetivo 2.000 VU no equivale a 2.000 cuentas
distintas ni garantiza concurrencia real: reportar VU activos, identidades del pool,
RPS alcanzados y saturación del generador.

Propuesta técnica, pendiente de revisión de capacidad:

- Smoke: 1 VU/30 s y luego 5 VU/60 s. Sin avanzar si autenticación, checks o destino fallan.
- Executor ramping-vus; startVUs=0. Escalones 50, 100, 250, 500, 1.000, 1.500 y 2.000 VU; para cada uno, rampa de 60 s y sostén de 120 s; descenso final a 0 en 60 s, gracefulRampDown de 30 s.
- Una petición por iteración y pausa de 1 s; mezcla propuesta 80% listado y 20% detalle de productos sintéticos disponibles. Carga de lectura; no 2.000 logins simultáneos ni escrituras masivas. Las decisiones/concurrencia funcional se prueban separadamente en T037.
- JWT de un pool sintético preparado fuera de la ventana medida, inyectado al proceso sin archivos privados ni logs. Revisar vigencia para toda la prueba. Reportar cantidad de identidades; no afirmar 2.000 usuarios únicos si se reutilizan.
- Métricas por ruta/escalón: p50/p95/p99, http_req_failed, http_reqs/RPS, checks, iteraciones, VU alcanzados, CPU/RAM del API y generador, errores/429/timeout y límites de Supabase. Resumen y series sanitizadas con revisión/configuración.
- En 500 VU contrastar ESC-04/CQ-04 y meta p95 <300 ms sin declararla cumplida por adelantado; en 2.000 reportar valores observados, sin atribuir un SLA nuevo a la propuesta original.
- Guardas propuestas: checks correctos >=99% y errores <1% como referencia; detener si errores >=5% tras 30 s de observación, ante 429/límite del proveedor, acceso incorrecto, costo/presupuesto excedido o CPU/RAM >=85% durante 30 s en API/generador. Revisar estos valores en T057; las métricas de recursos requieren monitor externo u operador, no se atribuyen automáticamente a k6.
- Si una guarda/capacidad detiene el ensayo, informar máximo alcanzado y objetivo pendiente; no retirar guardas para forzar 2.000 ni extrapolar una prueba aislada a Supabase real.

Los nueve ESC/CQ conservan su identidad. T056 distingue lo medible ahora de pagos,
comprobantes, reservas o correo futuros: analogías de solicitudes no cierran ESC-01,
02, 03, 05 o 06. ESC-07 puede medir recuperación local, pero 99,5% mensual requiere
observación propia; ESC-08/costo/despliegue sigue documental pendiente de cotización.
ESC-09 se vincula a T039. No se declara toda la calidad satisfecha por E2E o k6.

### Dependencias externas y separación local/remota

| Medio | Trabajo posible | Dependencias/evidencia pendiente |
| --- | --- | --- |
| Local/offline | Routers aislados, dominio/API con Jest y dobles, OpenAPI/Swagger, arquitectura/SOLID, SQL efímero, script k6 validado, caché autenticada con puertos/fuente sintéticos según ADR-11 | No prueba Supabase real ni carga integrada. Mantener T005/T006 como puertas previas acordadas para US1. |
| Supabase desarrollo | Persistencia, JWT/PostgREST/RLS y planes de consulta; E2E real | CLI/variables del proceso, destino dedicado y T034 con evidencia de aplicación/preparación autorizada fuera de esta lista. No aplicar SQL en esta tarea o CI. |
| GitHub | Workflow real, jobs y artefactos | Repositorio/permisos y publicación autorizada; T055 registra URL/commit/conclusión real, o bloqueo. |
| Capacidad de carga | Smoke y escalones hacia 2.000 VU | T057 aprobación explícita del entorno, límites/costos, generador y pool; T058/T059 no corren automáticamente en PR. |
| Cloudflare | CI→Pages y CDN estática diseñados; Workers en viabilidad | Cuenta/proyecto/permisos/URL aprobados, artefacto verde, endpoint API HTTPS y CORS/Auth; DNS personalizado pendiente. Quick Tunnel no sustituye despliegue. |

### Esfuerzo incremental Sprint 2

Una persona, dedicación neta sin confirmar. No reutilizar 24–42 horas como promesa de
toda la rúbrica; es la base funcional. Incremento propuesto, sin contar de nuevo las
pruebas de negocio ya incluidas:

| Trabajo técnico adicional | Horas-persona |
| --- | ---: |
| Matriz SDD de rúbrica/decisiones | 1–2 |
| OpenAPI/Swagger y concordancia | 2–4 |
| Configuración Jest/cobertura y adaptación de runner | 3–5 |
| Revisión SOLID, consultas/índices y matriz de calidad | 2–4 |
| Caché autenticada/invalidation/pruebas según ADR-11 | 4–7 |
| Evidencia real de GitHub Actions | 1–2 |
| Preparación, ensayo y reporte k6 | 4–7 |
| Consolidación adicional de Sprint 2 | 1–2 |
| Incremento | **18–33** |
| Base funcional + incremento de rúbrica previo | **42–75** |
| Viabilidad Workers + gate Pages + verificación Pages/CDN | **6–12** |
| Total actualizado de diseño, sin esperas externas | **48–87** |

Esperas de acceso/revisión, provisión de capacidad o cambios públicos/SQL no están
incluidos; cambios sustantivos de esquema/política requieren reestimar. No se promete
fecha: total actualizado 48–87 horas-persona para una persona, sin esperas externas;
la viabilidad Workers puede exigir reestimar y no incluye desplegar la API. La capacidad para 2.000 VU no se compra
ni contrata por esta planificación. Si no cabe, acordar hito funcional y entregables
técnicos pendientes de forma explícita; no cerrar los ocho criterios artificialmente.

### Fuentes técnicas consultadas para el diseño

- [Jest: ESM](https://jestjs.io/docs/ecmascript-modules) y [Getting Started](https://jestjs.io/docs/getting-started): revisar compatibilidad ESM/TS y separar Vite del runner de backend.
- [Swagger: bearer](https://swagger.io/docs/specification/v3_0/authentication/bearer-authentication/) y [configuración UI](https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/): contrato de autenticación y configuración local sin persistir autorización.
- [GitHub Actions para Node](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs) y [artefactos](https://docs.github.com/en/actions/tutorials/store-and-share-data): diferenciar workflow configurado y evidencia de ejecución.
- [k6: ramping VUs](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-vus/) y [thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/): perfil de carga, criterios y abortos; los valores de esta planificación son propuestas, no resultados.

## Entregables Cloudflare y tarea viable inmediata

T062 puede iniciar la revisión de viabilidad con código/documentación local, sin
CLI Supabase, servicios ni SQL. Solo podrá aprobar destino con evidencia suficiente;
si faltan SDKs/runtime fijados, concluir condicionado y registrar pendiente. Para el
recorrido comercial T001 sigue siendo la primera tarea sin dependencias; T053
espera contrato/puertos y catálogo, no se presenta caché ya programada.

T063 prepara pipeline Pages con gate CI; T064 publica/verifica solo en contexto
autorizado y distingue assets de demo funcional; T065 comprueba CDN/bypass y
evidencia de caché. Los criterios ACC-S2-01–10 y las pruebas de T054 cubren la
decisión aprobada. Una falta de API HTTPS puede dejar la demo remota pendiente
aunque Pages entregue estáticos; nunca declarar que el proxy Vite funciona en Pages.

El informe de compatibilidad debe revisar Express 5.3.0, listen con host, señales,
cargador de configuración, dependencias transitivas/SDK, compatibilidad de fecha,
fetch/WebCrypto, límites y coherencia de caché. No se cambian Supabase/SQL a D1 ni se
reparten módulos en Workers distintos. Ningún despliegue se realiza al planificar.

## Decisión vigente de destino — 2026-11-26

Por instrucción expresa del solicitante: frontend React/Vite en Cloudflare
Pages/CDN, API única Express/TypeScript en Cloudflare Workers y CI/CD con
GitHub Actions. Esta elección reemplaza las menciones previas a Workers como
candidato o destino aún no aprobado; no equivale a aceptación técnica de T062,
configuración real ni permiso para desplegar. Monolito modular de ocho módulos,
cuatro capas y Supabase/PostgreSQL conservados; modo local continúa disponible.
T062 mantiene verificaciones y bloqueos según su evidencia actualizada. CDN
solo para estáticos versionados/públicos aprobados, API autenticada no-store/bypass.
Las verificaciones de caché de aplicación siguen separadas de CDN; sesiones,
solicitudes, pagos, comprobantes y enlaces privados quedan excluidos de caché.
DNS personalizado sigue pendiente de dominio y configuración; no se despliega aquí.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF se conservan. T005/T006/T034
no se omiten; no se autorizan migraciones ni conexión Supabase. Ver ADR-11 y
docs/testing/evidencias/sprint2-workers-viabilidad.md para estado técnico real.


## Separación de preparación y verificación de acceso — 2026-11-26

Ajuste autorizado sin cambio funcional: T008 prepara matriz, fixtures y aserciones
Jest/ESM sin importar router real ni simular respuestas comerciales. Su aceptación
es de preparación/discovery y no de reglas HTTP. T014 depende de esa preparación;
T015 depende de T014/T007; T016 implementa caso de acceso, router y guard.
Nueva T066 depende de T008/T016/T007 y verifica con harness T007 todos los casos
ACC-01/02/03/20 previstos en T008: sesión válida/inválida/expirada, habilitación,
identidad, denegación antes del puerto comercial, no-store y fallos seguros.
Login/logout de UI, RLS y proveedor reales mantienen sus pruebas posteriores.
T017 y T027 exigen T066 completa; no se desplaza la primera verificación a la
composición final. T009/T010 son preparación; T020/T026 conservan su verificación.
Los 21 ACC, 10 ACC-S2 y sus trazas no cambian; ACC-S2-05 conserva espía/integración
en T054, además del fundamento de acceso T066. T008/T066 pendientes, 66 tareas.
Esta separación no duplica horas: mantiene la estimación de la misma preparación
y verificación y no promete fecha. T005/T006 completas en sus alcances documentados;
T034/T062 pendientes. Correcciones SQL/permisos y autorizaciones remotas no cambian.


### Orden vigente de verificación de reglas — lote local 2026-11-26

Antes de T017, por instrucción expresa, se separa preparación de cierre de reglas:
T066 → T017 → T018 → T011 (verificación final, fixtures ya preparados).
T017 usa preparación documentada T011 y T009, sin exigir su propia verificación
antes de crear el dominio. Para solicitudes: T020/T010 → T021 → T022 → T023 →
T024 → T012 (verificación final, fixtures ya preparados). Los 61/31 casos y las
trazas originales se conservan; no marcar T011/T012 antes de ejecutarlos contra
reglas/casos de uso reales. Las menciones de orden anteriores son históricas.
T013/SQL y entorno remoto no autorizados; T027 sigue bloqueada por T013.


## Recuperación T013: T067 → T068 → T027 (2026-11-26)

T013 falló localmente: dos precios persistidos y cuatro textos sin normalizar.
T067 corrige exclusivamente candidata/pruebas conforme a T006 y data-model.md;
T068 valida la suite íntegra en PGlite sin persistencia, conserva hash/salida y
cierra T013 solo con cero fallos. T027 depende también de T068. T067 depende
de T006/T007, no del cierre fallido de T013; así no hay ciclo de recuperación.
Estimación adicional para una persona: T067 1–2 h-persona; T068 0.5–1 h-persona,
sin fecha prometida ni alterar prioridades/RF. La revisión humana del nuevo hash,
el nuevo preview autorizado y permisos/historial remotos permanecen pendientes
antes de cualquier aplicación; T034 no se ejecuta por aprobar pruebas locales.
54 RF/29 HU/54 CA, 21 ACC, 10 ACC-S2 y backlog posterior de 47 RF conservados.

## Estado local T027–T032 — 2026-11-26

La composición única Express y la interfaz Auth/catálogo/solicitudes se implementaron
y verificaron offline con infraestructura sustituida solo en pruebas. La aplicación
usa SDK Auth, API y adaptadores reales, sin datos comerciales simulados incorporados.
[Evidencia y límites](../../docs/testing/evidencias/027-032-api-interfaz-local.md).
El cierre de esas tareas no acredita ACC integrales ni persistencia remota. T033
queda habilitada sin iniciarse; T034 y las pruebas remotas requieren preparación,
revisión/permiso externo y tablas/cuentas/membresías acreditadas. No se conecta ni
se aplica SQL para eludir la puerta. T062 no se cierra por estas pruebas en Node.
