**Edición propia no aplicada — 04/12/2026:** [candidata incremental](../../supabase/candidates/20261204000200_product_owner_edit.sql) permite UPDATE solo de los cinco campos de producto con política por propietario habilitado; añade RPC de fotos propias/retiro de vínculo. Depende del incremento Auth/Storage, no cambia la vista de siete campos, FK, hook o datos de T034. [Revisión y efectos](../../docs/sdd/08-inicio-productos-api.md).

**Incremento no aplicado 04/12/2026:** [candidata de registro y Storage](../../supabase/candidates/20261204000100_public_registration_storage.sql) propone trigger Auth de provisión por confirmación, bucket privado y RPC estrechas de imágenes. Conserva nombres/FK, membresías existentes y la vista pública de siete campos. [Diseño y pendientes](../../docs/architecture/06-auth-publico-storage.md). No modifica los SQL históricos ni acredita integración remota.

# Modelo de datos de fase 1

## Estado incremental propuesto — 2026-11-30

La migración aplicada conserva SHA-256
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
Se propone, sin aplicar, [guardia incremental de vista](../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql),
SHA-256 4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
No cambia tablas, relaciones, proyección de siete campos, JOIN/filtros, propietario
de vista, RLS ni grants SELECT/DML existentes. Añade función privada SECURITY
INVOKER/search_path vacío/42501 y trigger INSTEAD OF para los tres métodos DML.
EXECUTE de la función nueva se revoca a PUBLIC, roles API y lector; sin GRANT de
escritura. Migrador con autoridad efectiva TRIGGER y CREATE/USAGE previa, sin
concesiones automáticas; guardas de colisiones. Archivo incremental exacto
validado en laboratorio efímero PostgreSQL 17.12/PostgREST 12.2.3: instalación por
migrador no superusuario autorizado, rechazo por autoridad/colisiones sin efectos
parciales, ACL/metadatos existentes y datos conservados. Validación local no
equivale a Supabase; revisión/autoridad real y autorización remota pendientes.

El laboratorio PostgreSQL 17.12/PostgREST 12.2.3 observó 500/55000 sin trigger y
401/42501 con él en POST/PATCH/DELETE, sin efectos. **Anon no ejecutó la función**:
se denegó por permisos tras marcar la vista modificable mediante trigger. La
función sí se observó en el control postgres del laboratorio. No demuestra
equivalencia con Supabase ni corrige la corrida blocked/F03 failed. Véase
[evidencia y límites](../../docs/testing/evidencias/034-f03-postgrest-local.md).
Las secciones históricas inferiores conservan candidatas y validaciones previas.

Fecha: 2026-11-25; revisión local T067/T068 del 2026-11-26; enmienda de catálogo público T069 del 2026-11-26. Diseño derivado de [spec.md](spec.md), [modelo SDD](../../docs/architecture/02-datos-mvp.md) y [SQL candidato](../../supabase/migrations/20261125000100_product_purchase_requests.sql). **La candidata T069 ya incluye la vista pública; no se ha ejecutado ni aplicado esta revisión SQL y no acredita integración remota.** SHA-256: `c1e4de8dd09fffcbe2fcb0a0bed259339ee1773949210f5de1bcaf0058ddf77a`. Su revisión humana, pruebas SQL y nuevo dry-run autorizado siguen pendientes antes de cualquier aplicación; véase [evidencia T069](../../docs/testing/evidencias/069-catalogo-publico.md).

## Entidades y propiedad

