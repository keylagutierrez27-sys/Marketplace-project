# Corrección frontend de registro e imágenes — 2026-12-04

Continuación del portado SDD11, en `E:/Marketplace-project-publication/unimarket`, rama principal, base dad8a69. Mantiene componentes/paleta/recursos del ZIP y servicios actuales. No cambia contratos backend, esquema, SQL, RLS ni T034. No modifica estados de tareas.

Criterios verificables locales añadidos:

- Registro real usa el cliente único Supabase existente, admite correo válido sin dominio impuesto; errores solo mediante lista de códigos/mensajes seguros o status 429, nunca mensajes completos. Reenvío desde registro conserva correo. Estado pendiente explícito, sin prometer acceso antes de confirmar. Callback PKCE conserva destino y no publica automáticamente.
- Recuperación iniciada tras logout admite un nuevo enlace explícito sin reutilizar las credenciales cerradas.
- Selección PNG/JPEG/JPG/JFIF valida contenido y decodificación antes de avanzar; fotos previas se conservan si una selección falla. No se confunde preview con upload.
- Subida al bucket privado y RPC existentes; una operación parcial retiene registro y rutas en memoria. Reintento solo de fotos, sin nuevo POST de producto ni duplicado de objetos confirmados. Respuesta incierta: descargar solo objeto exacto y comparar bytes; detenerse ante diferencia o falta de lectura. Upsert continúa desactivado.
- Éxito exige consulta propia de las referencias después del adjunto. Reabrir usa los lectores existentes; no se sustituye imagen ausente por foto de stock.
- Inicio conserva hero/imagen local, título y búsqueda actuales. Navegación centrada desktop, sesión real sin usuario/cifras fijas. Texto de comunidad sin afirmar verificación de identidad estudiantil.

Diario de reintento **no durable**: no garantiza deduplicación después de recargar/cerrar la pestaña. Consultar estado propio antes de volver a seleccionar. No se afirma corrección remota: variables ausentes en este proceso y bucket/políticas/aprovisionamiento sin inspección remota.

Pruebas/resultados: `docs/testing/evidencias/registro-imagenes-correccion-2026-12-04.md`. Configuración y aceptación manual: `docs/testing/registro-imagenes-validacion-manual.md`. Las dos candidatas SQL previas siguen intactas y requieren revisión independiente si el inventario confirma que faltan.
