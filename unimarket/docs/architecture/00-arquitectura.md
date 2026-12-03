# Arquitectura base de UniMarket v4.1.1

## Actualización vigente — 2026-12-01

Por decisión del solicitante: frontend React/Vite en Cloudflare Pages; API única
Express en Cloudflare Workers reutilizando el adaptador existente de T062,
**condicionada a validar integración real con Supabase**. Supabase conserva Auth,
PostgreSQL/RLS y Storage; **sin D1 por ahora**. Se mantienen ocho módulos y las
cuatro capas, sin cambiar dominio ni modo local. T062 acredita viabilidad local,
no despliegue ni integración real. El [registro SDD y matriz de 16 puntos](../sdd/05-arquitectura-evaluacion.md)
separa evidencia de pendientes; la lista procede de la usuaria en el chat y no
reemplaza C1–C8 de Sprint 2. El [diseño de conexión determinista](04-conexion-migraciones-diagnostico.md)
queda para revisión, sin implementación. Las notas fechadas anteriores se leen
como históricas cuando difieran de este estado: T034 pendiente, 50/69,
F03 failed y corrida blocked. No se afirma arquitectura desplegada.

Fecha: 24 de noviembre de 2026. Registro documental solicitado junto a los SDD. Fuente: [Propuesta v4.1.1](../../UniMarket_Propuesta_v4_1_1.pdf), ADR-01 a ADR-10, capítulos 5-7 y anexo B. La aclaración obligatoria del solicitante ratifica la arquitectura; no se implementa código en esta etapa.

## Decisión estructural obligatoria

UniMarket se diseña como **monolito modular con arquitectura limpia**. El backend es una sola aplicación Node.js + Express + TypeScript organizada en ocho módulos funcionales. Comparten backend y despliegue; no se desplegarán como microservicios. PostgreSQL administrado en Supabase es compartido con propiedad lógica de datos por módulo. El frontend web utiliza React + TypeScript + Vite; Supabase Auth y Storage cubren identidad y archivos mediante adaptadores.

| ID | Módulo | Carpeta prevista | Propiedad funcional |
| --- | --- | --- | --- |
| M01 | Usuarios y acceso | users | Identidad, perfil y permisos. |
| M02 | Publicaciones y catálogo | catalog | Ofertas, imágenes, consulta, búsqueda y filtros. |
| M03 | Servicios y tutorías | tutoring | Disponibilidad, reservas, accesos y reprogramaciones. |
| M04 | Acuerdos y operaciones | agreements | Solicitudes, versiones, aceptaciones, entrega, cierre e historial. |
| M05 | Pagos P2P | payments | Datos del receptor, reportes y eventos de pago, comprobantes y devolución externa. |
| M06 | Reputación e incidencias | trust | Valoración, reputación, incidencias y evidencias. |
| M07 | Notificaciones | notifications | Avisos internos, tareas de correo, lectura y reintentos. |
| M08 | Administración | administration | Categorías, moderación, revisión, métricas, Excel y auditoría. |

## Entorno inicial decidido

Por decisión expresa del solicitante, registrada el 24 de noviembre de 2026, durante el plazo inicial el frontend React/TypeScript/Vite y la API única Node.js/Express/TypeScript se ejecutarán localmente en la laptop. Supabase Auth, PostgreSQL y Storage utilizarán un proyecto remoto dedicado al desarrollo de UniMarket. No se usará la instancia de producción ni la de otro curso. Esta decisión concreta el entorno inicial sin cambiar las ocho áreas del monolito modular ni la arquitectura limpia; no fija una fecha de fin no acordada.

La ejecución depende de red hacia Supabase; no es una demo completamente autónoma ni acredita despliegue productivo de frontend/API. Se revisarán las migraciones y su destino antes de aplicarlas al proyecto remoto de desarrollo. No se modifican claves ni se leen o imprimen valores de `.env` para registrar o revisar esta decisión. La selección efectiva del proyecto y su disponibilidad requieren verificación sin exponer secretos; aquí no se conecta ni se migra ninguna base.

