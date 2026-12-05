# Login local contra Railway: diagnóstico CORS

2026-12-04. Raíz E:/Marketplace-project-publication/unimarket, rama principal. Estado/diffs previos conservados. No se leyeron .env, tokens, cookies o claves. No se crea otra cuenta ni se ejecuta SQL o cambio de datos.

## Origen y destino confirmados

La usuaria confirmó:

- Origen de la pestaña Vite: `http://127.0.0.1:5173`.
- Endpoint afectado: `https://marketplace-project-production-91a162e6.up.railway.app/api/v1/session`.
- Por tanto, la base del cliente es ese mismo HTTPS terminado en `/api/v1`; no agregar `/session` a VITE_API_BASE_URL porque api-client ya lo añade. No se cambió su valor ni la validación.

Se observó además listener local 127.0.0.1:5173. No se inspeccionaron cabeceras Auth ni cuerpos de usuario. Los 200 de token/user son el reporte recibido de DevTools; no se repitieron esas operaciones.

## Causa y reproducción real acotada

`api-client.ts` envía Authorization, Content-Type application/json, credentials omit y redirect error. Al llamar desde Vite a otro origen, el navegador necesita preflight. La composición Node/Docker del repositorio no manejaba CORS: fue diseñada para frontend/API del mismo origen. El adaptador Workers tiene una política CORS propia, pero Railway ejecuta docker/server.mjs y no esa envoltura.

Se envió **una sola petición OPTIONS remota**, sin credenciales ni cuerpo, con Origin local y las cabeceras de preflight para GET/authorization,content-type. Resultado:

```json
{"scope":"unauthenticated_options_only","status":200,"exactOriginAllowed":false,"authorizationHeaderAllowed":false,"contentTypeHeaderAllowed":false}
```

Esto reproduce el bloqueo CORS actual aunque OPTIONS sea HTTP 200. No acredita el resultado posterior de GET session, habilitación, Auth/RLS ni Storage. No se envió GET session remoto ni una petición de escritura. No se guardaron cuerpos o cabeceras completas.

## Corrección local

Nuevo `apps/api/src/composition/development-cors.ts`; conectado en createApp y ambas entradas Node (server.ts y docker/server.mjs). Lista cerrada de orígenes locales exactos, sin wildcard, sin credenciales de cookies y sin habilitación automática de producción. Métodos/cabeceras de preflight restringidos, 204 antes de Auth, rechazo 403 de origen desconocido, ACAO en errores de Auth para el origen permitido y no-store/Vary. Mantiene el mismo host del sitio Railway sin emitir un permiso de lectura cross-origin. No afecta assets ni CORS Workers.

## Configuración manual necesaria en Railway

Solo si la operadora confirma que este servicio usa el entorno dedicado de **desarrollo**:

- `UNIMARKET_DEPLOYMENT_ENV=development`
- `UNIMARKET_DEV_CORS_ORIGINS=http://127.0.0.1:5173`

Son variables de runtime del backend, no VITE ni claves. No permiten automáticamente http://localhost:5173 ni otro puerto. Si se necesita otro origen, confirmar primero la URL exacta y agregarlo expresamente. No configurar una lista en el servicio productivo: producción conserva mismo origen y política actual. Si este dominio corresponde a producción, utilizar un servicio API de desarrollo, sin activar la excepción allí.

Estas variables requieren que el backend contenga el cambio. No se hace commit, push o redeploy en esta tarea. Después de la publicación revisada: OPTIONS de session debe ser 204, ACAO exactamente origen local y permitir Authorization/Content-Type; luego el login normal podrá mostrar el resultado real de session. Un 401/403 de la aplicación después de resolver CORS debe investigarse como Auth/membresía, no ocultarse con otro cambio CORS. Sin SQL ni cambios de permisos por este arreglo.

## Pruebas ejecutadas

- Build API: salida 0, TypeScript/OpenAPI correctos.
- `node --test tests/development-cors.test.mjs tests/api-smoke.test.mjs tests/architecture.test.mjs`: **15/15**, salida 0 (10 CORS y 5 regresión/composición/arquitectura). HTTP únicamente loopback; los puertos proveedores no pueden ejecutarse. Origen autorizado, rechazo de desconocido/localhost distinto/otro puerto/null, preflight cabecera/método inválido, falta de opt-in de desarrollo, 401 sin credenciales visible, mismo host y assets sin cambio.
- `npm run typecheck`: web/API salida 0.
- `npm run test:technical` con offlineEnvironment: **97/97**, salida 0. Incluye dobles de CLI/conectividad; no ejecuta SQL ni operaciones de Supabase. Se solapa con parte de las 15 pruebas; no sumar como casos únicos.
- `git diff --check`: salida 0.

Un primer lanzamiento del wrapper técnico apuntó a una ruta npm local inexistente y no ejecutó la suite. Se corrigió el lanzamiento usando npm instalado en Windows; la ejecución válida posterior es la indicada arriba. No se modificó ni instaló ninguna dependencia.

No se ejecutó verify completo en este bloque; no se atribuyen métricas de cobertura anteriores al middleware nuevo. El arreglo remoto queda pendiente de publicación/configuración y comprobación posterior; no se declara login real corregido ya en Railway. T034/corrida/hook/migraciones intactos.

## Archivos de este cambio

1. apps/api/src/composition/development-cors.ts (nuevo).
2. apps/api/src/composition/app.ts.
3. apps/api/src/composition/server.ts.
4. docker/server.mjs.
5. tests/development-cors.test.mjs (nuevo).
6. docs/architecture/05-docker-railway.md.
7. docs/testing/evidencias/cors-desarrollo-2026-12-04.md (nuevo).
8. docs/testing/evidencias/cors-desarrollo-2026-12-04.json (nuevo).

Sin cambios de frontend, manifiestos, variables existentes, candidata/migración SQL, tasks ni expediente/corrida T034. Sin commit/push/despliegue.


## Preparación selectiva para publicación, sin push

Se revisó rama principal y el índice inicialmente vacío. Los ocho archivos enumerados arriba forman el bloque CORS; los diffs de app.ts, server.ts, docker/server.mjs y arquitectura contienen únicamente este arreglo. Los archivos nuevos también se revisaron completos. CI, capturas y demás cambios de documentación quedan fuera del bloque.

Revalidación: build API salida 0 y 15/15 pruebas enfocadas (10 CORS + 5 composición/arquitectura), con HTTP solo loopback. Se comprueba además que deployment=development **sin lista** sigue sin habilitar CORS; la lista configurada para este caso solo permite http://127.0.0.1:5173, rechazando localhost, otro puerto y origen ajeno. La configuración admite otros loopbacks únicamente si se agregan expresamente; no se activan por defecto.

Única rama Railway conocida por confirmación previa de la usuaria: principal, servicio usado hasta ahora. No hay confirmación actual de un servicio API de desarrollo separado ni de su rama. No se cambia ninguna variable del servicio de la URL de producción ni se publica hasta identificar ese destino. El nombre production en el dominio no se usa como prueba de clasificación del servicio.

Commit propuesto: `fix(api): allow exact opt-in development CORS`. No se crea commit ni se hace push o despliegue en esta preparación; se prepara únicamente el conjunto revisado para el índice. No se seleccionan otros cambios del árbol. La prueba de aceptación remota posterior sigue pendiente.
