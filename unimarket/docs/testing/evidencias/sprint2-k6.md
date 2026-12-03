# T060 — consolidación de resultados y bloqueos de carga

2026-12-02. **T060 completa como informe**, cuya aceptación admite resultado o
bloqueo registrado. No significa carga aprobada ni cierre T058/T059/CQ-04.
Depende de T057 (preparación cerrada) y bloqueo documentado de ejecución real.

Fuentes: [T057/perfil](sprint2-k6-perfil.md), [script y límites](../../../tests/load/README.md),
[intento local](sprint2-k6-local.md), [datos sanitizados](sprint2-k6-local.json).
Traza: C8; ACC-07/20; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06,
RF-32→HU-17→CA-32; ESC-04/CQ-04. Estos criterios siguen sin demostración de capacidad.

| Dimensión | Evidencia real / bloqueo |
|---|---|
| Script/revisión | k6 2.4.0 fijado con hashes oficiales; inspect offline de catalog.k6.js y worker-local.k6.js correcto; siete tests de guardas locales correctos. Nueve tests del perfil remoto ya aprobados anteriormente, sin repetirlos |
| Perfil real autorizado | Worker local, 1 VU/10 s configurados, máximo 20 GET total; un marcador + hasta 19 GET medidos, pacing 0,5 s, 4 listados/1 detalle por ciclo |
| Resultado | k6 108/setup abortado, un GET total y cero medidos; ventana cronometrada no iniciada. No hubo reintento |
| p50/p95/p99, RPS | **No medidos**: no hay muestras válidas del catálogo. No usar ceros técnicos del resumen como resultados |
| Errores/checks | Abortó el marcador antes de checks medidos; status/código HTTP no recuperables del resumen. Causa pendiente de diagnóstico local; sin porcentaje de éxito de catálogo |
| Recursos | Windows, k6 y Wrangler/workerd en el mismo equipo. CPU/RAM/costo/egress no medidos; no extrapolar |
| Identidades/VU | Cero identidades reales; un producto en proveedor en memoria. Un VU reservado; cero activos observados antes del aborto. Máximo sostenido no medido |
| T058 | **Bloqueada, no ejecutada**: T051 y T038 incompletas por cadena T034; sin pool, capacidad ni autorización de carga Supabase. Perfil 1/30 y 5/60 no se sustituye por este intento |
| T059 | **Bloqueada, no ejecutada**: T058 pendiente y sin aprobación por escalón. No hay resultados 50–2000 VU que adjuntar |
| Parada | Abortó setup; no aumentar presupuesto, desactivar guardas o cambiar destino. Temporales/procesos propios retirados |

Se distinguen **500 concurrentes originales** (CQ-04), **2000 VU como objetivo
de evaluación** y **10000 cuentas registradas como volumen de base**. Ninguno
está medido; no hay dataset/pool creado ni estimación productiva desde dobles.
La propuesta de escalado conserva monolito modular y PostgreSQL: revisar planes
T051, límites del proveedor, recursos del generador/API y costo antes de aprobar
cada nivel. No cambiar arquitectura para resolver un bloqueo de evidencia.

T034 sigue pendiente, F03 failed y corrida blocked. No se ejecutaron SQL,
migraciones, conexiones Supabase, HTTP remoto, push ni despliegues. Publicación,
dominio, tokens y GitHub Secrets permanecen en Sprint 3; CI real sin run acreditado.


## Actualización 2026-12-03 — medición loopback válida, sin cierre de carga real

El [intento integrado 12](sprint2-k6-validacion-12-integrada.json) terminó con salida 0; [análisis y límites](sprint2-worker-estable-edge.md). 1 VU, ventana 10 s, duración k6 10140,8154 ms; 18 GET medidos y 19 totales incluyendo marcador (máximo 20). Checks 100 %, errores 0 %, mediana 23,57665 ms, p95 236,50434 ms, p99 259,118148 ms y RPS medidos 1,775005. Loopback exclusivo con Supabase simulado y un producto sintético; CPU/RAM no medidas. No prueba RLS, capacidad de Supabase, 500/2000 VU ni 10000 cuentas. No hubo reintentos ni operaciones remotas.

`npm run verify` completo pasó posteriormente con salida 0; [evidencia](sprint2-verify-2026-12-03.md). T060 conserva cierre de informe, T057 preparación; T058/T059 y T034 siguen pendientes. Los bloqueos e intentos anteriores se conservan como históricos; no son el resultado más reciente de la medición local.
