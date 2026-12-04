**Contrato 0.2.0 — Inicio y edición propia, 04/12/2026:** OpenAPI ahora declara **11 operaciones / 8 paths**. GET público `/products` añade `q`, `category`, `min_price`, `max_price`, `condition` además de limit/offset; ILIKE título o descripción, categoría exacta, filtros en proveedor. GET privados `/my/products`, `/my/products/:id`; PATCH privado `/products/:id` recibe los cinco campos ProductInput y rechaza protegidos. GET propio devuelve Product; listado propio `{items:Product[]}`; PATCH responde Product confirmado. 401 sin sesión, 403 deshabilitado, 404 ajeno/ausente, 422 payload inválido, 503 fuente incierta; no-store. RPC Storage propuestas `unimarket_owner_product_images(uuid)` y `unimarket_detach_product_image(uuid,text)` solo authenticated; sin acceso libre a image_paths. [Criterios y revisión SQL](../../docs/sdd/08-inicio-productos-api.md). Las cifras de ocho operaciones inferiores son históricas.

**Contrato incremental 04/12/2026:** [Auth público/Storage](../../docs/architecture/06-auth-publico-storage.md). Auth vía SDK: signup, resend, password login, PKCE callback, recovery/updateUser y logout. API Express conserva rutas/DTO, pero verifica email confirmado antes de membresía. Data API añade RPC propuestas `unimarket_product_images(p_product_id uuid)` (anon/authenticated, setof text) y `unimarket_attach_product_image(p_product_id uuid,p_path text)` (authenticated, void). Storage bucket privado `unimarket-publications`: upload propio sin upsert, lectura solo propia o ligada a producto público habilitado. Sin service_role ni modificación de la vista histórica/hook. Son candidatas locales pendientes de aprobación/aplicación remota.

# Contrato HTTP propuesto — fase 1

## Nota técnica F03 / Data API directa — candidata, 2026-11-30

Las rutas de este contrato corresponden a Express. F03 prueba también Data API
directa; no confundir su traducción SQLSTATE/HTTP con los errores del backend.
En laboratorio PostgreSQL 17.12/PostgREST 12.2.3, DML anónimo sobre la vista con
JOIN devolvió 500/55000; añadir un trigger INSTEAD OF sin GRANT DML produjo
401/42501 en POST/PATCH/DELETE. No se acepta un 500 como denegación correcta.
La función NO se ejecutó bajo anon: la vista quedó marcada modificable y el
control de permisos rechazó antes de llamarla. Los seis casos conservaron datos,
ACL y GET seguro, según [evidencia](../../docs/testing/evidencias/034-f03-postgrest-local.md).

Se propone una [candidata incremental](../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql),
sin aplicarla ni cambiar GET, DTO, permisos o requisitos originales. F03 exige
denegación 401/403 y cero efectos; un futuro 401 del proveedor no acredita por sí
solo el guard de identidad Express ni ejecución del trigger. La combinación
local no prueba Supabase. El archivo exacto pasó validación local aislada de
instalación y tres métodos anon (401/42501 sin efectos); autoridad/ACL reales deben revisarse
antes de cualquier ejecución nueva. La corrida histórica conserva F03 failed y
blocked, sin replay automático.

Fecha: 2026-11-25; estado actualizado 2026-11-26. Routers, casos de uso y composición final T027 implementados/verificados localmente con infraestructura doble; conexión real todavía pendiente. Fuente: [spec.md](../spec.md) y [modelo](../data-model.md). Base `/api/v1`; JSON; API única Express. El `/health` técnico existente no acredita Auth, datos ni disponibilidad comercial.

## Identidad y reglas comunes

El navegador usa Supabase Auth para login/logout de cuentas previamente preparadas. Envía `Authorization: Bearer <token>` a nuestra API; el marcador describe el formato, no un token real. Express verifica identidad con Auth y obtiene habilitación por M01. No acepta user_id, roles ni flags de habilitación elegidos por cliente. Los adaptadores usan clave publicable y JWT del actor para mantener RLS. Credenciales de sesión no aparecen en DTO ni logs.

