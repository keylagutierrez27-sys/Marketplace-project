# T062 — viabilidad local Express/Workers

Registro iniciado el 2026-11-25 (T001/T062). Continuación del 2026-11-26: solo T062.
Referencias: [tarea](../../../specs/002-first-delivery/tasks.md),
[ADR-11](../../architecture/03-cloudflare-ci-cache.md), ACC-S2-09.

**Estado vigente (2026-11-27): T062 completa como revisión de viabilidad local;
veredicto condicionado para operación, 50/69 completas.** La última sección
registra Swagger/assets, fallos y ciclo de vida en workerd sin sockets. Los
estados parciales de apartados anteriores son históricos. No se acredita
Supabase/RLS real, despliegue ni capacidad productiva. T034 sigue pendiente.
El bloqueo inicial por ausencia de workerd quedó resuelto en la continuación
del 2026-11-25: **runtime workerd técnico verificado localmente**. T062 permanece
sin marcar por falta de evidencia integral de bindings y caché en la aplicación;
la revisión de la decisión de destino ya fue resuelta por el solicitante.
Los apartados iniciales conservan el antecedente; la continuación al final
registra versiones, comandos y resultados nuevos. Node no sustituye workerd.

## Descripción y puertas comprobadas

T062 permite iniciar revisión estática sin dependencias. Para aprobar destino
requiere evidencia de servidor/dependencias/runtime y coherencia de caché.
El usuario autorizó ahora un spike local, manteniendo Express, ocho módulos y
modo local, sin conectar servicios, leer archivos privados o ejecutar SQL.
T005/T006/T034 se conservaron pendientes y no se intentaron ni se saltaron.

Checklist de calidad: requirements.md 16/16, sin modificar sus marcadores.
No hay archivo de extensiones ni hooks que despachar.

## Implementación aislada del spike

Archivos en [spikes/t062-workers](../../../spikes/t062-workers/README.md):
worker.ts adapta la fábrica Express existente a httpServerHandler;
check.mjs genera bundles, prueba Node y busca workerd local;
deny-egress.mjs atiende globalOutbound sin internet. No se importan server.ts
ni el cargador de archivos en Worker, ni se implementan otras tareas.

El proceso Worker previsto recibe solo entorno reducido y binding sintético,
con socket loopback y sin servicios de red externa o disco del repositorio.
La configuración capnp generada **no ha sido validada por workerd**. No es una
configuración de despliegue y no se debe usar como prueba de seguridad runtime.

## Herramientas e inventario

| Elemento | Estado observado |
| --- | --- |
| Node / npm | v24.19.0 / 11.17.0. |
| Express | 5.3.0, única dependencia runtime directa de la API. Árbol transitivo revisado con npm ls offline. |
| esbuild | 0.28.2 ya disponible; usado sin instalar paquetes ni modificar lockfile. |
| Workers tooling | Sin comandos wrangler/workerd ni paquetes wrangler/miniflare/workerd locales. Consultas del caché npm sin resultados y búsqueda de workerd en _npx sin coincidencias. Ruta npm global informada no existe. |
| SDK Supabase / Swagger | No instalados/fijados en la API actual; su compatibilidad real sigue pendiente. No se instalan para suplir T002/T049. |
| Módulos de negocio | Esqueleto conservado; salud técnica y 404, sin login/productos/solicitudes implementados. |

Dependencias transitivas incluyen body-parser 2.4.0, router 2.3.0,
path-to-regexp 8.4.2, send 1.2.1, serve-static 2.2.1, debug 4.4.3 y qs 6.17.1.
El bundle registra 146 entradas. Sus importaciones externas incluyen async_hooks,
buffer, crypto, fs, http, net, path, querystring, stream, string_decoder, tty, url,
util, zlib y variantes node:, además de cloudflare:node y supports-color opcional.
Que el bundler las deje externas no demuestra soporte en workerd; algunas rutas
de Express usan capacidades de filesystem/stream que requieren comprobación real.

## Comandos y resultados

| Comando/verificación | Resultado |
| --- | --- |
| node --check de check.mjs, deny-egress.mjs y worker.ts | Sintaxis sin errores; no equivale a typecheck Cloudflare/runtime. |
| npm ls --workspace @unimarket/api --omit=dev --all --offline | Árbol local revisado, sin acceso a registro ni instalación. |
| npm cache ls para workerd, miniflare, wrangler; búsqueda local | No se encontró runtime utilizable. No se usó npx ni descarga. |
| node spikes/t062-workers/check.mjs dentro del sandbox | Bloqueo inicial de esbuild por spawn EPERM. |
| Mismo comando con permiso fuera del sandbox | Bundle correcto, smoke Node correcto; runtime Workers bloqueado por workerd no disponible. |
| node scripts/check-architecture.mjs | Ocho módulos, 32 capas y diez archivos TypeScript revisados. |

