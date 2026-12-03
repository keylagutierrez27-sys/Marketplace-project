# UniMarket — informe final del Sprint 2 (borrador)

**Corte documental: 2026-12-03. No aprobado como cierre integral.** Preparado
únicamente a partir de evidencias registradas, sin ejecutar nuevas pruebas,
comandos del proyecto, SQL o servicios. **52/69 tareas completas; 17 pendientes.**
No se modifican estados, dependencias, requisitos ni archivos de la corrida T034.

Autores, curso, docente, fecha de entrega y formato académico: **por completar
con información del equipo**. Este borrador no acredita revisión o aprobación
humana. El [guion de presentación](sprint2-guion-presentacion-borrador.md) es una
propuesta no ensayada.

## 1. Problema, objetivo y alcance

UniMarket propone un espacio de intercambio para una comunidad universitaria,
con publicaciones y procesos trazables según la
[visión y propuesta conservadas en SDD](../sdd/00-trazabilidad.md). La primera
entrega implementada localmente se concentra en sesión de prueba, crear/consultar
productos, enviar solicitudes y aceptar o rechazar por parte del propietario.
El catálogo es público; las operaciones privadas requieren identidad y membresía
habilitada según los contratos. Aceptar una solicitud permite continuar la
operación: **no confirma pago ni venta**.

La línea base conserva **54 RF, 29 HU, 54 CA, 21 ACC originales y 47 RF en fases
posteriores**, sin cancelar el alcance completo ni declarar completos CA de mayor
amplitud por demostrar una parte. Fuentes: [spec](../../specs/002-first-delivery/spec.md),
[backlog](../../specs/002-first-delivery/backlog.md),
[tareas](../../specs/002-first-delivery/tasks.md) y
[alcance MVP](../sdd/01-alcance-mvp.md).

Esta fase no incorpora chat ni pasarela de pago. Tutorías, pagos P2P y comprobantes,
reputación, notificaciones y administración mantienen su trazabilidad para fases
posteriores; no se presentan como funciones realizadas. Storage permanece como
componente arquitectónico, sin acreditar funciones reales de archivos.

## 2. Arquitectura y decisiones conservadas

React/TypeScript/Vite; una API Node.js/Express/TypeScript como **monolito modular
con arquitectura limpia**; Supabase Auth, PostgreSQL/RLS y Storage. Sin D1 ni
microservicios. El dominio no depende de Express, SDK Supabase o Cloudflare.

| Capa | Responsabilidad |
| --- | --- |
| Presentación | HTTP, controladores, validación de transporte y DTO |
| Aplicación | Casos de uso, autorización y puertos |
| Dominio | Entidades, invariantes y reglas |
| Infraestructura | Adaptadores de identidad, persistencia y servicios |

Los ocho módulos son usuarios/acceso, publicaciones/catálogo, servicios/tutorías,
acuerdos/operaciones, pagos P2P, reputación/incidencias, notificaciones y
administración. El recorrido de esta fase trabaja usuarios, catálogo y acuerdos;
los otros cinco conservan estructura sin funciones comerciales inventadas.
Referencias: [arquitectura](../architecture/00-arquitectura.md),
[diseño técnico](../architecture/01-diseno-tecnico.md) y
[revisión local de límites/SOLID](../testing/evidencias/sprint2-arquitectura-solid.md).

Pages es el destino del frontend y Workers el de la API mediante el adaptador
existente. El Worker sigue siendo la misma API modular. Su integración real con
Supabase permanece condicionada; **no se afirma despliegue**. Publicación, dominio,
tokens y GitHub Secrets corresponden a Sprint 3. Marketplace-project conserva la
documentación del Sprint 1; no se trasladó allí el código del Sprint 2.

## 3. Separación de evidencias: local, simulada y remota

Estas categorías describen distintos componentes de cada prueba; una ejecución
real del navegador o Worker puede usar un proveedor simulado.

| Evidencia | Qué se ejecutó realmente | Qué se sustituyó o permanece pendiente |
| --- | --- | --- |
| Verificación general | Tipos, límites, pruebas, cobertura, OpenAPI y builds locales | Datos/configuración sintéticos; sin aceptación remota |
| 12 E2E de Edge | Interfaz React y acciones reales de navegador | Auth/API interceptados; no UI→API→PostgreSQL real |
| Worker local | Adaptador Express/Workers y composición real en workerd | Proveedor Supabase en memoria; no valida JWT/RLS del servicio |
| Smoke de Pages | Artefacto Vite compilado servido en loopback y examinado en Edge | Destinos públicos fabricados y respuestas de catálogo interceptadas |
| k6 | Peticiones HTTP reales al Worker local | Un producto sintético y Supabase simulado; sin carga remota |
| T034 | Aplicación/metadatos y pruebas parciales reportados previamente por la operadora | F03 falló; validación funcional completa y limpieza pendientes |

