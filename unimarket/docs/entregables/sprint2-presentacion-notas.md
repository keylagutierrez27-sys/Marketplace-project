**Nota del corte c3ab483:** la regresión actual tiene 23 E2E y verify salida 0;
[revisión actual](../testing/evidencias/sprint2-cierre-c3ab483.md). Los 12 casos
y métricas de la presentación anterior son antecedentes. No se regeneró el
PPTX/PDF ni se ensayó la exposición. Mostrar UI sintética y mantener T034/RLS,
CI real y despliegue pendientes.

# UniMarket — notas de exposición de las diapositivas

Borrador del 2026-12-03. Duración propuesta: 9 min 15 s, aún no ensayada.
PPTX: sprint2-presentacion-borrador.pptx. PDF: diapositivas sin notas.
T034/RLS y CI real pendientes. 52/69 sin cambios.

## 1. UniMarket
Tiempo propuesto: 0:00–0:20 (20 s).

Presentamos el avance de la primera entrega de UniMarket con evidencias registradas al 3 de diciembre de 2026. El objetivo es mostrar qué funciona localmente y qué validaciones siguen abiertas. La exposición propuesta dura unos nueve minutos. Este archivo es un borrador para revisión, todavía sin ensayo con el equipo.

Fuentes:
- `docs/entregables/sprint2-informe-final-borrador.md, estado y alcance`
- `docs/entregables/sprint2-guion-presentacion-borrador.md, secuencia propuesta`

## 2. 52 de 69 tareas completas
Tiempo propuesto: 0:20–1:05 (45 s).

UniMarket conserva el alcance de la propuesta. La primera fase concentra sesión de prueba, publicaciones y solicitudes de compra. El catálogo permite consulta pública, mientras las operaciones privadas requieren identidad y membresía habilitada según los contratos. El número 52 de 69 expresa seguimiento de tareas y no una calificación, porcentaje de requisitos aprobados o aceptación del proveedor.
La base conserva 54 requisitos funcionales, 29 historias, 54 criterios de aceptación y 21 ACC originales. Los 47 requisitos posteriores continúan en el backlog. En esta fase no implementamos chat ni pasarela de pago. Aceptar una solicitud permite continuar el acuerdo, sin confirmar pago o venta.

Fuentes:
- `specs/002-first-delivery/tasks.md, estado vigente 2026-12-03`
- `docs/entregables/sprint2-informe-final-borrador.md, secciones 1 y 7`

## 3. Una API modular con cuatro capas
Tiempo propuesto: 1:05–2:00 (55 s).

El backend es una sola aplicación Express y TypeScript con ocho módulos funcionales. El recorrido de esta fase utiliza usuarios, catálogo y acuerdos. Los otros cinco módulos conservan estructura sin atribuirles funciones comerciales realizadas. Separamos presentación, aplicación, dominio e infraestructura. El dominio no importa Express, Supabase o Cloudflare.
React y Vite serán el frontend de Pages. Workers reutiliza el adaptador de la misma API y Supabase mantiene Auth, PostgreSQL con RLS y Storage. No usamos D1 ni microservicios. La compatibilidad del Worker tiene pruebas locales, pero esa evidencia no acredita integración real ni despliegue. Storage como componente tampoco demuestra funcionalidades de comprobantes o archivos.

Fuentes:
- `docs/architecture/00-arquitectura.md, módulos y dependencias`
- `docs/testing/evidencias/sprint2-workers-viabilidad.md, alcance local`

## 4. Publicaciones y solicitudes en la interfaz
Tiempo propuesto: 2:00–2:55 (55 s).

Estas imágenes proceden del frontend Vite compilado, ejecutado en Edge. El catálogo y el detalle muestran un producto sintético. La prueba verificó escritorio y móvil, ausencia de desbordamiento y acciones privadas no disponibles para visitante. Los campos de acceso están vacíos. Los títulos y precios son ilustrativos y no añaden requisitos.
La interfaz y sus casos de prueba incluyen sesión, crear y consultar productos, enviar una solicitud y decidir aceptación o rechazo. Las doce E2E de Edge usan respuestas de Auth y API interceptadas. Por eso podemos explicar la interacción implementada, pero no atribuirle persistencia PostgreSQL ni RLS comprobado. La demo visible es automatizada y aún no consta un ensayo humano.

