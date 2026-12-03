# Sprint 2 — ficha de revisión de entrega

Fecha: 2026-12-03. Consolidación documental basada exclusivamente en evidencias
existentes. **52/69 tareas completas; 17 pendientes. T034 pendiente.**
No se ejecutaron nuevas pruebas ni operaciones remotas al preparar esta ficha.
No constituye aceptación del equipo, cumplimiento integral de un criterio ni
una nueva tarea completada. Sirve como preparación documental parcial del cierre
T061; no satisface sus dependencias T043/T044/T060/T069 por sí sola.

## 1. Clasificación de las 17 tareas pendientes

La categoría principal indica qué impide cerrar cada tarea, no cambia sus
dependencias. Las tareas mixtas conservan todos sus criterios originales.

| Bloqueo principal | Tareas | Cadena o condición exacta | Parte local disponible y límite |
| --- | --- | --- | --- |
| T034: validación funcional externa | T034 | T006/T041/T069 y preparación externa autorizada; falta completar y verificar F01–F11 y limpieza | Procedimientos y ejecutor preparados. F03 sigue failed y corrida blocked en la evidencia registrada; esta ficha no confirma el estado remoto actual ni reanuda la corrida. |
| Integración, RLS y concurrencia tras T034 | T035, T036, T037 | T035 ← T034/T027; T036 ← T034/T035/T069; T037 ← T036 | Dobles y pruebas locales ya registrados no acreditan JWT/RLS/persistencia ni concurrencia remota. |
| Interfaz con proveedor real tras T034 | T038, T039 | T038 ← T033/T037/T069; T039 ← T038 | Las 12 E2E locales con Auth/API interceptados no sustituyen los recorridos reales ni la prueba de cero persistencia. No hay otra pantalla habilitada que deba inventarse. |
| Consultas y caché integrada tras T034 | T051, T054 | T051 ← T034/T035/T036; T054 ← T053/T036/T069 para cierre integrado | Caché pura y bypass Workers ya probados localmente; faltan planes con actor/RLS e integración. No repetir suites por consolidar documentación. |
| Carga con proveedor real y autorización específica | T058, T059 | T058 ← T057/T051/T038 y autorización de carga; T059 ← T058 y aprobación por escalón | La medición loopback de 1 VU/10 s no cumple los perfiles 1 VU/30 s y 5 VU/60 s ni la progresión posterior. La autorización de F01–F11 no autoriza estas cargas. |
| CI/repositorio Sprint 2 | T055 | T041/T046/T050 y repositorio/permisos externos | Workflow y verify local existentes; falta URL/SHA/jobs/artefactos de un run real. Marketplace-project es Sprint 1 y no es destino para el código Sprint 2. |
| Pipeline mixto: preparación local + prueba cloud | T063 | T040/T052; aceptación cloud requiere contexto autorizado | Jobs/gates, build y capturas preparados. Configuración HTTPS/orígenes, controles GitHub y prueba cloud faltan; no cerrar solo por documentación. Su parte remota se reserva para Sprint 3. |
| Despliegue Sprint 3 | T064, T065 | T064 ← T063/T055 y permisos externos; T065 ← T064/T054 | T064 requiere publicación real. T065 tiene cabeceras locales preparadas, pero exige reglas/HIT/bypass observados tras publicar; también depende del cierre integrado T054. Proyecto Pages vacío no equivale a publicación. |
| Aceptación integral y humana | T042, T043, T061 | T042 ← T039/T041; T043 ← T042; T061 ← T043/T044/T060/T069 | Se puede ordenar evidencia e informe localmente. Faltan cierre por ACC/SC, control final posterior al E2E real y revisión/ensayo del equipo. No cerrar con una lista de enlaces. |

Recuento sin duplicados: **10** tareas de la cadena T034/proveedor real
(T034–T039, T051, T054, T058, T059), **1** de CI/repositorio (T055),
**1** mixta de pipeline (T063), **2** de despliegue mixto/Sprint 3 (T064/T065)
y **3** de aceptación integral (T042/T043/T061): **17**.

