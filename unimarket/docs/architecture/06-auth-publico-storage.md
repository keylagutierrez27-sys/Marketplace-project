# Auth público y Storage: diseño implementado localmente, no aceptado remotamente

Decisión 04/12/2026: [incremento y criterios](../sdd/07-registro-publico-storage.md). Se conserva React/TypeScript/Vite, Express/TypeScript en monolito modular de ocho módulos y Supabase Auth/PostgreSQL/RLS/Storage. Los SDK permanecen en infraestructura. Docker/Railway puede servir frontend y API con un único origen HTTPS; no se instala una base Railway ni D1.

## Auth y autorización

`public-auth.ts` implementa `signUp`, `resend`, login, logout local y recuperación con PKCE. Un singleton evita crear dos clientes que consuman el mismo código bajo StrictMode. El SDK persiste la sesión y renueva tokens; el contexto mantiene su propio bearer sincronizado por eventos y valida la sesión recuperada con `getUser` y `/api/v1/session`. No se llama al SDK asíncronamente dentro de `onAuthStateChange`. `PASSWORD_RECOVERY` abre el formulario dedicado y no inicia acciones comerciales. Los mensajes no reproducen respuestas crudas, correos de terceros o tokens.

La clave del almacenamiento de Auth es `unimarket:auth:v1`, más su verificador PKCE. Logout limpia solo esas claves incluso ante fallo del proveedor; no se usa `localStorage.clear()` en producto. Un fallo de red puede impedir la revocación remota: no se promete invalidación inmediata de JWT emitidos. La persistencia de SPA permite que JavaScript del mismo origen acceda a la sesión; exige controlar XSS, dependencias y acceso a equipos compartidos. No equivale a una cookie HttpOnly/BFF. No registrar query strings de callback, tokens o contenido de localStorage en logs/analítica. Los enlaces PKCE deben abrirse en el navegador que inició el flujo; soporte entre dispositivos queda pendiente. Recuperación requiere sesión/evento válido y falla cerrada si se pierde el contexto al recargar.

El backend valida `email_confirmed_at` en la identidad devuelta por Auth, nunca desde el JWT decodificado sin verificación ni metadata cliente. La candidata refuerza `is_demo_member()` con esa condición. No basta con que la UI muestre una cuenta autenticada.

## Candidata de provisión

El nombre histórico `unimarket_demo_members` se conserva para no romper contratos, FK o datos de la corrida. Un trigger AFTER INSERT/UPDATE OF email_confirmed_at de `auth.users` llama a una función SECURITY DEFINER con `search_path=''`. Inserta solo una fila nueva habilitada al confirmar el correo. `ON CONFLICT DO NOTHING` conserva cuentas deshabilitadas y evita duplicados. No lee `raw_user_meta_data`. No realiza backfill de cuentas anteriores ni cambia fixtures. No concede escritura de membresías a `anon`/`authenticated`/`service_role`.

Revisar autoridad real del migrador sobre `auth.users`, schema privado y Storage; propietarios/ACL efectivos de funciones, defaults y membresías. El migrador que ejecute una función SECURITY DEFINER pasa a ser su propietario: debe ser el rol administrativo aprobado, sin acceso público a sus credenciales. La repetición local de la candidata pasa, pero no prueba compatibilidad/autoridad del proyecto alojado. Antes de aplicarla: revisar colisiones de nombres propios y abortar si no pertenecen al incremento aprobado. Repetir CREATE OR REPLACE no se debe usar para sustituir código ajeno.

## Fotografías

El selector valida tamaño/extensión, inspecciona bytes y marcadores JPEG, y usa `createImageBitmap` para decodificar. `.jfif`/`.jpeg`/`.jpg` se envían como `image/jpeg`, con nombre `.jpg`. La vista previa usa Blob URLs revocadas al desmontarse. No hay IA ni una conversión que modifique contenido fotográfico; no se eliminan EXIF, por lo que hay que evitar fotos con metadatos personales hasta definir su saneamiento.

Bucket propuesto `unimarket-publications`: **privado**, hasta 5 MiB por archivo, MIME `image/jpeg`/`image/png`. Ruta `productId/randomUUID.jpg|png`, sin revelar el UUID del usuario en referencias públicas; la propiedad se comprueba en el producto y `storage.objects.owner_id`. No guardar comprobantes, QR, avatares o enlaces privados en este bucket. El upload usa JWT del usuario, `upsert:false` y `cacheControl:'0'`; límites y RLS no dependen de ocultar la clave publicable. La validación binaria actual es de cliente: una llamada directa puede falsear el MIME. El bucket limita MIME/tamaño pero no sustituye análisis binario/antimalware de servidor; esa garantía no está implementada y requiere un pipeline de cuarentena/validación para contenido no confiable antes de aceptación plena.

