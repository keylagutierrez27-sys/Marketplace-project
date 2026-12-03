# Especificación mínima de datos: productos y solicitudes

Fecha: 25 de noviembre de 2026. Estado: candidato revisable, **no aplicado a Supabase**.
Deriva del [alcance acotado](../sdd/01-alcance-mvp.md), [matriz original](../sdd/00-trazabilidad.md)
y [arquitectura limpia](01-diseno-tecnico.md). No documenta funciones comerciales
ya construidas. Migración: [20261125000100_product_purchase_requests.sql](../../supabase/migrations/20261125000100_product_purchase_requests.sql).

## Propiedad y persistencia

M01 controla habilitación de cuentas sintéticas; M02 productos; M04 solicitudes.
Las tablas están en public para Data API, con prefijo unimarket para evitar
confundirlas con otros modelos. El esquema unimarket_private no es expuesto como
API y contiene funciones técnicas de validación. API Express sigue siendo el
punto de entrada comercial: adaptadores futuros utilizarán Data API con clave
publicable y JWT del actor, no un rol privilegiado que evada RLS. Esto concreta
persistencia del recorte sin elegir todavía un cliente SQL directo ni DATABASE_URL.

Dominio, casos de uso y contratos seguirán separados de SDK y registros SQL.
Las restricciones de base son defensa adicional; no reemplazan permisos API.
Las funciones controladas que comprueban participante/publicación coordinan las
invariantes cruzadas; no autorizan que repositorios de aplicación modifiquen
tablas ajenas indiscriminadamente.

## Entidades y campos

| Tabla / propietario | Campos principales | Restricciones |
| --- | --- | --- |
| auth.users / Supabase Auth | id | Existente en Supabase; no se crea, altera ni llena por la migración. No se copian correos, nombres ni contraseñas. |
| unimarket_demo_members / M01 | user_id UUID PK/FK auth.users, enabled boolean default false | Habilitación explícita por operador autorizado. authenticated solo consulta su fila; no crea ni modifica habilitación. No se confía en metadata editable del usuario. |
| unimarket_products / M02 | id UUID, owner_id, title, description, category, price_amount numeric sin escala fija (CHECK de centavos/rango), condition_description, image_paths, is_available, created_at | owner_id deriva de auth.uid; FK a miembro. Campos de texto no vacíos, precio no negativo ni NaN. Fecha/ID en servidor. Solo creación/lectura por authenticated; sin UPDATE/DELETE. |
| unimarket_purchase_requests / M04 | id UUID, product_id, buyer_id, seller_id, idempotency_key UUID, status, created_at, decided_at | FK a producto/miembros; participantes distintos. Trigger deriva comprador/vendedor. Estado inicial pending; decisión accepted/rejected con fecha de servidor. Identidades, producto y creación inmutables. |

Los límites 160/5000/80/200 caracteres y precisión decimal son decisiones técnicas
propuestas para revisión previa a aplicar, no políticas nuevas de la propuesta.
Precio es dato de oferta, sin generar cobros ni fijar política de cotización o
moneda por esta migración. Categoría textual evita implementar RF-49 administrativo.
image_paths queda reservado vacío: authenticated no recibe privilegio de insertar
esa columna. No hay bucket, política Storage ni subida de imágenes en este recorte;
por ello RF-07 sigue parcial. No se publican datos de pago ni enlaces de sesiones.

## Solicitud y concurrencia

Una solicitud significa interés estructurado en un producto. El insert recibe
solo product_id e idempotency_key. Un trigger confirma usuario habilitado,
publicación disponible, vendedor habilitado y comprador distinto del propietario;
deriva buyer_id/seller_id y fechas/estado. Bloquea en lectura la fila de producto
durante esa comprobación. No acepta actor o estado indicados por el cliente.

Unicidad buyer_id + idempotency_key evita efectos duplicados al repetir la misma
acción. La API futura debe exigir UUID de idempotencia, comparar el producto si
encuentra una clave ya usada y devolver el resultado existente o conflicto. No se
impone unicidad comprador/producto como una prohibición comercial no acordada.

Solo seller_id puede actualizar la columna status de pending a accepted/rejected.
RLS usa estado anterior y verifica el nuevo; el trigger vuelve a validar actor,
transición e identidad, y fija decided_at. Una segunda decisión no cambia una ya
resuelta; concurrencia serializa sobre la fila y debe traducirse a resultado o
conflicto en API. No hay borrado, reapertura ni cancelación en este recorte.

