# Sprint 2 — matriz inicial y evidencia T044

## Estado vigente — 2026-12-03

Verify completo: **salida 0**, 12 etapas aprobadas offline. **52/69 tareas completas; ningún checkbox nuevo.** Las ocho actividades C1–C8 se conservan separadas de la lista 1–16 de la usuaria. “Probado localmente” no significa aceptación integral ni prueba del proveedor remoto.

| Actividad histórica | Estado acreditado | Pendiente para cierre integral |
|---|---|---|
| C1. Estilo arquitectónico | Probado localmente: monolito modular, ocho módulos y cuatro capas; límites pasan verify | Integración operacional con Supabase |
| C2. Enfoque arquitectónico | Probado localmente: puertos/adaptadores, composición única y paquete Workers con dobles | Auth/PostgreSQL/RLS reales |
| C3. SDD | Documentado y trazado; evidencia actualizada, 54 RF/29 HU/54 CA y backlog 47 RF conservados | T042/T043/T061 y revisión humana integral |
| C4. REST + OpenAPI/Swagger | Probado localmente: contrato validado, API y Swagger; E2E offline correctas | Recorrido con persistencia/proveedor reales |
| C5. Base de datos y caché | Parcial: caché y permisos previos documentados; validación local y no-store/bypass | T034/RLS, T036/T051 y cierre integrado T054; beneficio distribuido no medido |
| C6. SOLID y patrones | Probado localmente: reglas de arquitectura, puertos, inyección y dominio independiente | Revisión conjunta final/operacional |
| C7. Jest, cobertura y CI/CD | Parcial: verify completo; 676 Jest/14 suites, gates y builds; workflow preparado | T055: run real GitHub Actions; publicación Sprint 3 |
| C8. Calidad, E2E y k6 | Parcial: 12 E2E offline; k6 válido, 1 VU/10 s, 18 GET medidos/19 totales, p95 236,50 ms | Calidad integral, T034–T039 y T058/T059; sin capacidad Supabase acreditada |

[Evidencia verify y límites](sprint2-verify-2026-12-03.md), [k6 y Edge](sprint2-worker-estable-edge.md). T034 sigue pendiente; F03 failed/corrida blocked. La medición usa loopback y Supabase simulado. La CI real no se infiere de verify local.

## Histórico del cierre local — 2026-12-02

Cloudflare permanece en Sprint 2 local; publicación real, dominio, tokens y
GitHub Secrets pasan a Sprint 3 por instrucción expresa. El trabajo ocurre solo
en E:/UniMarket; Marketplace-project conserva documentación Sprint 1. Global
**52/69**: T057 preparación y T060 informe de resultados/bloqueos completas;
no se cierran tareas mixtas por completar únicamente su parte local.

| Criterio histórico | Evidencia local actual | Pendiente real |
|---|---|---|
| C1. Estilo arquitectónico | Ocho módulos/cuatro capas; Express único y paquete Worker real | Concordancia operacional con proveedor real |
| C2. Enfoque arquitectónico | Casos de uso/puertos/SDK reales; 92 comprobaciones del paquete en workerd con proveedor en memoria | Integración Supabase; el doble no acredita JWT/RLS |
| C3. SDD | Spec/plan/tasks/backlog y bloqueos conservados | T042/T043/T061 y aceptación humana integral |
| C4. REST + OpenAPI/Swagger | API local, contrato y assets integrados también comprobados en Wrangler | Recorrido completo con persistencia/proveedor reales |
| C5. Base de datos y caché | T053/pruebas T054 locales; Worker bypass, API no-store, política de assets versionados | T034–T037/T051/T054: RLS, planes e integración reales; beneficio de caché no medido |
| C6. SOLID y patrones | Límites, inyección y composición conservados; dominio sin proveedores | Revisión final conjunta/operacional |
| C7. Jest, cobertura y CI/CD | verify salida 0: 676 Jest/14 suites, 96 técnicas y 10 clientes; pipeline preparado. Wrangler 4.170.0: 19 comprobaciones por proceso, dos procesos finales nuevos | T055 pendiente de repo Sprint 2 autorizado; T064/publicación y CDN remoto T065 en Sprint 3 |
| C8. Calidad, E2E y k6 | 12 E2E con Auth/API sustituidos; k6 2.4.0 fijado e inspect offline correcto; intento loopback abortó en setup (1 GET, 0 medidos); T060 informa bloqueo | Seguridad, persistencia, concurrencia y E2E reales tras T034; T058/T059 bloqueadas, sin percentiles/capacidad válidos |

