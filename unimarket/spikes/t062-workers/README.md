# T062 — spike local de Express en Workers

## Ejecución vigente sin conexiones — 2026-11-27

```text
node scripts/build-openapi.mjs
node spikes/t062-workers/check-socketless.mjs
```

Usa `workerd test`, no Node como runtime de validación. Configura `sockets = []`,
sin servicio network ni disco enlazado; los bindings de servicio despachan dentro
del runtime. El outbound apunta a un Worker local de denegación. No abre puertos,
no instala paquetes ni lee archivos de entorno. Ambiente del hijo reducido.

`application.ts` adapta la composición Express real mediante httpServerHandler.
`worker-bindings.ts` valida URL HTTPS/clave publicable desde bindings sin fs ni
process.env. El servidor Node conserva su arranque y caché local; este candidato
Worker desactiva la caché de aplicación expresamente. GET públicos siguen la
vista pública de T069 y no reciben el JWT del visitante.

`application-probe.ts` sustituye **solo el transporte del SDK** por respuestas
fijas en memoria. Sus controles y contadores no pertenecen a la API comercial.
No hay cuentas, fixtures persistidos, SQL ni verificación de RLS. Los verbos del
SDK no llegan a ningún servidor. `socketless-tests.ts` verifica bindings negativos,
dos isolates, catálogo, sesión, validaciones, solicitud idempotente y ambas
decisiones del vendedor con los routers/casos/adaptadores reales.

Salida sanitizada: `dist/socketless/result.json`, ignorada. Código 0 acredita
únicamente esta prueba local. Continuación final: Swagger empaquetado desde
swagger-ui-dist 5.36.0 y OpenAPI validado en build, servido por el mismo router
Express mediante strings, sin sendFile/fs del host en runtime. Se comparan hashes
de recursos servidos; no se ejecuta un navegador ni se acredita despliegue.

`bounded-transport.ts` y `transport-tests.ts` verifican errores, plazo límite,
cancelación previa/durante, respuesta tardía y recuperación/operaciones paralelas.
El plazo de 50 ms del transporte simulado es **solo del spike**, por llamada fetch
hasta recibir headers; no es una política de producción ni un límite global del
SDK incluyendo sus reintentos o lectura de cuerpos. No cambia el transporte Node.
La cancelación termina el caller incluso si el doble ignora abort; una respuesta
tardía se descarta y su body se cancela. No puede forzar a un proveedor no
cooperativo a detener trabajo externo; aquí no hay tal proveedor externo.

El runner inicia dos procesos workerd secuenciales con la misma configuración:
315 aserciones por proceso y contadores inicialmente vacíos. No confundir ese
reinicio real del runtime con un reinicio de infraestructura cloud. T062 cierra
como informe de viabilidad local **condicionada para operación**; RLS real,
orígenes/CORS/TLS, límites/costos efectivos y despliegue siguen sin acreditarse.
No se cambia la decisión de destino ni se autoriza publicación.

Los apartados siguientes y `check.mjs`/`worker.ts` conservan el **antecedente** de
probes con loopback y contrato anterior a T069. No ejecutarlos bajo la restricción
actual sin conexiones ni usarlos para certificar la composición vigente.

Prueba aislada de viabilidad, fuera del código de aplicación y del workflow.
Reutiliza `apps/api/src/composition/app.ts` sin modificar el entrypoint Node,
sin importar `server.ts` ni el cargador de archivos de entorno. No implementa
Auth, productos, solicitudes, caché, Pages, Jest ni otras tareas del sprint.

Comando desde la raíz, con dependencias ya instaladas:

```text
node spikes/t062-workers/check.mjs
```

Si el operador dispone de un ejecutable workerd local compatible, se puede indicar
su ruta mediante `--workerd LOCAL_EXECUTABLE`. El comando no usa npx, no instala
paquetes, no inicia sesión en Cloudflare ni lee archivos privados de entorno.

