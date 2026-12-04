**Incremento aprobado 04/12/2026:** registro público, confirmación, recuperación, persistencia de sesión e imágenes JFIF/JPEG/PNG se incorporan según [decisión y criterios](07-registro-publico-storage.md). Sustituye en este incremento la exclusión de registro real y cuentas solo de prueba. El resto del backlog y T034 no se cierra por estas pruebas locales.

# MVP vigente: sesión, productos y solicitudes

**Ampliación de UI local autorizada, 2026-12-03:** se preparan las ventanas
principales del alcance original con datos sintéticos, conforme al
[contrato ampliado](../../specs/002-first-delivery/contracts/ui-ampliada-local.md)
y su [matriz RF/HU/CA](../testing/ui-sprint2-matriz-ampliada.md). Esta instrucción
posterior amplía la experiencia local respecto del recorte siguiente; no elimina
los 47 RF del backlog de integración ni los declara completos. No autoriza
operaciones remotas ni altera T034. Tasks.md conserva 52/69.

Actualización: 25 de noviembre de 2026. El recorrido funcional se conserva; la
funcionalidad activa specs/002-first-delivery sustituye el supuesto histórico de
día y medio por esfuerzo para una persona sin fecha prometida. Sprint 2 añade
entregables técnicos CI/Pages/caché autenticada y viabilidad Workers por instrucción
expresa. Se conserva la revisión y vista previa de SQL **sin aplicar la migración
remota** por esta edición documental. El alcance original v4.1.1 conserva 54 RF, 29 HU, 54 CA y
nueve escenarios en [trazabilidad](00-trazabilidad.md); no se renumeran requisitos.

## Recorrido elegido y estado actual

1. Iniciar/cerrar sesión con usuarios sintéticos preparados en Supabase Auth.
2. Crear productos y consultar listado/detalle de los disponibles.
3. Enviar una solicitud estructurada de compra.
4. El propietario acepta continuar o rechaza; ambos participantes consultan estado.
5. Persistir en PostgreSQL del proyecto dedicado de desarrollo, con autorización
   en API y RLS según usuario.

**El recorrido comercial aún no está implementado.** Esqueleto, configuración y
salud Auth no acreditan login, publicaciones ni solicitudes reales. Aceptar una
solicitud significa continuar, no acuerdo aceptado, venta realizada o pago.

React/TypeScript/Vite y la API única Node.js/Express/TypeScript corren en laptop.
Se mantienen ocho módulos y arquitectura limpia; dominio independiente de SDK.
Auth/PostgreSQL están en Supabase dedicado de desarrollo, nunca producción ni otro
curso. Storage conserva su lugar arquitectónico, pero la subida de imágenes queda
diferida. Cloudflare Pages tras CI verde y caché de aplicación autenticada quedan
planificados en [ADR-11](../architecture/03-cloudflare-ci-cache.md); API Workers
requiere viabilidad. Configuración/despliegue reales y DNS personalizado pendientes.

## Priorización vigente

| Prioridad | RF | HU | CA | Cobertura y estado |
| --- | --- | --- | --- | --- |
| Núcleo | RF-03 | HU-02 | CA-03 | Sesión/cierre con cuentas de prueba; pendiente de implementar y probar. |
| Núcleo parcial | RF-06 | HU-03 | CA-06 | Actor, cuenta habilitada, propiedad/participación. SQL candidato; API pendiente. Administración diferida. |
| Núcleo parcial | RF-07 | HU-04 | CA-07 | Título, descripción, categoría textual, precio y conservación. Imágenes diferidas; no declarar RF completo. |
| Núcleo parcial | RF-10 | HU-06 | CA-10 | Productos disponibles para usuarios de prueba habilitados. Catálogo anónimo y servicios diferidos. |
| Núcleo | RF-22 | HU-13 | CA-22 | Solicitud estructurada sin chat; pendiente de implementar. |
| Núcleo parcial | RF-23 | HU-14 | CA-23 | Decisión y consulta persistida. Aviso automático diferido; CA-23 no queda completo. |
| Núcleo parcial | RF-32 | HU-17 | CA-32 | Solo solicitudes propias/recibidas. Historial de acuerdos/pagos/reservas diferido. |