Salida segura observada de la prueba:

```text
T062 BUNDLE: PASS; existing Express factory bundled; server/file configuration excluded.
T062 NODE_SMOKE: PASS; loopback health/404 and privacy headers. Not a Workers result.
T062 WORKERS_RUNTIME: BLOCKED; local workerd unavailable. No download, deployment, external connection or SQL.
```

El runner asigna código 2 al bloqueo; la ejecución bajo PowerShell/tool reportó
salida no cero (1). El resultado estructurado es blocked-runtime-unavailable,
targetApproval=false. No se interpreta como prueba de Workers aprobada.

Smoke Node: GET health 200 y JSON esperado; GET inexistente 404 y JSON esperado;
no-store en ambos y ausencia de x-powered-by. Son siete aserciones HTTP sobre
la fábrica actual, sin endpoints de negocio ni llamadas remotas.

Generados ignorados en spikes/t062-workers/dist: bundles, capnp y result.json.
SHA256 del bundle Worker de esta ejecución:
f2f700b53df7361ec4539f7043879987ec8450bada7eb2f7ed674b9c7ff54b16.

## Incompatibilidades y cambios necesarios antes de aprobar

Estado histórico de la primera revisión; la continuación siguiente actualiza
la disponibilidad de runtime y la comprobación del SDK, sin aprobar producción.

1. **Entrada de servidor:** el actual server.ts usa listen con host y señales
   SIGINT/SIGTERM. No se utiliza sin cambios como Worker; se necesita adaptador
   de entrada/ciclo de vida compatible. El spike solo reutiliza createApp.
2. **Configuración:** el cargador local importa fs, parseEnv y resolución de ruta
   de archivo. Mantenerlo en modo local y separar validación pura/inyector de
   bindings Worker, sin lectura de archivos. Este spike no implementa ese cambio.
3. **Runtime y dependencias:** aportar workerd local compatible; comprobar fecha
   2026-11-25, compatibilidad Node, createRequire del bundle y APIs externas.
   No se ha ejecutado el capnp ni el adaptador httpServerHandler en este entorno.
4. **Dependencias futuras:** volver a evaluar SDK Auth/PostgREST y Swagger cuando
   estén fijados; salud técnica no acredita Auth, RLS, PostgreSQL ni configuración
   comercial. No sustituir PostgreSQL por D1 ni importar SDK en dominio.
5. **Caché multiinstancia:** memoria de un isolate no es caché compartida coherente.
   Falta validar coordinación/invalidation o bypass seguro según ADR-11. Este
   spike no implementa T053/T054 ni un proveedor de caché.
6. **Capacidad/costos:** CPU, memoria, subpeticiones, cold starts, TLS/CORS y costos
   del destino siguen sin medición/cotización. No se ejecutó k6 ni prueba cloud.

Para reintentar: proporcionar un ejecutable workerd local compatible y ejecutar
el comando del README, sin descargar/publicar automáticamente. Si no hay runtime
disponible bajo estas restricciones, mantener T062 pendiente. Incluso si el probe
técnico pasa, revisar las dependencias restantes antes de aprobar destino.

## Integridad y límites

No se modifican app.ts, server.ts, configuración actual, package.json ni lockfile.
El modo local y las capas permanecen; no hay módulos nuevos de negocio, SDK,
Jest, Pages, migraciones o datos remotos. No se lee .env ni !.env.example, no se
imprimen valores privados y no se ejecuta SQL, incluido SQL efímero. No se ejecutan
check:supabase, preview:mvp, npm test o verify. Solo loopback para smoke técnico.

Traza: C1/C2/C7, ACC-S2-09; soporte ACC-02/06/11,
RF-03→HU-02→CA-03, RF-06→HU-03→CA-06, RF-07→HU-04→CA-07,
RF-22→HU-13→CA-22. Ningún CA comercial se considera completado.

## Continuación T062 — runtime Windows ejecutado (2026-11-25)

Autorización: resolver runtime local y probar el spike, sin despliegue, Supabase,
SQL o lectura de archivos privados. Checklist 16/16 PASS; sin hooks before/after.

### Versiones y aislamiento

workerd 1.20261125.1 fijado en manifiestos independientes del spike; binario
@cloudflare/workerd-windows-64 de la misma versión. Ejecutable informa
workerd 2026-11-25. Node24.19.0, esbuild 0.28.2, Express 5.3.0, SDK Supabase
2.118.0 y sus auth/functions/postgrest/realtime/storage-js 2.118.0 fijados
en el lock raíz existente. El bundle incluyó 193 entradas de fuentes; imports
externos incluyen cloudflare:node y APIs Node fs/path/http/net/streams/crypto.
Su carga y los caminos técnicos probados pasan; no se certifica toda API transitiva.

