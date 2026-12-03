# Pages + Workers + Supabase — preparación local sin despliegue

2026-12-02. Alcance autorizado: avanzar hosting/configuración/CI local sin esperar
T034, sin repetir T069 o ejecutar SQL, migraciones, F03, conexiones a cuentas o
cambios remotos. **Preparado y probado localmente; no desplegado.**

Estado conservado: T034 pendiente; F03 failed, corrida blocked, **50/69**.
RF/HU/CA y backlog no se modifican. La nota de tasks.md registra avance parcial,
sin marcar checkboxes. T063/T065 no se dan por completas ni se acredita T064.

## Revisión y cambios

El repositorio ya tenía entorno selectivo Vite, Auth SDK, clientes por JWT,
adaptador T062/Swagger y pipeline Pages condicionado. Se reutilizan, sin otra
API, D1, cambios de dominio o dependencia nueva. Se mantiene Supabase
Auth/PostgreSQL/RLS/Storage del proyecto dedicado; no se crean buckets.

Archivos modificados en esta intervención:

- `.github/workflows/ci.yml`: conserva gates/secretos del deploy anterior; añade
  pruebas Cloudflare, smoke de build estático y empaquetado Worker al verify y
  artefacto offline. Ninguna publicación Worker automática, cuenta conectada o
  gate de despliegue activado.
- `.env.example`: añade solo el nombre vacío VITE_API_BASE_URL y precisa su uso;
  no es `.env` ni el literal `!.env.example`. Backend conserva clave publicable.
- `.gitignore`: ignora build Worker, .wrangler y .dev.vars/variantes.
- `package.json`: scripts locales; sin dependencias o cambios de lockfile.
- `scripts/pages-release.mjs`: permite _headers en el inventario y exige política
  presente/idéntica al origen; checksums del artefacto incluyen ese archivo.
- `tests/pages-release.test.mjs`, `tests/environment.test.mjs`: regresión de
  integridad de cabeceras y plantilla de nombres vacíos.
- `README.md`, `docs/architecture/03-cloudflare-ci-cache.md` y nota de
  `specs/002-first-delivery/tasks.md`: configuración/preparación actual, sin
  dar por desplegada o probada una integración remota. Se corrigen notas README
  que presentaban la vista aplicada y los assets Workers como ausentes.

Archivos nuevos:

- `deploy/cloudflare/worker.ts`: entrada reutilizando createWorkerHandler de T062.
- `deploy/cloudflare/worker-cors.mjs`: origen HTTPS exacto obligatorio,
  preflight acotado, respuestas no-store, errores genéricos; CORS no sustituye
  autorización. No comodines, previews automáticos, cookies o bypass RLS.
- `deploy/cloudflare/wrangler.toml`: nombre técnico, artefacto, fecha/flags
  probados, sin cuenta, claves, bases o URLs de Supabase. Variables de Dashboard
  preservadas; la configuración no es un despliegue.
- `deploy/cloudflare/worker-smoke.ts`: pruebas del paquete real en workerd.
- `scripts/build-worker.mjs`: paquete con OpenAPI/Swagger embebidos, excluyendo
  cargador de entorno, arranque local, probes y fixtures. Usa esbuild ya
  instalado y fijado transitivamente en lockfile; no se instala tooling.
- `scripts/check-worker-local.mjs`: workerd existente, socketless, egress denegado.
- `scripts/check-pages-local.mjs`: Vite real a directorio temporal con datos
  públicos fabricados example.org; valida manifiesto/cabeceras sin red.
- `apps/web/public/_headers`: HTML revalidado, assets versionados reutilizables;
  detach evita Cache-Control contradictorio. API bajo Pages no-store; no configura
  el host Worker, que impone no-store por su cuenta.
- `tests/cloudflare-preparation.test.mjs`: CORS, configuración y política estática.
- `docs/deployment/cloudflare-supabase.md`: variables, pasos exactos y pendientes.
- Este archivo de evidencia.

## Resultados ejecutados