Fuentes:
- `docs/testing/evidencias/063-capturas-presentacion.md, exportación de cuatro imágenes`
- `docs/testing/evidencias/sprint2-verify-2026-12-03.md, E2E offline`

## 5. Cada evidencia tiene un alcance distinto
Tiempo propuesto: 2:55–3:35 (40 s).

Conviene separar el componente ejecutado de su proveedor. En Edge se ejecuta React, pero Auth y API son dobles. En la prueba del Worker se ejecutan Express y la composición real, mientras el SDK habla con un servicio en memoria. En k6 las peticiones HTTP al Worker local son reales y Supabase continúa simulado.
Los antecedentes remotos son resultados reportados previamente por la operadora: aplicación y metadatos de la base, además de pruebas parciales. No hemos demostrado el recorrido completo de interfaz, Worker y PostgreSQL. Esta distinción evita presentar un check local como validación del servicio remoto.

Fuentes:
- `docs/entregables/sprint2-informe-final-borrador.md, sección 3`

## 6. Verify completo terminó con salida 0
Tiempo propuesto: 3:35–4:30 (55 s).

La verificación registrada completó doce etapas: arquitectura, configuración local, tipos, pruebas técnicas y clientes web, cobertura, OpenAPI, E2E y builds. Jest reportó 676 pruebas en 14 suites. Las doce E2E de Edge aprobaron con proveedores sustituidos. No sumamos ejecuciones de suites repetidas como si fueran pruebas diferentes.
La cobertura corresponde al alcance configurado de Jest. Líneas y sentencias alcanzan 97,68 por ciento, funciones 97,46 y ramas 88,29. No es cobertura del total de requisitos originales. El lanzador auxiliar tuvo un error de codificación al imprimir después de guardar el reporte. Su salida fue 1, separada de verify, que terminó con 0. GitHub Actions real sigue pendiente.

Fuentes:
- `docs/testing/evidencias/sprint2-verify-2026-12-03.json, resultado y etapas`
- `docs/testing/evidencias/sprint2-verify-2026-12-03.md, cobertura y error de presentación`

## 7. k6 completó una medición local acotada
Tiempo propuesto: 4:30–5:25 (55 s).

El intento integrado doce terminó con salida cero. Configuramos un VU y una ventana de diez segundos, con máximo veinte GET. k6 registró dieciocho lecturas medidas y diecinueve peticiones totales contando el marcador. Los checks alcanzaron cien por ciento y los errores HTTP medidos fueron cero. El arnés confirmó el ACK vigente y bloquea actualizaciones posteriores.
La mediana fue 23,58 milisegundos, p95 236,50 y p99 259,12. El RPS medido fue 1,775 y la duración reportada 10,14 segundos. Esta laptop, el arranque y un solo producto sintético delimitan la observación. No medimos CPU o RAM ni capacidad real de Supabase. Los abortos previos se conservan; esta ejecución no cierra T058 o T059 ni demuestra diez mil usuarios.

Fuentes:
- `docs/testing/evidencias/sprint2-k6-validacion-12-integrada.json, métricas originales`
- `docs/testing/evidencias/sprint2-worker-estable-edge.md, límites del laboratorio`

## 8. T034 y RLS siguen pendientes
Tiempo propuesto: 5:25–6:15 (50 s).

La operadora reportó la aplicación de la base y sus metadatos. Eso acredita un antecedente de instalación, no el comportamiento completo de permisos. La corrida conserva F01 y F02 observados, F03 fallido y F04 a F11 sin ejecutar. F03 recibió HTTP 500 al intentar una escritura anónima en la vista.
Existe una candidata de hook acotado en revisión. La inspección antigua de unimarket_private y reject_public_product_write no valida los objetos del hook vigente unimarket_http_guard.require_anonymous_read_only. Por eso siguen pendientes las colisiones, defaults, permisos y exposición correctos. No afirmamos que el hook esté activo. F03 aislado correcto tampoco cerraría T034: hacen falta los once casos y limpieza final verificada, sin forzar el checkpoint.