La RPC autenticada `unimarket_attach_product_image` exige dueño habilitado, objeto propio existente y límite cinco, bloquea la fila del producto para serializar adjuntos y no duplica rutas. No concede UPDATE libre de `image_paths`. Se crea primero el producto y luego se suben/adjuntan imágenes: no es una transacción distribuida. Ante fallo se muestra que el producto puede existir y se evita volver a crearlo; la reconciliación de imágenes/huérfanos y UX de reintento específico quedan pendientes, sin limpieza automática global.

`unimarket_product_images` es una RPC pública de proyección estrecha: solo devuelve rutas ligadas a productos disponibles de propietarios habilitados. La política SELECT de Storage permite esas imágenes públicas o las propias de usuario habilitado; INSERT exige dueño de producto y objeto; DELETE solo permite objetos propios aún no vinculados. No hay UPDATE/upsert. La vista de catálogo y su proyección de siete campos no cambian. Ocultar un producto o deshabilitar al dueño retira acceso público al objeto (no retira bytes ya descargados). El frontend descarga con SDK sin caché y crea Blob URLs; ningún secreto privilegiado llega al navegador.

Storage usa sus tablas del proveedor, RLS y roles existentes. La candidata se detiene ante otras políticas de `storage.objects`, para revisar posibles OR permisivos; no las borra ni supone que un REVOKE directo elimina toda herencia. También se detiene si existe un bucket homónimo con configuración distinta. Privilegios predeterminados globales no se modifican. La decisión de exposición de RPC en `public` debe comprobarse en Data API; `unimarket_private` no debe exponerse como esquema API aunque `anon` tenga USAGE para el predicado invocado por RLS.

## Pasos manuales y configuración (no ejecutados)

Railway → servicio → Variables, sin copiar `.env` ni mostrar claves:

| Variable | Fase | Valor |
|---|---|---|
| `VITE_SUPABASE_URL` | build pública | URL HTTPS del proyecto autorizado |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | build pública | Clave publicable del mismo proyecto |
| `VITE_API_BASE_URL` | build pública | `https://DOMINIO-RAILWAY/api/v1` |
| `SUPABASE_URL` | runtime API | Misma URL de proyecto |
| `SUPABASE_PUBLISHABLE_KEY` | runtime API | Clave publicable; no service_role |
| `UNIMARKET_ENV_SOURCE` | runtime | `process` |

`PORT` lo proporciona Railway; la imagen escucha 0.0.0.0. No se necesita DATABASE_URL, access token administrativo ni clave secreta para estos recorridos. Las variables VITE son públicas y requieren reconstrucción. El generador de definiciones rechaza claves secretas modernas y JWT legacy (incluido service_role); usar una clave moderna sb_publishable_. No configurar claves reales en pruebas o build args que no sean públicos.

Supabase Dashboard, previa revisión manual:
1. Authentication → Providers → Email: habilitar registro y **Confirm email**; no limitar a dominio institucional. Configurar contraseña mínima 8 (o reforzar UI si se elige más), SMTP propio autorizado, plantillas y límites. Si se decide habilitar CAPTCHA, falta integrar su widget/captchaToken antes de activarlo; no se acredita aquí. El SMTP predeterminado del proveedor puede restringir destinatarios; no acredita registro con entrega para cualquier correo hasta configurarlo y probarlo. El correo real no se ha probado.
2. URL Configuration: Site URL `https://DOMINIO-RAILWAY`; Redirect URLs exactas `https://DOMINIO-RAILWAY/auth/callback` y `https://DOMINIO-RAILWAY/auth/callback?flow=recovery`. Para desarrollo separado: `http://127.0.0.1:5173/auth/callback` y el mismo con `?flow=recovery`. No usar comodines de dominio en producción. Conservar plantillas compatibles con `ConfirmationURL`/PKCE y RedirectTo; no registrar tokens de callback.
3. Revisar [SQL candidato](../../supabase/candidates/20261204000100_public_registration_storage.sql), su hash/evidencia y ACL/colisiones. Obtener aprobación explícita antes de aplicarlo. No tocar candidatas, hook o corrida T034.
4. Tras aplicación autorizada: inspeccionar metadatos/RLS/ACL efectivos. Después autorizar una prueba sintética independiente: registrar, confirmar, login, reload, logout, recovery/enlace vencido; publicar con JFIF; verificar dueño/tercero/anónimo, producto oculto y miembro deshabilitado. Inventariar IDs y limpieza específica por separado sin reutilizar fixtures T034.
5. No dar por cerrados T034, aceptación Auth/Storage o producción hasta tener esos resultados reales. El dominio Railway y las configuraciones remotas no se crearon/modificaron en este trabajo.

Referencias oficiales consultadas: [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [Passwords](https://supabase.com/docs/guides/auth/passwords), [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).