Son **siete RF priorizados y 47 diferidos**. Se difieren RF-01, RF-02, RF-04,
RF-05, RF-08, RF-09, RF-11 a RF-21, RF-24 a RF-31 y RF-33 a RF-54, además de las
partes no incluidas de los siete anteriores. Sus HU/CA originales siguen en la
matriz; diferir no elimina requisitos.

Quedan fuera del recorte: alta/verificación/recuperación, edición de perfil y
publicaciones, búsqueda/filtros, tutorías, acuerdos versionados y aceptación
conjunta, pagos/comprobantes, entrega/cierre, reputación/incidencias, avisos/correo,
administración, dashboard y Excel. Sprint 2 planifica T05 para catálogo autenticado
y k6 con objetivos separados de 500 (propuesta) y 2.000 VU (rúbrica), sujetos a
capacidad/autorización; no acredita ejecución. Invalidación por edición/ocultación
se prueba con puertos/fixtures, sin activar RF-09 ni abrir catálogo anónimo.

## Seguridad inseparable y datos de prueba

Solo cuentas sintéticas Auth habilitadas explícitamente en una lista de demo;
sin autoregistro ni inferir matrícula. Anónimo y usuario no habilitado no acceden
al catálogo de este recorte. Un comprador no solicita su propio producto ni indica
otro comprador/vendedor/estado inicial. Solo propietario decide una pendiente.
Un tercero no lee ni altera solicitudes. La API futura usará JWT del actor y
clave publicable, sin saltarse RLS con una clave privilegiada.

No se crean cuentas ni datos remotos en esta etapa. Su preparación operativa y
habilitación se revisarán después de aprobar la migración; no hay semillas Auth.

## Puerta antes de implementar sobre datos reales

La migración es candidata, no aplicada. Pruebas en PostgreSQL efímero no acreditan
integración Supabase ni CA funcionales completos. Dry-run enumera cambios previstos,
sin ejecutar ni probar RLS en destino. Ver [plan](04-plan-implementacion.md),
[datos mínimos](../architecture/02-datos-mvp.md) y
[evidencia](../testing/evidencias/mvp-acotado.md).

No se aplica SQL remoto hasta revisión y autorización expresa. Parámetros de demo,
catálogo autenticado, límites técnicos y políticas DP-01 a DP-10 conservan los
pendientes indicados; no se inventan plazos, pagos ni penalizaciones.

## Resolución S2-D01 y entregables técnicos

La decisión del solicitante del 2026-11-25 resuelve S2-D01: CDN estática/pública aprobada separada de caché de aplicación compartida para catálogo autenticado/habilitado. GitHub Actions ejecuta pruebas/cobertura/build; Pages solo publica después de CI verde. Workers es candidato de API, con tarea de viabilidad antes de aprobar destino. Se añaden criterios técnicos ACC-S2-01–10 y evidencia CI/despliegue/caché en [spec](../../specs/002-first-delivery/spec.md), sin reemplazar los 21 ACC funcionales ni 54 RF/29 HU/54 CA. Las cuatro fases F2–F5 y 47 RF permanecen en backlog. No hay código, servicios, SQL o secretos modificados por esta actualización.

## Decisión vigente de destino — 2026-11-26

Por instrucción expresa del solicitante: frontend React/Vite en Cloudflare
Pages/CDN, API única Express/TypeScript en Cloudflare Workers y CI/CD con
GitHub Actions. Esta elección reemplaza las menciones previas a Workers como
candidato o destino aún no aprobado; no equivale a aceptación técnica de T062,
configuración real ni permiso para desplegar. Monolito modular de ocho módulos,
cuatro capas y Supabase/PostgreSQL conservados; modo local continúa disponible.
T062 mantiene verificaciones y bloqueos según su evidencia actualizada. CDN
solo para estáticos versionados/públicos aprobados, API autenticada no-store/bypass.
Las verificaciones de caché de aplicación siguen separadas de CDN; sesiones,
solicitudes, pagos, comprobantes y enlaces privados quedan excluidos de caché.
DNS personalizado sigue pendiente de dominio y configuración; no se despliega aquí.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF se conservan. T005/T006/T034
no se omiten; no se autorizan migraciones ni conexión Supabase. Ver ADR-11 y
docs/testing/evidencias/sprint2-workers-viabilidad.md para estado técnico real.
