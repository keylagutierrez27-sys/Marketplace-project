# Evidencia independiente — registro público y fotos, 04/12/2026

Repositorio `E:/Marketplace-project-publication`, rama `principal`, base `a255bf5049f11bb0341446c751e7fecb50dc21af`. Trabajo local sin commit/push. No se leyeron archivos `.env` o `!.env.example`, no se usaron claves reales ni se contactó Supabase. Se reutilizaron dependencias instaladas mediante un junction `unimarket/node_modules` a `E:/UniMarket/node_modules`; no se descargaron paquetes/navegadores.

## Qué se implementó y qué se ejecutó

| Resultado | Comprobación ejecutada | Observación |
|---|---|---|
| SDK de registro/confirmación/login/recuperación, persistencia y logout; guard de email confirmado en Express | `npm run test:web-clients` | **27/27**: 10 previas y 17 del nuevo adaptador/contenido/Storage. Dobles; no SMTP ni Auth alojado. |
| Provisión solo por confirmación, preservación de deshabilitados y permisos Storage | `npm run test:public-registration:sql` | **1 test integral aprobado**, múltiples aserciones, **PGlite efímero en memoria**, sin URL ni dataDir. Candidata aplicada localmente dos veces y reaplicada con membresías existentes sin alterarlas. Simulación reducida de tablas Auth/Storage; no representa permisos de Supabase. |
| Nueva UI pública/retorno/recarga/logout y selección JFIF en navegador | Smoke agrupado `tests/e2e/offline/public-auth-storage.spec.ts` | Aprobado en **1280 y 390 px**, SDK real con HTTP de proveedor **interceptado**, todo acceso externo abortado. JPEG sintético generado por canvas, normalizado a `.jpg`, vista previa y retiro; POST de creación de producto permanece en **0** al volver de login. La ampliación aislada posterior también pasó: tras pulsar Publicar explícitamente, dos subidas (una por viewport) usan `image/jpeg`, `x-upsert:false`, JWT sintético y RPC de adjunto; todas las peticiones están interceptadas, sin Storage real. |
| Regresión completa final | `npm run verify` | **Salida 0, VERIFY_PASS offline-no-sql**, 12 etapas. **677 Jest / 14 suites**, **24 E2E**, **18 tests OpenAPI**, builds web/API correctos. No incluye el test PGlite, que se ejecutó por separado. |
| Cobertura backend local final | Etapa `test:coverage` de verify | Statements/lines **97.68% (633/648)**; branches **88.62% (335/378)**; functions **97.46% (77/79)**. No es cobertura del frontend completo ni artefacto CI. Gates pasaron. |
| OpenAPI existente | `check:openapi` / `test:openapi` | **8 operaciones, 6 paths, 11 schemas, 56 ejemplos, 121 fixtures**; **18 tests** correctos. Contratos Auth/Storage nuevos están en el addendum HTTP; no se anuncian como nuevas rutas Express de esa OpenAPI. |
| Build | Etapa final de verify | Web **87 módulos**, JS **520.87 kB / gzip 145.78 kB**; API TypeScript correcta. Advertencia de chunk >500 kB conservada, no se aumentó el umbral para ocultarla. No es build Docker ni despliegue. |

Pruebas SQL: metadata `enabled=true` no provisiona; confirmar crea una membresía; reconfirmar no reactiva una deshabilitada; no escritura cliente de membresía; no INSERT anónimo de objetos; no suplantación de dueño; no adjunto por otro usuario ni RPC anónima de escritura; adjunto idempotente; lectura pública solo después de vincular; denegación al ocultar/deshabilitar; no borrado de imagen vinculada; nombre malformado no provoca cast inseguro; bucket incompatible y políticas ajenas abortan. No prueba el servicio Storage, MIME servidor, PostgREST ni el migrador alojado.

## Resultados intermedios conservados explícitamente

La primera regresión falló: **22/24 E2E**, por persistencia de destino también en modo sustituido y expectativas anteriores que admitían una imagen corrupta hasta el render. Se restringió el almacenamiento de destino al modo real y se actualizó la prueba para exigir rechazo temprano del archivo corrupto. Una segunda regresión tuvo **23/24**, con fallo en el estado de confirmación del smoke nuevo; el smoke aislado posterior pasó. La corrida final sobre código estable pasó **24/24**. No se atribuye aquel fallo transitorio a Supabase ni se inventa una causa remota. Sin reintentos automáticos Playwright ni criterios rebajados.

Comprobación adicional de configuración: **11/11** con entorno sintético completo; rechaza claves `sb_secret_*` y JWT legacy antes de incrustarlas en Vite. Un primer lanzamiento aislado de esa suite falló **10/11** por faltar `VITE_API_BASE_URL`; se corrigió solo el entorno de ejecución para igualar el de verify. No se cambió el criterio.

Las capturas históricas que las suites locales regeneran se restauraron desde la base limpia de esta rama; no forman parte de este cambio. Los artefactos/resultados originales de T034 no se escribieron ni se reutilizaron. Los nuevos tests no son una repetición F04–F11 ni una sustitución del JWT previo de D.

## SQL para revisión humana, no aplicación

[Archivo incremental completo](../../../supabase/candidates/20261204000100_public_registration_storage.sql).

SHA-256 de los bytes locales LF revisados:
`d85cca4ec12339817f69212c7f0859632a2fda705bb3ac7b8247496cbc8d7aad`.

Efectos propuestos, en **una transacción**:
1. Detenerse si hay políticas Storage ajenas o bucket homónimo incompatible.
2. Crear/reemplazar provisión privada y trigger Auth por email confirmado. Mantener nombre/PK/FK de membresías; no hacer backfill, no reactivar deshabilitados y no cambiar fixtures.
3. Reforzar `is_demo_member` para exigir email confirmado y retirar permisos de escritura de membresías a roles API.
4. Crear bucket privado `unimarket-publications`, 5 MiB y JPEG/PNG, sin cambiar buckets anteriores.
5. Añadir RPC estrechas de lectura/adjunto de imágenes, predicados privados y tres políticas Storage. Lectura solo propia o pública vinculada/visible; INSERT solo dueño; DELETE solo objeto propio no vinculado; sin UPDATE/upsert ni clave privilegiada frontend. La vista histórica conserva siete campos y no se toca el hook.

Antes de aplicar: revisar el **archivo/hash exacto**, propietarios/autoridad efectiva del migrador sobre auth.users y Storage, colisiones, ACL/membresías/defaults, exposición Data API y configuración de confirmación/SMTP. Cambios de finales de línea cambian el hash del archivo: no aprobar silenciosamente otro hash. Provisión automática requiere que Confirm email esté realmente habilitado; la política local no verifica cómo se configuró el proveedor.

Pendientes: aprobación humana de esta candidata, eventual aplicación expresamente autorizada, correo/recuperación real, permisos reales de Storage/RLS, restricciones heredadas, validación de contenido en servidor (la actual es cliente), reconciliación/reintento de adjuntos parciales y aceptación con dos cuentas sintéticas nuevas autorizadas. No se marcaron RF/CA o tareas como aceptados. T034 permanece pendiente, **52/69 sin cambios**. No se modificaron candidatas anteriores, migración activa, checkpoint, manifiesto, lock ni historial de T034.

[Pasos manuales y variables/retornos](../../architecture/06-auth-publico-storage.md). [Criterios y matriz del incremento](../../sdd/07-registro-publico-storage.md). Inventario exacto de archivos en `registro-publico-storage-2026-12-04.json` contiguo.