**Pendientes íntegramente cerrables hoy solo con evidencia existente: ninguno.**
Trabajo local útil: preparar el expediente de revisión y el material de exposición;
la revisión humana puede hacerse localmente, pero no se inventa ni elimina las
dependencias de aceptación. Esta ficha completa esa consolidación documental,
no el cierre de T042, T043 o T061.

## 2. Los 16 criterios y su evidencia de entrega

Procedencia: **lista proporcionada por la usuaria en el chat**. Se conservan los
números y títulos originales. No es una rúbrica oficial ni se equipara a C1–C8.
La [matriz SDD](../sdd/05-arquitectura-evaluacion.md) conserva el detalle técnico;
esta tabla identifica la evidencia utilizable y la revisión que falta.

| Nº | Criterio | Evidencia existente que puede presentarse | Bloqueo o revisión restante |
| --- | --- | --- | --- |
| 1 | Identificación del problema y requerimientos | [Trazabilidad](../sdd/00-trazabilidad.md): 54 RF, 29 HU, 54 CA; backlog de 47 RF conservado | Aceptación humana de alcance y cierre por RF/HU/CA; no certificar los requisitos por contarlos. |
| 2 | Análisis y diseño del sistema | [Diseño técnico](../architecture/01-diseno-tecnico.md) y fuentes de la fase activa | Concordancia final con proveedor real y resolución documentada de pendientes T034. |
| 3 | Arquitectura de bajo y alto nivel | [Worker y arquitectura local](../testing/evidencias/sprint2-workers-viabilidad.md); diagrama editable en presentación | Integración real con Supabase pendiente. Pages/Workers son destinos previstos, sin despliegue acreditado. |
| 4 | Desarrollo basado en SDD | [Tareas](../../specs/002-first-delivery/tasks.md), spec/plan/backlog y evidencias | T042/T043/T061; aceptación integral y decisiones humanas. |
| 5 | Pruebas unitarias e integración | [Verify registrado](../testing/evidencias/sprint2-verify-2026-12-03.md): 676 Jest/14 suites y cobertura | Integración real T035/T036; las pruebas con dobles no prueban Supabase. |
| 6 | Pruebas End to End | Mismo verify: 12 E2E con Edge y Auth/API interceptados | T038/T039 tras T034–T037; persistencia y permisos reales pendientes. |
| 7 | Interfaz y experiencia de usuario | [Capturas de escritorio/móvil](../testing/evidencias/063-capturas-presentacion/README.md), pruebas de UI existentes | Ensayo humano y validación integral con backend real; no añadir pantallas. |
| 8 | Escalabilidad del frontend y backend | [Medición local acotada](../testing/evidencias/sprint2-worker-estable-edge.md) y diseño Pages/Workers | Capacidad multiinstancia, recursos y transporte reales no medidos; T058/T059 no cerradas. |
| 9 | Escalabilidad de base de datos | Modelo e índices documentados; [matriz de calidad](../testing/evidencias/sprint2-calidad.md) | T051 y medición autorizada; no se demuestran 10 000 cuentas/usuarios por existir una migración. |
| 10 | Configuración de dominio y/o subdominio, DNS y CDN | [Preparación Cloudflare](../testing/evidencias/sprint2-cloudflare-preparacion-local.md) | Publicación y verificación cloud Sprint 3; DNS personalizado condicionado a dominio. |
| 11 | Implementación de caché | [Evidencia local](../testing/evidencias/sprint2-cache.md): autorización, TTL, invalidación y bypass seguro | T054/T036 integradas; T065 para CDN real. Memoria de isolate no acredita caché distribuida. |
| 12 | CI/CD | Verify local salida 0 y [pipeline preparado](../testing/evidencias/sprint2-pages-pipeline.md) | T055: run real en repositorio autorizado; T063/T064: publicación/gates cloud. |
| 13 | Pruebas de carga con k6 | [Intento 12 y límites](../testing/evidencias/sprint2-worker-estable-edge.md) | 1 VU y proveedor simulado no cierran carga/capacidad reales T058/T059. |
| 14 | Código fuente y base de datos en GitHub | Código/esquema versionados localmente; fuentes citadas en el informe | Repositorio Sprint 2 autorizado, entrega/commit revisados y exclusión de secretos. No publicar datos Auth/negocio ni usar Marketplace-project. |
| 15 | Informe final | [Informe borrador](sprint2-informe-final-borrador.md) y esta ficha de revisión | Autores/curso/docente/formato, revisión editorial y aceptación final; no declarar informe aprobado. |
| 16 | Presentación y dominio del tema | [12 diapositivas editables](sprint2-presentacion-borrador.pptx), [PDF](sprint2-presentacion-borrador.pdf) y [notas con tiempos](sprint2-presentacion-notas.md) | Ensayo y exposición humana pendientes; 9 min 15 s es duración propuesta, no medida. |