[Evidencia](sprint2-cierre-local.md), [guía y bloqueos](../../sdd/06-cierre-sprint2-local.md).
[k6: intento real y límites](sprint2-k6-local.md), [consolidación T060](sprint2-k6.md).
La lista 1–16 del chat permanece separada; no se equipara a C1–C8. T034 pendiente,
F03 failed/corrida blocked. Un 401 de la API local no sustituye F03 de Data API.

## Matriz histórica inicial de T044

Fecha: 2026-11-25. Funcionalidad activa: `specs/002-first-delivery`.
**Única tarea ejecutada en esta intervención: T044**, sin dependencias.
Resultado: matriz documental inicial completada; rúbrica, recorrido comercial
y criterios de aceptación todavía sin aprobación de implementación integral.

Fuentes: [plan](../../../specs/002-first-delivery/plan.md),
[tareas](../../../specs/002-first-delivery/tasks.md),
[spec](../../../specs/002-first-delivery/spec.md),
[backlog](../../../specs/002-first-delivery/backlog.md),
[constitución](../../../.specify/memory/constitution.md),
[modelo](../../../specs/002-first-delivery/data-model.md),
[HTTP](../../../specs/002-first-delivery/contracts/http.md),
[UI](../../../specs/002-first-delivery/contracts/ui.md), investigación, quickstart
y [ADR-11](../../architecture/03-cloudflare-ci-cache.md).
`001-product-purchase-flow` es una revisión anterior, no otro desarrollo paralelo.

## Leyenda y estado inicial

Documentado = existe especificación; preparado = infraestructura técnica disponible;
probado localmente = evidencia acotada y vinculada, no integración remota;
pendiente = no hay evidencia de aceptación; bloqueado = falta decisión o dependencia.
Los resultados anteriores se citan como antecedentes, **no se repitieron aquí**.
Ningún C1–C8 ni ACC queda aprobado por llenar esta matriz.

T001–T004 tienen evidencia: [preparación](002-preparacion.md),
[SDK fijado](002-sdk-supabase.md), [Playwright](003-playwright.md) y
[revisión SQL con observaciones](002-revision-sql.md).
T062 tiene [spike/evidencia parcial](sprint2-workers-viabilidad.md), pero permanece
sin completar: el smoke Node no es una prueba de Workers.

## Matriz C1–C8 → trabajo → evidencia

La columna de responsables indica **roles por asignar**, sin inventar personas.
La propuesta de plan.md se conserva; sus entregables futuros no se presentan
como archivos existentes ni como resultados obtenidos.