| Entidad / módulo | Campos del candidato | Reglas |
| --- | --- | --- |
| `auth.users` / Supabase Auth | Identidad UUID administrada por Auth | Referencia externa; esta fase no crea cuentas desde la aplicación ni altera la tabla. |
| `public.unimarket_demo_members` / M01 | `user_id uuid` PK/FK auth.users; `enabled boolean` default false | Lista habilitada para desarrollo. Solo lectura de fila propia por autenticado; sin autoalta, autoactivación ni cambios comerciales. |
| `public.unimarket_products` / M02 | `id uuid` generado; `owner_id uuid` FK miembro/actor; `title text`; `description text`; `category text`; `price_amount numeric sin escala fija (CHECK de centavos/rango)`; `condition_description text`; `image_paths text[]` vacío reservado; `is_available boolean` default true; `created_at timestamptz` servidor | Crear requiere dueño habilitado auténtico. Título 1–160, descripción 1–5000, categoría 1–80, conservación 1–200 tras trim; precio >=0 y distinto de NaN. Sin carga de imágenes ni edición/borrado desde aplicación. |
| `public.unimarket_public_products` / M02 | Vista de siete campos: `id`, `title`, `description`, `category`, `price_amount`, `condition_description`, `created_at` | Incluida en la candidata T069, sin ejecución. Solo lectura de productos disponibles de oferentes habilitados; no expone dueño ni datos privados. Permisos efectivos y filtrado en motor pendientes de prueba. |
| `public.unimarket_purchase_requests` / M04 | `id uuid` generado; `product_id uuid` FK producto; `buyer_id uuid` FK miembro; `seller_id uuid` FK miembro; `idempotency_key uuid`; `status text` default pending; `created_at timestamptz`; `decided_at timestamptz` nullable | Comprador y vendedor distintos, derivados de actor/producto por trigger. Unicidad `(buyer_id,idempotency_key)`; estado y fecha coherentes. No se aceptan partes/fechas elegidas por cliente. |

Relaciones: usuario Auth tiene como máximo una membresía; miembro posee muchos productos; producto tiene muchas solicitudes; miembro participa en muchas solicitudes como comprador o propietario. FK con restricciones preservan referencias históricas. No hay relación a pago, acuerdo final, reserva, chat ni archivos de Storage.

Precio viaja como cadena decimal sin símbolo de moneda; conserva el rango 0..9999999999.99 y centavos exactos, usando numeric sin escala fija para no perder la entrada antes de comprobarla. La moneda, cotización o política de redondeo comercial no se decide aquí. El frontend no interpreta muestras del prototipo como datos reales. Categoría es texto del candidato, sin inventar catálogo administrativo. Los límites técnicos fueron confirmados en T006, sin crear nuevos RF: recorte U+0020, no vacíos y 160/5000/80/200 puntos Unicode. Precio exacto en centavos: 1.230 equivale a 1.23; 1.231 y negativos se rechazan antes del redondeo. T067 corrige la candidata y T068 exige validación final local antes de T027; la nueva revisión requiere revisión humana y nuevo preview autorizado antes de aplicar.

## Estados y consistencia

| Estado inicial | Acción autorizada | Estado final | Efecto |
| --- | --- | --- | --- |
| No existe | B habilitado solicita producto disponible de A habilitado, B≠A | `pending` | Partes y fecha derivadas en base. |
| `pending` | Propietario A acepta continuar | `accepted` | `decided_at` servidor; no crea acuerdo ni marca vendido. |
| `pending` | Propietario A rechaza | `rejected` | `decided_at` servidor. |
| `accepted` o `rejected` | Repetición idéntica | Sin transición | API devuelve resultado existente sin UPDATE nuevo. |
| Resuelta | Intento incompatible/reabrir/borrar | Denegado | Estado final inmutable. |

`pending` exige decided_at nulo; resuelta exige fecha de decisión. Producto, partes, clave de intento y fecha de creación no se reescriben. La actualización condicional y trigger impiden dos decisiones finales; probar simultaneidad. No se impone una única solicitud por producto/comprador: distintos intentos no son duplicados automáticamente. Ante misma clave/otro producto, la API devuelve conflicto.

Orden de envío/reintento: autenticar y validar identidad/habilitación y forma de
identificadores; buscar por comprador autenticado y clave bajo su JWT/RLS. Si
existe, comparar product_id y devolver la solicitud propia sin INSERT ni consultar
disponibilidad, incluso si el producto se ocultó después; otro producto produce
conflicto. Solo si no existe se consulta disponibilidad/propietario, se rechaza
autocompra y se intenta insertar. Ante carrera o respuesta incierta de INSERT,
releer primero el intento propio y aplicar la misma comparación si aparece; en
caso contrario traducir el error seguro, sin reintentos ciegos. Un fallo de lectura
no significa ausencia ni habilita escribir. Esto no modifica SQL ni amplía RLS;
cuentas deshabilitadas siguen denegadas.

