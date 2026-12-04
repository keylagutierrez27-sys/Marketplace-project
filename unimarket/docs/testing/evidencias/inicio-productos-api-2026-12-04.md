# Inicio y productos API: resultado local — 04/12/2026

Raíz de aplicación `E:/Marketplace-project-publication/unimarket`, repositorio superior `E:/Marketplace-project-publication`, rama `principal`, base `c8ba556`. `git status` estaba limpio al iniciar. Se conserva el commit previo de Auth/Storage y se reutilizan sus clientes; no se creó otro Auth, no se descargaron dependencias/navegadores ni se hizo commit/push.

## Implementación comprobada

- Inicio por defecto en el modo real: navegación vino/dorada, hero, accesos, búsqueda y tarjetas consultadas mediante API. No carga el mercado en memoria como fallback. La demo explícita sintética anterior se conserva separada y rotulada.
- Búsqueda ILIKE de título o descripción y filtros exactos de categoría/rango de precio/condición delegados a Supabase por el backend; paginación, cantidad de filas de esta página, carga/error/vacío, limpiar y reintentar. El SDK escapa literales de OR y rechaza arrays, campos desconocidos, controles y precios/rangos inválidos antes de consultar fuente.
- Detalle público por UUID real del resultado API; acceso requerido al publicar/solicitar, con retorno y cero envío automático.
- Mis publicaciones, consulta de producto propio y PATCH de cinco campos. Identidad/propiedad en aplicación y predicados SDK, sin aceptar owner_id/moderación/disponibilidad/fechas/image_paths del cliente. Solo metadatos de imágenes mediante RPC acotadas.
- Selector JPEG/JFIF/PNG reutilizado; Storage con JWT, sin clave privilegiada; adjunto persistido por RPC. Consulta propia de imágenes incluso de producto oculto, retiro de vínculo y borrado del objeto exacto mediante Storage. No se muestran como confirmados todos los pasos si una foto falla ni se recrea el producto automáticamente.
- Servicios/tutorías sin backend se muestran como pendientes en modo real; sin ofertas inventadas. Perfil/calificación no se inventan. La captura no se usa como fondo. No existe una foto de campus independiente en assets: se reutiliza la ilustración CSS local, con la carencia indicada.

## Pruebas y resultados

| Ejecución | Resultado observado | Qué no acredita |
|---|---|---|
| TypeScript web/API/tooling | Correcto | No es conexión a un proveedor. |
| Jest focalizado `home-products` y `openapi-contract` | **15 tests / 2 suites**, aprobados. HTTP real solo loopback, puertos/SDK con dobles. | No permisos PostgREST/Supabase reales. |
| SQL nueva candidata: `node --test --test-isolation=none tests/product-owner-edit-sql.test.mjs` | **1 test integral aprobado** en PGlite efímero, sin URL ni dataDir. | No autoridad/ACL/herencias del migrador alojado ni equivalencia con PostgreSQL 17/Supabase Storage. |
| Smoke focalizado `home-products.spec.ts` | **2 tests aprobados**; **1280×900 y 390×900**, sin overflow horizontal; HTTP del proveedor interceptado y externo no permitido. | No se crearon productos/cuentas/objetos reales. Los datos visibles en capturas son fixtures. |
| `npm run verify`, corrida final | **Salida 0**, 12 etapas; **691 Jest / 15 suites**, **27 pruebas de clientes**, **26 E2E**, **18 pruebas OpenAPI**, arquitectura y builds correctos. | No CI real, Supabase real, RLS funcional alojada o T034. |
| Cobertura backend local | Statements/lines **96.85% (709/732)**, branches **88.22% (397/450)**, functions **95.45% (84/88)**. Gates existentes correctos. | No cobertura total frontend ni artefacto descargable de CI. |
| OpenAPI | **11 operaciones, 8 paths, 11 schemas, 74 ejemplos, 121 fixtures**; **136 capturas HTTP** locales validadas contra las once operaciones. Swagger muestra once operaciones. | No ejecución de esas rutas contra Supabase alojado. |
| Build web/API | Web **89 módulos**, JS **529.17 kB / gzip 147.73 kB**, API TypeScript correcta. Advertencia de chunk >500 kB conservada. | No build/arranque Docker ni despliegue. No se aumentó el umbral para ocultar la advertencia. |

La primera regresión dio **24/26 E2E**: foco del primer Tab tras navegación al catálogo y expectativa del mensaje vacío anterior. La prueba de teclado ahora inicia un documento nuevo por viewport y espera el montaje React antes de Tab, manteniendo las aserciones de foco real; la prueba de vacío verifica el nuevo encabezado visible. Tras corregir esas expectativas y compactar los filtros de Inicio, la regresión final pasó **26/26**, sin reintentos automáticos ni eliminación de casos.