Decisión actual del 2026-11-25: [ADR-11](03-cloudflare-ci-cache.md) concreta GitHub Actions CI y Cloudflare Pages para frontend después de CI; Workers es el destino de API aprobado el 2026-11-26; aceptación técnica T062 y despliegue pendientes. El modo local se conserva. DNS personalizado, configuración CDN y despliegues reales siguen pendientes; usar Supabase remoto no los acredita.

## Capas y dependencias

Cada módulo separa `presentation`, `application`, `domain` e `infrastructure` como organización prevista de diseño; estas carpetas no se crean ahora.

| Capa | Responsabilidad | Dependencias permitidas |
| --- | --- | --- |
| Presentación | Rutas Express, controladores, validación HTTP y DTO. | Puertos de entrada y DTO de aplicación. |
| Aplicación | Casos de uso, autorización de negocio y coordinación transaccional. Define puertos de salida para repositorios, identidad, archivos y correo. | Dominio y contratos internos. |
| Dominio | Entidades, objetos de valor, invariantes y reglas del negocio. | Núcleo propio; sin Express, Supabase, SQL ni clientes externos. |
| Infraestructura | Repositorios PostgreSQL, adaptadores de Supabase Auth/Storage y correo. | Implementa puertos de aplicación; no decide políticas del negocio. |

La composición inyecta adaptadores. Las dependencias de código apuntan hacia el núcleo: presentación usa aplicación; aplicación usa dominio; infraestructura implementa puertos de aplicación. El dominio no depende de infraestructura. El anexo B distingue esas dependencias del flujo en ejecución.

## Colaboración y consistencia

Los módulos exponen contratos públicos y eventos internos; no comparten repositorios internos ni modifican tablas ajenas sin coordinación explícita. `agreements` consulta catálogo por `ListingReader`; `tutoring` vincula acuerdos por `AgreementService`; `payments` coordina acuerdos y reservas por `PaymentConfirmationCoordinator`; `trust` verifica operaciones completas por `CompletedAgreementReader`. Administración modera mediante interfaces públicas, y notificaciones recibe eventos persistidos.

Los casos de uso y la unidad de trabajo coordinan transacciones. La exclusión de horarios es por tutor y rangos temporales, incluso entre distintas publicaciones. La concurrencia no permite dos reservas confirmadas superpuestas. Confirmar recepción del dinero y resolver la reserva deben coordinarse sin perder el hecho de pago si el horario entra en conflicto. No se revierte un pago recibido por falta de disponibilidad ni se reactiva una reserva cancelada por confirmación tardía.

Los estados de acuerdo, pago, entrega y reserva son independientes. Incidencias y reembolsos se registran aparte. Solo ambos consentimientos sobre la versión vigente habilitan los datos de pago; completar requiere acuerdo aceptado, pago recibido y recepción del producto o servicio confirmada. Las notificaciones se solicitan tras persistir el resultado; un fallo de correo deja reintento pendiente sin revertir la operación. Se requieren idempotencia o restricciones equivalentes en operaciones sensibles.

## Acceso, infraestructura y topología prevista

API REST JSON única bajo `/api/v1`. El backend obtiene actor de la sesión y comprueba rol, cuenta habilitada, propiedad, participación y estado en cada operación privada. Se conserva el segundo factor administrativo. Reglas de Supabase y API deben ser compatibles; secretos privilegiados quedan fuera del navegador y repositorio.

Imágenes del catálogo se separan de comprobantes y evidencias privados. Su descarga exige autorización contextual y acceso temporal cuando corresponda; no se exponen por conocer un identificador. Datos de pago solo al comprador de acuerdo aceptado; lugar o enlace de tutoría solo según reserva confirmada y autorización administrativa por incidencia. Logs y correos excluyen secretos, comprobantes, datos bancarios y enlaces privados de sesión según el contexto definido en la propuesta.

Vercel/Render son antecedentes de la propuesta; la decisión de Sprint 2 es Pages tras CI verde para frontend, API Express en Workers como destino aprobado, con aceptación técnica T062 pendiente, y Supabase de desarrollo para persistencia/identidad. No hay configuración, contratación ni despliegue acreditados. DNS personalizado está pendiente de dominio; CDN de estáticos se verificará al desplegar Pages. El navegador puede utilizar Supabase para autenticarse; las operaciones de negocio privadas pasan por la autorización de la API. CDN solo para estáticos versionados/públicos aprobados, con API autenticada excluida. Caché de aplicación del catálogo común autenticado según ADR-11: verificar identidad/habilitación antes de consultar caché, revalidar por JWT/RLS e invalidar cambios; acuerdos, solicitudes, pagos, reservas, accesos y archivos privados nunca se cachean. No se depende de memoria local para datos persistentes; escalamiento horizontal se evaluará con demanda y presupuesto.