## Permisos y RLS previstos por candidato y enmienda pública

| Actor/recurso | Lectura | Inserción | Modificación/borrado |
| --- | --- | --- | --- |
| Anónimo / tablas base, membresías y solicitudes | No | No | No |
| Anónimo / `public.unimarket_public_products` (incluida en candidata T069) | Solo proyección de productos disponibles cuyo propietario esté habilitado | No | No |
| Autenticado / membresía | Solo fila propia | No | No |
| Miembro habilitado / productos | Disponibles o propios; vendedor habilitado | Solo título/descripción/categoría/precio/conservación; owner auténtico | No UPDATE/DELETE; disponibilidad es fixture técnico o fase posterior autorizada. |
| Miembro habilitado / solicitudes | Solo comprador o vendedor reales | Solo product_id y clave de intento; trigger deriva partes/estado/fechas | Solo status y solo vendedor desde pendiente; no DELETE ni cambios de otros campos. |
| No habilitado/deshabilitado | Puede leer membresía propia, no datos comerciales | No | No |

Listado comercial filtra disponibles; acceso SQL a productos propios no autoriza agregar UI de gestión RF-09. Un participante habilitado conserva lectura de su solicitud histórica aunque el producto se oculte; no ampliar RLS de productos para enriquecer esa pantalla. Un usuario deshabilitado pierde acceso comercial. No exponer membresías ajenas ni correos de Auth.

La candidata T069 revoca privilegios amplios y habilita RLS en las tres tablas base. **Ya crea `public.unimarket_public_products`** con exactamente `id, title, description, category, price_amount, condition_description, created_at`. La definición usa JOIN con membresías y filtros de producto disponible y propietario habilitado; no proyecta `owner_id`, `image_paths`, disponibilidad interna, miembros, solicitudes ni datos de Auth. Concede solo `SELECT` de la vista a `anon` y `authenticated`, sin conceder acceso anónimo directo a las tablas base.

La vista declara `security_barrier=true` y `security_invoker=false`. Su dueño previsto es el rol nuevo `unimarket_public_reader`, NOLOGIN/NOINHERIT/NOBYPASSRLS y sin privilegios de superusuario, creación de roles/bases o replicación. No es dueño de las tablas: recibe SELECT por columnas necesarias y políticas RLS propias para productos disponibles y miembros habilitados. La candidata concede temporalmente CREATE de esquema y membresía al migrador para transferir la vista nueva, y los revoca después; no cambia propietarios de tablas ni añade FORCE RLS. Antes de aplicar deben revisarse permisos del migrador, soporte de versión, dueño efectivo, membresías y ACL heredadas, incluida cualquier concesión CREATE por PUBLIC. La barrera de seguridad no sustituye esas comprobaciones ni prueba RLS.

Este diseño está preparado, no aprobado ni probado en un motor SQL. Si el destino no permite garantizar privilegios mínimos y filtrado, detener y revisar un mecanismo equivalente antes de habilitarlo. La API pública consume únicamente la proyección mediante clave publicable, sin service-role ni caché autenticada. Los índices cubren owner/disponibilidad, comprador/vendedor y producto. `unimarket_private` aloja funciones y triggers y debe permanecer fuera de Data API; la exposición real del proyecto sigue sin confirmar. Funciones definer conservan search_path vacío y objetos cualificados; revisar dueño y EXECUTE antes de aplicar.

## Revisión pendiente del candidato