| Criterio | Estado inicial observado | Trabajo y evidencia de aceptación pendientes | Responsable propuesto, sin designación nominal |
|---|---|---|---|
| C1. Estilo arquitectónico | Esqueleto y diseño de monolito modular; evidencia técnica anterior de ocho módulos/cuatro capas. Sin recorrido comercial. | T014–T027/T041/T047: árbol, límites y código funcional revisado; evidencia `sprint2-arquitectura-solid.md` al ejecutar T047. | Implementador; revisor técnico. |
| C2. Enfoque arquitectónico | Capas/puertos/adaptadores especificados; no hay casos de uso comerciales completos probados. | T007/T014–T027/T047: dominio independiente de Express/SDK, composición única y pruebas del montaje HTTP aislado. | Implementador; revisor técnico. |
| C3. SDD | Especificación/plan/tareas trazados; T001–T004 documentadas y esta matriz T044. Revisión SQL abierta; no aceptación funcional. | T005/T006/T042/T043/T061: decisiones humanas, evidencias por ACC/SC/RF/HU/CA y cierre explícito parcial o aprobado según resultados. | Implementador documental; autoridad del proyecto y revisor SQL, por confirmar. |
| C4. REST + OpenAPI/Swagger | Contrato HTTP documental; app técnica de salud/404. Sin evidencia de endpoints comerciales/OpenAPI/Swagger implementados. | T016/T020/T026/T027/T048–T050: routers reales, YAML validado, UI local segura y concordancia; futura evidencia `sprint2-openapi.md`. | Implementador backend; revisor de contratos. |
| C5. Base de datos y caché | SQL candidato revisado estáticamente en T004 con SQL-R01–R04; sin aprobación/aplicación ni integración acreditada. Estrategia de caché aprobada documentalmente, sin implementación. | T005/T006/T013/T034–T037/T051–T054: preview y revisión; intervención remota autorizada aparte; JWT/RLS real, planes de consulta, caché e invalidación verificadas. | Implementador; operador de desarrollo/revisor SQL; aprobador de pruebas externas. |
| C6. SOLID y patrones | Separación e inyección previstas. Esqueleto no demuestra repositorios/casos de uso comerciales. | T014–T027/T047: responsabilidad→archivo→prueba; puertos/repositorios/adaptadores reales, sin patrones decorativos ni negocio en módulos reservados. | Implementador; revisor técnico. |
| C7. Jest, cobertura y CI/CD | node:test existente y preparación Playwright T003. Workflow de scaffold presente; no se consultó run remoto. Jest preparado y probado por T045; cobertura/gate Pages pendientes. Workers condicionado. | T046/T040/T041/T055/T062–T065: Jest separado, cobertura medida, run/SHA/jobs, gate negativo, artefacto de release identificado, Pages/CDN y viabilidad Workers suficiente. | Implementador; operador GitHub/Cloudflare y aprobador de publicación. |
| C8. Calidad, E2E y k6 | Nueve escenarios originales trazados; Playwright preparado, sin navegador comercial ejecutado. Sin E2E funcional ni medición k6 acreditados. | T035–T039/T056–T060: ambos desenlaces, persistencia/negativos/usabilidad; matriz ESC/CQ, perfil y mediciones autorizadas por escalón; futuras evidencias de calidad/k6. | Implementador/pruebas; operador del destino y aprobador de capacidad/carga. |

React/TypeScript/Vite y una API Node/Express/TypeScript se conservan. Una sola
aplicación con ocho módulos, cuatro capas y dominio sin SDK; Supabase
Auth/PostgreSQL/Storage dedicado para desarrollo. No microservicios ni D1.
M01/M02/M04 incorporarán el recorrido; los otros cinco módulos siguen reservados.

## S2-D01 y estados separados de entrega/caché

**S2-D01 resuelto normativamente** por instrucción expresa del solicitante,
enmienda constitucional 1.1.0 y ADR-11. Esto no aprueba despliegues ni demuestra
funcionamiento. Se conservan los diez ACC-S2 de spec.md, distintos de los RF/CA.