Runtime config: fecha 2026-11-25, nodejs_compat explícito, binding sintético,
socket solo 127.0.0.1, globalOutbound conectado al Worker de denegación, sin
servicio de red, disco del host, D1 ni Supabase. Se conserva ambiente reducido
sin credenciales ni NODE_OPTIONS heredados. No se instala Wrangler; se evita su
carga automática de configuración/entorno. No se ejecuta postinstall de workerd.

### Comandos y resultados nuevos

1. npm view workerd version engines optionalDependencies --json --fetch-retries=0 --fetch-timeout=10000:
   intento sandbox ENOTCACHED; consulta aprobada a npm devuelve 1.20261125.1,
   Node >=16 y binario Windows x64 de igual versión.
2. npm install --prefix spikes/t062-workers --workspaces=false --ignore-scripts --no-audit --no-fund --engine-strict:
   descarga aprobada al registro npm; dos paquetes añadidos. Lockfile del spike
   registra integridades. Manifiestos raíz conservados.
3. Primer intento local del helper: fallo genérico en etapa build dentro del
   sandbox; no produjo prueba de runtime. Se corrigió la ruta del ejecutable a
   bin/workerd.exe y se repitió fuera del sandbox con aprobación.
4. node spikes/t062-workers/check.mjs --workerd E:\UniMarket\spikes\t062-workers\node_modules\@cloudflare\workerd-windows-64\bin\workerd.exe:
   salida 0, BUNDLE PASS, NODE_SMOKE PASS y WORKERS_RUNTIME PASS. Primera
   ejecución real verificó rutas técnicas; repetición final añadió egress/SDK/crypto.
5. npm run typecheck: web/API correctos. node scripts/check-architecture.mjs:
   ocho módulos, 32 directorios de capas, diez archivos TypeScript revisados.
6. git check-ignore confirma node_modules del spike y dist/result.json ignorados.
   git diff --check sin errores. Hashes del código/configuración y SQL conservados.

### Matriz observada en workerd, sin servicios externos

| Comprobación | Resultado real | Límite |
|---|---|---|
| GET /api/v1/health | 200, cuerpo status ok, no-store, sin x-powered-by | Liveness técnico; no readiness de negocio |
| GET /api/v1/not-implemented | 404, not_found, no-store | No endpoints comerciales |
| GET /__viability/egress | 200 con denied=true; fetch a dominio sintético recibió 503 del Worker deny-egress | No servicio network configurado; no petición a internet/Supabase |
| GET /__viability/dependencies | sdkMockTransport=true y webCrypto=true | SDK ejecutó una consulta con fetch simulado y respuesta vacía; no Auth/JWT/RLS real |
| WebCrypto | digest SHA-256 de texto sintético, longitud 32 bytes | No demuestra validación completa de JWT |

Resultado generado seguro: spikes/t062-workers/dist/result.json (ignorado).
workerRuntime=pass-technical-probe-only, egress/SDK/WebCrypto=pass y
targetApproval=false. SHA256 del bundle final:
235c4ff31cf06eacf2a46e009f559710dece5dd4ad0c0d7c84062940158b806b.
El helper cierra el proceso hijo al terminar. No se publica artefacto ni servicio.

### Veredicto y pendientes que no se cierran

El bloqueo de runtime ausente está resuelto. Compatible en los caminos técnicos
probados bajo workerd; destino de la API completa **condicionado/no aprobado**.
T062 queda sin marcar, porque su aceptación exige evidencia suficiente de las
dependencias efectivas y revisión explícita. Falta validar login/identidad/RLS,
configuración por bindings equivalente al modo local, adaptadores/rutas futuras,
Swagger cuando se incorpore, fallos/timeouts, ciclo de vida y coherencia de caché
multiinstancia o bypass seguro. No hay medición cloud de CPU/memoria/cold starts,
subpeticiones/costos ni TLS/CORS/orígenes aprobados. No se promete despliegue.

La fábrica createApp se conserva; server.ts con host/señales no se reutiliza
como entrada Worker. La entrada del spike queda aislada; monolito/capas y modo
local no cambian. No se adopta D1, no se programan T053/T054 ni funciones de negocio.

Fuentes oficiales contrastadas: [node:http y httpServerHandler](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/)
y [Express en Workers](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/).
Se conserva compatibilidad explícita y se verifica en runtime; no se copia la
base D1 del tutorial. Solo descarga npm/documentación pública durante preparación.

Integridad: package.json/lock raíz, app.ts, server.ts, cargador, SQL y backlog
con hashes idénticos antes/después. Archivos cambiados: package.json/lock propios
del spike, worker.ts/check.mjs/README, esta evidencia y estado documental en tasks.md.
No se leen .env ni el literal protegido; no se ejecutan SQL/preview, tests remotos
ni despliegues. T005/T006/T034 y los demás estados siguen intactos.

## Revisión completa de criterios T062 — 2026-11-26