Fuentes:
- `docs/testing/evidencias/002-entorno-remoto.md, estado reportado`
- `docs/testing/t034-inspeccion-hook-acotado.md, distinción entre candidatas`
- `docs/testing/t034-hook-sql-editor-manual.md, puertas de ejecución`

## 9. Matriz de evaluación: criterios 1–6
Tiempo propuesto: 6:15–7:10 (55 s).

Estos puntos conservan los números y nombres originales de la lista del chat. No son una rúbrica oficial ni equivalen automáticamente a las ocho actividades históricas C1 a C8. En esta parte mostramos qué evidencia existe y qué impide dar una aceptación integral. La arquitectura y el desarrollo tienen trazabilidad y pruebas locales, mientras la integración real depende de T034.
Señalar el estado de cada fila sin leerla como aprobado o desaprobado académico. Las evidencias y tareas pendientes continúan en el repositorio. No cambiamos estados por documentarlos.

Fuentes:
- `docs/sdd/05-arquitectura-evaluacion.md, puntos originales 1–6`
- `docs/testing/evidencias/sprint2-matriz.md, C1–C8 separados`

## 10. Matriz de evaluación: criterios 7–11
Tiempo propuesto: 7:10–7:55 (45 s).

En interfaz existen pruebas locales adaptables. La escalabilidad del frontend, backend y base de datos sigue sin demostración de capacidad real. DNS y CDN tienen preparación documental y técnica, con publicación prevista para Sprint 3. La caché tiene pruebas locales y Worker mantiene bypass seguro, sin presentar memoria de un isolate como caché compartida.
Señalar el estado de cada fila sin leerla como aprobado o desaprobado académico. Las evidencias y tareas pendientes continúan en el repositorio. No cambiamos estados por documentarlos.

Fuentes:
- `docs/sdd/05-arquitectura-evaluacion.md, puntos originales 7–11`
- `docs/testing/evidencias/sprint2-matriz.md, C1–C8 separados`

## 11. Matriz de evaluación: criterios 12–16
Tiempo propuesto: 7:55–8:40 (45 s).

Verify local aprobado no equivale a CI o CD ejecutados en GitHub. La medición k6 existe con su alcance pequeño y simulado. Falta la entrega verificable en el repositorio autorizado del Sprint 2, el cierre del informe y la aceptación o ensayo humanos. La preparación de estas diapositivas tampoco completa los criterios quince y dieciséis.
Señalar el estado de cada fila sin leerla como aprobado o desaprobado académico. Las evidencias y tareas pendientes continúan en el repositorio. No cambiamos estados por documentarlos.

Fuentes:
- `docs/sdd/05-arquitectura-evaluacion.md, puntos originales 12–16`
- `docs/testing/evidencias/sprint2-matriz.md, C1–C8 separados`

## 12. El cierre integral depende de validaciones reales
Tiempo propuesto: 8:40–9:15 (35 s).

El entregable actual reúne una interfaz local, arquitectura modular y pruebas registradas, incluidas la verificación completa y la medición limitada del Worker. El siguiente paso es incorporar la inspección de la operadora y resolver las puertas de T034 sin ampliar su alcance ni borrar los fallos históricos.
Después siguen integración, RLS, concurrencia y E2E reales, aceptación del equipo y evidencia de CI. Publicación, dominio, tokens y Secrets pertenecen a Sprint 3. Faltan nombres del equipo, datos académicos y ensayo. No ejecutamos aquí consultas, nuevas pruebas o despliegues. Podemos explicar qué está probado y qué falta sin presentar el Sprint integral como aprobado.

Fuentes:
- `docs/entregables/sprint2-informe-final-borrador.md, pendientes para cierre`
- `specs/002-first-delivery/tasks.md, 52/69`

## Uso y límites

Abrir el PPTX en PowerPoint y usar Vista del moderador para las notas nativas. El PDF muestra solo las diapositivas. No se necesita ejecutar k6, SQL o acceder a Supabase para exponer estos resultados.
Los datos académicos y los presentadores siguen por completar. No atribuir el estado de la candidata antigua al hook vigente. Las fuentes permanecen locales en el repositorio.