No existe evidencia registrada de una demo integral pública ni de la arquitectura
desplegada. El proyecto Pages vacío fue reportado por la usuaria, no se confunde
con publicación. Ninguna de las pruebas locales demuestra seguridad del proveedor.

## 4. Resultados locales registrados

### 4.1 Verificación completa

[npm run verify del 2026-12-03](../testing/evidencias/sprint2-verify-2026-12-03.md):
**salida 0**, marcador VERIFY_PASS offline-no-sql, 12 etapas y 96,633 s observados.
Incluye arquitectura, configuración Supabase solo local, tipos, pruebas técnicas,
clientes web, cobertura/gates, OpenAPI, E2E y builds.

- Jest: **676 pruebas, 14 suites aprobadas**.
- E2E: **12 aprobadas en Edge**, con servicios sustituidos.
- Cobertura configurada: líneas/sentencias **97,68 %**, funciones **97,46 %**,
  ramas **88,29 %**. No es cobertura de los 54 RF ni aprobación académica global.
- Gates existentes aprobados sin relajar umbrales.

El lanzador auxiliar falló después al imprimir un símbolo por codificación
cp1252; salida auxiliar 1. El reporte ya estaba guardado y verify había terminado
con salida 0. [JSON con ambos resultados separados](../testing/evidencias/sprint2-verify-2026-12-03.json).
No se oculta esa incidencia ni se transforma en fallo de las pruebas.

### 4.2 Interfaz y material visual

El smoke del build Vite verificó catálogo/detalle públicos, acciones privadas
ausentes para visitante y tamaños **1280×800 y 390×844**. Se ejecutó con Edge,
contexto vacío y API sintética interceptada, con cero peticiones inesperadas.
El avance inicial tuvo 7 pruebas correctas; la exportación opcional posterior
tuvo **9 correctas** y generó cuatro capturas con SHA-256. Son verificaciones
distintas, no se suman como pruebas únicas del sistema.

[Capturas y guion breve](../testing/evidencias/063-capturas-presentacion/README.md),
[índice de hashes](../testing/evidencias/063-capturas-presentacion/index.json),
[evidencia de exportación](../testing/evidencias/063-capturas-presentacion.md).
Los formularios están vacíos; títulos/precios son ilustrativos, no requisitos.
T063 sigue parcial porque faltan sus criterios reales de configuración y cloud.

### 4.3 Medición k6 local acotada

[Intento integrado 12](../testing/evidencias/sprint2-k6-validacion-12-integrada.json):
salida del comando y k6 **0**, arranque directo de generación 0, ACK 204 vigente,
runtime vivo y ausencia de callbacks post-ACK durante esa ejecución. La salida
precompilada se mantuvo estable; un cambio real habría detenido el supervisor.

| Métrica | Resultado registrado |
| --- | --- |
| VUs / ventana configurada | 1 / 10 s |
| Duración reportada | 10140,8154 ms |
| GET medidos / totales | 18 / 19, incluido marcador; máximo permitido 20 |
| Checks / errores HTTP medidos | 100 % / 0 % |
| Mediana / p95 / p99 | 23,57665 / 236,50434 / 259,118148 ms |
| RPS medidos / totales | 1,775005 / 1,873617 |

Destino exclusivo **127.0.0.1**, un producto sintético y Supabase simulado en
memoria. CPU/RAM no medidas. No se demuestra capacidad de Supabase, rendimiento
productivo, 500/2000 VU o 10000 cuentas. No se cierran T058/T059 por esta medición.
Los abortos anteriores se conservan en sus evidencias, no se borran con el éxito
posterior. [Diagnóstico, corrección y límites](../testing/evidencias/sprint2-worker-estable-edge.md).

## 5. Antecedentes remotos y bloqueo T034

El [expediente T034](../testing/evidencias/002-entorno-remoto.md) registra resultados
aportados previamente por la operadora: aplicación de la migración base con salida
0 y verificación de metadatos —tres tablas, RLS habilitado, políticas, restricciones,
triggers, funciones y vista pública—. El historial registra versión, **no el hash**.
Son antecedentes comunicados, no una nueva inspección realizada para este informe.

La corrida conservada permanece **blocked**: F01/F02 observed, F03 failed y
F04–F11 not_run. F03 recibió HTTP 500 en un POST anónimo a la vista; un inventario
posterior reportado no encontró recursos adicionales en el alcance de la corrida.
Eso no convierte la denegación en correcta ni acredita todos los casos de RLS.

La candidata de hook acotado conserva SHA-256
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.
La reconciliación posterior reportó objects_absent y hook sin configurar en
catálogo. No se afirma que ese siga siendo el estado remoto actual ni que el hook
esté instalado/activo. La inspección que está realizando la operadora no tiene
todavía un resultado nuevo registrado que este borrador pueda incorporar.