Autoridad: el solicitante aprueba Pages/CDN, API Express en Workers y CI/CD con
GitHub Actions. La decisión de destino queda **resuelta**, sin autorizar despliegue.
La enmienda 1.2.0 de la constitución y las fuentes SDD/arquitectura/Spec Kit
registran esa elección. Las menciones anteriores a falta de aprobación son
antecedentes; no constituyen el bloqueo actual. No se reduce la aceptación técnica.

### Correspondencia con todos los criterios de la tarea

| Criterio T062 | Evidencia revisada/producida | Estado actual |
|---|---|---|
| API única Express, ocho módulos y cuatro capas | createApp original importado por entrypoint aislado; chequeo arquitectónico y tipos correctos; ningún módulo comercial nuevo | PASS local |
| Inventario runtime/transitivas/SDK fijados | dependencies.md del spike enumera 78 paquetes/versiones del cierre obligatorio Express 5.3.0 y SDK 2.118.0; workerd 1.20261125.1 y lock propio. Swagger no instalado: reauditar al incorporarse, no suponer compatibilidad | PASS inventario actual, reserva futura explícita |
| listen con host y señales | server.ts sigue local e intacto; Worker usa createServer/createApp y httpServerHandler, sin importar arranque Node o registrar señales. Salud/404 se verifican en workerd | PASS para fábrica/entrypoint del spike; adaptación de composición real pendiente |
| Configuración/bindings sin archivo privado | Cuatro servicios workerd: dos con binding sintético, uno ausente y otro inválido. Ambos negativos devuelven 503/no-store sin iniciar recorrido | PASS spike; falta adaptador real de configuración de aplicación |
| APIs Node y require shim | Bundle real con 193 fuentes y builtins externos registrados; Express y SDK cargan en workerd. No se certifican ramas no ejercitadas de fs/net/streams | PASS caminos probados, cobertura parcial explícita |
| fetch/WebCrypto/SDK | Egress a servicio deny; consulta PostgREST y getUser con transporte simulado, JWT sintético inválido y fallo de conexión. SHA-256 nativo correcto; sin Supabase real | PASS técnico local |
| httpServerHandler, flags y fecha | workerd 2026-11-25; compatibilityDate 2026-11-25 y nodejs_compat explícito; health/404/no-store/x-powered-by comprobados | PASS workerd, no sustitución por Node |
| Límites | Revisados límites públicos y efecto del bundle/memoria/subpeticiones; no se acredita consumo cloud por timings de laptop | Revisión documental realizada; capacidad operativa no medida |
| Costos | Revisados factores de facturación, sin contratar plan ni afirmar costo mensual medido | Revisión documental realizada; presupuesto operativo pendiente |
| Caché multiinstancia/coordinación o bypass seguro | Dos isolates independientes devuelven before/after y contador 1→2 por isolate, cero lookups. Es un endpoint técnico con fuente doble, no el puerto de catálogo real | **PARCIAL: bloqueo técnico de cierre** |
| Revisión explícita del destino | Instrucción expresa del usuario del 2026-11-26 | RESUELTA como decisión, no como pase automático de pruebas |

### Bloqueo exacto de cierre, sin añadir trabajo de otras tareas

**T062-BYPASS:** todavía no existe composición de catálogo/caché de la aplicación
que permita demostrar que la única API en Workers omite o coordina su caché
de aplicación ante múltiples instancias. El endpoint técnico prueba un patrón
de bypass con doble, no esa integración. T053 depende de T018 (pendiente); no
se implementan T018/T053/T054 dentro de T062 ni se elimina esa dependencia.
La configuración de bindings comercial también permanece sin adaptar/probar:
el binding técnico no valida el esquema real de configuración de la aplicación.

La selección de Workers ya está aprobada y el runtime está disponible: esos
dos puntos **no son bloqueos**. Tampoco se exige ejecutar integración remota
T035–T039 para este spike, ni resolver el bloqueo aplicando SQL. La aceptación
técnica parcial no permite marcar T062 completa. La aprobación de destino no
autoriza cambiar la arquitectura ni trasladar persistencia a D1.

### Pruebas nuevas y comandos

- Comando final: node spikes/t062-workers/check.mjs --workerd E:\UniMarket\spikes\t062-workers\node_modules\@cloudflare\workerd-windows-64\bin\workerd.exe
- Primer intento sandbox: fallo en etapa build; reintento aprobado fuera del
  sandbox permitió iniciar esbuild/workerd. Primer ensayo ampliado falló en
  sdk-failure-doubles: el SDK reintentaba GET y excedía el timeout local de 1,5 s.
  Se comprobó su implementación instalada y se usó retry(false) únicamente en
  el doble de fallo. No se modifica la política de reintentos de la aplicación.