| Componente / ACC-S2 | Decisión vigente | Estado y dependencia pendiente |
|---|---|---|
| CI GitHub Actions / 01 | Pruebas, cobertura, tipos y compilación; fallo/cancelación impide publicar. | Workflow mínimo existente; ampliación T040/T045/T046/T050 y ejecución real T055 pendientes. Sin run consultado ni CI declarada aprobada. |
| Cloudflare Pages / 02,10 | Solo frontend Vite; artefacto de release del mismo SHA tras CI verde, sin reconstruir en deploy. PR/fork no publica. Build sintético de verify no es publicable. | T063/T064 pendientes de CI, proyecto, permisos y autorización. API HTTPS/orígenes exactos aprobados faltan; estáticos publicados no acreditarían flujo remoto. |
| CDN / 03,04 | Solo assets versionados y recursos aprobados públicos; HTML revalidado; API autenticada no-store y bypass efectivo. | T065 pendiente; reglas efectivas y aislamiento entre actores no probados. DNS personalizado: documentado; configuración real pendiente de dominio y despliegue. |
| Caché de aplicación / 05–08 y defensa 04 | Compartida solo para catálogo común de miembros autenticados/habilitados; identidad/habilitación antes de lookup, fuente JWT/RLS revalidada antes del hit. | T052/T053/T054 pendientes; no hay caché funcional ni beneficio medido. No necesita abrir catálogo anónimo ni modificar SQL. |
| Workers / 09 | Candidato para la misma API Express; respetar monolito y capas. | T062 parcial y bloqueada por runtime local; no aprobada. Faltan prueba workerd y revisión de dependencias/ciclo de vida/coherencia; Node no acredita Workers. SDK ya fijado en T002 deberá incluirse en revisión posterior. |

La caché aplicativa invalida tras crear/editar/ocultar/cambiar disponibilidad o
habilitación de oferente; protege fills por generación y usa TTL de respaldo
15 s, máximo 100 entradas/10 MiB, sin servir stale si falla autorización/fuente.
La proyección excluye productos propios ocultos; no usa claves privilegiadas para
omitir RLS. RF-09 sigue en backlog: pruebas por puertos/fixtures autorizados,
sin añadir rutas de edición. No se almacenan sesiones, solicitudes, pagos,
comprobantes ni enlaces privados en caché/CDN. CDN y T05 son mecanismos distintos.
Cloudflare no reemplaza backend o base de datos. Tunnel es opción separada;
Quick Tunnels temporales no constituyen producción ni se utilizan aquí.

## Inventario comprobado y trazabilidad conservada

Conteo sobre filas de definiciones, no sobre menciones repetidas. Fuente de RF/HU/CA:
[00-trazabilidad.md](../../sdd/00-trazabilidad.md); ACC y ACC-S2 desde sus tablas
de mapeo en spec.md; RF posteriores desde filas con estado de fase posterior.
No se releyó el PDF ni se audita de nuevo su transcripción en esta tarea.

| Inventario | Esperado | Observado en esta revisión |
|---|---:|---:|
| RF únicos en matriz original | 54 | 54 |
| HU únicos asociados en matriz | 29 | 29 |
| CA únicos asociados en matriz | 54 | 54 |
| ACC funcionales en tabla de trazabilidad | 21 | 21 |
| ACC-S2 técnicos | 10 | 10 |
| RF posteriores / únicos | 47 / 47 | 47 / 47 |
| Distribución posterior F2/F3/F4/F5 | 15/16/7/9 | 15/16/7/9 |
| RF sobrantes/faltantes frente a complemento de F1 | 0 | 0 |
| Asociaciones RF→HU→CA posteriores distintas de matriz original | 0 | 0 |

Los siete RF activos son RF-03→HU-02→CA-03, RF-06→HU-03→CA-06,
RF-07→HU-04→CA-07, RF-10→HU-06→CA-10, RF-22→HU-13→CA-22,
RF-23→HU-14→CA-23 y RF-32→HU-17→CA-32. La tabla de spec.md conserva el
mapeo individual ACC-01–ACC-21 a esos pares; todos siguen pendientes de
aceptación funcional. T044 solo comprueba su presencia y trazabilidad documental,
no repite un análisis completo de cobertura o ejecuta sus pruebas.

Los residuos de los siete RF también permanecen en backlog; F1 no completa
imágenes, catálogo general, roles administrativos, notificaciones ni historial
integral. No se elimina ni cancela ningún RF de F2–F5. Chat y pasarela de pago
siguen excluidos del proyecto; seguimiento P2P externo sigue en fases posteriores.

## E1/U1/U2/I1: correcciones conservadas, implementación pendiente

