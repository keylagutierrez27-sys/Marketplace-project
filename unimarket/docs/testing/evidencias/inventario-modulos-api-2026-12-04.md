# Inventario completo de módulos API — 04/12/2026

Inspección estática de todos los archivos y subdirectorios bajo `apps/api/src/modules`. No se ejecutan módulos, SDK, SQL ni conexiones. Reproducir: `node scripts/audit-api-modules.mjs`. No se considera implementado un módulo por contener carpetas o un `export {};`.

## Resumen por módulo

| Carpeta real | Archivos | Código/contratos implementados | Placeholders | Vacíos | Router montado |
|---|---:|---:|---:|---:|---|
| administration | 6 | 0 | 1 | 4 | No |
| agreements | 13 | 8 | 0 | 4 | Sí, con dependencias |
| catalog | 15 | 10 | 0 | 4 | Sí, con dependencias |
| notifications | 6 | 0 | 1 | 4 | No |
| payments | 6 | 0 | 1 | 4 | No |
| trust | 6 | 0 | 1 | 4 | No |
| tutoring | 6 | 0 | 1 | 4 | No |
| users | 11 | 6 | 0 | 4 | Sí, con dependencias |

El nombre real de pagos es **`payments`**. No hay carpeta `payment` ni un backend P2P por el hecho de existir la UI demostrativa.

## Todos los archivos

| Ruta | Clasificación | Bytes | Rutas declaradas |
|---|---|---:|---|
| `apps/api/src/modules/administration/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/administration/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/administration/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/administration/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/administration/public.ts` | placeholder | 100 | — |
| `apps/api/src/modules/administration/README.md` | documentación | 642 | — |
| `apps/api/src/modules/agreements/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/agreements/application/decide-request.ts` | código implementado | 1646 | — |
| `apps/api/src/modules/agreements/application/read-requests.ts` | código implementado | 1298 | — |
| `apps/api/src/modules/agreements/application/request-ports.ts` | código implementado | 795 | — |
| `apps/api/src/modules/agreements/application/send-request.ts` | código implementado | 2982 | — |
| `apps/api/src/modules/agreements/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/agreements/domain/purchase-request.ts` | código implementado | 2331 | — |
| `apps/api/src/modules/agreements/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/agreements/infrastructure/supabase-requests.ts` | código implementado | 2905 | — |
| `apps/api/src/modules/agreements/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/agreements/presentation/request-routes.ts` | código implementado | 1366 | POST /api/v1/requests; GET /api/v1/requests; GET /api/v1/requests/:id; POST /api/v1/requests/:id/decision |
| `apps/api/src/modules/agreements/public.ts` | contrato público implementado | 292 | — |
| `apps/api/src/modules/agreements/README.md` | documentación | 619 | — |
| `apps/api/src/modules/catalog/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/catalog/application/catalog-cache.ts` | código implementado | 1807 | — |
| `apps/api/src/modules/catalog/application/product-search.ts` | código implementado | 1259 | — |
| `apps/api/src/modules/catalog/application/products.ts` | código implementado | 6150 | — |
| `apps/api/src/modules/catalog/application/public-products.ts` | código implementado | 2760 | — |
| `apps/api/src/modules/catalog/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/catalog/domain/product.ts` | código implementado | 2117 | — |
| `apps/api/src/modules/catalog/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/catalog/infrastructure/catalog-cache.ts` | código implementado | 2571 | — |
| `apps/api/src/modules/catalog/infrastructure/supabase-products.ts` | código implementado | 3356 | — |
| `apps/api/src/modules/catalog/infrastructure/supabase-public-products.ts` | código implementado | 2934 | — |
| `apps/api/src/modules/catalog/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/catalog/presentation/product-routes.ts` | código implementado | 1456 | GET /api/v1/my/products; GET /api/v1/my/products/:id; PATCH /api/v1/products/:id; POST /api/v1/products; GET /api/v1/products; GET /api/v1/products/:id |
| `apps/api/src/modules/catalog/public.ts` | contrato público implementado | 139 | — |
| `apps/api/src/modules/catalog/README.md` | documentación | 654 | — |
| `apps/api/src/modules/notifications/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/notifications/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/notifications/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/notifications/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/notifications/public.ts` | placeholder | 100 | — |
| `apps/api/src/modules/notifications/README.md` | documentación | 613 | — |
| `apps/api/src/modules/payments/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/payments/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/payments/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/payments/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/payments/public.ts` | placeholder | 100 | — |
| `apps/api/src/modules/payments/README.md` | documentación | 595 | — |
| `apps/api/src/modules/trust/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/trust/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/trust/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/trust/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/trust/public.ts` | placeholder | 100 | — |
| `apps/api/src/modules/trust/README.md` | documentación | 621 | — |
| `apps/api/src/modules/tutoring/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/tutoring/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/tutoring/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/tutoring/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/tutoring/public.ts` | placeholder | 100 | — |
| `apps/api/src/modules/tutoring/README.md` | documentación | 633 | — |
| `apps/api/src/modules/users/application/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/users/application/access-ports.ts` | código implementado | 615 | — |
| `apps/api/src/modules/users/application/get-session.ts` | código implementado | 998 | — |
| `apps/api/src/modules/users/domain/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/users/domain/actor.ts` | código implementado | 481 | — |
| `apps/api/src/modules/users/infrastructure/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/users/infrastructure/supabase-access.ts` | código implementado | 2389 | — |
| `apps/api/src/modules/users/presentation/.gitkeep` | vacío | 2 | — |
| `apps/api/src/modules/users/presentation/session-routes.ts` | código implementado | 1117 | GET /api/v1/session |
| `apps/api/src/modules/users/public.ts` | contrato público implementado | 138 | — |
| `apps/api/src/modules/users/README.md` | documentación | 608 | — |

