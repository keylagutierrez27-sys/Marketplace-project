# Evidencia: corrección de registro e imágenes

2026-12-04. `E:/Marketplace-project-publication/unimarket`, rama `principal`, base `dad8a69`. Al comenzar solo había modificaciones de capturas y directorios de capturas sin seguimiento; se conservaron los cambios de código de la base. La regresión vuelve a generar sus capturas conocidas; no se presenta este árbol como un parche aislado de esas evidencias anteriores.

## Fallos reproducidos y causa comprobada

1. **Registro:** el formulario real ya usaba Supabase Auth (no el simulador del ZIP). `command()` reemplazaba todos los errores por un único mensaje, impidiendo distinguir registro deshabilitado, límites de correo o destinatario no autorizado. Una prueba roja reprodujo esto. Se añadieron mensajes de lista cerrada por código/status 429, sin texto remoto ni secretos. La causa particular del fallo observado en el servidor **no se pudo determinar sin su categoría sanitizada/configuración real**: no se atribuye a una migración ausente por inferencia.
2. **Recuperación tras logout:** `acceptSession=false` seguía rechazando el evento de un nuevo enlace solicitado explícitamente. Registro/recuperación nuevos reabren esa recepción, sin restaurar por sí mismos las credenciales cerradas; prueba offline aprobada.
3. **Fotos:** cada llamada a upload generaba otro UUID, incluso si el objeto anterior ya estaba subido y había fallado el adjunto. La prueba roja observó dos uploads frente a uno esperado. ProductForm retenía el producto pero bloqueaba permanentemente cualquier reintento. Se conserva ahora el diario por cuenta/producto/File y un botón para reintentar **solo imágenes** del registro existente; el test de navegador verifica un POST de producto, un upload y reintento de adjunto sin duplicados.
4. **Validación asíncrona:** se podía avanzar mientras `preparePublicationImage` aún decodificaba; el formulario no recibía su estado. Ahora la selección informa progreso, bloquea avance/envío y conserva fotos previas si un nuevo archivo es inválido. Prueba de navegador con decodificador suspendido lo comprueba, sin red externa.

## Cambios y garantías

- Registro con cualquier correo válido, contraseña validada y confirmación pendiente explícita; reenvío conserva correo. Callback PKCE devuelve a Publicar **sin crear el producto**. No se introduce otro cliente Auth ni dominio institucional obligatorio.
- PNG, JPG, JPEG y JFIF mantienen validación de contenido y decodificación; JPEG/JFIF se normaliza a `image/jpeg`. Preview local no se anuncia como subida.
- Upload privado existente, `upsert:false`, RPC de adjunto y consulta propia posterior de referencias. Error parcial nunca produce Publicación confirmada. Upload incierto solo reanuda tras consultar el objeto exacto y comparar bytes; contenido distinto o lectura insuficiente detienen la operación.
- Diario de reintento solo en memoria. Tras cerrar/recargar la pestaña no se promete deduplicación durable; consultar imágenes del producto antes de seleccionar otra vez. No se borran objetos ni se limpian recursos automáticamente.
- Inicio conserva el diseño del ZIP; navegación centrada en desktop, sesión real sin personas/cifras fijas y texto sin afirmar verificación de identidad estudiantil. Smoke a 1280/390 px y sin overflow.

## Resultados ejecutados

| Comprobación | Resultado |
|---|---|
| Reproducción inicial | Nuevos casos de errores Auth y duplicación fallaron antes de la corrección; no se consideran éxito. Una alteración accidental de codificación se reparó puntualmente: el diff del test previo quedó solo con adiciones. |
| Clientes/Auth/Storage | `npm run test:web-clients`: **33/33**, salida 0 |
| SDK HTTP interceptado | Registro/error/reenvío/callback PKCE y retorno sin publicación: aprobado. El doble usa el formato legacy `error_code` que interpreta el SDK instalado; no se deriva una causa remota de un doble mal formado. |
| Imágenes E2E | Fallo attach/reintento: **1 publicación, 1 objeto**, referencias consultadas y foto visible al reabrir edición. También validación asíncrona y selección corrupta conservando imagen previa. |
| Regresión final | `npm run verify`: **salida 0**, `VERIFY_PASS profile=offline-no-sql; no remote acceptance claimed.` |
| Arquitectura/tipos | 8 módulos, 32 capas, 36 TS; typecheck web/API/tooling aprobado |
| Jest | **691/691**, 15 suites |
| Cobertura API | sentencias/líneas **96.85% (709/732)**; ramas **88.22% (397/450)**; funciones **95.45% (84/88)**. No cobertura frontend. |
| OpenAPI | **18/18**; 11 operaciones, 8 paths, 11 schemas, 74 ejemplos, 121 fixtures; 136 capturas locales |
| E2E final | **34/34**, 1.8 min, Edge; escritorio/móvil, proveedores interceptados o sintéticos |
| Builds | web y API aprobados. JS web **614.63 kB / gzip 169.66 kB**; CSS **77.91 kB / gzip 19.64 kB** |
| Diff | `git diff --check`: salida 0 |

Primer verify se detuvo en typecheck de un doble nuevo por `exactOptionalPropertyTypes`; se corrigió eliminando la propiedad opcional en lugar de asignar undefined. La ejecución final completa es la registrada arriba. Advertencias de VM Modules y chunk >500 kB conservadas; no se rebajaron umbrales.

## Supabase real: límites explícitos

**Ninguna escritura, registro, consulta ni subida real a Supabase ejecutada.** Las cinco variables estaban ausentes de este proceso (solo se comprobó presencia, sin .env); no demuestra que falten en Railway. Bucket, políticas, funciones y estado de aplicación de candidatas siguen sin confirmarse remotamente.

Los nombres coinciden entre `.env.example`, configuración web/API y Dockerfile: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Las tres VITE se incorporan al build; las dos backend son runtime. No se usan claves privilegiadas frontend.

Candidatas existentes sin modificar: registro/Storage `20261204000100_public_registration_storage.sql` y edición propia `20261204000200_product_owner_edit.sql`. Efectos, hashes, consultas de metadatos propuestas y aceptación manual con correo de prueba: `docs/testing/registro-imagenes-validacion-manual.md`. No se prepara SQL duplicado ni se afirma que falte algo no inspeccionado. Se requiere revisión antes de aplicar cualquiera.

El inventario JSON adjunto contiene los archivos exactos de esta tarea y el estado completo del árbol, incluidas capturas preexistentes/regeneradas. Backend, migraciones, config, scripts, Docker, dependencias, tasks y T034 sin diff. No hay commit/push/despliegue ni cambios de estados. No se leyó .env ni se usaron credenciales de la usuaria.