Solo `GET /products` y `GET /products/:id` son públicos, de solo lectura y no requieren Bearer. Devuelven una proyección segura del catálogo y nunca datos de propietario/miembros, solicitudes, imágenes o pagos. La lectura pública usa la vista `public.unimarket_public_products`, sin conceder `SELECT anon` sobre tablas base. Las demás rutas exigen sesión válida; las operaciones comerciales requieren miembro habilitado. Toda respuesta HTTP lleva `Cache-Control: no-store` y bypass en Cloudflare. Las rutas públicas no consultan la caché autenticada de aplicación; esta solo puede reutilizar la proyección autenticada de ADR-11 después de verificar JWT/habilitación y revalidar fuente RLS. No retornar SQL, stack, mensajes remotos sin filtrar ni valores de configuración. Cuerpo con campos desconocidos/protegidos se rechaza; no ignorar silenciosamente intentos de suplantación. Identificadores/clave de intento deben ser UUID válidos.

| Ruta propuesta | Entrada permitida | Resultado | ACC / referencias originales |
| --- | --- | --- | --- |
| `GET /session` | Bearer; sin cuerpo | 200: `user_id`, `enabled` de la identidad propia. Puede devolver enabled=false sin datos comerciales; negocio seguirá denegado. No lista miembros ni correos. | 01–03; RF-03/HU-02/CA-03, RF-06/HU-03/CA-06 |
| `POST /products` | title, description, category, price_amount, condition_description | 201: Product. Identidad, disponibilidad y fecha derivadas, no enviadas por cliente. | 04–06; RF-07/HU-04/CA-07, RF-06/HU-03/CA-06 |
| `GET /products` | Público, sin Bearer; sin búsqueda/filtros comerciales | 200: `items` de PublicProduct disponibles con oferente habilitado; arreglo vacío válido. Orden estable por creación descendente e id. | 07–08; RF-10/HU-06/CA-10, RF-06/HU-03/CA-06 |
| `GET /products/:id` | Público; UUID de producto | 200: PublicProduct disponible o 404 sin revelar datos ocultos. | 07–08; mismos pares anteriores |
| `POST /requests` | product_id, idempotency_key | 201: Request nueva pending; 200: Request propia del mismo intento/producto, también tras ocultarse el producto; 409 si esa clave se reutilizó para otro producto. Recuperar intento propio antes de comprobar disponibilidad. | 09–12; RF-22/HU-13/CA-22, RF-06/HU-03/CA-06 |
| `GET /requests` | `direction=sent` o `received`, obligatorio | 200: `items` de Request propias según participación; orden creación descendente e id. No incluye solicitudes ajenas ni implementa búsqueda de catálogo. | 17–18; RF-32/HU-17/CA-32, RF-06/HU-03/CA-06 |
| `GET /requests/:id` | UUID solicitud | 200: Request para participante habilitado; 404 para ajeno/inexistente. | 17–18; mismos pares anteriores |
| `POST /requests/:id/decision` | `status`: accepted o rejected | 200: Request resuelta por propietario. Repetición de la misma decisión devuelve resultado sin transición nueva; incompatible 409. | 13–16,19; RF-23/HU-14/CA-23, RF-06/HU-03/CA-06 |

Listados mínimos, con límite de respuesta y paginación técnica si hace falta para la meta de 10 000 cuentas registradas (no concurrentes); no se sustituye el RF de filtros ni se acredita esa capacidad por especificación. No hay endpoints para registro, editar/borrar productos, imágenes, miembros, avisos, acuerdos, pagos ni historial completo.

## DTO de salida

| DTO | Campos expuestos | Exclusiones y validación |
| --- | --- | --- |
| PublicProduct | id, title, description, category, price_amount, condition_description, created_at | DTO exclusivo de GET público. Omite owner_id, is_available, image_paths, membresías, correos, solicitudes y pagos. |
| Product | id, owner_id, title, description, category, price_amount, condition_description, is_available, created_at | DTO de rutas autenticadas que lo requieran; no devolverlo en catálogo público. Precio cadena decimal exacta en centavos, sin moneda inferida. Límites según modelo. No imagen, correo, sesión, solicitudes ni pagos. Los UUID son referencias técnicas, no autorización. |
| Request | id, product_id, buyer_id, seller_id, idempotency_key, status, created_at, decided_at | Solo participantes; clave de intento UUID sin significado secreto. Fechas ISO UTC del servidor; decided_at nulo en pending. No datos privados de Auth. No requiere join a producto oculto para mostrar historia. |

