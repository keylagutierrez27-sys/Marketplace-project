# Incremento integral solicitado el 05/12/2026

Autoridad: petición explícita de completar recorridos existentes; sustituye su diferimiento como prioridad de trabajo, sin cancelar ni renumerar 54 RF, 29 HU y 54 CA. No declara completado el alcance completo ni cambia las tareas históricas. T034 y su corrida siguen intactas.

## Línea base comprobada y arquitectura

Rama de trabajo `development/cors-local`, HEAD inicial `69a24f9`. El worktree principal contiene cambios de documentación y capturas ajenos que se conservan. El worktree `release/frontend-railway-20261204` contiene `4d689247`; no se integra su historial en otra rama ni se publica este incremento automáticamente.

Ocho módulos, una API Express, dominio/aplicación/infraestructura/presentación. Se reutilizan Auth y el cliente HTTP existente. Los módulos tutoring, trust, notifications y administration aún contienen solo contratos metadata/.gitkeep; payments adquiere exclusivamente configuración privada del receptor. agreements implementa solicitudes de producto, no condiciones, pagos ni cierre de acuerdos.

Inventario reproducible de todos los archivos y controles: [informe](../testing/evidencias/2026-12-05-cobertura-integral/inventario.md) y [JSON](../testing/evidencias/2026-12-05-cobertura-integral/inventario.json), generado con `node scripts/audit-e2e-coverage.mjs`. El análisis estático no acredita que un control persista. Los controles de formularios sin onClick pueden ser submit; deben contrastarse con su onSubmit y las pruebas, no considerarse decorativos automáticamente.

## Matriz de rutas, controles y persistencia

