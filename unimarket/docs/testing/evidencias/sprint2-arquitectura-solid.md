# T047 — revisión de arquitectura, SOLID y patrones

2026-11-26. T027 completa. check:architecture: ocho módulos, 32 capas, 30 TS;
tests/architecture.test.mjs: 3/3, salida 0. Revisión de implementación, sin SQL.

| Regla / responsabilidad | Archivo real | Verificación |
|---|---|---|
| Dominio sin Express/SDK/SQL | modules/users/domain/actor.ts, catalog/domain/product.ts, agreements/domain/purchase-request.ts | architecture.test prohíbe proveedores; product-rules y purchase-request-rules prueban reglas puras |
| Aplicación coordina puertos y reglas | users/application/get-session.ts, catalog/application/products.ts, agreements/application/send-request.ts, decide-request.ts y read-requests.ts | Contratos/reglas con puertos inyectados; 648 Jest correctas en T046 |
| Repositorio detrás de puerto (DIP) | ProductRepository en catalog/application/products.ts, RequestRepository en agreements/application/request-ports.ts; implementaciones supabase-products/supabase-requests en infraestructura | product-adapter/request-adapter comprueban DTO, JWT y escrituras mínimas |
| Presentación traduce HTTP | session-routes, product-routes, request-routes; shared/presentation/http-errors.ts | Contratos HTTP reales, no-store y errores sanitizados; api-smoke compone routers |
| Colaboración entre módulos | agreements/application consume users/public.ts y catalog/public.ts | architecture.test deniega repositorio ajeno y permite contrato público |
| Composición única/inyección | composition/app.ts conecta adaptadores/casos/routers; server.ts carga configuración y escucha loopback | api-smoke usa misma fábrica con infraestructura doble; no backend por módulo |
| Caché es adaptador, no autorización | catalog/application/catalog-cache.ts y infrastructure/catalog-cache.ts | authenticated-catalog-cache exige autorización/fuente vigentes antes de devolver datos |
| Entrypoints separados | server.ts Node; spikes/t062-workers/worker.ts técnico | Worker no importa server.ts ni registra señales; dominio no importa Cloudflare. T062 sigue pendiente de integración real/bindings/caché |

SRP visible en separación de reglas/coordinación/HTTP/proveedor. Sustitución de
puertos se prueba con dobles estructurales; no se afirma demostración formal de
todos los principios SOLID ni se añaden clases/patrones decorativos. Los cinco
módulos reservados conservan estructura, sin negocios inventados. SDK/Express
solo en sus fronteras; ninguna clave privilegiada para negocio. T047 completa
como revisión local, sin certificar RLS o compatibilidad completa Workers.