Cloudflare no reemplaza el backend ni la base de datos: la aplicación local conserva React + TypeScript + Vite, la API única Express + Node.js + TypeScript en monolito modular con arquitectura limpia y Supabase/PostgreSQL. La CDN es una capa de entrega externa distinta de la caché de aplicación T05. No se debe cachear información de sesión, pagos, comprobantes ni enlaces privados, ni en T05 ni en CDN; las operaciones privadas siguen autorizándose en la API.

Cloudflare Tunnel es una opción separada y no obligatoria para compartir una demostración local. Los Quick Tunnels proporcionan acceso temporal para pruebas; no cuentan como despliegue productivo ni como configuración DNS/CDN del dominio de UniMarket. No se habilitan túneles en esta etapa ni se añade trabajo al alcance P1. Los límites y fuentes oficiales se detallan en [diseño técnico](01-diseno-tecnico.md#cloudflare-dnscdn-y-tunnel).

## Decisiones arquitectónicas originales conservadas

| ID original | Decisión |
| --- | --- |
| ADR-01 | Monolito modular: ocho módulos, una aplicación backend desplegable y base de datos compartida con propiedad lógica. |
| ADR-02 | Arquitectura limpia: cuatro capas, puertos hacia el interior, adaptadores y dominio sin SDK externos. |
| ADR-03 | Supabase Auth y autorización en API; Estudiante y Administrador, comprador/vendedor como participaciones. |
| ADR-04 | Seguimiento P2P externo y confirmación manual, sin procesador ni verificación bancaria. |
| ADR-05 | Estados independientes de acuerdo, pago y entrega y cierre condicionado. |
| ADR-06 | Reserva confirmada tras recepción del dinero y comprobación transaccional; evidencia conservada en conflicto. |
| ADR-07 | Archivos autorizados: separar catálogo de comprobantes/evidencias privados. |
| ADR-08 | React + TypeScript + Vite; Vercel, Render, Supabase y Cloudflare previstos, costos sin verificar. |
| ADR-09 | Avisos internos y correo persistentes con reintentos posteriores a la transacción; sin push obligatorio. |
| ADR-10 | API REST versionada única y datos privados sin caché pública. |

## Límites y estado de validación

Yape, Plin o banco y plataformas de reunión son actividades externas de participantes: no hay API bancaria, custodia de dinero ni creación automática de reuniones. Tampoco IA, chat, salas, app nativa, Next.js o PWA obligatorios, ni despliegues independientes por módulo.

Las metas de 500 concurrentes, p95 menor de 300 ms, 99.5% mensual, recuperación en 2 minutos y costo hasta S/ 100 exigen medición o cotización. No se consideran logradas. Dominio institucional, plazos, cancelaciones, retención y demás políticas permanecen en [decisiones pendientes](../sdd/02-decisiones-pendientes.md).

La [matriz SDD](../sdd/00-trazabilidad.md) mantiene 54 RF, 29 HU, 54 CA y nueve escenarios; el [MVP](../sdd/01-alcance-mvp.md) propone prioridades pendientes de aprobación. La paleta granate/dorada del [sistema visual](../sdd/03-sistema-visual.md) guía la interfaz; los colores de los diagramas del PDF no la sustituyen. Este documento describe diseño, no componentes construidos o pruebas ejecutadas.

## Decisión vigente adicional

ADR-11 (2026-11-25) complementa ADR-08/10 en topología/caché sin reescribir su origen: [CI, Pages, Workers condicionado y caché autenticada](03-cloudflare-ci-cache.md). S2-D01 resuelto por instrucción expresa; los recursos comerciales siguen autenticados. El dominio no conoce Cloudflare; cualquier adaptador Worker se limita a presentación/composición/infraestructura. El despliegue del backend sigue siendo único.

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