| Pantalla/ruta y controles | RF / HU / CA originales | API / RPC | Tabla / bucket | Prueba / estado real |
| --- | --- | --- | --- | --- |
| Registro, confirmación, reenvío, recuperación, callback, login y logout | RF-01–04 / HU-01–02 / CA-01–04 | SDK Auth existente; GET /session | auth.users; unimarket_demo_members mediante trigger de confirmación | public-auth-storage.test.mjs y public-auth-storage.spec.ts; adaptadores existentes, aceptación remota pendiente. Cualquier correo válido, sin matrícula verificada. |
| Inicio y productos: buscar, categoría, precio, condición, paginar y detalle | RF-10–12 / HU-06 / CA-10–12 | GET /products y /products/:id | vista unimarket_public_products | home-products.test.mjs y home-products.spec.ts; API real implementada, pruebas con fuente sustituida. Sin garantía remota. |
| Alta/edición de productos, pasos, fotos y reintento parcial | RF-07/09 / HU-04 / CA-07/09 | POST/PATCH /products; GET /my/products; RPC imágenes | unimarket_products; unimarket-publications privado | home-products/public-auth-storage tests y E2E existentes. No éxito si falla Storage. RPC faltantes requieren auditoría y parche acotado. |
| Mis publicaciones: abrir y editar | RF-09/32 / HU-04/17 / CA-09/32 | /my/products | unimarket_products | Pruebas home-products; pausar/reactivar/retirar por API todavía no implementado. No borrado de historial. |
| Perfil propio: cargar, editar y guardar; perfil público por UUID | RF-05/13 / HU-03/06 / CA-05/13 | GET /profiles/:id; GET/PATCH /me/profile; unimarket_public_profile / unimarket_save_profile | NUEVA candidata: unimarket_private.profiles | account-vertical.test.mjs, account-candidates.test.mjs, account-vertical.spec.ts. Código nuevo local; SQL no aplicado. Sin foto ni reputación integradas. |
| Configuración P2P: medio, titular, destino, guardar, reconsulta | RF-33 / HU-19 / CA-33 | GET/PATCH /me/payment-settings; unimarket_own_receiver / unimarket_save_receiver | NUEVA candidata: unimarket_private.receivers | account-vertical.test.mjs, account-candidates.test.mjs, account-vertical.spec.ts. Solo datos propios; no procesa dinero; SQL no aplicado. QR pendiente. |
| Solicitudes de producto enviadas/recibidas, detalle, aceptar/rechazar | RF-22/23/32 / HU-13/14/17 / CA-22/23/32 | POST /requests, GET /requests/:id, POST /requests/:id/decision | unimarket_purchase_requests | requests-contract, purchase-request-rules, first-delivery-ui. Cancelación pendiente de contrato/política; aceptación no significa pago ni acuerdo aceptado. |
| Servicios y tutorías: catálogo, filtros, detalle, publicar/editar | RF-08/10–16 / HU-05–08 / CA-08/10–16 | No endpoint de ofertas/horarios real | Sin tablas actuales identificadas para esos contratos | experience/local-market y ui-expanded-journeys son simuladores. Fuera de demo se informa integración pendiente, no lista real ficticia. |
| Reserva, solapamiento, confirmación, acceso privado y reprogramación | RF-17–21 / HU-09–12 / CA-17–21 | Sin API transaccional real | Pendiente modelo, exclusión de solapamiento y permisos contextuales | Solo simulación local. No exponer enlace hasta reserva/pago reales confirmados; no se crean reuniones. |
| Acuerdos, versiones, doble aceptación, entrega, recepción y cierre | RF-24–30/32 / HU-15–17 / CA-24–30/32 | Sin API real de acuerdos | Pendiente modelo/versiones/aceptaciones/eventos | Agreements/AgreementDetail solo demo; modo real informa bloqueo. Se conservan estados de acuerdo/pago/entrega separados. |
| Cancelación y devolución externa | RF-31/40 / HU-18/23 / CA-31/40 | Sin contrato real | Pendiente políticas de resolución, retención y seguimiento | No inventar plazo ni reembolso automático. Decisión de negocio abierta. |
| Pago y comprobante, revisión manual, observar y aclarar | RF-34–39 / HU-19–22 / CA-34–39 | Sin API real; NO conectar a receptores públicos | Falta tabla versionada y Storage de comprobantes privado | PaymentReport/PaymentPanel solo demo. Configuración de receptor nueva NO habilita exposición a contraparte ni recepción de dinero. |
| Calificaciones y perfil público con reputación | RF-41/42 / HU-24 / CA-41/42 | Sin API real de calificaciones | Pendiente relación a acuerdo completado y unicidad | No se muestran estrellas/reseñas ficticias en modo real. |
| Incidencias y evidencias | RF-43–45 / HU-25 / CA-43–45 | Sin API real | Pendiente evidencias privadas y roles de revisión | Ruta existente; demo solamente, mensajes de integración pendiente. |
| Notificaciones, filtros, leer y abrir destino | RF-46/47 / HU-26 / CA-46/47 | Sin API real ni eventos persistentes | Pendiente destinatarios/eventos propios | UI de demo. No inventar contador como actividad real. |
| Correo de avisos | RF-48 / HU-26 / CA-48 | Auth cubre confirmación/recuperación, no avisos comerciales | Proveedor y cola/eventos no integrados | No afirmar correo comercial enviado. |
| Administración, categorías, moderación, auditoría, dashboard y Excel | RF-49–54 / HU-27–29 / CA-49–54 | Módulo metadata, sin rutas reales | Modelo/roles/2FA pendientes | No hay pantalla administrativa montada: no crear acceso de estudiante a administración. |
| Portal SDD | Transversal, sin RF comercial nuevo | Navegación/documentación local | Sin persistencia comercial | ui-synthetic-demo.spec.ts; no acredita una operación de negocio. |

## Incremento nuevo: contratos y aceptación local

Perfil: el actor proviene de sesión verificada y membresía habilitada; el cliente solo envía name/school/description. Se rechazan owner_id/enabled/roles/campos extra. Nombre y escuela obligatorios; límites técnicos 160/80/5000 puntos Unicode, recorte ASCII, descripción opcional. No se infiere identidad académica por confirmar email. No se crea un perfil de ejemplo al registrarse: el titular lo completa explícitamente.

