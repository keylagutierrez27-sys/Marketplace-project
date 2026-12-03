# Sprint 2 — demo visible y perfil de medición exclusivamente local

**Actualización 2026-12-02:** después de la autorización de instalación se fijó
k6 2.4.0 y pasó inspect offline. Un intento loopback abortó en setup (1 GET,
0 medidos); no hay percentiles. [Resultado posterior](sprint2-k6-local.md).
T057/T060 cerradas como preparación/informe de bloqueo, global 52/69. La demo
visible sigue preparada con proveedores sustituidos. Lo siguiente conserva la
evidencia histórica previa a instalar k6, no el estado actual de la herramienta.

2026-12-02. **Demo preparada; medición k6 no ejecutada.** T034 pendiente, RLS e
integración Supabase reales no verificadas por esta intervención; CI real sin
run acreditado. Global 50/69, sin marcar tareas nuevas. Sin push o despliegue.

## Demo visible

Se revisó la guía y se creó `scripts/present-sprint2.mjs`, comando
`npm run demo:sprint2:visible`. Abre Edge/Inspector con --headed --debug sobre la
suite UI offline existente. Fija configuración sintética y modo process/offline,
elimina credenciales heredadas y no lee .env. Auth/API son interceptados por
Playwright: no es sesión real ni una demo UI→Worker→Supabase integrada.

Descubrimiento real del plan del lanzador con --list, sin navegador/servidor:
salida 0, **10 tests en un archivo**. No se ejecutó headed automáticamente; la
operadora controla Resume/Ctrl+C. Los flujos UI se habían validado en modo
headless en la regresión local anterior; no se cuentan otra vez como pruebas
visibles ejecutadas en esta intervención.

## k6 y preparación

Comprobación local: sin k6 en PATH o ubicaciones Windows revisadas, sin paquete
local, sin binario WSL e imágenes grafana/k6 almacenadas=0. No se descargó ni
instaló herramienta. `npm run check:k6:worker-local` informó:

```json
{"scope":"local-worker-measurement","status":"blocked","category":"local_k6_missing","workerStarted":false,"httpRequests":0,"downloaded":false}
```

Salida del proceso 2 (npm normaliza a 1). Es bloqueo por herramienta ausente,
no resultado nativo de carga. No hay p50/p95/p99, RPS o latencias que reportar.

Se prepararon archivos separados del perfil Supabase original:

- `tests/load/worker-local.k6.js` y `worker-local-policy.mjs`: 1 VU/10 s, pacing
  0,5 s, máximo 20 GET medidos, catálogo/lista-detalle 4:1 por ciclo completo.
  Solo dirección literal 127.0.0.1 y puerto controlado; sin JWT/clave/SQL.
  Verifica marcador de fixture, siete campos y no-store; rechaza origen ajeno,
  overrides de ventana/VU, outputs cloud, proxies, exports y HTTP debug.
- `deploy/cloudflare/worker-local-measurement.ts`: entrada de laboratorio con un
  producto sintético en memoria; usa composición/SDK reales con doble existente.
  Exige loopback y binding sintético. Nunca es entrada cloud/deploy.
- `scripts/check-k6-worker-local.mjs`: detecta herramienta/version sin descargas.
  Sin binario se detiene antes de Worker/HTTP. Un run futuro usa homes/entorno
  temporales, k6 config vacía y salida numérica sanitizada, sin heredar secretos.
- `scripts/check-wrangler-local.mjs`: modos de preview/medición acotados con
  configuración sintética; el modo normal conserva el smoke de paquete real.
- `scripts/build-worker.mjs`: rechaza incluir la fixture en el paquete publicable.
- Scripts npm, `tests/local-worker-load.test.mjs` y
  [README del perfil local](../../../tests/load/worker-local.README.md).
- Guía de presentación, README y nota tasks.md actualizados sin cambiar RF/HU/CA,
  backlog, checkboxes o las guardas del perfil remoto catalog.k6.js.

## Pruebas ejecutadas

| Comprobación | Resultado real |
|---|---|
| npm run test:worker-load:preparation | 5/5 correctas, 0 fallos, salida 0: target, DTO, detección sin ejecutar, perfil seguro y entorno del lanzador visible |
| node --check tests/load/worker-local.k6.js | Salida 0, solo sintaxis; no runtime k6 |
| npm run test:cloudflare | 13/13 correctas, salida 0; regresión CORS/políticas/build/gates |
| npm run build:worker | Salida 0; paquete publicable sin cambios, SHA-256 8dea176ae79644e8078dbd725fcbbddddbee533bd1e3c4ed3e7581f7181d15df |
| npm run check:worker:measurement | Salida 0, passed-local-measurement-fixture, 19 checks técnicos + 3 de fixture, 1 producto sintético, measurementExecuted=false, temporales retirados |

El preview no es un generador de carga: solo lecturas puntuales de preparación.
La rama de ejecución nativa y compatibilidad de flags/engine k6 siguen pendientes
de disponer del binario. No se presentan los tests Node como k6 ni se extrapola
rendimiento de un doble a Supabase, RLS, CDN, 500/2000 VU o 10 000 cuentas.
No se cierra T057/T058/T059 por añadir este perfil diagnóstico independiente.

## Estado y siguiente acción

La siguiente acción de presentación es `npm run demo:sprint2:visible` desde
E:/UniMarket, siguiendo Resume en Inspector y explicando qué está simulado.
La medición queda bloqueada por k6 ausente. No instalar sin autorización ni
reutilizar el perfil remoto para eludir T034. Publicación/tokens/Secrets siguen
fuera de esta intervención; no se modifica Marketplace-project.

No hay SQL, Supabase, preparación/limpieza remota, F03, CI real, push o despliegue.
Checkpoint/manifiesto/original/lock no leídos o modificados. Puertas de aplicación
cerradas y hashes SQL protegidos conservados.