| Comando/verificación | Resultado real | Lo que no demuestra |
|---|---|---|
| npm run test:cloudflare | 12/12 pasaron, salida 0 | Configuración/CDN/CI cloud reales |
| npm run check:pages:local | passed-local-static, 4 archivos comprobados, salida 0, temporal retirado | Release con valores reales o publicación Pages |
| npm run build:worker | Salida 0; 222 entradas, 4 181 221 bytes, gzip 999 173 bytes | Límites/costos o aceptación de Wrangler/Supabase reales |
| npm run check:worker:local | 15 comprobaciones, salida 0, passed-local-workerd, sockets=0, providerContacted=false; temporal retirado | Conectividad, Auth/JWT/RLS y persistencia Supabase |
| YAML workflow y TOML Worker | Analizados localmente, 3 jobs esperados y configuración válida, salida 0 | Que la plataforma haya aceptado/ejecutado esos archivos |
| npm run verify, sin canal de navegador | Se detuvo en E2E: Chromium administrado ausente | No se atribuye a fallo de funcionalidad ni se oculta el intento |
| npm run verify con PLAYWRIGHT_CHANNEL=msedge | Salida 0, VERIFY_PASS offline-no-sql; 96 técnicas, 10 clientes web, 676 Jest/14 suites, 12 E2E locales pasaron; OpenAPI/arquitectura/tipos/cobertura/builds pasaron | Recorrido real o gate ejecutado en Actions |

Se usó Edge ya instalado; no se descargó Chromium ni paquete alguno. El perfil
verify fuerza modo process y configuración sintética, excluye SQL/PGlite y pruebas
remotas. Cualquier CLI de migración de sus pruebas está sustituida por dobles.
El smoke de Worker ejercita health, CORS, docs y assets del paquete verdadero y
confirma 404 para rutas probe. No ejecuta recorridos contra proveedores.

SHA-256 del bundle Worker de esta revisión:
`8dea176ae79644e8078dbd725fcbbddddbee533bd1e3c4ed3e7581f7181d15df`.
No es un hash de migración o una evidencia de despliegue.

## Seguridad y límites conservados

Navegador/build reciben solo URL Supabase, clave publicable y URL API; el release
exige formato publicable y destinos HTTPS. Los secretos operativos Cloudflare
permanecen referencias a GitHub secrets, fuera del compilador. La API trabaja
con publicable + JWT del actor; no necesita ni consume una clave privilegiada.
El Worker mantiene bypass de caché de aplicación entre isolates: no se afirma
una caché distribuida. Toda API y datos sensibles fuera de caché HTTP/CDN.

No se leyeron .env, `!.env.example`, credenciales reales o archivos de la corrida.
No se ejecutaron Wrangler/Supabase CLI, SQL, migraciones, dry-run, F03, k6, acceso
a cuentas, despliegue, preparación/limpieza remota o cambios en Supabase.
Consultar documentación pública no conectó ninguna cuenta del equipo.

Hashes SQL protegidos comprobados, coincidentes:

- Candidata hook: `85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
- Candidata trigger histórica: `4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3`.
- Migración activa: `1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4`.

Checkpoint, manifiesto, original y lock intactos. Se conserva
TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false y activation_channel_unreviewed.
No cambia la autorización o el estado de T034 por preparar hosting.

## Pendientes para la operadora

Revisar/provisionar tooling Wrangler fijado y cuenta/permisos, proyecto Pages
Direct Upload vacío, API HTTPS y sus tres bindings, nombres/orígenes exactos,
GitHub main/environment/secrets, gate de publicación y pruebas reales del CI.
No hay run ID, deployment ID, URL del equipo o integración inventados. Revisar
límites del plan según paquete comprimido y SDK/transporte reales. Despliegue
Worker y comprobaciones HTTP requieren autorización separada. No activar
previews generales ni reutilizar tokens de Pages para otras administraciones.

El [procedimiento operativo](../../deployment/cloudflare-supabase.md) separa
proyecto vacío, publicación de estáticos e integración funcional. Esta última
sigue condicionada a validación real Supabase/T034 y a sus casos/autorizaciones.
