# T069 — catálogo público: artefactos locales y candidata sin ejecutar

Autoridad: solicitud de continuar T069 con las tres especificaciones reemplazadas.
T006/T027/T033/T048/T050/T052/T053 completas. No cambia RF/HU/CA ni backlog.
Se conservan sin reescritura spec.md, data-model.md y contracts/http.md.

## Implementación y contratos

GET /products y /products/:id son públicos para cualquier visitante; incluso
si llega un bearer, no se usa para esas lecturas ni se invoca identidad/caché.
POST /products y todas las solicitudes conservan guard y cuenta habilitada.
PublicProduct contiene exactamente id/title/description/category/price_amount/
condition_description/created_at. La aplicación reproyecta campos y reutiliza
validación de dominio, sin owner_id, disponibilidad, imágenes o miembros.
El adaptador lee solo unimarket_public_products, con precio como texto y cliente
de clave publicable, sin JWT de usuario, persistencia de sesión o service-role.

Listado: limit por defecto 20, máximo 50; offset 0..1000000, consulta limit+1,
next_offset nullable. Orden created_at descendente/id ascendente. Son parámetros
técnicos, no filtros comerciales; offset no garantiza snapshot ante cambios.
OpenAPI y validador permiten security:[] exclusivamente en esos dos GET. El resto
mantiene bearer y todas las respuestas no-store. Registry impide refs externas.
UI ofrece catálogo/detalle/paginación antes del login y mantiene privadas creación
y solicitudes. No revela propietario para deshabilitar autocompra en cliente:
esa regla sigue en la API. UI/contratos usan fuentes sustituidas solo en pruebas.

## Candidata identificada; revisión estática, SIN ejecución

Archivo: supabase/migrations/20261125000100_product_purchase_requests.sql.
SHA-256 nuevo: c1e4de8dd09fffcbe2fcb0a0bed259339ee1773949210f5de1bcaf0058ddf77a.
Anterior fd1cc09d6fc1fe75634c7405d9073eb3c9ffe7e1242b4542bea9f8128b548396
conserva solo su evidencia histórica T067/T068; no certifica la vista nueva.

Vista con JOIN y filtros is_available/miembro habilitado; barrera de seguridad y
security_invoker=false. Dueño NUEVO unimarket_public_reader: NOLOGIN, NOINHERIT,
NOSUPERUSER, NOCREATEROLE, NOCREATEDB, NOREPLICATION y NOBYPASSRLS. No es dueño de
las tablas. Tiene SELECT solo de columnas necesarias y políticas RLS exclusivas
de disponibles/miembros habilitados. La vista añade también esos filtros. Anon
no recibe privilegios base; solo SELECT de la vista. No hay grants comerciales
de escritura de vista o membresía del rol lector a anon/authenticated.

CREATE de esquema y membresía al migrador se conceden temporalmente para asignar
el dueño de la vista NUEVA y se revocan. No cambia dueños de tablas, FORCE RLS
ni ACL PUBLIC existentes. La consulta pública no se ejecuta bajo dueño de tabla.
Antes de aplicar deben comprobarse permisos del migrador/CREATEROLE, soporte de
opciones de vista, ACL heredadas (incluido CREATE por PUBLIC), dueño efectivo,
ausencia de BYPASSRLS/membresías inesperadas y políticas. Si la plataforma no
permite esa configuración mínima, detener y revisar mecanismo equivalente;
nunca cambiar a dueño privilegiado como atajo. No se probó sintaxis en motor.

Config TOML local expone public y no unimarket_private. La exposición Data API
del destino, filtros y privilegios efectivos NO están confirmados. Se preparó
un grupo SQL de anon/vista/filtrado/roles/ACL en mvp-migration.test.mjs y se fijó
el hash nuevo para futura revisión; solo node --check, sin importar/instanciar
PGlite. No se ejecutaron SQL, dry-run, CLI de Supabase ni consultas remotas.

## Capacidad y alcance de prueba

10000 cuentas registradas no son conexiones simultáneas ni capacidad probada.
Un fixture puro de 10000 referencias sintéticas verifica límites/páginas, no
PostgreSQL/Auth ni rendimiento. Crecimiento: conservar monolito modular sin
estado de sesión en API, proyectar/limitar consultas, revisar planes e índices
existentes de disponibilidad/owner/fecha y medir volumen/p95/recursos/cuotas en
entorno autorizado antes de decidir keyset/escalado de cómputo o PostgreSQL.
T057/T058/T061 y pruebas remotas siguen pendientes; no se ejecuta carga aquí.

Las referencias históricas a catálogo solo autenticado de ADR-11 no autorizan
reutilizar su caché en estos GET: T069 y las fuentes nuevas definen la excepción
pública. No se reescribe la constitución ni el ADR histórico para fingir nueva
ratificación. T062 deberá adaptar/verificar el nuevo contrato de catálogo en su
spike y bindings; sus pruebas históricas no acreditan la enmienda.

## Resultados locales

Jest: 662/662, 14 suites, incluida la matriz pública y regresión privada; OpenAPI
HTTP: 133 capturas/8 operaciones. Navegador Edge: 12/12, incluido visitante sin
bearer, paginación/detalle, sin owner ni acciones privadas. Captura sintética
test-results/t069-public-catalog.png. Tipos API/web/tooling correctos. La prueba
de filtrado de SQL es estática y el origen de la vista es doble: no demuestra RLS.
Control consolidado: npm run verify, salida 0, VERIFY_PASS profile=offline-no-sql;
log sintético en test-results/t069-verify.txt. OpenAPI 11 schemas y perfil ampliado;
puertas negativas de test/umbral correctas, arquitectura ocho módulos/32 capas y
builds correctos. T069 completa solo en su salida local expresamente sin SQL.

Traza: ACC-07/08, ACC-S2-04/05/06/11; RF-06/HU-03/CA-06 y RF-10/HU-06/CA-10,
con ACC-01/03/20/21 de soporte. Ningún CA completo ni meta de escala se cierra
por estas pruebas locales. T034 requiere revisión y preview de este hash.