El [procedimiento manual](../testing/t034-hook-sql-editor-manual.md) exige revisar
destino, colisiones, ACL, scopes e inventario antes de cualquier cambio. Activar
el hook y superar F03 aisladamente no completa T034: faltan F01–F11 y limpieza
final verificados. Continue rechaza blocked; la sesión previa de D requiere
revisión específica. No modificar el checkpoint para simular reanudación.

## 6. Seguridad, caché y CI/CD

El diseño mantiene clave publicable/JWT para negocio, sin clave privilegiada para
omitir RLS. Privilegios administrativos se limitan a procedimientos autorizados
de preparación/reconciliación, separados de las comprobaciones de actores.
Las pruebas locales no sustituyen los permisos efectivos del proyecto remoto.

La CDN de estáticos versionados es distinta de la caché de aplicación. La API,
sesiones, solicitudes, pagos, comprobantes y enlaces privados no deben cachearse.
Workers conserva bypass seguro; no se presenta memoria de isolate como caché
distribuida. [Evidencia local de caché](../testing/evidencias/sprint2-cache.md).
T054 integrado continúa pendiente de T036.

El workflow está preparado y verify local pasó. **No consta un run real de
GitHub Actions** que cierre T055. Tampoco hay despliegue Pages/Workers verificado,
configuración real de DNS/CDN o publicación aprobada del código del Sprint 2.
No se publican secretos, datos de Auth ni fixtures reales en entregables.

## 7. Estado de evaluación y tareas

**52/69 completas, 17 pendientes**, según tasks.md. El número es seguimiento
de tareas, no porcentaje de RF aprobados ni calificación académica.

| Actividad histórica | Síntesis del estado |
| --- | --- |
| C1. Estilo arquitectónico | Verificado localmente; operación real pendiente |
| C2. Enfoque arquitectónico | Capas/adaptadores locales probados con dobles |
| C3. SDD | Trazado; aceptación integral pendiente |
| C4. REST + OpenAPI/Swagger | Verificado localmente |
| C5. Base de datos y caché | Parcial; T034/RLS y cierre integrado pendientes |
| C6. SOLID y patrones | Revisión local registrada |
| C7. Jest, cobertura y CI/CD | Verify local aprobado; CI/CD real pendiente |
| C8. Calidad, E2E y k6 | Evidencia local acotada; aceptación/calidad integral pendientes |

[Matriz C1–C8](../testing/evidencias/sprint2-matriz.md).
Los [16 puntos numerados originales](../sdd/05-arquitectura-evaluacion.md) proceden
de la **lista proporcionada por la usuaria en el chat**, no de una rúbrica oficial
del repositorio. Se mantienen separados, sin equivalencia automática con C1–C8.
Las evidencias apoyan su revisión, no los aprueban por estar documentados.

## 8. Información y verificaciones faltantes para cerrar

| Pendiente | Evidencia requerida, todavía no disponible |
| --- | --- |
| Datos académicos/editoriales | Autores/equipo, curso/docente, fecha/formato y rúbrica oficial si existe |
| T034 | Resultado actual de la inspección de la operadora; revisión/validación del hook si procede; F01–F11 y limpieza final verificadas |
| Integración/RLS/E2E reales | T035–T039: actores/JWT reales, persistencia, denegaciones, concurrencia e idempotencia |
| Consultas y caché integrada | T051 y T054 con sus dependencias y entorno autorizado |
| Carga/capacidad real | T058/T059: entorno, datos, permisos, recursos y perfiles aprobados; no extrapolar 1 VU |
| GitHub/CI | Repositorio Sprint 2 autorizado y URL/SHA/jobs/artefactos de run real de T055 |
| Aceptación/presentación | Revisión del equipo, ensayo y decisiones por ACC/SC; T042/T043/T061. El expediente previsto 002-aceptacion.md no está disponible entre los archivos revisados; este borrador no lo sustituye |
| Despliegue futuro | Publicación, dominio, tokens/Secrets y validación cloud en Sprint 3 |

No se promete fecha, calificación o cierre a partir de estas evidencias. El
borrador puede usarse para explicar el alcance local demostrado y los bloqueos;
**no es una aprobación de T034 ni del Sprint 2 integral**.

## 9. Ficha de revisión para la entrega

La [ficha de revisión de entrega](sprint2-ficha-revision-entrega.md) clasifica las
17 tareas pendientes por dependencia, relaciona los 16 criterios con evidencias
existentes y reúne el orden de revisión del informe, diapositivas, notas y
resultados locales. Es preparación documental parcial de T061: no cambia
dependencias ni aceptación. **Se conserva 52/69; T034 pendiente.** No se
ejecutaron nuevas pruebas u operaciones para esta consolidación.
