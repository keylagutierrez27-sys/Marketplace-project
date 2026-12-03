# Contrato técnico de caché del catálogo autenticado — T052

Fecha: 2026-11-25. **Contrato documental completado; implementación local T053 y nueve pruebas locales correctas; integración T054 pendiente de T036.** Fuente normativa: [constitución](../../../.specify/memory/constitution.md),
[ADR-11](../../../docs/architecture/03-cloudflare-ci-cache.md),
[spec y ACC-S2](../spec.md#aceptación-técnica-adicional-de-sprint-2--cloudflare-y-caché),
[modelo](../data-model.md) y [contrato HTTP](http.md).

S2-D01 está resuelto por instrucción expresa y enmienda 1.1.0: se autoriza como
diseño una caché de aplicación compartida entre miembros autenticados/habilitados.
No se solicita acceso anónimo ni se amplía RLS. Este contrato no aplica SQL,
resuelve sus observaciones pendientes ni aprueba despliegue o destino Workers.

## Límites arquitectónicos y elegibilidad

Una API Express, ocho módulos y cuatro capas. M02 define el puerto de caché en
aplicación y su adaptador inicial de memoria en infraestructura; composición
inyecta la misma instancia en el único proceso local. M01 verifica acceso mediante
su contrato público. El dominio no importa caché concreta, Express, Supabase o
Cloudflare. M04 conserva sus lecturas/invariantes autoritativas: no usa esta caché
para decidir disponibilidad, autorizar compras ni resolver reintentos.

Solo `GET /api/v1/products` y `GET /api/v1/products/:id` pueden reutilizar datos
del catálogo común, con las comprobaciones siguientes. No se crean rutas nuevas.
HTTP sigue enviando `Cache-Control: no-store`; la API autenticada queda fuera de
CDN/Worker Cache API/navegador. CDN estática y caché T05 son mecanismos distintos.

Nunca guardar sesiones, JWT, headers, habilitación, membresías, solicitudes,
pagos, comprobantes o enlaces privados. Tampoco almacenar respuestas de error,
denegaciones o datos personalizados. El diseño no introduce negative caching.

## Orden obligatorio de cada lectura

1. Verificar JWT con Auth y derivar identidad auténtica. No confiar en IDs/roles
   enviados por el cliente, en decodificación sin verificar o en una entrada caliente.
2. Consultar habilitación actual con JWT/RLS del solicitante. No cachear el
   resultado. Anónimo, JWT inválido y cuenta no habilitada/deshabilitada terminan
   aquí, con **cero lookups y cero hits**, aunque A haya calentado antes la caché.
3. Validar UUID/consulta, DTO y elegibilidad de ruta. No incorporar búsqueda o
   filtros diferidos. Obtener namespace y generación actual del catálogo.
4. Consultar la caché. Un candidato presente y no expirado aún **no** es un hit
   utilizable ni autoriza devolver datos.
5. Leer la proyección vigente en Supabase con clave publicable y JWT/RLS del
   solicitante. Listado y detalle filtran explícitamente disponibilidad y respetan
   habilitación del oferente. RLS puede permitir al dueño leer su producto oculto;
   ese permiso no lo convierte en contenido del catálogo común.
6. Sin `updated_at` ni versión de fila en el candidato, comparar la proyección
   autorizada completa contra la entrada: mismos campos/valores e identidad de
   filas, con orden estable creación descendente e id en listados. No basta
   comparar cantidad, IDs, TTL, fecha de creación ni un booleano cacheado.
7. Si coincide, sigue vigente y no cambió generación durante la lectura, se
   puede devolver la copia común. Si difiere, descartar/reconstruir desde la
   fuente actual; detalle oculto/inexistente sigue el 404 seguro del contrato.
   Un fallo de lectura no se trata como ausencia ni permite entregar la copia.
8. Antes de publicar un fill, comprobar de nuevo generación y límites. Si una
   invalidación cambió generación durante la lectura, no publicar ese fill ni
   servir la entrada anterior; volver a fuente autorizada/revalidar. No repoblar
   el catálogo con una lectura de generación obsoleta.

Cada petición de B repite su propia autorización; compartir un DTO con A no
comparte su sesión. No usar service-role, clave secreta, propietario de tablas
ni otro rol privilegiado para omitir RLS. Los helpers controlados del SQL siguen
sujetos a revisión de T004/T006; esta caché no los reemplaza ni cambia su dueño.

## Proyección y claves

Entrada común Product: `id`, `owner_id`, `title`, `description`, `category`,
`price_amount` como cadena decimal sin moneda inventada, `condition_description`,
`is_available=true`, `created_at`. No incluir `image_paths`, correos, campos de
Auth, relaciones privadas ni datos de solicitudes. Lista vacía autorizada es
válida; no confundirla con fallo de proveedor. Los problemas de precisión/trim
SQL-R01/R02 siguen abiertos y no se corrigen mediante normalización en caché.

Clave lógica, sin valores reales: namespace de proyecto dedicado/entorno +
versión del DTO + recurso (`list` o `detail`) + UUID de producto solo para detalle.
El namespace es configuración técnica validada, nunca elegido por el usuario;
no se añaden variables públicas ni se lee un archivo privado en esta tarea.
Proyectos/entornos y versiones de DTO distintos no comparten entradas.

No usar JWT, contraseña, clave publicable/privilegiada, cookie, correo o user_id
del solicitante como clave. Los usuarios comparten únicamente la proyección
elegible después de sus comprobaciones. Una clave no constituye autorización.

## TTL, capacidad, fallos y ciclo de vida

| Propiedad | Obligación del adaptador futuro |
|---|---|
| TTL de respaldo | Máximo 15 s; no extender caducidad por hit. Expirado implica miss y lectura autorizada. No stale-while-revalidate. |
| Capacidad | Máximo 100 entradas y 10 MiB de datos serializados UTF-8 acumulados. Contabilizar lista y detalles; no prometer ese valor como techo del heap completo del proceso. Si no puede respetarse el límite, no admitir la entrada; servir fuente autorizada sin caché. |
| Reinicio | Descarta entradas y generaciones en memoria; no persistir archivos o sesiones. |
| Fallo de caché | Bypass a fuente autorizada; nunca transformar fallo de caché en bypass de identidad/RLS. |
| Fallo de Auth/habilitación | Denegar o error seguro según contrato HTTP, antes del lookup. No afirmar credenciales inválidas si falló la conexión a Auth. |
| Fallo de fuente/revalidación | Error seguro, sin entregar dato antiguo, aunque el TTL no haya vencido. |

La revalidación completa puede eliminar el ahorro de consultas: T054 medirá
beneficio real de transformación/serialización, sin prometer menos lecturas a
PostgreSQL ni una meta de rendimiento por añadir memoria.

## Invalidación y concurrencia

Tras **persistir** crear/editar/ocultar/cambiar disponibilidad o habilitación de
oferente: avanzar generación e invalidar listado y detalles afectados antes de
responder éxito de la mutación coordinada. Si no se puede identificar todo lo
afectado, invalidar el namespace completo es una alternativa segura. Fallo de
invalidación exige desactivar/vaciar la caché y continuar mediante fuente
validada; no declarar fallo de persistencia si la escritura ya fue confirmada.

Un fill conserva la generación observada al comenzar y solo se publica si no
cambió. La invalidación no espera al vencimiento del TTL. Cambios del operador
también deben coordinar invalidación; la comparación de proyección por petición
protege cuando esa coordinación se omite. No se promete una transacción entre
peticiones Auth y Data API ni revocación instantánea de operaciones ya en curso.

RF-09 sigue en backlog: no añadir endpoints comerciales de editar/ocultar ni
privilegios para preparar pruebas. T053/T054 usarán puertos/dobles; fixtures y
cambios externos requieren intervención autorizada separada. La creación real
de F1 sí deberá invalidar después de persistir cuando se implemente.

La memoria de un único proceso local no demuestra coherencia entre isolates o
procesos. Workers sigue condicionado a T062 y coordinación/invalidation probada
o bypass seguro; este contrato no aprueba proveedor distribuido ni nuevo servicio.

## Criterios verificables y evidencia futura

| Criterio | Casos exigidos en T054, aún no ejecutados | RF/HU/CA de soporte |
|---|---|---|
| ACC-S2-05 | Calentar con A; B habilitado repite su verificación antes de lookup. Anónimo/JWT inválido/no habilitado/deshabilitado generan cero lookups/hits con espía. Error Auth tampoco entrega copia. | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-10/HU-06/CA-10 |
| ACC-S2-06 | Filas propias ocultas/datos privados nunca se almacenan; clave publicable+JWT por actor. Error de revalidación niega hit; fuente igual/diferente/inexistente se distingue sin ampliar RLS. | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |
| ACC-S2-07 | Crear/editar/ocultar/cambiar disponibilidad/deshabilitar oferente invalida después de persistir. Fill en carrera no publica generación antigua. Cambio externo se detecta al releer bajo RLS. Sin endpoints RF-09. | RF-07/HU-04/CA-07; RF-10/HU-06/CA-10; RF-06/HU-03/CA-06 |
| ACC-S2-08 | Reloj controlado: entrada válida antes de 15 s y expirada al límite; hit no prolonga TTL. Probar 100 entradas/10 MiB, rechazo de entrada demasiado grande, reinicio y errores sin stale. | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |

T054 registrará casos locales Jest y resultados de integración autorizada por
separado en su evidencia. No hay tokens, cuerpos privados ni variables en logs;
usar etiquetas sintéticas y contadores agregados de lookups/hits/misses,
invalidaciones y descartes. ACC-S2-04 conserva no-store/bypass; su comprobación
CDN real pertenece a T065, no a este contrato.

T052 soporta C5/C3 y ACC-03/07/08/20. Se preservan los pares originales:
RF-06→HU-03→CA-06, RF-10→HU-06→CA-10 y RF-32→HU-17→CA-32.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF no se modifican.
Contrato terminado no equivale a criterios funcionales o técnicos probados.

El ListingReader de solicitudes evita completamente la caché: consulta fuente autorizada. La caché aplica solo a list/detail HTTP del catálogo tras autorización; no se compone ni despliega todavía.