Aceptar significa **continuar**, sin acuerdo, reserva, pago ni entrega; tampoco
marca vendido el producto. Varias solicitudes pueden aceptar continuar sin que
esto garantice venta o disponibilidad contractual. Las fases siguientes siguen
diferidas. Los participantes conservan acceso a su solicitud si luego se oculta
la publicación; un usuario deshabilitado pierde acceso de negocio.

## Matriz de acceso RLS y privilegios

| Actor | Membresía | Productos | Solicitudes |
| --- | --- | --- | --- |
| anon / sin sesión | Sin acceso | Sin acceso | Sin acceso |
| Auth sin habilitación o deshabilitado | Solo fila propia si existe | Sin lectura/creación | Sin lectura/creación/decisión |
| A habilitado, propietario | Lee propia habilitación | Crea como A, lee disponibles o propios; sin editar/borrar | Lee recibidas y propias de otras operaciones; decide solo recibida pendiente. No solicita su propio producto. |
| B habilitado, comprador | Lee propia habilitación | Lee disponibles de oferentes habilitados | Crea como B, lee propias; no decide ni cambia participantes. |
| C habilitado, tercero | Lee propia habilitación | Puede consultar catálogo disponible | No lee ni modifica solicitudes entre A y B por conocer ID. |
| Operador de migraciones/habilitación | Acceso administrativo fuera de la aplicación | Solo intervención autorizada | No se representa como usuario comercial ni se utiliza su rol para probar RLS. |

RLS se habilita explícitamente en las tres tablas. Se revocan privilegios generales
a PUBLIC/anon/authenticated y se conceden solo SELECT y columnas de INSERT/UPDATE
necesarias. No hay políticas DELETE ni acceso anónimo. Producto de propietario
deshabilitado queda fuera del catálogo, aunque se preserva historial.

Cuatro funciones SECURITY DEFINER residen en unimarket_private, con search_path
vacío y nombres cualificados. Solo se concede ejecución de las dos comprobaciones
booleanas necesarias a authenticated; las funciones trigger no son invocables
directamente por ese rol. Su propietario al aplicar debe ser un rol de migración
controlado con permisos mínimos suficientes; revisar esa propiedad antes de
habilitar la demo. El bypass del propietario de tabla no es una prueba de RLS.

## Revisión y pruebas

Prueba local en PostgreSQL efímero (PGlite), con auth.users/auth.uid y roles
simulados, UUID sintéticos y sin correos reales. Verifica sintaxis, grants, RLS,
autocompra, campos protegidos, idempotencia, aceptación/rechazo, estado final
inmutable, productos ocultos y pérdida de acceso al deshabilitar. Esto no prueba
JWT real, PostgREST ni configuración del proyecto Supabase.

Dry-run remoto solo prevé qué migraciones aplicaría la CLI; no ejecuta esta SQL ni
valida allí sus políticas. La versión debe revisarse junto con el esquema remoto:
CREATE no usa IF NOT EXISTS para evitar aceptar silenciosamente objetos distintos.
La migración está pensada para aplicarse una vez mediante historial; repetir una
aplicación se controla por la CLI, no ejecutando dos veces el mismo SQL manualmente.

No hay semillas ni creación remota de usuarios. Antes de aplicar: confirmar destino
dedicado, revisar permisos/funciones, aceptar el catálogo autenticado de demo y
recibir autorización explícita. Retención/eliminación, dominio institucional,
registro, imágenes y resto de DP-01 a DP-10 permanecen pendientes. Cloudflare
DNS personalizado sigue pendiente de dominio; Pages/CDN se planifican en ADR-11 sin despliegue acreditado. T05 se planifica como caché autenticada, separada de CDN.

Referencias técnicas: [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
y [CLI: selección de destino/dry-run](https://supabase.com/docs/guides/local-development/local-and-hosted-projects).

## Lectura de catálogo y caché derivada

ADR-11 no cambia este SQL ni abre SELECT a anon. Cada lectura usa JWT del actor y RLS. Solo productos disponibles de oferentes habilitados pueden formar la proyección común; no incluir productos propios ocultos ni campos de sesión/solicitud. El candidato no tiene versión/updated_at: la revalidación segura compara proyección autorizada actual antes de servir hits, sin inventar columnas. Si no se puede validar la fuente, no se sirve la copia. Edición/ocultación siguen en backlog y se prueban con puertos o fixtures externos autorizados, sin nuevos endpoints ni privilegios comerciales. Véase [ADR-11](03-cloudflare-ci-cache.md).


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