- Repetición corregida y ejecución final: salida 0, BUNDLE PASS, NODE_SMOKE PASS
  y WORKERS_RUNTIME PASS. Node es control separado; todas las comprobaciones
  de Worker se hicieron en workerd. Etiquetas seguras identifican el check sin
  mostrar cuerpo de errores del SDK ni valores de entorno.
- Bindings ausente/incorrecto: 503/no-store en cada servicio. SDK simulado:
  invalidAuthDenied=true, connectionFailureNotSuccess=true. Dos isolates:
  revision before y after en cada uno, sourceReads 1 y 2, cacheLookups 0.
  Cada respuesta técnica conserva no-store. Egress, SDK feliz y WebCrypto pasan.
- npm run typecheck: PASS web/API. node scripts/check-architecture.mjs: PASS,
  ocho módulos/32 directorios de capas/diez archivos TypeScript. Inventario por
  lectura del lock raíz: 78 paquetes runtime obligatorios, sin consultas remotas.

Resultado seguro generado en dist/result.json, ignorado: targetDecisionApproved=true,
deploymentAuthorized=false, technicalAcceptance=partial, workerRuntime=
pass-technical-probe-only, bindings/fallos SDK=pass y bypass de dos isolates=
pass-not-production-cache-validation. Bundle final SHA256:
d545df05be950422800056639479cad1874890b9b44d7a7fb6b23d69d4e170b2.

### Límites y costo revisados, no medidos

[Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/),
consultados 2026-11-26: memoria publicada 128 MB por isolate, conexiones salientes
simultáneas limitadas y CPU/subpeticiones sujetas al plan. El bundle técnico no
prueba margen del backend completo ni capacidad de carga. Las lecturas de Auth,
habilitación y revalidación de catálogo consumen subpeticiones; no asumir que
una caché con revalidación elimina ese costo. Revisar tamaño del artefacto final,
arranque, CPU, memoria y límites efectivos antes de desplegar.

[Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/),
consultado 2026-11-26: facturación depende de plan, peticiones y CPU; Paid anuncia
mínimo USD 5/mes. No se contrata, calcula presupuesto real o acredita costo con
un probe local. Dominio, Supabase y servicios adicionales requieren evaluación
separada. No se afirman SLA, cold starts o capacidad mensual no medidos.

### Estado conservado

Solo continúa T062. No hay despliegue, conexión Supabase, SQL ni lectura de .env
o del literal protegido. RF/HU/CA, backlog y fuentes funcionales originales
conservados. T005/T006/T034 y demás checkboxes intactos; T062 **pendiente** por
los dos límites técnicos de integración descritos arriba. Enlaces/hashes y
privacidad se verifican al cierre; sin hooks before/after. Parada aquí.

## Avance local posterior a T027–T033 — 2026-11-26

Ahora existe composición real: el spike crea createApp con puertos sintéticos,
routers/casos reales y caché real M02. Se añadió probe de catálogo compuesto,
no se repitió únicamente el probe técnico anterior. assertApi se actualizó al
contrato 404 estructurado real, sin cambiar comportamiento comercial.

Comando: node spikes/t062-workers/check.mjs --workerd
E:\UniMarket\spikes\t062-workers\node_modules\@cloudflare\workerd-windows-64\bin\workerd.exe

Salida 0 en workerd 2026-11-25, nodejs_compat, dos isolates. Por isolate: tres
lecturas reales del puerto de catálogo (before/before/after), DTO vigente en cada
respuesta, no-store, inválido 401/deshabilitado 403 sin nuevas lecturas. Caché de
la composición se revalida con fuente por actor; no se prueba persistencia remota.
SDK/WebCrypto/egress denegado y bindings técnicos negativos siguen correctos.
Node smoke permanece control separado, nunca prueba sustitutiva de Workers.
Bundle: 215 entradas, SHA-256
777596f358ad13d8606feab75ee62d00b6ba135bb3b6c82d00628b321ee5b033.

**T062 permanece pendiente**. El probe nuevo no valida el adaptador de bindings
comerciales real ni el recorrido completo de escrituras/solicitudes/fallos con
SDK dentro de Workers. No demuestra invalidación distribuida por escrituras,
TTL/límites/reinicio/coherencia integral o margen de recursos del backend final.
Las pruebas de catálogo anteriores superan parcialmente T062-BYPASS; no cierran
todos los criterios ni trasladan la elección de destino a aprobación técnica.
Pendiente trabajo técnico local adicional y revisión; no requiere ni autoriza
conexión remota para hacerlo. No desplegado, sin archivos privados/SQL/servicios.


## Continuación exclusiva T062 — workerd sin sockets (2026-11-27)

Aplicación del flujo speckit-implement limitada a T062. Se revisaron tarea,
ACC-S2-09, plan y ADR-11; sin dependencias para iniciar, cierre sujeto a evidencia
suficiente del backend y dependencias fijadas. Sin hooks de extensión. T056/T057
no se repiten. No se ejecuta el runner histórico con loopback.

