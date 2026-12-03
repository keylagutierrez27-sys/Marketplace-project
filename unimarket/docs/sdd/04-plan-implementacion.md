# Plan vigente para aproximadamente un día y medio

## Referencia vigente — 2026-12-01

La decisión actual es Pages para React/Vite; Workers para API Express mediante
el adaptador existente, condicionada a integración real con Supabase;
Auth/PostgreSQL/RLS/Storage en Supabase, sin D1 por ahora. Mantiene monolito
modular y arquitectura limpia. T062 acredita viabilidad local, no despliegue.
La [matriz de 16 puntos](05-arquitectura-evaluacion.md) conserva los números y
nombres proporcionados por la usuaria en el chat, separada de C1–C8 de Sprint 2,
y enumera evidencia faltante sin declarar criterios completos. El
[diseño de conexión determinista](../architecture/04-conexion-migraciones-diagnostico.md)
solo se propone para revisión: no se implementa ni ejecuta. Ninguna tarea cambia
de estado: T034 pendiente, 50/69; F03 failed y corrida blocked. Se conservan
54 RF, 29 HU, 54 CA y backlog de 47 RF, sin estimar nueva fecha de entrega.

> Estado del documento: plan histórico R01–R06/24 horas-persona. La planificación vigente de la primera entrega y Sprint 2 está en [specs/002-first-delivery/plan.md](../../specs/002-first-delivery/plan.md) y [tasks.md](../../specs/002-first-delivery/tasks.md). Los supuestos de tiempo/equipo y aplazamientos técnicos de este registro no son compromisos actuales. ADR-11 incorpora CI→Pages, Workers condicionado y caché autenticada. No se modifica su tabla histórica ni se ejecuta el plan.

Actualización: 25 de noviembre de 2026. Sustituye el compromiso propuesto de
48 horas-persona/tres días. El recorrido acotado fue solicitado expresamente;
horas, disponibilidad y asignación son estimaciones por confirmar. No se reutilizan
T01-T14 para aparentar avances comerciales inexistentes.

Fuentes: [trazabilidad](00-trazabilidad.md), [alcance vigente](01-alcance-mvp.md),
[decisiones](02-decisiones-pendientes.md), [arquitectura](../architecture/00-arquitectura.md),
[diseño](../architecture/01-diseno-tecnico.md) y [datos mínimos](../architecture/02-datos-mvp.md).

## Capacidad, arquitectura y autorización

Si siguen disponibles dos personas a ocho horas por jornada, un día y medio son
**24 horas-persona**: 16 en una jornada y ocho en la media jornada. Confirmar
disponibilidad real; no se inventa una fecha/hora de entrega.

Web/API en laptop y Supabase dedicado de desarrollo en nube. Se mantienen ocho
módulos y cuatro capas; el recorte utiliza M01 users, M02 catalog y solicitudes de
M04 agreements. El dominio no depende de Express/Supabase. Los demás módulos
conservan estructura, sin funcionalidades añadidas para esta demo.

**Puerta previa:** revisar SQL, realizar dry-run del destino dedicado y obtener
autorización antes de aplicar remotamente. Falta de CLI o credenciales operativas
no autoriza pegar SQL manualmente en el proyecto. No se leen archivos privados
ni se crean usuarios remotos en esta etapa.

## Trabajo ordenado propuesto

| Orden | Horas-persona | Referencia anterior | RF → HU → CA | Resultado/evidencia |
| --- | ---: | --- | --- | --- |
| R01 | 2 | T01/T02 | RF-06 → HU-03 → CA-06; RF-07 → HU-04 → CA-07; RF-22/23 → HU-13/14 → CA-22/23 | Especificación, migración candidata, revisión/dry-run y pruebas SQL locales. Preparación actual; no marca CA completos. |
| R02 | 4 | Parte T03 | RF-03/06 → HU-02/03 → CA-03/06 | Login/logout sintético, sesión API, habilitación y pruebas negativas. Pendiente de implementar. |
| R03 | 5 | Parte T04 | RF-07 → HU-04 → CA-07; RF-10 → HU-06 → CA-10 | Crear/listar/detalle con persistencia real y actor del token. Imágenes, edición y filtros diferidos. Repositorios tras puertos. |
| R04 | 5 | Parte T04/T10 | RF-22 → HU-13 → CA-22; RF-23 → HU-14 → CA-23; RF-32 → HU-17 → CA-32 | Solicitud, decidir propietario y consultar estado; reintentos con idempotencia. Sin avisos, acuerdos ni pagos. |
| R05 | 6 | Parte T11/T13 | RF-03/06/07/10/22/23/32, HU/CA anteriores | Unitarias, integración real Auth/API/PostgreSQL, RLS directo, E2E A/B/C, móvil/teclado y correcciones críticas. |
| R06 | 2 | Parte T14 | RF-32 → HU-17 → CA-32; AC-01/03/05 | Ensayo, CI, evidencia y cobertura parcial real; no confundir workflow preparado con ejecución GitHub. |
| Total | **24** | | | Jornada: R01-R04 = 16; media jornada: R05-R06 = 8. |

