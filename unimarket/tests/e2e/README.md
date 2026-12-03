# Infraestructura Playwright — T003

Playwright 1.65.1, Node 24 y TypeScript. Esta preparación no implementa el
recorrido comercial ni acredita los ACC-18/20/21: solo aporta su infraestructura.

| Comando | Alcance |
|---|---|
| `npm run typecheck:tooling` | Tipos de configuración y fixtures |
| `npm run test:tooling` | Guardas y ciclo de vida, con dobles y datos sintéticos |
| `npm run test:e2e:list` | Descubrimiento offline; no necesita navegador |
| `npm run test:e2e` | Prueba técnica offline; necesita Chromium de Playwright instalado |
| `npm run test:offline` | Suite `npm test` existente con configuración sintética; incluye SQL efímero |
| `npm run test:e2e:remote` | Suites funcionales futuras, opt-in tras puertas |
| `npm run test:integration:remote` | Suites de integración futuras, opt-in tras puertas |

`npm test` y `npm run verify` mantienen sus definiciones originales. `verify`
sigue usando la fixture sintética existente. T040 integrará la infraestructura
nueva con CI; esta tarea no modifica el workflow ni ejecuta SQL.

La configuración predeterminada solo descubre `offline/**/*.spec.ts`. No inicia
Vite/API, no carga archivos de entorno ni tiene setup de migraciones. El wrapper
offline transmite un entorno limitado del sistema más la fixture sintética,
descartando variables privadas heredadas. Ningún argumento contiene credenciales.

La fixture `actors` crea contextos nuevos para propietario, comprador y tercero
en cada prueba, con almacenamiento inicialmente vacío y cierre en `finally`.
Cookies solo en memoria; no se exportan sesiones. Vídeo, capturas y trazas están
desactivados; no hay HAR ni reporte HTML. Offline además bloquea red del contexto.
La prueba técnica disponible solo manipula cookies sintéticas y HTML en memoria;
no inicia sesión ni solicita datos de UniMarket.

Remoto permanece bloqueado hasta que T005, T006 y T034 tengan evidencia y estén
marcadas, exista autorización del operador (`UNIMARKET_ALLOW_REMOTE_TESTS=approved`),
se indique destino dedicado (`UNIMARKET_TARGET=development`) y una base de API/UI
aprobada mediante `UNIMARKET_E2E_BASE_URL` (HTTPS o HTTP loopback, sin credenciales,
consulta ni fragmento). Estas señales no conceden autorización por sí mismas:
el operador debe contrastar proyecto, revisión y datos sintéticos con T034.
La futura ejecución recibe variables autorizadas desde la terminal, jamás desde
archivos privados; no se transmiten claves privilegiadas. Los errores solo
enumeran nombres y puertas. Las suites remotas aún no existen: no confundir
configuración preparada con integración o E2E funcional aprobados.

No se instalaron navegadores ni se ejecutó `test:e2e` en T003. El descubrimiento,
los tipos y las pruebas de guardas se registran en
[la evidencia](../../docs/testing/evidencias/003-playwright.md).