### Cambios y aislamiento

- Composición API: transporte fetch inyectable con valor predeterminado original;
  cliente público admite el mismo transporte sin recibir JWT del visitante.
- worker-bindings.ts: valida únicamente URL HTTPS y clave publicable por bindings;
  errores con nombres, sin valores. No importa archivos de configuración. La
  composición Worker pasa catalogCache:null: bypass explícito, sin instancia de
  caché local. Node mantiene configuración, listen/host/señales y caché originales.
- application.ts, application-probe.ts, socketless-tests.ts y check-socketless.mjs
  quedan aislados en el spike. Se usa Express real, casos y adaptadores SDK reales;
  solo el transporte SDK devuelve respuestas fijas en memoria. No se preparan
  cuentas, fixtures persistidos ni datos remotos. No demuestra persistencia o RLS.
- workerd test usa compatibilityDate 2026-11-25, nodejs_compat, sockets=[], sin
  servicio network, discos enlazados ni variables privadas heredadas. Las llamadas
  a bindings y al outbound de denegación son dispatch interno, sin conexiones.
  Los archivos generados se guardan en dist/socketless ignorado por Git. No se
  guardan streams completos del runtime; solo resultado y diagnósticos reducidos.

### Comandos y resultados reales

| Verificación local | Resultado |
|---|---|
| workerd test --help | Salida 0; confirma handlers test sin iniciar servidor |
| node spikes/t062-workers/check-socketless.mjs, primer ensayo | Salida 1, local_assertion: la prueba esperaba 404 sin identidad, pero el guard real responde antes. Se corrigió solo la prueba para consultar la ruta inexistente con identidad simulada habilitada |
| Mismo runner, ensayo corregido | Salida 0, 147 aserciones |
| Mismo runner, verificación final con desenlace rechazado añadido | **Salida 0, 163 aserciones**, workerd 2026-11-25; no Node como sustituto |
| node node_modules/typescript/bin/tsc --noEmit -p apps/api/tsconfig.json | Salida 0 |
| node scripts/check-architecture.mjs | Salida 0; ocho módulos, 32 capas, 35 archivos TypeScript |

No se ejecutaron suites generales que pudieran abrir listeners o SQL. esbuild
valida el bundle del spike; el typecheck anterior cubre el código fuente API,
no equivale a validar todos los tipos de plataforma de una configuración cloud.

### Matriz de aceptación actualizada

| Aspecto | Evidencia nueva | Límite / estado |
|---|---|---|
| Monolito/capas/SDK fijado | Express 5.3.0, Supabase 2.118.0; composición real en workerd; chequeo arquitectónico | PASS caminos probados; ocho módulos intactos |
| Entrada y bindings reales | httpServerHandler/createServer sin listen/señales/fs; dos isolates válidos, dos negativos; bindings ausentes/inválidos producen 503/no-store | PASS local; no bindings cloud configurados |
| API con SDK | Salud, 404 con identidad, sesión inválida 401, deshabilitado 403, fallos 403 del proveedor convertidos en 503 sin cuerpo privado | PASS simulado; no autentica usuarios reales |
| Catálogo T069 | Listado/detalle públicos con siete campos exactos; JWT inválido no bloquea consulta pública ni se reenvía a vista; revisiones before/after en ambos isolates | PASS transporte simulado; filtro/RLS SQL no se ejerce |
| Producto | Entrada 1.231 rechazada sin inserción SDK; 1.230 normalizado a 1.23 y 201; solo cinco campos enviados | PASS local en runtime Workers |
| Solicitudes y decisiones | Autocompra 403, envío 201, repetición 200 sin segunda inserción, tercero 404, comprador no decide, vendedor acepta/rechaza, repetición estable y conflicto 409 | PASS secuencial; no prueba concurrencia ni RLS real |
| Bypass / privacidad | Caché desactivada en composición Worker, proyección pública sin caché y con lecturas nuevas; no-store en respuestas probadas, sin x-powered-by ni marcador privado. Solicitudes nunca pasan por caché | PASS bypass para composición candidata; no prueba caché distribuida ni CDN |
| Dependencias efectivas | Bundle real de 219 entradas; fecha/flag/require shim cargados en workerd, sin server/cargador/node-docs | PASS en rutas ejercitadas; no certifica APIs transitivas no ejercitadas |
| Swagger/archivos | swagger-ui-dist 5.36.0 fijado; montaje Node actual usa fs y sendFile | **Pendiente** empaquetar/adaptar y verificar OpenAPI/Swagger/assets en workerd; no se incluyó ese router |
| Fallos y ciclo de vida | Errores de configuración/denegación del proveedor probados | **Pendiente** transporte que lanza error, timeout/cancelación, cuerpos límite y reinicio de isolate; no extrapolar desde 403 simulado |
| Límites/costos | Revisión documental histórica conservada | Sin mediciones de recursos/carga/cloud ni presupuesto operativo aprobado; no repetidos T056/T057 |

