# Pruebas vigentes para entrega — 2026-12-04

npm run verify pasó: salida 0, 676 Jest/14 suites, 96 técnicas, 10 clientes,
OpenAPI/18 pruebas y 23 E2E Edge. Son pruebas locales con dobles/proveedores
sustituidos; no integración Supabase. Las ocho pruebas de auditoría se ejecutaron
aparte y no se suman a las 676 de Jest.

[Resultados de esta ejecución](sprint2-entrega-pruebas-2026-12-04.json),
[paquete y límites de entrega](sprint2-entrega-2026-12-04.md).
Los resultados anteriores se conservan debajo como antecedentes fechados.

## Antecedente histórico

# T045 — Jest sobre TypeScript compilado y ESM

Fecha: 2026-11-25. Funcionalidad activa: `002-first-delivery`.
Única tarea implementada en esta intervención: **T045**.
Dependencias T003 y T044 completadas; checklist requirements.md 16/16 PASS,
sin modificar marcadores. T005/T006/T034 y T062 permanecen pendientes.

## Aceptación y resultado

**Preparación completada y verificada localmente:** Jest fijado en 30.5.2,
ejecutado con Node 24.19.0/npm 11.17.0 y TypeScript 5.9.3.
La metadata del paquete admite Node `^18.14.0 || ^20.0.0 || ^22.0.0 || >=24.0.0`.
La prueba técnica sintética pasa 3/3; esto no implementa ni prueba el recorrido
comercial, JWT/RLS, persistencia o módulos de tareas posteriores.

## Archivos y separación de runners

| Archivo | Cambio acotado |
|---|---|
| `package.json` | DevDependency exacta `jest: 30.5.2`; comandos `test:jest` y `test:jest:list`. Scripts previos conservados. |
| `package-lock.json` | Dependencias/integridades de Jest fijadas; 301 entradas nuevas respecto al corte anterior, sin cambios de versión en entradas previas. npm informó 270 paquetes añadidos al árbol instalado. |
| `jest.config.mjs` | Entorno Node, `transform: {}`, globals explícitos, lista permitida de suites backend, sin cobertura ni Watchman; caché bajo `test-results/` ya ignorado. Configuración sintética en modo process. |
| `scripts/run-tests.mjs` | Nuevos modos Jest/offline, usando el saneamiento existente; compila primero API y fixture con tsc/noEmitOnError y se detiene ante fallo. Arranca Jest en un proceso Node con flags ESM, sin credenciales en argumentos. |
| `tests/fixtures/jest/bootstrap.ts` y `tsconfig.json` | Fixture técnica tipada, asíncrona y sin SDK/reglas comerciales; emisión ESM con mapa de fuente a `dist/` ignorado. |
| `tests/jest-bootstrap.test.mjs` | Tres comprobaciones: ESM emitido y mock Jest; entorno sintético; vínculo del artefacto a mapa TypeScript. No carga configuración privada ni abre listeners. |
| `specs/002-first-delivery/tasks.md` | Solo T045 pasa a completada; registro de ejecución acotada. |
| `sprint2-matriz.md` | Actualización de C7 con preparación Jest comprobada; cobertura/CI/CD siguen pendientes. |

`npm run test:jest` compila con el TypeScript instalado ambos proyectos y ejecuta:

```text
node --experimental-vm-modules --enable-source-maps <Jest instalado> --config=jest.config.mjs --runInBand
```

El lanzador resuelve binarios instalados, no usa npx ni instala paquetes al
ejecutar pruebas. Entrega solo entorno del sistema permitido y fixture sintética;
no hereda claves privadas ni usa el cargador file. `--runInBand` mantiene esta
verificación en un proceso Jest sin pool de workers.

La lista explícita descubre únicamente estas suites cuando existan:

| Tarea propietaria futura | Suite Jest reservada |
|---|---|
| T007 | `tests/http-foundation.test.mjs` |
| T008 | `tests/session-contract.test.mjs` |
| T009 | `tests/products-contract.test.mjs` |
| T010 | `tests/requests-contract.test.mjs` |
| T011 | `tests/product-rules.test.mjs` |
| T012 | `tests/purchase-request-rules.test.mjs` |
| T015 | `tests/access-adapter.test.mjs` |
| T025 | `tests/request-adapter.test.mjs` |

Además descubre el bootstrap actual. No se crean suites comerciales vacías ni
se marcan sus tareas. Nuevas suites Jest de otras tareas deberán incorporarse
cuando corresponda; no se amplía descubrimiento mediante un comodín general.
Las suites existentes de node:test/PGlite continúan en su comando explícito
original. Playwright descubre solo sus propios archivos E2E. No se importa
node:test desde Jest ni se fuerza Jest/Babel/ts-jest en el frontend Vite.

## ESM, TypeScript y mapas de fuente

