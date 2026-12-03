# T063 — smoke local del frontend compilado para presentación

2026-12-03. Única tarea avanzada: **T063, preparación local parcial**. Sus
dependencias locales T040 y T052 están completas. No se inicia ni se cierra otra
tarea. La revisión de las 17 pendientes confirmó que T038/T039 requieren T034 y
su cadena de integración/concurrencia; T042/T043 esperan esas pruebas y aceptación.
No se saltan esas dependencias para declarar preparada una demo integral.

## Alcance realizado

Se añadió la opción --browser al smoke estático existente de Pages. Compila Vite
en un directorio temporal con configuración example.org fabricada; conserva los
controles de inventario, cabeceras y checksums de T063. No sobrescribe el dist
existente ni produce un release aprobado. El navegador utiliza **ese build**,
no el servidor de desarrollo de Vite.

El servidor temporal escucha solo en 127.0.0.1 y sirve GET/HEAD de index y assets
inventariados. Rechaza archivos privados, rutas arbitrarias y escrituras. Edge usa
contexto vacío, sin descargas ni service workers. Se interceptan todas las
peticiones: solo dos rutas públicas de catálogo reciben datos sintéticos de siete
campos; cualquier petición ajena se aborta y hace fallar el smoke. No se ejecutan
login, altas, solicitudes, decisiones, llamadas reales de Auth o escrituras.

Comprobaciones sobre pantallas ya existentes:

- Catálogo público y producto sintético visibles en el build.
- Navegación al detalle y mensaje de cuenta habilitada para comprar.
- Crear producto/Enviar solicitud ausentes para visitante.
- Tamaños 1280×800 y 390×844 sin desbordamiento horizontal.
- Lectura pública sin Authorization y cero peticiones inesperadas.

La UI es real y compilada; **Auth/API son sustituidos**, sin PostgreSQL ni RLS.
Esto apoya los criterios 6/7/16 de la lista del chat como preparación local, no
como E2E real, presentación humana o aprobación integral.

## Verificaciones ejecutadas

```powershell
node --test --test-isolation=none --test-reporter=dot tests/pages-browser-smoke.test.mjs tests/pages-release.test.mjs
node scripts/check-pages-local.mjs --browser
```

**7 pruebas correctas, cero fallidas, salida 0.** Tres nuevas cubren límites del
servidor, contrato público sintético y aislamiento; cuatro conservadas cubren
release/gates/checksums. El smoke real del build finalizó con salida **0**:

```json
{
  "scope": "synthetic-pages-build",
  "status": "passed-local-static",
  "files": 4,
  "deployed": false,
  "providerContacted": false,
  "browser": {
    "status": "passed-local-browser",
    "channel": "msedge",
    "viewports": 2,
    "listReadObserved": true,
    "detailReads": 2,
    "unexpectedRequests": 0,
    "provider": "intercepted-public-synthetic",
    "privateWrites": false
  },
  "temporaryResourcesRemoved": true
}
```

Se cerraron contexto, Edge y servidor; se retiró solo el temporal propio. No se
instalaron dependencias/navegadores, no se leyó .env y no se ejecutó carga, k6,
SQL, Supabase, despliegue, push ni servicios remotos. No se abrió ni modificó
ningún archivo de la corrida bloqueada.

No se repitió verify completo: el resultado completo anterior está en
[verify del 2026-12-03](sprint2-verify-2026-12-03.md); aquí se ejecutaron las
verificaciones afectadas. No se presenta esta tarea como un nuevo verify o run CI.

## Estado, pendientes y uso

Comando manual equivalente, usando herramientas instaladas:

```powershell
npm run check:pages:local -- --browser
```

Es una comprobación headless que termina; no deja una aplicación abierta ni
despliega. La presentación visible existente sigue siendo
`npm run demo:sprint2:visible`, con Auth/API interceptados y Playwright Inspector;
no se repitió en esta tarea ni se confunde con persistencia real.

T063 **permanece parcial**: destinos HTTPS/CORS/Auth reales aprobados, controles
GitHub y comprobaciones cloud siguen pendientes. Publicación en Sprint 3.
T034/RLS y la cadena T035–T039/T051/T054 siguen bloqueando la validación integral.
T042/T043/T061 no se cierran. No se cambia ningún checkbox: **52/69 completas**.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF no se alteran.