## 3. Paquete listo para revisión local, sin ejecutar demo o pruebas

1. Leer el informe y revisar sus referencias. Completar únicamente datos académicos
   confirmados por el equipo; no sustituir pendientes por afirmaciones de éxito.
2. Abrir el PPTX en vista de notas: 12 diapositivas, exposición propuesta de
   9 min 15 s. Usar el PDF si no se necesita editar; las notas están también en
   Markdown. No se ha registrado un ensayo humano por preparar estos archivos.
3. Mostrar las capturas ya exportadas: interfaz/build reales, producto sintético y
   API interceptada. La demo UI y el Worker con proveedor en memoria son evidencias
   separadas; no se ha demostrado UI → Worker → PostgreSQL de extremo a extremo.
4. Para pruebas, citar el verify registrado: salida 0, 12 etapas, 676 Jest,
   14 suites y 12 E2E Edge. Cobertura: líneas/sentencias 97,68 %, funciones
   97,46 %, ramas 88,29 %. El error auxiliar de impresión después del reporte se
   conserva separado y no se oculta. No volver a ejecutar verify para esta ficha.
5. Para k6, citar únicamente la ejecución válida existente: 1 VU, loopback,
   Supabase simulado, 10 s configurados/10,14 s reportados, 18 GET medidos/19
   totales, checks 100 %, errores HTTP 0 %, mediana 23,58 ms, p95 236,50 ms,
   p99 259,12 ms y 1,775 RPS medidos. No hay medición de CPU/RAM ni capacidad
   productiva; los intentos anteriores permanecen históricos.
6. Cerrar con los bloqueos de la sección 1. No anunciar T034, integración real,
   RLS, CI, publicación o criterios académicos como aprobados.

## 4. Próximas decisiones, sin ejecutarlas desde esta ficha

- Equipo: completar datos del informe, asignar exposición y registrar un ensayo
  real con observaciones; no satisface por sí solo T043 mientras T042 siga pendiente.
- Operadora T034: aportar resultados del procedimiento vigente para la candidata
  exacta. No inferir instalación/activación de que esté en curso; conservar F03
  failed y corrida blocked hasta registrar resultados válidos y las fases restantes.
- Repositorio/CI: confirmar destino autorizado de Sprint 2 antes de publicar y
  obtener evidencia de T055. El verify local no sustituye GitHub Actions.
- Sprint 3: publicación Pages/Worker, dominio, tokens/Secrets y verificaciones de
  CDN/CORS desplegados. La arquitectura Cloudflare y su validación local permanecen
  dentro de Sprint 2; no se reubican ni eliminan sus requisitos.

No se editaron tasks.md, candidatas, migración ni archivos de la corrida bloqueada.
Esta revisión solo ordena documentos/evidencias ya disponibles y no autoriza
SQL, conexiones, carga, escrituras, limpieza o despliegues.

## 5. Comprobación documental de esta revisión

Comprobación local mediante lectura de archivos, salida 0: 69 entradas de tarea,
52 marcadas y 17 pendientes; los 16 títulos coinciden con la matriz SDD y los
17 enlaces de esta ficha apuntan a archivos existentes. SHA-256 de tasks.md,
guion previo, candidata de hook y migración activa sin cambios frente al registro
local de preparación de la presentación. No se inspeccionaron ni alteraron
manifiesto, checkpoint, lock o datos de la corrida. No se ejecutaron suites del
proyecto ni cargas; esta comprobación solo verifica consistencia documental.