Las pruebas nuevas verifican: filtros aplicados en origen; datos públicos sin bearer; búsqueda por descripción y mayúsculas con acentos conservados (no se promete unaccent); propietario habilitado/tercero/deshabilitado/anónimo; rechazo de campos protegidos antes de escribir; respuestas inciertas no se convierten en éxito; SDK usa JWT y columnas cerradas; falla de adjunto no duplica registro ni muestra confirmación completa; fotos propias, retiro exacto y guardado/reconsulta. Los permisos de la candidata se probaron con roles PostgreSQL en memoria, no con el servicio real.

## SQL preparado, no aplicado

[20261204000200_product_owner_edit.sql](../../../supabase/candidates/20261204000200_product_owner_edit.sql)

SHA-256 de bytes locales revisados:
`631818db5e3d042267e0e863d2bb01c4e2177cc76361dd4ee28779e3d609e969`.

Una transacción; depende de la candidata Auth/Storage previa, que **no se modificó**. Efectos propuestos:

1. Abortar si falta dependencia de Storage, si hay UPDATE efectivo sobre columnas protegidas para roles API, si existe otra política UPDATE/ALL o una política homónima incompatible (incluidas condiciones NULL, roles o modo distintos).
2. Conceder UPDATE solamente de título, descripción, categoría, precio y conservación a authenticated, con USING/WITH CHECK por propietario habilitado. No conceder anon, owner_id, image_paths, estado, moderación o fechas.
3. Añadir RPC solo authenticated de lectura de fotos propias y retiro de vínculo, SECURITY DEFINER/search_path vacío y EXECUTE explícito. El retiro no borra Auth ni otras filas; el cliente Storage borra solo ese objeto desvinculado si la política previa lo permite.

PGlite validó: dependencia faltante aborta; aplicación/reaplicación pasan; propietario edita; tercero no modifica; anónimo/disabled no modifican; campos protegidos se rechazan; precio conserva centavos exactos; dueño ve imágenes ocultas; tercero no puede retirar; vínculo y objeto exactos se retiran solo bajo su identidad; políticas ajenas/homónimas sin condiciones abortan; registro previo no se altera ante esos fallos. Esto no autoriza ejecutar la candidata remotamente.

[Criterios y pasos previos a aplicación](../../sdd/08-inicio-productos-api.md). Falta aprobación humana por hash, autoridad/ACL/herencia/defaults/collisions del migrador, instalación autorizada de dependencias y pruebas sintéticas independientes contra Supabase. No reusar la corrida T034 ni su JWT histórico.

## Capturas e inventario

- [Inicio escritorio (fixture API interceptada)](inicio-productos-2026-12-04/inicio-1280.png).
- [Inicio móvil (fixture API interceptada)](inicio-productos-2026-12-04/inicio-390.png).
- [Inventario de 69 archivos y 40 directorios de módulos](inventario-modulos-api-2026-12-04.md): **24 archivos de implementación/contrato, 5 placeholders, 32 marcadores sin código y 8 README**. Los 32 vacíos son lógicos (solo salto de línea; no necesariamente cero bytes). Solo users/catalog/agreements se montan; payments es la carpeta real de pagos. Los otros cinco módulos no se rellenaron con código genérico.
- [Registro y lista exacta de archivos cambiados](inicio-productos-api-2026-12-04.json).

## Pendientes y límites

Foto independiente autorizada del campus; perfil público/avatar/reputación; tablas/endpoints reales de servicios/tutorías; aprobación/aplicación de SQL y aceptación de Auth/API/PostgreSQL/Storage/RLS; reconciliación de imágenes si en una futura operación autorizada hubiera resultados parciales. RF-09 completo (pausa/venta/versiones/historial de acuerdos) no se declara terminado por editar cinco campos.

La regresión regeneró también capturas previas de `ui-sprint2-cierre-brechas-2026-12-03`. Se conservan como cambios sin confirmar, además de las dos nuevas capturas. La revisión automática rechazó su restauración desde Git por el riesgo de descartar trabajo no confirmado; no se ejecutó esa restauración ni se usó otro método para eludirla. El inventario distingue estas capturas del código y de T034. No se alteraron migración activa, candidatas previas, hook, manifiesto, checkpoint, lock o historial T034; no se ejecutaron SQL remoto, CLI Supabase, New/Continue, F04–F11, creación real de cuentas/fixtures, limpieza remota, k6 o despliegues. T034 pendiente, **52/69 sin cambios**; 54 RF/29 HU/54 CA y backlog histórico conservados.