La prueba usa esbuild ya disponible para generar dos bundles en `dist/` (ignorado
por Git): la fábrica Express para smoke Node y un adaptador experimental
`httpServerHandler` para workerd. El smoke usa únicamente loopback, GET health/404
y headers no-store. No es un resultado de Workers ni prueba funcionalidades.

El runtime, si existe, recibe ambiente reducido, bindings sintéticos, cwd aislado
y configuración con socket loopback y globalOutbound a un Worker de denegación;
no hay servicio de internet, red externa, disco del repositorio, D1 o Supabase.
La configuración generada no se considera validada hasta ejecutarla con workerd.
No usar este spike como entrada de producción ni abrirlo mediante Tunnel.

Resultados seguros en `dist/result.json`; no contiene valores privados. Códigos:
0 = smoke y runtime técnico correctos; 1 = fallo de build/smoke/runtime; 2 = runtime
local no disponible. Un bundle correcto con código 2 es **prueba Workers bloqueada**.
Incluso un código 0 no aprueba la API comercial completa: SDK, Auth/RLS, Swagger,
configuración de bindings y coherencia multiinstancia siguen sujetos a revisión.

Fecha de compatibilidad propuesta del spike: 2026-11-25, cuya compatibilidad Node
debe verificarse con la versión efectiva de workerd. El require shim del bundle,
las APIs Node transitivas y `cloudflare:node` también requieren ejecución real.
No se modifica el package.json ni lockfile del proyecto para esta prueba.

## Runtime incorporado y probado — 2026-11-25

Se fija workerd **1.20261125.1** en el package.json/lockfile independiente de
este directorio. Los manifiestos raíz permanecen intactos. Instalar tooling
(única fase con acceso al registro npm), desde la raíz:

```text
npm install --prefix spikes/t062-workers --workspaces=false --ignore-scripts --no-audit --no-fund --engine-strict
node spikes/t062-workers/check.mjs --workerd E:\UniMarket\spikes\t062-workers\node_modules\@cloudflare\workerd-windows-64\bin\workerd.exe
```

Se omite el postinstall del wrapper workerd y se ejecuta directamente el binario
Windows instalado como dependencia opcional. Para otro directorio/plataforma,
pasar la ruta absoluta del binario correspondiente. No se instala Wrangler ni
se invoca su búsqueda automática de archivos de entorno o configuración cloud.

La configuración local generada fija fecha 2026-11-25 y nodejs_compat explícito.
Se verificaron health/404/no-store y ausencia de x-powered-by **en workerd**.
Además se comprueba egress denegado por globalOutbound, SHA-256 con WebCrypto
y SDK Supabase 2.118.0 con fetch enteramente simulado y datos sintéticos. Las
rutas `/__viability/*` solo existen en la entrada de este spike, no en la API.
No comprueban JWT real, Auth remota, RLS ni persistencia. No hay claves reales.

El runtime técnico pasó; T062 sigue pendiente de evidencia integral y revisión
explícita del destino. No usar el spike como backend productivo. Véase la
[evidencia actualizada](../../docs/testing/evidencias/sprint2-workers-viabilidad.md).

## Continuación del 2026-11-26

Destino Workers aprobado por instrucción expresa; despliegue no autorizado.
Se amplía el mismo comando con cuatro servicios workerd aislados: dos válidos,
uno sin binding y otro con binding inválido. Prueba 503/no-store para negativos,
fallo Auth/consulta con fetch dobles, y bypass técnico en dos isolates con
revisión sintética before/after y cero lookups. El doble de fallo usa retry(false)
para no confundir backoff del SDK con timeout de la prueba. No cambia reintentos
de aplicación. Inventario completo actual en [dependencies.md](dependencies.md).

Todos los caminos técnicos del probe pasan en workerd. La tarea sigue pendiente:
no existe aún composición comercial/bindings ni caché real donde probar bypass
o coordinación multiinstancia. No implementar T053/T054 para cerrar el spike.
La decisión aprobada no es pase de esos criterios ni permiso de despliegue.