| Hallazgo anterior | Corrección documental presente | Verificación futura |
|---|---|---|
| E1 | ACC-05/SC-005, modelo/contrato y T009/T011/T018/T035/T039 exigen mensaje más cero inserciones/registros por cada entrada inválida; comparación autorizada aislada antes/después. | Probar reglas/dobles y persistencia real; SQL-R01/R02 de T004 siguen abiertos, no se resuelven por declarar E1 corregido documentalmente. |
| U1 | Contrato HTTP y T007 definen montaje Express aislado con fábrica real, JSON/guard/errores y puertos dobles; T008 prepara contratos/fixtures sin router; T066 verifica acceso tras T016 y antes de T017/T027; T020/T026 ejecutan los otros contratos antes de T027. | Implementar helper/routers y pruebas sin cargar servidor/configuración privada. |
| U2 | Modelo/HTTP/T012/T022/T037: autenticar/habilitar → buscar comprador/clave → comparar/devolver existente → solo nuevo comprueba disponibilidad. Incluye producto ocultado tras primer envío y conflicto por otro producto. | Probar reintento sin INSERT, carrera y fallo de lectura sin escribir; no hacer upsert. |
| I1 | T040/T041 offline antes de T034, con dependencias técnicas ampliadas de Sprint 2; T042 repite verificación local tras E2E T039. | Ejecutar controles por separado; T005/T006 siguen puertas para negocio, ningún mock sustituye remoto. |

Son correcciones de especificación conservadas, no defectos declarados resueltos
por ejecución. El párrafo histórico de plan.md que resume T040 solo con T027 no
enumera las dependencias añadidas en Sprint 2: la tarea vigente exige también
T046/T047/T050. Se sigue la declaración completa de tasks.md, sin editar aquí
las fuentes ni omitir esas dependencias.

## Responsables, capacidad y decisiones abiertas

| Rol / decisión | Registro actual | Condición antes de comprometer ejecución |
|---|---|---|
| Implementador | Supuesto de una persona, sin nombre ni dedicación neta confirmados. | Equipo confirma asignación, horas netas/interrupciones y reestimación. |
| Revisor técnico/SQL | No designado nominalmente; T004 es revisión estática, no firma humana. | Designar revisor y resolver SQL-R01/R02; documentar aceptación/observaciones en T006 tras preview. |
| Operador Supabase desarrollo | Acceso/capacidad no comprobados en esta tarea. | Confirmar identidad del operador y destino dedicado; nunca producción/otro curso. |
| Operador GitHub/Cloudflare | Sin permisos/proyectos ni autorización de publicación verificados. | Asignar responsable, rama/entorno y revisión; no conectar para completar esta matriz. |
| Autoridad de alcance/evaluación | Instrucción expresa aprueba estrategia S2-D01. No consta aprobación docente, umbral de cobertura ni fecha de ratificación constitucional. | Registrar las aprobaciones que correspondan sin inventarlas. |
| Capacidad de carga y cuentas sintéticas | Presupuesto/pool/recursos no aprobados. | Revisión y autorización expresa antes de smoke/cada escalón k6. |

Esfuerzo **propuesto**, según plan: base funcional 24–42 horas-persona;
rúbrica incremental 18–33; subtotal 42–75; Cloudflare 6–12; total de diseño
48–87 para una persona, sin esperas externas. No es esfuerzo restante medido
después de T001–T004/T044, máximo garantizado ni calendario comprometido.
Reestimar al resolver SQL, accesos y capacidad; no forzar día y medio ni recortar
autorización, persistencia, pruebas o uno de los desenlaces para encajar una fecha.

## Bloqueos y elección de la única tarea local

La primera pendiente por orden es T005. Su dependencia documental T004 está
satisfecha, pero requiere CLI/operador/variables operativas y conexión para el
dry-run. **No ejecutada ni marcada** bajo la instrucción actual de no conectar
servicios. B1/B2 son bloqueos registrados previamente, no nuevas comprobaciones
de disponibilidad: no se inspeccionaron variables ni se intentó instalar CLI.