Requests de entrada no incluyen id, owner_id, buyer_id, seller_id, created_at, decided_at ni status inicial. Decisión solo admite status, sin campos adicionales. title/description/category/conservación no vacíos tras trim, precio no negativo/NaN/no representable; rechazar exceso de precisión sin inventar redondeo. Las reglas de dominio deben coincidir con restricciones SQL; límites técnicos se revisan antes de aplicar.

## Errores seguros

Forma: `error` con `code`, `message` y opcional `fields` (solo nombres fijos permitidos, sin valores enviados). Campos desconocidos se identifican con `body`, sin devolver claves arbitrarias recibidas; los campos de esquema protegidos conocidos conservan su nombre. No incluir cuerpos del proveedor ni Authorization. Priorizar autorización antes de consultar datos ajenos.

| Estado | Situación |
| --- | --- |
| 400 | JSON/UUID/direction mal formado. |
| 401 | Bearer ausente, inválido o expirado verificado como tal. Fallo de red de Auth no debe confundirse con credenciales inválidas. |
| 403 | Miembro no habilitado; autocompra; comprador participante que intenta decidir. No permitir operación. |
| 404 | Producto no visible/inexistente o solicitud ajena/inexistente; mismo mensaje para no filtrar existencia. |
| 409 | Producto dejó de ser contratable, clave de intento vinculada a otro producto o decisión incompatible con final existente. |
| 422 | Campos obligatorios/datos fuera de contrato o campos protegidos/desconocidos; cero efectos. |
| 503 | Proveedor inaccesible/timeout, sin detalle sensible. Si el resultado de una escritura es incierto, no afirmar que falló sin efectos: reconsultar/reintentar con la misma clave. |
| 500 | Fallo interno inesperado, mensaje genérico y registro técnico sanitizado. |

Ante producto no visible, no devolver propietario ni explicar si existe; un producto visible que deja de estar disponible durante la escritura puede producir conflicto seguro. Mapear errores de permisos, restricciones y unicidad según contexto validado; no convertir indiscriminadamente todo error SQL en 409. La decisión concurrente usa UPDATE condicionado a pending; cero filas requiere lectura autorizada para distinguir repetición compatible de conflicto. El trigger es segunda defensa; no hacer upsert de solicitudes ni reescribir campos.

## Orden idempotente de POST /requests

1. Autenticar y verificar identidad/habilitación; validar forma de entrada. El comprador procede del actor verificado, nunca del cuerpo.
2. Consultar por ese comprador y clave con su JWT/RLS, sin comprobar aún disponibilidad. Un error de consulta no se trata como ausencia.
3. Si existe, comparar producto: mismo producto devuelve 200 con la solicitud existente, sin INSERT ni efecto nuevo, aunque esté ahora oculto; otro producto devuelve 409 sin consultar ni revelar ese producto.
4. Solo si no existe, comprobar mediante contrato público catálogo disponible/propietario habilitado, rechazar autocompra e insertar campos permitidos. La base revalida sus invariantes. Creación nueva devuelve 201.
5. Ante colisión o respuesta incierta de INSERT, releer primero el intento autorizado y aplicar el paso 3 si aparece; si no, informar el error seguro según contexto. No hacer upsert ni repetir a ciegas; conservar restricciones y triggers SQL.

Caso obligatorio: solicitud creada, producto ocultado mediante fixture autorizado y comprador todavía habilitado → mismo intento devuelve el mismo id/estado sin duplicar; clave nueva no crea solicitud; misma clave/otro producto no sustituye la original. No permite lectura a terceros o cuentas deshabilitadas.

## Montaje aislado de pruebas HTTP

T007 prepara `tests/helpers/http-harness.mjs`: aplicación Express mínima con JSON, no-store y traducción segura de errores; recibe fábrica del router y puertos dobles. No importa `composition/server.ts`, configuración real ni clientes Supabase reales; no arranca la aplicación comercial completa. Un listener de prueba, si se necesita, es efímero en loopback y se cierra al terminar.

Fábricas previstas de presentación: `createSessionRouter` (M01), `createProductRouter` (M02), `createRequestRouter` (M04); reciben casos de uso y puertos de identidad inyectables. El harness monta cada router bajo `/api/v1` con el mismo guard/errores de la aplicación. Los dobles sustituyen dependencias externas, nunca las respuestas comerciales del router real bajo prueba.