SHA-256 del bundle de aplicación probado:
c833ad21a7a387e9fbf7db2b1c433d9bd8a9c3ad3917b87f81fa1b3f1455527a.
No confundir con la candidata SQL, que conserva sin cambios:
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

### Veredicto y siguiente trabajo

T062 **parcial**, sin cambiar checkbox ni conteo 49/69. Los bloqueos antiguos
por inexistencia de composición, bindings de aplicación o posibilidad de bypass
quedan superados para la composición candidata probada. Faltan las ramas técnicas
indicadas y la compatibilidad del montaje Swagger actual antes de declarar
aceptación integral. No exige SQL ni cierre de T034 para continuar esas pruebas.

Siguiente trabajo local habilitado: continuar T062 con empaquetado/servicio de
OpenAPI/Swagger sin fs de host y pruebas de errores/ciclo de vida en este mismo
runtime sin sockets. T054 permite preparación local, pero su cierre integrado
espera T036; no se inició. No hay nueva pantalla habilitada: T038 espera T037
precedida por T034–T036, y T039 espera T038. T063 conserva límites externos de
configuración HTTPS/orígenes/controles cloud; no se declara desbloqueada por este
probe. Sin cambio en otros estados, RF/HU/CA ni backlog de 47 RF.

No se leyeron archivos privados de entorno, ejecutaron SQL/dry-run/HTTP remoto,
conexiones de loopback, carga k6, aprovisionamiento, despliegue o limpieza.
T034 permanece pendiente. No se modifica la candidata, los manifiestos ni locks.

Cierre documental local: git diff --check de app.ts sin errores (aviso de normalización CRLF); git check-ignore confirma dist/socketless/result.json y node_modules del spike ignorados. Conteo por IDs: 69 tareas, 49 marcadas; T062 y T034 sin marcar. Hash SQL confirmado al cierre.


## Cierre posterior T062 — Swagger y transporte (2026-11-27)

Se revisaron tasks/spec/plan, contrato HTTP, constitución, ADR-11 y esta evidencia.
Prerrequisitos Spec Kit correctos: funcionalidad 002-first-delivery. Checklist de
requisitos 16/16 PASS; sin extensiones/hooks. El alcance es exclusivamente T062,
sin repetir T056/T057, abrir pantallas o ejecutar otras tareas comerciales.

### Implementación y comprobación

El router compartido createOpenApiDocs admite dos proveedores: directorio Node
original o mapa tipado de los dos assets admitidos. Node conserva sendFile; el
spike Worker usa exclusivamente strings incorporados al bundle. No se importa
node-docs, server ni el cargador de archivos privados. La fábrica Worker recibe
ese router por composición, con Express, capas y módulos originales intactos.

El build incorpora el contrato OpenAPI validado y los archivos exactos instalados
de swagger-ui-dist 5.36.0. No hay CDN ni lectura del host en runtime. En dos
isolates por proceso se comprueban documento JSON, CSS, JS y sus SHA-256, HTML
/api/docs y /api/docs/, tipos MIME, no-store, CSP, nosniff y bootstrap local con
validatorUrl:null, persistAuthorization:false, queryConfigEnabled:false y envío
interactivo desactivado. Un asset fuera de la lista no se sirve (404 tras pasar
el guard de identidad de la API). No se prueba renderizado en navegador.

El transporte acotado es **exclusivo del spike**: 50 ms por fetch simulado hasta
headers; no modifica los reintentos ni timeouts de la API Node, no define política
operativa y no limita todo el recorrido SDK/lectura del cuerpo. Pruebas directas
verifican éxito/error, timeout con abort, señal ya cancelada y cancelación durante
la espera, descarte/cancelación de cuerpo tardío si el transporte ignora abort,
operaciones paralelas independientes y recuperación. Cada cierre deja cero
operaciones/timers activos y retira listener del caller mediante finally.

La API real compuesta sobre SDK simulado convierte error de transporte en Auth
y timeout en Auth/PostgREST público en 503 provider_unavailable/no-store sin
filtrar mensajes. Después vuelve a responder correctamente. Rechaza cuerpo de
70 KiB con 400 y cero nuevas inserciones SDK. Nada se transmite a Supabase ni
se aprovisionan cuentas, fixtures o datos persistidos; son respuestas de dobles
unitarios en memoria, no fixtures remotos.

### Comandos / resultados observados

