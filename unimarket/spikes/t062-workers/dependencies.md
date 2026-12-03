# T062: inventario runtime fijado

Fecha: 2026-11-26. Fuente: package-lock.json raiz; cierre de dependencias obligatorias de Express y Supabase SDK. No implica ejercicio de todas sus APIs. No incluye tooling Jest/Vite ni dependencias futuras sin instalar.

| Ruta en lockfile | Version |
|---|---|
| node_modules/@supabase/auth-js | 2.118.0 |
| node_modules/@supabase/auth-js/node_modules/tslib | 2.8.1 |
| node_modules/@supabase/functions-js | 2.118.0 |
| node_modules/@supabase/functions-js/node_modules/tslib | 2.8.1 |
| node_modules/@supabase/phoenix | 0.4.5 |
| node_modules/@supabase/postgrest-js | 2.118.0 |
| node_modules/@supabase/postgrest-js/node_modules/tslib | 2.8.1 |
| node_modules/@supabase/realtime-js | 2.118.0 |
| node_modules/@supabase/realtime-js/node_modules/tslib | 2.8.1 |
| node_modules/@supabase/storage-js | 2.118.0 |
| node_modules/@supabase/storage-js/node_modules/tslib | 2.8.1 |
| node_modules/@supabase/supabase-js | 2.118.0 |
| node_modules/accepts | 2.0.0 |
| node_modules/body-parser | 2.4.0 |
| node_modules/bytes | 3.1.2 |
| node_modules/call-bind-apply-helpers | 1.0.2 |
| node_modules/call-bound | 1.0.4 |
| node_modules/content-disposition | 2.0.1 |
| node_modules/content-type | 2.1.0 |
| node_modules/cookie | 0.7.2 |
| node_modules/cookie-signature | 1.2.2 |
| node_modules/debug | 4.4.3 |
| node_modules/depd | 2.0.0 |
| node_modules/dunder-proto | 1.0.1 |
| node_modules/ee-first | 1.1.1 |
| node_modules/encodeurl | 2.0.3 |
| node_modules/es-define-property | 1.0.1 |
| node_modules/es-errors | 1.3.0 |
| node_modules/es-object-atoms | 1.1.2 |
| node_modules/escape-html | 1.0.3 |
| node_modules/etag | 1.8.1 |
| node_modules/express | 5.3.0 |
| node_modules/finalhandler | 2.1.1 |
| node_modules/forwarded | 0.2.0 |
| node_modules/fresh | 2.0.0 |
| node_modules/function-bind | 1.1.2 |
| node_modules/get-intrinsic | 1.3.0 |
| node_modules/get-proto | 1.0.1 |
| node_modules/gopd | 1.2.0 |
| node_modules/has-symbols | 1.1.0 |
| node_modules/hasown | 2.0.4 |
| node_modules/http-errors | 2.0.1 |
| node_modules/iceberg-js | 0.8.1 |
| node_modules/iconv-lite | 0.7.3 |
| node_modules/inherits | 2.0.4 |
| node_modules/ipaddr.js | 1.9.1 |
| node_modules/is-promise | 4.0.0 |
| node_modules/math-intrinsics | 1.1.0 |
| node_modules/media-typer | 1.1.1 |
| node_modules/merge-descriptors | 2.0.0 |
| node_modules/mime-db | 1.54.0 |
| node_modules/mime-types | 3.0.2 |
| node_modules/ms | 2.1.3 |
| node_modules/negotiator | 1.1.0 |
| node_modules/object-inspect | 1.14.0 |
| node_modules/on-finished | 2.4.2 |
| node_modules/once | 1.4.0 |
| node_modules/parseurl | 1.3.3 |
| node_modules/path-to-regexp | 8.4.2 |
| node_modules/proxy-addr | 2.0.8 |
| node_modules/qs | 6.17.1 |
| node_modules/range-parser | 1.3.0 |
| node_modules/raw-body | 3.0.2 |
| node_modules/router | 2.3.0 |
| node_modules/safer-buffer | 2.1.2 |
| node_modules/send | 1.2.1 |
| node_modules/serve-static | 2.2.1 |
| node_modules/setprototypeof | 1.2.0 |
| node_modules/side-channel | 1.1.1 |
| node_modules/side-channel-list | 1.0.1 |
| node_modules/side-channel-map | 1.0.1 |
| node_modules/side-channel-weakmap | 1.0.2 |
| node_modules/statuses | 2.0.2 |
| node_modules/toidentifier | 1.0.1 |
| node_modules/type-is | 2.1.0 |
| node_modules/unpipe | 1.0.0 |
| node_modules/vary | 1.1.2 |
| node_modules/wrappy | 1.0.2 |

Runtime del spike: workerd y binario Windows 1.20261125.1, lockfile independiente.

Actualización local 2026-11-27: lock raíz confirma Express 5.3.0, SDK 2.118.0 y
**swagger-ui-dist 5.36.0** ya instalado/fijado (sin dependencias runtime propias).
La mención anterior de Swagger futuro queda superada. Su composición actual
`node-docs.ts` lee OpenAPI con fs y usa rutas de archivos de swagger-ui-dist;
`openapi-docs.ts` servía assets solo con sendFile. El bundle anterior omitía el
router de documentación. Continuación final T062: el mismo router admite recursos incorporados
como strings durante build. Se probaron OpenAPI/CSS/JS con hashes exactos en
workerd, sin usar sendFile/fs del host. El montaje Node se conserva. Paquete
Swagger consumido como recursos, no como servidor/módulo runtime adicional;
sin CDN. No se instala nada ni se modifica el lock.