T008 prepara contratos/fixtures de acceso sin router real; su cierre comprueba solo preparación sintáctica, matriz y datos sintéticos, sin afirmar denegaciones HTTP. T014 consume esa preparación, T015 prepara adaptadores y T016 implementa createSessionRouter/guard reales. T066 depende de T008/T016/T007 y ejecuta todos los contratos de acceso con el montaje aislado; no admite omisiones ni errores de importación como prueba negativa. T017 y T027 exigen T066 completa. T009/T010 preparan contratos de producto/solicitud, cuya ejecución completa sigue en T020/T026, sin depender de T027. T027 añade composición final y smoke test, no es prerrequisito del montaje aislado.

## Prueba de contrato y seguridad

Comprobar ACC-01 a ACC-20 vía HTTP y comparar con REST directo bajo JWT reales tras autorización del entorno. Probar same-key/mismo-producto, same-key/otro-producto, tres reenvíos simultáneos y dos decisiones incompatibles. Probar C con ID conocido y campos falsificados. Cada entrada inválida de producto exige comprobar error/campo y ausencia de escrituras: en contratos, repositorio doble sin inserciones y estado sin cambios; en integración autorizada, comparar IDs de productos del actor antes/después con fixture aislado sin escrituras concurrentes. Usar lecturas autorizadas con JWT, nunca una clave que omita RLS. Cubrir cada obligatorio omitido/blanco, límites/formatos inválidos, precio negativo/no representable y campos protegidos/desconocidos según modelo.

El contrato no reemplaza RLS ni demuestra que esté aplicada. Logout pertenece a Auth/UI y no crea un endpoint ficticio que prometa invalidar todos los JWT inmediatamente.

## Contrato de caché autenticada y entrega — ADR-11

S2-D01 conserva la caché únicamente para las rutas autenticadas. GET /products y
GET /products/:id en modalidad pública usan la proyección segura de la vista y
omiten completamente el puerto/caché autenticado de aplicación M02. Las rutas
autenticadas pueden usar ese puerto después de verificar identidad/habilitación
por petición y revalidar la proyección con JWT/RLS. Productos propios ocultos no
forman la entrada común. Ninguna ruta de API usa caché HTTP, CDN o Worker Cache API.

La respuesta HTTP mantiene no-store aunque internamente se reutilice un DTO común.
No cachear bearer, membresía/habilitación ni listas enviadas/recibidas; proveedor
de datos con clave publicable/JWT y RLS. Creación persistida invalida antes de
responder éxito; edición/ocultación futuras y cambios externos siguen el protocolo
de ADR-11. Generación protege fills concurrentes; TTL de respaldo 15 s, sin stale.
Si falla caché, recurrir a fuente autorizada; si falla fuente/autorización, error
seguro sin servir copia. La solicitud de compra sigue lectura autoritativa y el
orden idempotente, sin consultar caché como autorización.

T028 incorpora VITE_API_BASE_URL como entrada pública del proceso de build para
API HTTPS aprobada, sin añadirla a archivos privados/plantillas ni usar localhost del visitante.
Local conserva proxy /api/v1. CORS permite solo orígenes exactos aprobados. Swagger
no persiste tokens. Los estáticos versionados pueden entrar en CDN; no API auth.

Evidencia de ACC-S2-01–11 y rutas de CI/CD se define en
[spec.md](../spec.md#aceptación-técnica-adicional-de-sprint-2--cloudflare-y-caché)
y [ADR-11](../../../docs/architecture/03-cloudflare-ci-cache.md).


### Estado local al cierre del lote 2026-11-26

23 contratos de acceso, 73 de productos y 58 de solicitudes ejecutados con routers
/casos reales y puertos externos dobles; 61/31 reglas de producto/solicitudes
verificadas con implementaciones reales. No demuestra SQL aplicado, RLS remoto,
Auth real o frontend. HTTP de pruebas solo en loopback. El harness admite 64 KiB
para respetar 5.000 puntos Unicode en UTF-8; T027 deberá conservar compatibilidad.
Orden estable implementado: creación descendente, id ascendente como desempate.
La regla T006 de precio exacto y recorte U+0020/límites Unicode rige la validación;
la candidata SQL sigue pendiente de corrección y revisión antes de aplicar.