Preparar interfaces no acredita integración hasta autorización/aplicación y pruebas
reales. Aceptar solicitud significa continuar, no acuerdo aceptado ni dinero recibido.

## Qué se difiere del plan anterior

T01/T02 son soporte/evidencia técnica, no login implementado. T03/T04 se limitan
a R02-R04. Se difieren T05 caché, T06 acuerdos, T07/T08 pagos, T09 avisos/auditoría
completa y T12 carga k6. De T10 queda solo consulta de solicitudes; entrega y
cierre se difieren. T11/T13/T14 se limitan a R05/R06. Ya no se mantiene como vigente
la promesa de 14 tareas/48 horas.

El alcance detalla siete RF priorizados y 47 diferidos, sin eliminar HU/CA.
500 concurrentes/p95 menor de 300 ms, 99.5% mensual, recuperación en dos minutos y
S/ 100 siguen como metas no acreditadas. DNS/CDN Cloudflare: **documentado;
configuración real pendiente de dominio y despliegue**. DNS/CDN/CD productivo se
documentan; CDN no es caché T05, también diferida.

## Pruebas y terminado del recorte

- SQL actual: PostgreSQL efímero con roles y auth.uid simulados. Probar A
  propietario, B comprador, C tercero, anónimo, deshabilitado y Auth no habilitado.
- Unitarias futuras: campos, propiedad, solicitud propia rechazada, transición
  única pending → accepted/rejected e idempotencia.
- Integración futura: JWT de usuario real de prueba, RLS y API. No basta rol
  postgres o clave privilegiada. Comprador no decide, tercero no lee/modifica y
  los campos de identidad no se sustituyen.
- E2E futuro: A publica, B solicita, A acepta/rechaza y B consulta resultado.
  C no accede por ID conocido. Refrescar prueba persistencia; móvil y teclado.
- Evidencia con actor sintético, estado previo, acción, esperado/real, revisión
  y entorno. Prueba SQL local no equivale a login funcional.

Estado actual: esqueleto/configuración y salud Auth comprobados antes; **recorrido
comercial no implementado**. Migración candidata y resultado de dry-run en
[evidencia MVP](../testing/evidencias/mvp-acotado.md). El dry-run no ejecuta SQL ni
verifica RLS en Supabase.

## Decisiones de seguridad antes de habilitar

Aplicación remota requiere revisión y autorización separadas. Confirmar destino
dedicado, cuentas sintéticas y operador que administra habilitación. Revisar
catálogo autenticado, campos/privilegios y diseño de idempotencia. DP-01 a DP-10
no se cierran por el recorte; no se inventan cancelaciones, retención o penalizaciones.

## Actualización de estrategia técnica de Sprint 2

Por instrucción del 2026-11-25, T05 deja de diferirse y se planifica para catálogo autenticado/habilitado con JWT/RLS; no es caché CDN ni habilita RF-09. GitHub Actions verifica pruebas/cobertura/build y Pages publica solo artefacto aprobado. API Workers espera viabilidad T062; DNS personalizado, configuración y despliegue reales siguen pendientes. La carga k6 se planifica en T057–T060 con autorización/capacidad, sin objetivos alcanzados. Referencia normativa de esta ampliación: [ADR-11](../architecture/03-cloudflare-ci-cache.md). Los RF/HU/CA y los 47 RF posteriores no cambian.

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