## Todos los subdirectorios

| Directorio | Archivos directos | Implementación recursiva |
|---|---:|---|
| `apps/api/src/modules/administration` | 2 | No (vacío o marcador) |
| `apps/api/src/modules/administration/application` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/administration/domain` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/administration/infrastructure` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/administration/presentation` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/agreements` | 2 | Sí |
| `apps/api/src/modules/agreements/application` | 5 | Sí |
| `apps/api/src/modules/agreements/domain` | 2 | Sí |
| `apps/api/src/modules/agreements/infrastructure` | 2 | Sí |
| `apps/api/src/modules/agreements/presentation` | 2 | Sí |
| `apps/api/src/modules/catalog` | 2 | Sí |
| `apps/api/src/modules/catalog/application` | 5 | Sí |
| `apps/api/src/modules/catalog/domain` | 2 | Sí |
| `apps/api/src/modules/catalog/infrastructure` | 4 | Sí |
| `apps/api/src/modules/catalog/presentation` | 2 | Sí |
| `apps/api/src/modules/notifications` | 2 | No (vacío o marcador) |
| `apps/api/src/modules/notifications/application` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/notifications/domain` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/notifications/infrastructure` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/notifications/presentation` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/payments` | 2 | No (vacío o marcador) |
| `apps/api/src/modules/payments/application` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/payments/domain` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/payments/infrastructure` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/payments/presentation` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/trust` | 2 | No (vacío o marcador) |
| `apps/api/src/modules/trust/application` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/trust/domain` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/trust/infrastructure` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/trust/presentation` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/tutoring` | 2 | No (vacío o marcador) |
| `apps/api/src/modules/tutoring/application` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/tutoring/domain` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/tutoring/infrastructure` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/tutoring/presentation` | 1 | No (vacío o marcador) |
| `apps/api/src/modules/users` | 2 | Sí |
| `apps/api/src/modules/users/application` | 3 | Sí |
| `apps/api/src/modules/users/domain` | 2 | Sí |
| `apps/api/src/modules/users/infrastructure` | 2 | Sí |
| `apps/api/src/modules/users/presentation` | 2 | Sí |

## Montaje y alcance real

`composition/app.ts` importa y monta `createSessionRouter`, `createProductRouter` y `createRequestRouter` bajo `/api/v1` cuando recibe dependencias. Servidor Node y composición Worker reutilizan esa aplicación. La forma sin argumentos solo sirve salud técnica. `/api/v1/health` y Swagger son compartidos, no módulos comerciales nuevos. Este inventario confirma el cableado del código; no acredita ejecución alojada ni RLS remota.

- **users:** identidad vía Auth, correo confirmado, membresía y guard de sesión; no backend de perfil completo. Registro/recuperación usan el único cliente Auth frontend preparado.
- **catalog:** alta, consulta pública, búsqueda/filtros delegados a Supabase y edición/listado propio; edición requiere candidata revisada/aplicada. Imágenes usan adaptador Storage y RPC estrechas del incremento anterior más la candidata de edición.
- **agreements:** implementa solicitudes de compra, idempotencia, consulta por participante y decisión del vendedor. **No** implementa todavía el ciclo completo de acuerdos, versiones, entrega, cierre o pagos.
- **administration, payments, trust, tutoring, notifications:** contratos vacíos y marcadores de capas; sin casos de uso, repositorios o routers comerciales montados. Sus README son diseño/alcance, no evidencia de implementación.

## Dependencias y prioridades posteriores

1. Revisar SQL de Auth/Storage y edición, autoridad/ACL/RLS reales y aceptación independiente. No desbloquea ni reanuda la corrida T034 histórica.
2. Perfil público/reputación: definir y autorizar una proyección sin datos privados para RF-13; Inicio no inventa nombre, avatar o estrellas. Foto real del campus requiere recurso local independiente autorizado.
3. Completar agreements (RF-24–RF-32) con estados/versiones y permisos antes de presentar acuerdos finales como reales.
4. Tutoring (RF-14–RF-21) requiere modelo de oferta, horarios, reserva y concurrencia; servicios (RF-08) requiere contratos/modelo propios. No crear filas ficticias en el catálogo real.
5. Payments (RF-33–RF-40): receptor, reporte privado, evidencia y decisiones del participante; requiere acuerdos y bucket privado separado. No procesa dinero ni usa el bucket de imágenes públicas para comprobantes.
6. Trust (RF-41–RF-45) depende de operaciones completadas y pruebas de elegibilidad; administration (RF-49–RF-54) requiere roles administrativos y auditoría; notifications (RF-46–RF-48) requiere eventos y entrega. No hay prioridad aprobada implícita ni aceptación por esta lista.

Sin cambios a estados de tareas, 54 RF/29 HU/54 CA o backlog histórico. T034, candidatas anteriores, manifiesto/checkpoint/lock e historial no se modifican.