| Comando local | Resultado |
|---|---|
| .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks | Salida 0, 002-first-delivery |
| node scripts/build-openapi.mjs | Salida 0, OPENAPI_BUILD_PASS, desde contrato vigente |
| node spikes/t062-workers/check-socketless.mjs, primer ensayo ampliado | Salida 0; 307 aserciones por proceso |
| Mismo comando final, con aserción adicional de cero inserciones ante cuerpo excesivo | **Salida 0; 315 por proceso, 630 en total**, dos procesos workerd nuevos |
| node node_modules/typescript/bin/tsc --noEmit -p apps/api/tsconfig.json | Salida 0 |
| node scripts/check-architecture.mjs | Salida 0: ocho módulos, 32 capas, 35 archivos TypeScript |

Cada ejecución del runtime usa workerd 2026-11-25 (paquete 1.20261125.1), fecha
2026-11-25 y nodejs_compat. Son dos procesos secuenciales e independientes; las
mismas comprobaciones exigen contadores vacíos al iniciar y producen los mismos
resultados tras mutaciones simuladas del primero. Esto verifica reinicio local
del runtime, no un mecanismo cloud de despliegue/evicción. sockets=[] y servicio
outbound de denegación interna se mantienen, sin servicios de red ni discos
montados. Streams del runtime solo en memoria, sin guardar logs completos.

Artefacto final: 222 entradas, 4 184 911 bytes, gzip local 1 000 236 bytes.
SHA-256 del bundle de aplicación:
2701247579b3574ed45f32a696a0264535c87f17732561ea275f6801c88f317d.
CSS: 205 828 bytes, SHA-256
7eb9f5a125e4bc9b3f0b71869b66d1a3d7c501f972f53d44ef91c2ae6c5bda5e.
JS: 1 806 268 bytes, SHA-256
b164c5a22535e40dae08c00271674a67e437ec195098c55fcedf8ffac7ac3c88.
El gzip local no equivale a tamaño de upload aceptado ni consumo CPU/memoria cloud.
Resultado ignorado: dist/socketless/result.json, technicalAcceptance=
local-viability-verified-cloud-unverified, deploymentAuthorized=false.

### Revisión final de criterios y veredicto

| Criterio de T062 / ACC-S2-09 | Resultado y límite |
|---|---|
| Una API Express, ocho módulos/cuatro capas | PASS: composición, chequeo de imports y tipos; no microservicios/D1 |
| Dependencias fijadas, Node APIs, SDK y Swagger | PASS en rutas de aplicación/documentación ejercitadas; inventario actualizado. No garantiza APIs transitivas que UniMarket no utiliza |
| listen/host/señales/configuración | PASS: entrypoint Node intacto; Worker usa httpServerHandler/createServer y bindings validados, sin cargador local |
| fetch/WebCrypto/fecha/flags | PASS en workerd: SDK sobre transporte en memoria, SHA-256 nativo de recursos, fecha/flag explícitos |
| Caché multiinstancia o bypass seguro | PASS por bypass explícito en composición Worker; pruebas de catálogo vigente y dos isolates. No implementa caché distribuida ni acredita CDN |
| Fallos/timeout/ciclo de vida | PASS en condiciones simuladas descritas, incluyendo reinicio del proceso; política operativa de deadlines todavía por definir antes de despliegue |
| Límites/costos | Revisión documental histórica conservada y tamaño local medido; consumo, plan, presupuesto y margen cloud no medidos, no se prometen |
| Destino y revisión explícita | Destino previamente aprobado por usuario. Este cierre solo acepta el informe de viabilidad local; no autoriza ni acredita publicación |

**T062 completa en alcance de revisión/prueba local**, con veredicto
**compatible en los caminos probados, condicionado para operación**. No quedan
los pendientes locales enumerados en la sección anterior. Su definición no
exige conectar Supabase: las comprobaciones reales de Auth/persistencia/RLS
siguen pendientes en T034–T039, sin desplazarlas ni cerrarlas mediante dobles.
T054 conserva su cierre integrado pendiente; T055/T063–T065 conservan sus
verificaciones externas. CPU/memoria/cold starts/subpeticiones, CORS/TLS/orígenes,
plan y costo efectivos se verificarán antes de operar, no se deducen del spike.
No se extrapola capacidad de usuarios ni se ejecuta k6.

Conteo actualizado: **50/69**; solo cambia el checkbox de T062. Se conservan
54 RF, 29 HU, 54 CA, 21 ACC y backlog de 47 RF sin editar fuentes funcionales.
T034 continúa pendiente. No se ejecutan SQL, dry-run, conexiones, operaciones
remotas, cuentas/fixtures ni limpieza; no se leen archivos privados de entorno.
La migración permanece intacta, SHA-256:
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

Comprobaciones finales de cierre: node --check del runner y git diff --check acotado, salida 0; sin espacios finales en los doce archivos de esta intervención. Resultado generado ignorado por Git. Conteo verificado por IDs: 50/69, únicamente T062 pasa a completa; T034 pendiente. SHA-256 de la candidata reconfirmado idéntico al autorizado. Sin hooks de extensión.
