# T049 — Swagger UI local, completa

2026-11-26. Dependencias T048/T027 completas. Autorización explícita para una
obtención npm de swagger-ui-dist; no otras conexiones ni SQL.

Se ejecutó una vez npm install swagger-ui-dist@5 --save-exact --workspace
@unimarket/api --registry=https://registry.npmjs.org --ignore-scripts --no-audit
--no-fund --prefer-offline --logs-max=0: salida 0, dos paquetes añadidos.
Versión exacta 5.36.0 en apps/api/package.json y package-lock.json, con integridad
del lock. Transitiva obligatoria @scarf/scarf 1.4.0; scripts desactivados, no se
ejecutó telemetría. No se sirvió esa transitiva al navegador ni se usó CDN.

build-openapi valida YAML canónico con el perfil Python instalado y genera JSON
local ignorado por Git. prebuild/predev lo regeneran. NodeDocs separa filesystem
y resolución de recursos Node del núcleo/composición compatible con Worker.
server.ts inyecta el router en la API única; el spike no importa NodeDocs.

Rutas: /api/openapi.json y /api/docs, init.js y dos assets permitidos (bundle/CSS)
desde node_modules. CSP limita conexiones al mismo origen; no-store, nosniff,
validatorUrl:null, persistAuthorization:false, queryConfigEnabled:false,
supportedSubmitMethods:[] y tryItOutEnabled:false. La vista no concede negocio.

Verificaciones: compilación API correcta; test:jest 649/649, 12 suites, con prueba
Jest de esquema/HTML/configuración/assets reales. test:docs con Edge: salida 0,
1/1; renderiza ocho operaciones, ignora url externa en query, cero intentos de red
externos y almacenamiento de sesión vacío. Captura sintética:
test-results/t049-openapi-local.png. No tokens ni Supabase. Primer builder dentro
del sandbox no inició Python; repetición local permitida pasó, sin descargar nada.

Abrir http://127.0.0.1:3000/api/docs tras iniciar la API normalmente. Las pruebas
usaron una API aislada en loopback:5189 sin server.ts/cargador de entorno o SDK
activo. T049 completa; no acredita despliegue, RLS remota ni aprobación de T034.
