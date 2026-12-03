# Sprint 2 — resultados del cierre local

2026-12-02. **Alcance local ampliado y verificado; cierre integral parcial.**
T034 pendiente, F03 failed, corrida blocked. Global **50/69**, sin marcar tareas
por documentación o aceptación parcial. No se toca Marketplace-project ni se
publica código en otro repositorio. Cloudflare local sigue en Sprint 2;
despliegue, dominio, tokens y GitHub Secrets quedan para Sprint 3.

## Trabajo completado localmente

- `deploy/cloudflare/local-supabase-double.mjs`: servicio de prueba Auth/Data API
  en memoria, sin SQL, red, JWT real o credenciales. Solo aparece en configuración
  temporal workerd; no se importa en worker.ts. El build rechaza su inclusión.
- `deploy/cloudflare/worker-smoke.ts` y `scripts/check-worker-local.mjs`: recorrido
  ampliado sobre el **paquete publicable real**, con globalOutbound hacia el doble
  local y todas las demás salidas denegadas. Routers/casos de uso/SDK son reales.
- `scripts/check-wrangler-local.mjs` y script npm `check:wrangler:local`: arranque
  Wrangler dev --local con paquete real, loopback, configuración sintética aislada,
  métricas desactivadas y sin credenciales/configuración privada del usuario.
- `scripts/build-worker.mjs` y `tests/cloudflare-preparation.test.mjs`: protección
  contra inclusión del doble y operaciones remotas en el lanzador local.
- Estado/documentación: spec.md, plan.md, tasks.md, README, ADR-11, guía Cloudflare, quickstart,
  matriz C1–C8 y [guía local Sprint 2](../../sdd/06-cierre-sprint2-local.md).
  Ningún checkbox cambia. La matriz de los 16 puntos del chat permanece separada.

Se conservan React/Vite para Pages, Express único en Workers, Supabase
Auth/PostgreSQL/RLS/Storage, ocho módulos/cuatro capas, sin D1 ni microservicios.
No se alteran RF/HU/CA, backlog, candidata o migración activa.

## Resultados ejecutados

| Verificación | Resultado real |
|---|---|
| npm run build:worker | Salida 0; 222 entradas, 4 181 221 bytes, gzip 999 173; doble excluido |
| npm run check:worker:local | Salida 0; **92 comprobaciones**, provider=in-memory-double, sockets=0, providerContacted=false, rlsVerified=false |
| npm run check:wrangler:local | Salida 0 en **dos procesos finales nuevos**, 19 comprobaciones cada uno; Wrangler 4.170.0, loopback y temporales retirados |
| npm run test:cloudflare | **13/13**, 0 fallos, salida 0: CORS/cabeceras/artefacto/gates y límites locales |
| npm run check:pages:local | passed-local-static, 4 archivos, salida 0, temporal retirado; configuración example.org fabricada, no release aprobado |
| npm run verify con PLAYWRIGHT_CHANNEL=msedge | Salida 0, VERIFY_PASS offline-no-sql; **96 técnicas, 10 clientes web, 676 Jest/14 suites y 12 E2E locales** correctos; tipos, arquitectura, OpenAPI, cobertura y builds correctos |
| Grafo de tasks.md | 69 IDs, 50 completos, cero ciclos o referencias inexistentes en campos Depende; las dependencias operativas/humanas no se infieren de ese grafo |
| k6 | No encontrado en PATH; no instalado ni ejecutado; perfil no equivale a medición |

Se usa Edge y herramientas ya instalados; no nuevas dependencias ni carga/SQL.
No se ejecutó el modo headed de la guía de presentación automáticamente.

## Qué prueban las 92 comprobaciones

Sesión consultada al SDK Auth con actor sintético; token inválido/deshabilitación;
rechazo de producto inválido sin inserción; creación válida; catálogo/detalle
públicos de siete campos sin owner_id; solicitud del comprador, reintento sin
duplicado, denegación al tercero/comprador para decidir; aceptación y rechazo por
vendedor, relecturas y listas de ambos participantes. Cada respuesta funcional
comprueba no-store y origen CORS exacto.