El backend ya usa NodeNext, `type: module`, JS de salida en `apps/api/dist` y
`sourceMap: true`. No se cambió esa configuración ni código de aplicación.
Las pruebas futuras importarán JS emitido, no archivos TS procesados por Babel
o un transformador Jest. La fixture compila con NodeNext a
`tests/fixtures/jest/dist/bootstrap.js`; su mapa apunta a `../bootstrap.ts`.
La prueba verificó version 3, archivo/origen, mappings no vacíos y comentario
sourceMappingURL. No se afirma haber validado cada posición de stack del backend.

ESM se activa mediante `--experimental-vm-modules` y transformaciones deshabilitadas,
como indica la [documentación oficial de Jest](https://jestjs.io/docs/ecmascript-modules).
La advertencia ExperimentalWarning de VM Modules fue visible y esperada. Los
objetos de prueba se importan desde `@jest/globals`, con `injectGlobals: false`.

`--enable-source-maps` permite el remapeo de errores Node con mapas emitidos;
la presencia del mapa no constituye una medición de cobertura. El código
ejecutado es JS; T046 deberá configurar proveedor, incluir archivos no importados,
verificar cómo el informe remapea a TS, documentar exclusiones y distinguir
líneas/ramas/funciones/sentencias por capa/módulo. **No hay porcentaje, umbral,
LCOV ni cobertura frontend acreditados en T045.** No se adelantó T046.

## Comandos ejecutados y resultados reales

| Comando | Resultado |
|---|---|
| Prerrequisitos Spec Kit / checklist / hooks | Feature activo 002; 16/16 PASS; extensions.yml ausente antes/después. |
| `npm cache ls jest` | Sin entrada disponible. |
| `npm view jest version engines --json --fetch-retries=0 --fetch-timeout=10000` | Primer intento ENOTCACHED/sandbox; reintento aprobado al registro npm: 30.5.2 compatible con Node24. |
| `npm install --ignore-scripts --no-audit --no-fund --engine-strict --save-dev --save-exact jest@30.5.2` | Ejecución aprobada, éxito; 270 paquetes añadidos. npm mostró aviso de deprecación de glob@10.5.0 transitivo. No se ejecutó auditoría ni se alteraron dependencias para resolverla en esta tarea. |
| `npm run test:jest` | PASS: una suite, 3/3 casos, sin snapshots; API y fixture compiladas primero. |
| `npm run test:jest:list` | Solo `tests/jest-bootstrap.test.mjs`; no suites node:test/PGlite ni Playwright. No ejecuta tests ni necesita compilar para descubrir. |
| `npm run typecheck` | PASS web y API. |
| `node scripts/check-architecture.mjs` | PASS: ocho módulos, 32 directorios de capas y diez archivos TypeScript revisados. |
| `npm run test:tooling` | Primer intento spawn EPERM del sandbox; reintento aprobado fuera: 6/6 PASS. |
| `node --test tests/architecture.test.mjs` | Mismo bloqueo EPERM inicial; reintento aprobado: 3/3 PASS. |
| `npm run test:e2e:list` | PASS: un caso técnico offline; no ejecución de navegador. |
| `npm ls jest typescript --depth=0` | Jest 30.5.2 / TypeScript 5.9.3. |
| `git check-ignore` | Fixture dist y caché Jest ignorados por patrones existentes; no fue necesario cambiar ignores. |
| Comparación de scripts/versiones/hashes; enlaces y `git diff --check` | Scripts originales y versiones anteriores del lockfile intactos; fuentes/SQL/workflow sin cambios; enlaces locales válidos y sin errores de espacios en cambios registrados. |

Las comprobaciones de metadata del lockfile se repitieron con Node por tamaño
de salida/límites del parser PowerShell; no implicaron fallo de compilación/tests
ni acceso a archivos privados. No se ejecutó la suite completa `npm test`/`verify`
ni SQL efímero. No se conectó Supabase, ejecutó preview, migró, desplegó ni usó
datos personales. Acceso de red limitado a documentación pública y registro npm
para instalar tooling autorizado; ninguna conectividad comercial acreditada.

## Estado y trazabilidad

T045 completada solo como infraestructura Jest. Soporte C7/C2 y
ACC-02/05/06/11/15/20, sin dar sus CA por cumplidos:
RF-03→HU-02→CA-03; RF-06→HU-03→CA-06; RF-07→HU-04→CA-07;
RF-22→HU-13→CA-22; RF-23→HU-14→CA-23; RF-10→HU-06→CA-10;
RF-32→HU-17→CA-32. Permanecen 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF.

Hashes conservados de SQL candidato, backlog, constitución, spec, plan, workflow
y verify. No se abrieron, leyeron, modificaron ni imprimieron `.env` ni el archivo
literal protegido. No se ejecuta otra tarea. T007 sigue bloqueada por T006 aunque
Jest esté disponible; T046 espera también T027. T005/T006/T034 no se omiten y
**T062 continúa sin completar**. Parada tras esta evidencia.
