# Registro e imágenes: aceptación manual pendiente

2026-12-04. Solo procedimiento: no ejecutado contra Supabase ni Railway. No cambiar T034, sus usuarios/fixtures, hook, permisos o historial. Usar una cuenta de prueba distinta, sin datos personales reales en publicaciones. No compartir claves, tokens, URL de confirmación ni comprobantes en evidencias.

## Configuración, sin mostrar valores

Este proceso de Codex no tiene presentes `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Se comprobó únicamente su presencia en el proceso; no se leyó .env. Esto **no prueba que falten en Railway**.

- Railway: conservar cinco nombres exactos de `.env.example`. Las tres VITE son configuración de build del Dockerfile: cambiarlas requiere un build nuevo; las dos SUPABASE son de la API al arrancar. No usar claves privilegiadas. Comparar en privado que frontend/API identifican el mismo proyecto de desarrollo.
- `VITE_API_BASE_URL`: URL HTTPS de la API terminada en `/api/v1`; no usar loopback en publicación. No registrar su valor en evidencias.
- Supabase Dashboard → Authentication → Providers / Email: registro público por correo habilitado, confirmación de correo según política y SMTP autorizado para destinatarios de prueba. Revisar límites de envío; no repetir registro para eludirlos.
- Authentication → URL Configuration: Site URL de la aplicación y Redirect URLs exactas `https://<dominio-de-prueba>/auth/callback` y `https://<dominio-de-prueba>/auth/callback?flow=recovery`; en local `http://127.0.0.1:5173/auth/callback` y variante de recuperación. Sin comodines amplios. El enlace PKCE debe abrirse en el mismo navegador que inició la petición.

## Inventario remoto pendiente, solo lectura y sin filas de negocio

Estas consultas son revisables para SQL Editor; no se ejecutaron. Requieren autorización/contexto del proyecto dedicado confirmado. No confundir esta revisión con aceptación RLS.

```sql
select current_user, current_database(),
  to_regprocedure('unimarket_private.provision_confirmed_member()') is not null as provisioning_function,
  to_regprocedure('public.unimarket_product_images(uuid)') is not null as public_images_rpc,
  to_regprocedure('public.unimarket_owner_product_images(uuid)') is not null as owner_images_rpc,
  to_regprocedure('public.unimarket_attach_product_image(uuid,text)') is not null as attach_rpc,
  to_regprocedure('public.unimarket_detach_product_image(uuid,text)') is not null as detach_rpc;

select exists(select 1 from pg_trigger
  where tgrelid='auth.users'::regclass and tgname='unimarket_confirmed_member'
    and not tgisinternal and tgenabled='O') as confirmation_trigger_exists;

select id='unimarket-publications' as expected_bucket,
  not public as is_private, file_size_limit=5242880 as expected_limit,
  allowed_mime_types=array['image/jpeg','image/png']::text[] as expected_mime
from storage.buckets where id='unimarket-publications';

select policyname,cmd,roles,qual,with_check from pg_policies
where schemaname='storage' and tablename='objects'
order by policyname;
```

Sin fila de bucket: ausente; pendiente. Función/trigger falso: ausente; pendiente. Revisar **todas** las políticas Storage, sus predicados y privilegios efectivos, no solo sus nombres: las políticas permisivas se combinan. No volver público el bucket ni conceder permisos amplios para hacer pasar la prueba. Revisar historial de migraciones con la operadora; el historial por versión no acredita hash.

## SQL ya preparado, no aplicado por esta tarea

No se crea una segunda migración para el mismo cambio. Revisar los archivos completos existentes, antes de cualquier aplicación:

1. `supabase/candidates/20261204000100_public_registration_storage.sql`, SHA-256 `d85cca4ec12339817f69212c7f0859632a2fda705bb3ac7b8247496cbc8d7aad`. Propone trigger de membresía tras confirmar correo, sin metadata cliente habilitante; preserva membresías existentes y no reactiva deshabilitadas; bucket privado de 5 MiB JPEG/PNG; RPC de lectura/adjunto; políticas limitadas a propietario y lectura pública vinculada/visible. Puede abortar ante políticas ajenas o bucket incompatible. También cambia el predicado privado de membresía: requiere revisión de impacto. No hace backfill de cuentas ya confirmadas.
2. `supabase/candidates/20261204000200_product_owner_edit.sql`, SHA-256 `631818db5e3d042267e0e863d2bb01c4e2177cc76361dd4ee28779e3d609e969`. Depende de la anterior; edición solo de campos permitidos del dueño habilitado; RPC de lectura propia y retiro de imagen. No permite cambiar owner_id, disponibilidad ni referencias desde un PATCH genérico.

Comentarios REVIEW ONLY y evidencia local no demuestran que estén ausentes o aplicadas remotamente. Si faltan, presentar SQL completo e impacto y esperar revisión/autorización; no aplicarlo automáticamente. Un login Auth confirmado no basta para publicar si falta su membresía: revisar aprovisionamiento administrado, nunca habilitarse desde el cliente.

## Prueba manual de aceptación (la realiza la operadora)

1. Proyecto dedicado confirmado; inventario/configuración revisados. No utilizar cuentas o UUID de T034. Registrar por separado solo IDs de recursos nuevos necesarios para la prueba; no publicar correo ni tokens en evidencia.
2. Visitante → Publicar → Registrarme. Correo de prueba válido no institucional; completar contraseña/confirmación. Si Supabase exige confirmar: mostrar pendiente, sin sesión ni publicación automática. Registrar solo categoría sanitizada si falla (registro deshabilitado, límite de envío, destinatario SMTP, proveedor o aprovisionamiento).
3. Reenviar solo cuando el límite lo permita. Abrir el enlace en el navegador original. Callback debe regresar al destino conservado; no debe crear una publicación. Login sin confirmar se rechaza. Recargar conserva sesión confirmada; cierre de sesión la elimina. Recuperación y enlace vencido se prueban sin guardar enlaces/tokens.
4. Crear **una** publicación sintética con PNG/JPG/JPEG/JFIF pequeños. Verificar selección, vista previa, retiro y validación de archivo corrupto, extensión falsa y >5 MiB. No avanzar mientras se decodifica.
5. Publicar explícitamente. Registrar ID de producto nuevo, número de objetos nuevos y referencias asociadas (sin URLs firmadas). Éxito requiere upload, attach RPC y lectura propia de referencias; reabrir edición/detalle y comprobar imagen descargada del bucket privado.
6. Ante fallo parcial, no crear otro producto: usar `Reintentar imágenes del producto existente` en la misma pestaña. Conserva objetos/rutas confirmadas; un upload incierto consulta su objeto exacto y compara bytes antes de continuar. Permisos insuficientes o contenido distinto detienen el reintento. Si se recargó/cerró la pestaña, el diario en memoria se perdió: consultar imágenes propias y estado antes de seleccionar otra vez; no afirmar deduplicación durable entre sesiones.
7. Lectura pública solo de imágenes vinculadas a productos visibles; otro usuario no debe adjuntar/retirar imágenes ajenas ni cambiar propietario. No probar estas escrituras contra fixtures existentes. Evidencia funcional RLS real pendiente y separada de T034.

No se autoriza limpieza global ni se propone ejecutar limpieza como parte de estas instrucciones. Cualquier retiro posterior debe limitarse al inventario de prueba y a autorización específica. No procesar dinero, desplegar ni modificar la corrida histórica.