T006 requiere T005 y revisión humana pendiente. T034 requiere T041 y preparación
remota autorizada por intervención separada. La aprobación del candidato sigue
bloqueada por SQL-R01 (conversión decimal antes del CHECK), SQL-R02 (trim/longitud),
SQL-R03 (propietario/ACL/esquema remoto) y SQL-R04 (estado/configuración del destino).
Consultar [T004](002-revision-sql.md) para evidencia y alcance exactos; no se
resuelve ninguno de esos hallazgos en T044 ni se emite comando de aplicación.

T007–T043 no se adelantan por depender de esas puertas, directa o indirectamente.
T044 no tiene dependencias y solo registra alcance/estado; puede completarse sin
resolverlas. La instrucción actual autoriza continuar con esta tarea independiente.
T045 quedará habilitada por T003+T044, pero **no se ejecuta en esta intervención**.
T062 permanece sin marcar y no se reintenta Workers.

## Evidencia obtenida en T044 y límites

Se ejecutaron prerrequisitos Spec Kit (feature activo 002), conteo de checklist
(16/16 PASS), lectura de fuentes, inspección estática de package.json/workflow,
inventario de código por nombres, `git status --short`, `git rev-parse --git-dir`,
revisión de ignores y comprobaciones PowerShell de tablas/IDs/mapeos/fases.
Los conteos observados están arriba. No son pruebas unitarias, de integración,
E2E ni mediciones de cobertura/rendimiento.

El workflow existente instala con npm ci y ejecuta verify, sube artefactos de
scaffold; no contiene un job de Pages ni evidencia de run/SHA aprobado. El
manifiesto al corte T044 no configuraba Jest/cobertura. Estos son resultados de inspección
de archivos, no de CI ejecutada. Preparación Playwright y SDK exactos se respaldan
en T002/T003; el lenguaje futuro del plan refleja su fecha de elaboración.

Revisión final: enlaces locales válidos; únicos cambios de esta intervención,
esta matriz y registro/estado T044 en tasks.md. Se conservan por hash spec,
plan, backlog, modelo, contratos, investigación, quickstart, constitución,
trazabilidad original, SQL, package.json, lockfile y workflow. No se modifican
checklists. `.specify/extensions.yml` ausente antes/después, sin hooks.

No se leen archivos privados `.env` ni literal protegido; no se conectan
servicios, instalan paquetes, ejecutan SQL/preview, tests comerciales ni navegador.
No se ejecuta verify porque incluye SQL efímero. No se escribe código ni se
autoriza despliegue. **Solo T044 se marca completada por su entregable documental;
ningún C1–C8, ACC/CA, tarea remota ni T062 cambia a completado. Parada aquí.**

## Actualización acotada posterior — T045 (2026-11-25)

T045 completa preparación Jest 30.5.2 sobre JS ESM emitido por TypeScript:
bootstrap 3/3, descubrimiento separado y tipos correctos. Regresión técnica
6/6 y arquitectura 3/3; Playwright conserva un caso offline descubierto.
Evidencia: [sprint2-jest.md](sprint2-jest.md). Se actualiza C7 sin aprobarlo:
cobertura T046, CI real, Pages/CDN y Workers siguen pendientes; T005/T006/T034
y observaciones SQL conservan sus bloqueos. T062 no se completa. El resto
del corte inicial T044 se mantiene como antecedente, sin nuevas pruebas
comerciales, servicios o SQL. Única tarea implementada en esta actualización: T045.

## Actualización exclusiva T062 — 2026-11-26

Pages/CDN, API Express en Workers y CI/CD GitHub Actions son destinos aprobados
por el solicitante. T062 permanece parcial: workerd real y negativos locales
pasan, pero composición comercial de bindings y bypass/coherencia de caché
entre instancias siguen sin validar. Ya no faltan runtime ni decisión de destino.
No se despliega ni cambia el estado de otras tareas. Véase [T062](sprint2-workers-viabilidad.md).