1. Contrastar versión/configuración real del proyecto dedicado, estado de migraciones y colisiones de objetos. La migración no usa creación tolerante para esconder una estructura inesperada.
2. Revisar FK, grants por columna, políticas USING/WITH CHECK, triggers, search_path, dueño/EXECUTE de funciones y exposición de esquemas. No aplicar como prueba.
3. Contrastar en SQL y API las reglas técnicas confirmadas por T006; no añadir moneda, caducidad, bloqueo o retención. La revisión anterior tuvo pruebas locales; la candidata T069, incluida su vista y permisos, todavía requiere revisión y ejecución de pruebas SQL expresamente autorizada. No trasladar resultados del hash anterior.
4. T005 ya recibió un preview manual filtrado y T006 aprobó políticas; un candidato corregido requiere nueva revisión y preview autorizado. El detalle/historial remoto no se confirmó con la salida filtrada. Aplicación aparte; preview no prueba SQL ejecutado.
5. La candidata nueva debe recibir revisión humana y dry-run actualizado autorizado; el SQL previo y su dry-run no cubren la vista pública. Tras aplicación expresamente autorizada en otra tarea, probar REST directo como `anon`, JWT authenticated habilitado/no habilitado y concurrencia. Confirmar que anon puede seleccionar solo la vista y no tablas base/membresías/solicitudes, que la vista omite productos ocultos y oferentes deshabilitados, y que ningún dato excluido aparece. PGlite previo no acredita esos resultados.

Preparación de cuentas, membresías y cambios de disponibilidad para negativos requiere procedimiento autorizado separado con datos sintéticos; no se crea panel administrativo ni se da un endpoint comercial para esas operaciones. No se incluyen seeds con contraseñas, buckets, migración nueva ni instrucciones de modificación remota en este documento.

## Caché autenticada sin cambios de esquema

[ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md) incorpora caché derivada de Product para las rutas autenticadas, no SELECT anónimo a las tablas base. JWT/habilitación se comprueban antes del lookup y los hits se revalidan con RLS del actor; no incluir productos propios ocultos. Las rutas públicas leen la vista segura y omiten esa caché. Sin versión/updated_at, comparar proyección actual es el fallback seguro para caché autenticada. No añadir columnas para simular coherencia. Invalidar tras cambios de visibilidad; TTL 15 s, nunca autorización cacheada. RF-09 sigue pendiente; pruebas usan dobles o fixtures externos autorizados.


## Revisión local T067/T068 — 2026-11-26

Regla aprobada T006: conservar el rango original 0..9999999999.99, pero recibir
price_amount como numeric sin typmod para no redondear antes de validar. Rechazar
no finitos, negativos y valores distintos de trunc(valor,2); 1.230 es válido.
Solo después se normaliza a dos decimales. CHECK adicional conserva la defensa
de rango/centavos. BEFORE INSERT OR UPDATE normaliza los cuatro textos con
btrim(valor, chr(32)); CHECK exige longitud 1..160/5000/80/200 en puntos Unicode.
No se amplían grants de UPDATE. Nueva función guard_product_values, SECURITY
INVOKER, search_path vacío y EXECUTE revocado a PUBLIC/anon/authenticated; las
cuatro SECURITY DEFINER anteriores y las políticas RLS se conservan.
T068 verifica permisos efectivos, herencia y ausencia de persistencia inválida.
No acredita JWT/PostgREST, exposición de esquema ni ACL/historial remotos.

## Enmienda de catálogo público — 2026-11-26

La meta de plataforma considera 10 000 cuentas registradas, no conexiones
simultáneas. El catálogo de solo lectura queda disponible sin cuenta mediante
`GET /products` y `GET /products/:id`; publicar, solicitar y consultar procesos
comerciales requiere cuenta y membresía habilitada. La vista pública ya está
incluida en la candidata T069 identificada al inicio; sus pruebas con `anon`
están preparadas y pendientes de ejecución autorizada.
T067/T068 y su evidencia corresponden únicamente al SQL anterior sin vista: no
se reabren ni se presentan como validación de esta enmienda. Se actualizó el
archivo candidato existente, sin aplicarlo ni ejecutar SQL o dry-run de T069.
T034 permanece pendiente y el estado de tareas se conserva en 48/69.
