# T063 — preparación local del pipeline frontend

2026-11-26. **Parcial; sin publicación ni cierre de T063.** Depende de T040 y
T052, completas. No depende de aplicar T034. No se repite T069 ni se añaden
funciones comerciales. T027–T033/T069 ya cubren la interfaz local; T038/T039
siguen bloqueadas por la cadena T034→T035→T036→T037.

Traza conservada: ACC-S2-01/02/10; soporte ACC-01/02/20;
RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-10→HU-06→CA-10,
RF-32→HU-17→CA-32. No equivale a cumplir esos CA ni probar CI/CD remoto.

## Cambios preparados

- `.github/workflows/ci.yml`: conserva verify y su artefacto sintético. Añade
  pruebas de release, `release-pages` posterior a verify y `deploy-pages` con
  `needs: [verify, release-pages]`. Ambos jobs exigen push a main, repositorio
  no fork, éxito de dependencias, ausencia de cancelación y aprobación explícita
  de habilitación. PR/fork no publica. No se cambió configuración de servicios.
- Release hace checkout del mismo `github.sha`, compila de nuevo con configuración
  pública en modo process y sube solo `apps/web/dist`. Deploy descarga el
  artefacto de esa misma ejecución/SHA, verifica su manifiesto y no reconstruye.
- `scripts/pages-release.mjs`: valida API HTTPS `/api/v1`, origen web y proyecto
  Supabase HTTPS sin parámetros/credenciales; exige configuración aprobada y
  rechaza modo offline/test, claves secretas/JWT y placeholders de verify.
  El build solo recibe variables públicas autorizadas y variables del sistema;
  nunca carga `.env`. El Vite actual ya usa envDir=false, envPrefix vacío y
  definiciones explícitas; no necesitó cambios en Vite ni el cargador existente.
- Inventario permitido de index/assets versionados, rechazo de enlaces, archivos
  privados, mapas de fuentes y contenido de pruebas/secretos reconocible. Smoke
  estático del HTML, sus recursos y configuración incorporada; sin HTTP.
  Manifiesto con SHA, fingerprint de configuración y hashes de archivos,
  contrastado de nuevo al descargar. No se afirma detección universal de secretos.
- Publicación preparada mediante Direct Upload de assets ya construidos con
  `cloudflare/wrangler-action@v4`; no se activó integración Git de Pages.

Entradas de entorno GitHub `pages-development`, aún sin configurar/revisar:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL`,
`UNIMARKET_WEB_ORIGIN`, `UNIMARKET_RELEASE_APPROVED=approved` y
`CLOUDFLARE_PAGES_PROJECT`. La habilitación del gate
`UNIMARKET_PAGES_DEPLOY_ENABLED=approved` debe ser una variable de repositorio
disponible al evaluar el job; dejar ausente hasta autorización operativa T064.
Los secretos `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` solo se referencian
en la acción de publicación, no en el build. No se crearon ni leyeron valores.

Antes de habilitar: proteger main y el entorno con revisión de deploy; comprobar
los orígenes exactos CORS de API y los ajustes Auth de Supabase; no usar comodín
ni localhost del visitante; desactivar cualquier despliegue Git paralelo de Pages.
Los controles cloud no se prueban por escribir este YAML.

## Verificaciones realmente ejecutadas

- `node --test --test-reporter=dot tests/pages-release.test.mjs`: bloqueado por
  spawn EPERM del aislamiento de node:test en este entorno; no fallo de aserciones.
- `node --test --test-isolation=none --test-reporter=spec tests/pages-release.test.mjs`:
  4 pruebas correctas, 0 fallidas. Incluye evaluación local de la condición real
  de deploy del workflow para fallo/cancelación, PR/fork, rama y aprobación;
  configuración inválida, cambios de checksum/SHA y rechazo de contenido no permitido.
  Repetición final con reporter spec tras endurecer el gate: 4 correctas,
  0 fallidas, salida 0. YAML analizado localmente con PyYAML BaseLoader: válido,
  jobs verify/release-pages/deploy-pages. Conteo de checkboxes confirmado 48/69.
- `node node_modules/typescript/bin/tsc --noEmit -p apps/web/tsconfig.json`:
  salida 0.
- Build real Vite en directorio temporal con URLs reservadas example.org,
  clave publicable ficticia y sin servicios: salida 0. Smoke estático final:
  `STATIC_SMOKE_PASS files=3`, salida 0. **Es configuración fabricada de prueba,
  no un release aprobado ni publicable de UniMarket.** No se sobrescribió el
  dist que usa la interfaz local.
- Un intento inicial de build fue bloqueado por permisos locales. El primer
  smoke tras compilar detectó un falso positivo: el SDK público incluye el
  prefijo literal sb_secret_ para rechazar esas claves. Se ajustó la regla para
  rechazar valores tras el prefijo; el smoke final pasó. El test sigue exigiendo
  rechazo de una clave secreta ficticia completa.

No se ejecutó npm verify completo, SQL/PGlite, integración remota, GitHub Actions,
Cloudflare ni Supabase. No hay run/deployment ID ni aprobación inventados.
No se instalaron paquetes. Sin lectura de `.env`/`!.env.example` o secretos.

## Pendientes y estado

T063 sigue pendiente/parcial: revisar destinos reales públicos y configuración
exacta de API HTTPS/CORS/Auth, protección/variables de GitHub y pruebas efectivas
del gate en Actions cuando exista autorización. T055/T064 requieren contexto
externo separado. No activar publicación ni marcar ACC-S2 como logrados.
T034 no se cierra; conteo conservado **48/69**.

Fuentes oficiales consultadas para preparar el destino, sin acceso a cuentas:
[Direct Upload desde CI](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
y [acción Wrangler v4](https://github.com/cloudflare/wrangler-action/blob/v4/action.yml).


## Avance local T063 — 2026-12-03: navegador sobre el build

Se añadió un smoke opt-in de Edge sobre el artefacto temporal Vite ya construido: listado/detalle públicos con respuestas sintéticas, dos tamaños, sin acciones privadas y cero peticiones inesperadas. Siete pruebas locales y smoke salida 0. [Evidencia completa](063-smoke-interfaz-build.md). El modo estático anterior sigue disponible; no se cambia workflow, publicación o configuración real. T063 continúa parcial y el conteo vigente es 52/69; los conteos anteriores son históricos. No se repitieron T069, verify completo, k6 ni pruebas remotas y no se tocó la corrida T034.


## Entregable visual T063 — 2026-12-03

Cuatro capturas del frontend compilado en Edge, catálogo/detalle en escritorio y móvil, con hashes y límites explícitos. [Material para presentación](063-capturas-presentacion/README.md), [evidencia](063-capturas-presentacion.md). Nueve pruebas locales y exportación correctas, sin proveedores reales ni carga. T063 parcial y 52/69, sin nuevos checkboxes. No se cierran T043/T061 ni criterios por documentación.
