# T003 — Preparación Playwright y separación offline/remoto

Fecha: 2026-11-25. Entorno: Windows, Node 24.19.0, npm 11.17.0.
Única tarea implementada: T003, dependiente de T002 completada.
Checklist de requisitos: 16/16 PASS, sin modificar sus marcadores.

## Aceptación y cambios

Playwright 1.65.1 fijado en `package.json`/lockfile, compatible con Node24
(paquete declara Node >=20). Se añadieron tres paquetes de desarrollo:
`@playwright/test`, `playwright` y `playwright-core`. Instalación sin scripts,
sin auditoría automática y sin descargar navegadores. Solo se accedió al registro
npm para metadata/paquetes con aprobación; no se conectó Supabase.

`playwright.config.ts` separa descubrimiento offline de las futuras suites
remotas. Sin webServer, globalSetup, carga de archivos privados ni migraciones.
Capturas, vídeos y trazas desactivados; sin HAR, exportación de storageState
ni reporte HTML. Salidas generadas ignoradas por Git.

`tests/e2e/fixtures.ts` y `support/actors.ts` preparan tres contextos independientes
por prueba (propietario, comprador, tercero), almacenamiento vacío en memoria,
sin descargas ni service workers y cierre incluso ante fallo. Offline activa
el bloqueo de red del navegador. La prueba descubierta es únicamente técnica:
cookies sintéticas y HTML en memoria, sin sesión real, API o base de datos.

`scripts/test-environment.mjs` y `run-tests.mjs` separan comandos offline/remotos.
Offline limita entorno heredado y fuerza la fixture sintética existente.
Remoto exige autorización explícita, destino development, URL de prueba válida
y puertas T005/T006/T034; no carga archivos privados ni transmite claves
privilegiadas. Las suites remotas aún no se implementan. Las señales del proceso
no sustituyen revisión y autorización del operador sobre el destino de T034.

Guía y comandos: [tests/e2e/README.md](../../../tests/e2e/README.md).
Configuración de tipos separada en `tsconfig.playwright.json`.

## Comandos ejecutados y resultados

| Comando | Resultado observado |
|---|---|
| `npm view @playwright/test version engines dependencies --json --fetch-retries=0 --fetch-timeout=10000` | 1.65.1; Node >=20; dependencia Playwright 1.65.1. Consulta inicial bloqueada por caché/sandbox; reintento aprobado correcto. |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --ignore-scripts --no-audit --no-fund --engine-strict --save-dev --save-exact @playwright/test@1.65.1` | 3 paquetes añadidos. Variable asignada con sintaxis PowerShell; no instalación de navegadores. |
| `npm run typecheck:tooling` | PASS tras corregir estrechamiento del tipo de baseURL. |
| `npm run test:tooling` | 6/6 PASS: entorno sintético, autorización, cada puerta, URL/error seguro, exclusión de claves privilegiadas, aislamiento y cierre de contextos con dobles. Primer intento recibió spawn EPERM del sandbox; reintento fuera del sandbox aprobado correcto. Repetición final 6/6 PASS. |
| `npm run test:e2e:list` | PASS: una prueba en `offline/actor-isolation.spec.ts`, sin navegador ni red remota. |
| `npm run test:e2e:remote` | Bloqueo esperado, salida no exitosa: `UNIMARKET_ALLOW_REMOTE_TESTS, UNIMARKET_TARGET, T005, T006, T034, UNIMARKET_E2E_BASE_URL`. Sin iniciar suite ni conectar servicios. |
| `npm run test:integration:remote` | Mismo bloqueo esperado antes de ejecución. |
| `npm run typecheck` | PASS web y API. |
| `node scripts/check-architecture.mjs` | PASS: ocho módulos, 32 directorios de capas y diez archivos TypeScript revisados. |
| `git check-ignore` sobre rutas de entorno y reportes | `.env`, literal protegido y reportes ignorados; `.env.example` registrable. Solo se verificaron nombres, sin leer archivos privados. |

Se compararon hashes de `verify.mjs`, cargador de entorno, composición API,
configuración Vite, SQL candidato y backlog: intactos. Scripts originales de
`package.json`, incluida suite `test` y `verify`, sin cambios; versiones previas
del lockfile conservadas. Sin hooks before/after: `.specify/extensions.yml` ausente.

## Límites y estado

T003 completada por configuración, fixtures, guardas, tipos y descubrimiento
local verificados. No se ejecutó navegador real ni `npm run test:e2e`:
la comprobación de contextos ejecutada usa dobles y no acredita aislamiento
observado en Chromium. La prueba técnica de navegador queda preparada.

No se ejecutaron `npm test`, `test:offline` ni `verify` porque incluyen SQL efímero;
la instrucción de esta intervención prohíbe ejecutar SQL. No se instaló CLI
Supabase ni se ejecutaron migraciones, dry-run, login o recorridos comerciales.
No se leyeron/modificaron `.env` ni el archivo literal protegido.

Traza de soporte conservada: ACC-18/20/21; RF-03→HU-02→CA-03,
RF-06→HU-03→CA-06, RF-07→HU-04→CA-07, RF-10→HU-06→CA-10,
RF-22→HU-13→CA-22, RF-23→HU-14→CA-23 y RF-32→HU-17→CA-32.
Esta evidencia no completa esos criterios funcionales ni sus requisitos.
Se conservan 54 RF/29 HU/54 CA y backlog de 47 RF; T062 sin completar;
T005/T006/T034 permanecen pendientes. No se continúa con T004 u otra tarea.