El doble exige URL/apikey esperados y JWT del actor en operaciones privadas;
rechaza JWT del usuario en la lectura pública. Contador unexpected=0; una creación,
dos solicitudes y dos decisiones ocurren **solo en memoria**. Hay verificaciones
Auth repetidas. Esto acredita el protocolo/conexión **previstos** por los
adaptadores reales, no credenciales, PostgreSQL, JWT/RLS, concurrencia o red
Supabase. Un 401 local no resuelve F03 contra Data API.

## Wrangler: alcance y diagnóstico

El smoke usa solo rutas técnicas: health, CORS permitido/denegado/preflight,
sesión/solicitudes sin bearer, Swagger/OpenAPI/CSS/JS. No solicita catálogo o
negocio al proveedor. El cliente HTTP tiene destino loopback literal y
agent:false, sin redirección/proxy. El proceso hijo recibe únicamente entorno
mínimo y datos públicos sintéticos; cwd/configuración temporales explícitos,
sin .env/.dev.vars del repositorio o archivos de sesión del usuario.

Hubo intentos iniciales detenidos por arranque/timeouts y un error genérico en
las comprobaciones. Se mejoraron cliente HTTP nativo, plazos, operación y códigos
sanitizados. No se presenta una causa externa subyacente como demostrada. Un
intento informó cleanup de proceso incierto; se corrigió la comprobación para
esperar salida/revisar el PID propio antes de declararlo. Los dos procesos finales
pasaron todos los checks y limpieza. No se guardan stdout/stderr completos.
Se termina solo el árbol creado, no procesos por nombre; se retiran temporales
propios, nunca la corrida T034. El smoke comprueba y termina, no deja un servidor.

## Caché y límites de la presentación

Worker conserva bypass de caché de aplicación entre isolates, sin atribuirle
caché distribuida. T053/T054 conservan pruebas Jest locales de autorización,
fuente, TTL e invalidación; T054 exige T036 para cierre integrado. Sesiones,
rutas privadas, solicitudes, pagos, comprobantes y enlaces privados no se
cachean. Pages prepara caché de assets versionados y revalidación HTML;
ningún HIT/CDN real se acredita sin publicación.

La UI de verify utiliza Auth/API interceptados. Puede mostrarse con la guía
headed indicando esa sustitución y acompañarse del backend Worker real probado
con SDK/proveedor simulado. No hay modo ficticio al arrancar la app normal ni se
afirma una demo manual UI→Supabase completa. No se añaden chat o pagos.

## Bloqueos de cierre integral

- T034: instalación cerrada; activación/reversión sin habilitar. Pin psql 17.12
  frente a nativos 18.6/18.7 según metadatos anteriores; decisión/prueba de cliente
  pendientes. F03 sigue failed y su corrección no se aplica por esta intervención.
- T035–T039/T051 y cierre T054: seguridad, persistencia, concurrencia, E2E y
  planes bajo identidades/RLS reales tras T034; el doble no los sustituye.
- T057–T060: herramienta/capacidad/datos/carga pendientes; no se acreditan
  objetivos 500/2000 VU ni 10 000 cuentas mediante estos tests.
- T042/T043/T061: aceptación/equipo/informe completos pendientes; consolidar
  evidencia local no satisface automáticamente sus dependencias.
- T055: CI real pendiente de repositorio Sprint 2 y permisos autorizados; no se

Sin SQL, Supabase, cuentas/fixtures remotos, F03, migraciones, limpieza remota,
deploy, login Cloudflare, tokens, Secrets o git push. No se leyeron secretos,
.env o los archivos de la corrida. Checkpoint, manifiesto, original y lock
intactos; TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false y
activation_channel_unreviewed conservados. Hashes protegidos se comprueban al
cerrar la intervención. Conteos 54 RF/29 HU/54 CA, 21 ACC y backlog 47 RF intactos.

Comprobación final realizada: los tres hashes SQL protegidos coinciden,
ambas puertas siguen cerradas y el conteo es 50/69. git diff --check acotado
terminó con salida 0. No se modificaron los artefactos de la corrida.