Receptor: Yape, Plin o Transferencia según RF-33, titular y destino obligatorios (160/200 puntos Unicode). No existen campos de PIN, contraseña o credenciales. El servidor no acepta cambio de propietario. Solo consulta/edita el propio receptor; compartir datos requiere un acuerdo aceptado por ambas partes y todavía está bloqueado. Sin estados de pago, transferencias, QR ni confirmación bancaria en este incremento.

UI: estados de carga/error/vacío, guardado explícito, reconsulta tras recarga y conservación de campos ante error. Instancias separadas por identidad evitan compartir formularios privados entre actores. Las pruebas E2E interceptan toda salida externa y no equivalen a Supabase real.

## SQL nuevo: revisión antes de aplicar

- `supabase/candidates/20261205000100_missing_owner_image_rpcs.sql`: solo dos RPC; compara definición, firma, propietario y search_path al reejecutar; aborta por colisión. No recrea bucket, políticas, triggers ni funciones ajenas. Conserva firmas SETOF text y void. Retira referencia exacta de producto propio habilitado; nunca borra el objeto Storage. El cliente lo borra después con la política existente.
- `supabase/candidates/20261205000200_account_profile_receiver.sql`: dos tablas privadas nuevas con RLS, sin concesiones directas a roles API; cuatro RPC de campos acotados con SECURITY DEFINER/search_path vacío. Perfil público mínimo de cuenta confirmada/habilitada; receptor solo propio. Revoca ACL directas heredadas al crear objetos para PUBLIC/anon/authenticated/service_role. Deben auditarse membresías/privilegios efectivos en el destino; no asumir que el REVOKE directo basta.
- Ninguna candidata está aplicada. No se modifican migraciones activas, políticas de otros buckets ni artefactos T034. Columnas/propietario/políticas ajenas causan aborto; hace falta revisar definiciones y restricciones remotas si las tablas ya existieran.

## Bloqueos y siguiente paso remoto

El proceso no tiene variables operativas. No se leyó .env ni se tomaron claves del navegador. No hay sesión de navegador accesible mediante el host de navegador. Por tanto, no se confirmó el Project URL frente a UniMarket Desarrollo ni se conectó a Supabase.

La usuaria confirmó frontend/API producción en `https://marketplace-project-production-91a162e6.up.railway.app`, rama `principal`, y API desarrollo `https://marketplace-dev-f294643e.up.railway.app`; su rama conectada aún no está confirmada. Falta frontend de desarrollo confirmado. Un nombre de dominio dev no prueba el entorno. Branch es una rama; Root Directory debe ser `/unimarket`, builder Dockerfile. No se cambia producción ni se activa su CORS de desarrollo.

1. Operadora confirma privadamente el proyecto Supabase de desarrollo frente al Project URL de la aplicación y el servicio/rama de desarrollo en Railway.
2. Revisar/ejecutar únicamente la inspección de metadatos [preparada](../testing/evidencias/2026-12-05-cobertura-integral/inspeccion-desarrollo.sql); no leer filas Auth o de negocio en esa inspección. Comprobar Data API y mantener unimarket_private fuera de esquemas expuestos.
3. Si ambas RPC siguen faltando, revisar el parche 001; si una ya existe, comparar su definición y preparar solo lo ausente. Revisar la candidata 002 y sus efectos antes de aplicación autorizada. No volver a ejecutar las candidatas grandes de registro/Storage/edición.
4. Validar con dos cuentas sintéticas nuevas e identificadas, sin reutilizar UUID de T034: confirmación/membresía, acceso API, propietario contra tercero, publicación y JPEG/JFIF/PNG, reabrir referencias y denegación de imágenes de producto oculto; no usar producción. Registrar IDs en manifiesto independiente, capturar solo códigos/conteos. Limpieza limitada a los IDs creados y verificada; ante discrepancia conservar manifiesto y detenerse.
5. Una aceptación remota no cierra T034 histórico ni recupera el JWT previo de D. Las demás capacidades de la matriz necesitan sus incrementos verticales y decisiones de negocio; esta entrega no las presenta como completadas.
