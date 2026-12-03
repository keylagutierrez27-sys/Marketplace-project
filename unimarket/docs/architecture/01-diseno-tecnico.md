# Diseño técnico previsto de UniMarket

Fecha: 24 de noviembre de 2026. Estado: diseño documental, sin implementación ni pruebas ejecutadas. Referencias leídas: [propuesta v4.1.1](../../UniMarket_Propuesta_v4_1_1.pdf), sus 35 páginas y anexos; [trazabilidad](../sdd/00-trazabilidad.md), [MVP](../sdd/01-alcance-mvp.md), [decisiones pendientes](../sdd/02-decisiones-pendientes.md), [sistema visual](../sdd/03-sistema-visual.md) y [arquitectura base](00-arquitectura.md).

## Autoridad y alcance del diseño

Actualización de recorte, 25 de noviembre de 2026: el
[plan de día y medio](../sdd/04-plan-implementacion.md) sustituye la priorización
previa de tres días. [Datos mínimos](02-datos-mvp.md) especifica membresía sintética,
productos y solicitudes, con SQL/RLS candidato no aplicado. El esqueleto aún no
implementa ese recorrido; los ocho módulos y cuatro capas permanecen. En este
recorte aceptar solicitud no crea un acuerdo ni habilita pago. Caché, acuerdos,
pagos y los demás elementos diferidos no son compromisos del plazo restante.

Se mantienen los 54 RF, 29 HU, 54 CA, nueve escenarios y ADR originales. La propuesta y la aclaración del solicitante fijan un monolito modular con arquitectura limpia: un backend Node.js + Express + TypeScript, ocho módulos funcionales, una base PostgreSQL en Supabase y un mismo despliegue backend. React + TypeScript + Vite constituye el frontend. Supabase Auth y Storage son servicios de infraestructura. Los módulos no son microservicios ni requieren comunicación por HTTP entre sí.

Las estructuras, mecanismos y divisiones de tareas detallados aquí son propuestas técnicas para concretar esa arquitectura; no acreditan aceptación de políticas ni implementación. La prioridad vigente es el recorrido acotado del [plan](../sdd/04-plan-implementacion.md); sustituye P1/P2/P3 de la demo de tres días. Aplicación remota, detalles de seguridad y estimaciones siguen sujetos a revisión/autorización. Diseñar los ocho módulos no implica implementarlos completos en el plazo restante.

## Capas y dirección de dependencias

| Capa | Responsabilidad y ejemplos del PDF | Dependencias permitidas | Límite |
| --- | --- | --- | --- |
| Presentación | Rutas Express, controladores, validación de forma, traducción de errores y DTO. `AgreementController` llama al caso de uso. | Puertos de entrada y DTO de aplicación. | No contiene SQL, SDK de Supabase ni decisiones como quién confirma dinero o cuándo completar. |
| Aplicación | Casos de uso, autorización contextual, coordinación entre módulos y transacciones. `AcceptAgreementUseCase`, `CompleteAgreementUseCase`, `ReportPaymentUseCase`. Declara repositorios, identidad, archivos y correo como puertos de salida. | Dominio propio y contratos públicos de aplicación de otros módulos. | No importa implementaciones concretas de infraestructura, tipos HTTP ni SDK externos. |
| Dominio | Entidades, objetos de valor e invariantes: Agreement, AgreementVersion, Acceptance, Delivery, Reservation y PaymentRecord. | Código del núcleo propio; identificadores y valores mínimos compartidos, sin proveedores. | No depende de Express, Supabase, clientes PostgreSQL, React ni transporte. No consulta directamente otro módulo. |
| Infraestructura | Repositorios PostgreSQL y adaptadores Auth, Storage y correo; mapeo a registros y archivos. | Puertos de aplicación y tipos del núcleo necesarios para implementarlos. | No decide políticas; no exporta modelos del proveedor hacia dominio o aplicación. |
| Composición | Inicializa API, configura e inyecta adaptadores y coordinadores. Es cableado técnico, no una quinta capa de negocio. | Conoce implementaciones y contratos para conectarlos. | No incorpora reglas comerciales ni se convierte en módulo funcional adicional. |

La invocación en ejecución llega desde controlador a caso de uso y luego a un adaptador mediante un puerto. La dependencia de código del adaptador apunta al contrato interno, no al revés. Las reglas se prueban sin Express ni Supabase. Un controlador no usa un repositorio directamente; un módulo no importa carpetas internas de otro. Los fallos de contrato o estado se traducen en errores HTTP diferenciados de autenticación, autorización, datos y conflicto, sin revelar información privada (§6.1.3).

## Ocho módulos, propiedad y límites

Los nombres y carpetas proceden de §5.3. Los rangos RF conservan su correspondencia HU/CA en la matriz SDD.

| Módulo y trazabilidad | Propiedad y casos de uso | Contrato y límite de responsabilidad |
| --- | --- | --- |
| M01 users; RF-01 a RF-06; HU-01 a HU-03; CA-01 a CA-06 | Perfil, roles, cuenta habilitada e identidad de sesión. Registro, recuperación y actualización mediante puertos de identidad. | Proporciona contexto autorizado. Supabase Auth autentica; la API autoriza. No existen cuentas separadas para comprador y vendedor. No es propietario de datos de pago. |
| M02 catalog; RF-07 a RF-13; HU-04 a HU-06; CA-07 a CA-13 | Listing, Product, Service, Category y SearchCriteria. Publicar, gestionar, buscar, filtrar y consultar oferente. | `ListingReader` ofrece publicación activa y propietario a acuerdos. Aloja organización de categorías; M08 realiza su gestión administrativa mediante contrato público. No contiene reservas ni confirma pagos. |
| M03 tutoring; RF-14 a RF-21; HU-07 a HU-12; CA-14 a CA-21 | TutoringOffer, Availability, Reservation, SessionAccess y RescheduleProposal. Solicitar/confirmar reserva, registrar acceso y reprogramar. | Usa `AgreementService`; expone operación de confirmación coordinada. No considera pagada una reserva por adjuntar comprobante ni crea reuniones externas. Restricción temporal por tutor, incluso entre publicaciones distintas. |
| M04 agreements; RF-22 a RF-32; HU-13 a HU-18; CA-22 a CA-32 | Solicitud, Agreement, AgreementVersion, Acceptance y Delivery. Versionar, aceptar, informar cumplimiento, confirmar recepción, completar e historial. | Consulta `ListingReader` y `PaymentStatusReader`. Es propietario del consentimiento y cierre, no del hecho bancario. La incidencia no sustituye el consentimiento. |
| M05 payments; RF-33 a RF-40; HU-19 a HU-23; CA-33 a CA-40 | PaymentDetails, PaymentRecord, PaymentEvent y seguimiento de reembolso externo. Reportar, observar, aclarar y confirmar recepción. | `PaymentConfirmationCoordinator` coordina contratos de M04/M03. Solo el receptor confirma dinero; no llama a APIs de Yape, Plin o bancos ni ejecuta transferencias. |
| M06 trust; RF-41 a RF-45; HU-24 a HU-25; CA-41 a CA-45 | Review, reputación e Incident con evidencias privadas. Valorar y reportar/consultar incidencias. | `CompletedAgreementReader` habilita valoración. Incidencia independiente del acuerdo; no cambia estados de dinero ni entrega por su cuenta. Una valoración por autor/acuerdo completado, escala 1 a 5. |
| M07 notifications; RF-46 a RF-48; HU-26; CA-46 a CA-48 | Notification y EmailTask: destinatario, lectura, intentos y resultado. | Recibe eventos persistidos de cambios confirmados. No decide éxito del pago; fallo de correo no revierte negocio. Aviso interno y envío de correo tienen resultados separados. |
| M08 administration; RF-49 a RF-54; HU-27 a HU-29; CA-49 a CA-54 | Moderación, resolución autorizada, AuditEntry, dashboard y exportación Excel mediante `ReportExporterPort`. | Usa contratos públicos de catálogo/confianza/usuarios. No escribe sus tablas internas directamente ni confirma dinero en nombre del receptor. Acciones administrativas requieren segundo factor. |

Los nombres de contratos anteriores están en §§7.2-7.10; sus firmas concretas quedan por diseñar. La autorización transversal no crea un noveno módulo. M08 puede persistir auditoría para acciones de otros módulos mediante un contrato, sin exigir una llamada a un endpoint administrativo.

## Dependencias entre módulos

| Consumidor | Proveedor y contrato público | Datos mínimos y razón |
| --- | --- | --- |
| M04 | M02, ListingReader | Identificador, propietario, disponibilidad comercial y datos de oferta necesarios para formar el acuerdo. |
| M03 | M04, AgreementService | Acuerdo vinculado, versión/consentimientos y participantes; no acceso a repositorios internos. |
| M05/coordinador | M04 y M03, PaymentConfirmationCoordinator | Validar contexto y aplicar resultado a reserva cuando corresponde. M04 obtiene estado mediante PaymentStatusReader. |
| M06 | M04, CompletedAgreementReader | Confirmar operación completada y participantes para valorar. |
| M08 | M02/M06/M01, contratos administrativos | Moderar, resolver y restringir con motivo y auditoría. |
| M01-M08 | M07 y contratos de identidad/auditoría | Eventos mínimos sin datos sensibles, actor autenticado y registro de acciones. |

Dependencias funcionales en ambos sentidos, como M04/M05, no deben formar ciclos de importación de implementaciones: los contratos se definen en aplicación, la composición conecta adaptadores y un coordinador organiza el caso de uso. No se comparten instancias de repositorios como API entre módulos. Se propone revisar estas restricciones mediante inspección de imports y pruebas de arquitectura; la herramienta concreta queda pendiente.

## Estructura prevista, sin crear carpetas ni código ahora

| Ubicación propuesta | Contenido previsto |
| --- | --- |
| `apps/web/src/app/` | Arranque React, navegación, sesión y composición de vistas. |
| `apps/web/src/features/` | Vistas y estado de usuarios, catálogo, acuerdos, pagos, tutorías y demás áreas activadas por alcance. La navegación no define despliegues. |
| `apps/web/src/shared/` | Componentes visuales, estilos, formularios y cliente HTTP; sin secretos ni reglas autoritativas del negocio. |
| `apps/web/src/infrastructure/` | Adaptador de autenticación Supabase y acceso HTTP a la API. No realiza escrituras directas a tablas de negocio. |
| `apps/api/src/modules/` | users, catalog, tutoring, agreements, payments, trust, notifications y administration. Cada uno con presentation, application, domain e infrastructure. |
| `apps/api/src/composition/` | Arranque único de Express, inyección de puertos, rutas `/api/v1`, coordinadores y configuración validada. |
| `apps/api/src/shared/` | Identificadores, contratos técnicos mínimos y errores comunes; no entidades globales que mezclen todos los estados. |
| `supabase/migrations/` | Migraciones versionadas PostgreSQL, restricciones, funciones transaccionales y políticas de acceso revisables. |
| `supabase/seed/` | Datos sintéticos reproducibles de desarrollo, separados de producción. |
| `tests/` | Integración, E2E y carga k6; unitarias próximas al módulo o en convención equivalente acordada. |
| `.github/workflows/` | CI y, solo con destino autorizado, flujo futuro de entrega/despliegue. No se crea en esta etapa. |

Esta distribución es una propuesta de repositorio compartido; no obliga a una herramienta de monorepos ni a paquetes nuevos. Contratos del frontend deben ser DTO públicos; no se importan entidades internas del backend para reutilizar reglas de seguridad. La validación del navegador mejora experiencia, pero el backend vuelve a validar y autorizar.

La UI seguirá la referencia granate/dorada, fondos claros y tarjetas redondeadas, con vistas adaptables y estados explícitos de carga, error y éxito. El precio cotizado no se interpreta como cero. Los ejemplos del prototipo son ilustrativos. Los estados de acuerdo, pago y entrega se muestran separados; las variantes móviles no están especificadas por la captura y requerirán diseño y verificación.

## Persistencia y acceso a Supabase/PostgreSQL

### Preparación de variables autorizada después de T02

La preparación de configuración implementa un cargador técnico compartido en
`config/environment.mjs`, fuera de dominio y casos de uso. Vite y la composición
de API lo invocan al arrancar. La plantilla raíz `.env.example` declara únicamente
VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL y
SUPABASE_PUBLISHABLE_KEY, con valores vacíos. El frontend recibe solo las dos
variables VITE mediante definiciones explícitas; la API selecciona solo su par.
No se incorpora SDK ni se crea cliente, sesión, política RLS o conexión PostgreSQL.

El cargador normal usa el `.env` raíz con precedencia de variables del proceso;
no carga variantes `.env.local` o por modo ni modifica `process.env`. Vite mantiene
la carga automática y exposición por prefijo desactivadas. La validación señala
nombres ausentes/vacíos o inválidos sin incluir valores. URL debe ser HTTPS de
proyecto sin credenciales ni parámetros; no se comprueba su existencia por red.

`UNIMARKET_ENV_SOURCE=process` evita cualquier lectura de archivo. Las pruebas y
`npm run verify` utilizan ese modo y valores sintéticos; la prueba del lector usa
un archivo temporal de prueba ajeno al `.env` del repositorio. La preparación se
verifica sin abrir, imprimir o modificar `.env` ni el literal `!.env.example`.
La plantilla raíz queda registrable y ambos archivos privados siguen ignorados.

No se añade DATABASE_URL: acceso SQL, revisión de migraciones y autorización del
proyecto dedicado siguen pendientes. Tampoco se incluyen claves privilegiadas.
El artefacto API compilado requiere acompañarse del directorio técnico `config/`,
incluido en los artefactos CI. Preparar configuración no acredita conexión real.
La evidencia está en [configuración de entorno](../testing/evidencias/configuracion-entorno.md).

### Comprobación Auth de solo lectura, 25 de noviembre de 2026

La comprobación técnica `npm run check:supabase` consume solo SUPABASE_URL
y SUPABASE_PUBLISHABLE_KEY mediante el cargador compartido: `.env` raíz por
defecto, con precedencia de terminal y modo process opcional. La corrección del
25 de noviembre elimina el forzado de process que impedía encontrar variables
guardadas en el archivo. El comprobador no muestra valores ni modifica archivos;
el literal `!.env.example` nunca se carga. Consulta GET /auth/v1/health con apikey,
timeout de 10 segundos y redirecciones desactivadas; no utiliza claves secretas,
SQL, tablas, Storage ni operaciones de escritura. Se restringe a proyectos
alojados bajo supabase.co y formato de clave publicable actual.

El resultado solo acredita salud Auth y aceptación de la clave si la respuesta
es correcta; no autentica estudiantes ni comprueba PostgreSQL/Storage o RLS.
La pertenencia del destino al entorno dedicado debe confirmarse privadamente.
El antiguo chequeo TOML se conserva como check:supabase:config; la verificación
sintética y CI no ejecutan la consulta real. Evidencia y resultado observado:
[conectividad Supabase](../testing/evidencias/conectividad-supabase.md).

Supabase Auth gestiona credenciales e identidad; el navegador puede autenticarse con configuración pública permitida. La API verifica identidad mediante el adaptador de M01 y comprueba permisos por operación. Los datos comerciales privados se leen/escriben por la API. Credenciales de servicio o conexión PostgreSQL pertenecen solo al entorno del backend, con privilegios mínimos. Las políticas de acceso de PostgreSQL/Storage deben ser coherentes con la autorización de aplicación; no se considera que la interfaz o una clave pública protejan tablas.

Se propone implementar repositorios PostgreSQL tras puertos de aplicación y una unidad de trabajo con contexto transaccional compartido por los adaptadores participantes. La elección entre conexión PostgreSQL y funciones controladas invocadas mediante Supabase se debe concretar y probar antes de construir operaciones compuestas. Varias llamadas independientes al SDK no equivalen a una transacción. El contrato de aplicación no expone conexiones, SQL ni tipos Supabase; los detalles del cliente permanecen en infraestructura.

| Grupo lógico (§6.4) | Restricciones y persistencia necesarias |
| --- | --- |
| Usuarios y catálogo | Correo único, rol separado, propietario/tipo coherentes, referencias históricas preservadas al editar o desactivar categorías. |
| Acuerdos | Participantes distintos, propietario de oferta como vendedor, versión vigente existente, aceptación única por usuario/versión; condiciones históricas preservadas. |
| Pagos | Receptor coherente con acuerdo; historial de reportes, observaciones y confirmaciones sin borrar versiones; referencia a archivo privado. |
| Tutorías | Inicio anterior al fin y exclusión de reservas confirmadas superpuestas por tutor; reprogramación valida disponibilidad antes de cambiar horario. |
| Confianza y soporte | Valoración única autor/acuerdo completado, objetivo de incidencia identificado; notificaciones, tareas de correo, archivos y auditoría vinculados a su contexto. |

Compartir base no obliga a elegir ya esquemas SQL separados; la propiedad lógica por módulo es obligatoria. Nombres de tablas, índices, aislamiento y mecanismo de exclusión se concretarán en diseño de migraciones y pruebas. Se propone representar dinero con precisión decimal y horarios con referencia temporal explícita; moneda, reglas de redondeo y tratamiento horario de negocio requieren validación, sin convertirlos aquí en políticas aprobadas.

### Operación crítica y fallo parcial

La aceptación lee versión vigente y registra consentimiento con control de concurrencia; si cambia la versión, la aceptación anterior no habilita pago. La finalización verifica acuerdo aceptado, pago recibido y recepción confirmada. Los reintentos de confirmar, aceptar o reportar no crean efectos duplicados: clave de idempotencia o restricción equivalente, cuyo diseño debe probarse.

Para tutorías, el coordinador registra la confirmación autorizada del dinero y comprueba disponibilidad al confirmar reserva. Un conflicto esperado debe persistir como resultado de negocio sin confirmar la reserva ni deshacer el hecho de pago. Si se usa una restricción PostgreSQL que produce error, se propone aislar el intento de reserva mediante punto de recuperación transaccional u operación equivalente, conservar pago/conflicto y confirmar la transacción exterior. No se debe revertir toda la transacción por el conflicto de horario. El mecanismo definitivo debe superar ESC-03 antes de habilitar esta función.

Una reserva cancelada no se reactiva por recepción tardía. Incidencia, reprogramación o devolución externa conservan seguimiento; no se solicita otro pago automáticamente. Los estados concretos de reserva continúan como propuesta técnica de §6.1.1 y no fijan bloqueos ni expiraciones.

Para notificaciones se propone persistir una intención de evento junto al cambio de negocio y procesarla después de confirmar la transacción; una tarea reintentable en el mismo backend basta. No requiere broker ni otro servicio desplegable. Un fallo entre confirmar negocio y enviar no debe perder el aviso; los consumidores evitan duplicados. Frecuencias, número de reintentos y proveedor no están aprobados.

Storage y PostgreSQL no se consideran una transacción única. Se propone una carga privada con referencia controlada y asociación definitiva al reporte solo tras validar actor/acuerdo. Un fallo de asociación no publica el archivo; la prueba de integración debe cubrirlo. Limpieza de archivos huérfanos y retención requieren DP-07/DP-08; no se fija un borrado automático.

## Seguridad de información sensible

| Superficie | Control previsto | Comprobación |
| --- | --- | --- |
| Datos del receptor | Solo los necesarios para medio P2P, titular y QR opcional; nunca PIN, claves bancarias ni credenciales de billeteras. Consulta por comprador de acuerdo aceptado. | CA-33 y CA-34; tercero y acuerdo no aceptado reciben denegación. No aparece en catálogo/perfil. |
| Comprobantes | Espacio privado separado de imágenes de catálogo; validar dueño de contexto, tipo y tamaño; autorizar descarga antes de emitir acceso temporal. | CA-36, ESC-02/CQ-02, incluido identificador conocido y acceso directo a Storage. Valores de tipo/tamaño/duración pendientes de DP-08. |
| Lugar/enlace de tutoría | Tutor puede registrar antes; solicitante solo accede con reserva confirmada. Administración solo con autorización para incidencia. Guardar referencia externa, sin crear reunión. | CA-19, CA-20. Evitar incluir enlace en listados, metadatos públicos, logs o correo. |
| Evidencias de incidencia | Reportante y personal autorizado; otros accesos expresamente justificados. Resolución no publica evidencias. | CA-44 y CA-45; acceso administrativo contextual y auditado. |
| Sesión y privilegios | Actor deriva de sesión validada, cuenta habilitada y rol; segundo factor para acciones administrativas. | CA-03, CA-06 y AC-03. Rechazar actor/rol sustituidos desde petición. Mecanismo operativo de segundo factor pendiente. |
| Transporte, errores y registros | HTTPS previsto fuera de localhost, errores sin datos privados, auditoría de actor/acción/entidad/fecha; sin contraseñas, tokens completos ni credenciales financieras. | CA-53. Capturas y evidencias de pruebas usan datos sintéticos y eliminan secretos. |
| Correo | Mensajes mínimos con enlace al detalle autenticado; sin comprobantes, datos bancarios o enlaces privados de sesión. | CA-48. Diferenciar envío simulado de entrega real. |

Una URL temporal no sustituye la autorización ni permite prometer revocación inmediata tras haber sido entregada; DP-08 debe definir duración y tratamiento. Para enlaces externos ya conocidos, UniMarket controla la entrega dentro del sistema, no las políticas de acceso de Meet u otra plataforma.

## Caché y operación local

ADR-11 actualiza la estrategia: CDN para estáticos versionados/públicos aprobados;
API autenticada siempre no-store/bypass. Caché de aplicación compartida únicamente
para la proyección común de catálogo de usuarios autenticados y habilitados, nunca
sesiones/solicitudes/datos personalizados. Verificar JWT/habilitación antes del
lookup y revalidar datos bajo JWT/RLS; invalidación tras crear/editar/ocultar o
cambiar visibilidad/habilitación del oferente, con TTL de respaldo de 15 s.

Puerto en aplicación M02, adaptador acotado en infraestructura y composición única.
El diseño inicial usa memoria del único proceso local, no estado persistente. La
viabilidad Workers debe probar coherencia entre instancias; una variable global de
isolate no la acredita. No se introduce Redis ni otro proveedor obligatorio.
[ADR-11](03-cloudflare-ci-cache.md) define generación, fills concurrentes, cambios
del operador y fallback seguro sin modificar SQL. Las solicitudes consultan fuente
autoritativa, conservando el orden idempotente; no contratan desde caché.

Decisión del solicitante registrada el 24 de noviembre de 2026: durante el plazo inicial, frontend React/TypeScript/Vite y API única Node.js/Express/TypeScript se ejecutarán en la laptop; Supabase Auth, PostgreSQL y Storage utilizarán un proyecto remoto dedicado exclusivamente al desarrollo de UniMarket. No se usará la instancia de producción ni la de otro curso. Se mantiene el monolito modular con ocho módulos y arquitectura limpia. La demo depende de red hacia Supabase y no es completamente autónoma. Persistencia/Auth/Storage no se reemplazan silenciosamente por mocks.

Antes de aplicar una migración al proyecto remoto de desarrollo se revisarán su contenido, su correspondencia con el alcance aprobado y la identificación no secreta del destino dedicado. La decisión de entorno no autoriza ejecutar migraciones ni da por aprobadas las migraciones comerciales pendientes. No se modificarán claves ni se leerán o imprimirán valores de `.env` como parte de esta actualización documental. No se incluyen credenciales, referencias reales de proyecto ni conexiones verificadas; su preparación efectiva continúa pendiente.

La configuración local preparada en T02 es un artefacto del esqueleto y no demuestra conexión al proyecto remoto ni cambia automáticamente por esta decisión. Las comprobaciones de integración futuras deberán declarar que el frontend/API son locales y que Auth/PostgreSQL/Storage son remotos de desarrollo. La CI técnica de T02 no adquiere acceso remoto ni permiso de migración. Las pruebas k6 deben identificar el entorno y los límites acordados antes de cargarlo; no se infiere capacidad productiva desde esta topología.

Topología de Sprint 2 aprobada como diseño: Pages tras CI en GitHub y API Express en Workers como destino aprobado el 2026-11-26, con aceptación técnica pendiente. Configuración, HTTPS público y despliegue real siguen pendientes; DNS personalizado requiere dominio y no es condición para una prueba Pages con URL de servicio. El proyecto Supabase remoto no acredita despliegue del frontend/API. Las metas de capacidad, recuperación y costo solo se contrastan con evidencias del entorno medido.

## Cloudflare: DNS/CDN y Tunnel

Estado: estrategia Cloudflare aprobada por instrucción del 2026-11-25; configuración y despliegue reales pendientes. Pages publica frontend después de CI; CDN cachea estáticos versionados/recursos públicos aprobados. DNS personalizado requiere dominio; la URL de servicio Pages permite probar despliegue sin dominio propio. El registro DNS por sí solo no acredita CDN: debe validarse qué tráfico se sirve a través del proxy de Cloudflare y qué recursos son elegibles para caché. Véanse [estado del proxy DNS](https://developers.cloudflare.com/dns/proxy-status/) y [CDN de Cloudflare](https://developers.cloudflare.com/cache/get-started/).

Esta propuesta no reemplaza backend ni base de datos: la aplicación local sigue con React + TypeScript + Vite, API única Node.js + Express + TypeScript en monolito modular con arquitectura limpia y ocho módulos, y Supabase/PostgreSQL. Cloudflare queda fuera de dominio y casos de uso. No se incorpora otro backend ni se migra persistencia a servicios Cloudflare.

| Capa/opción | Finalidad prevista | Estado y límite |
| --- | --- | --- |
| DNS Cloudflare | Asociar dominio/subdominios personalizados con los orígenes desplegados. | Dominio/registros pendientes; no impide probar Pages con URL de servicio. |
| CDN Cloudflare | Assets versionados/recursos explícitamente públicos aprobados; excluir API autenticada. | Diseño aprobado; configuración y prueba reales pendientes de despliegue. No requiere dominio propio para verificar estáticos Pages ni acredita T05. |
| Caché de aplicación T05 | Catálogo común autenticado/habilitado, después de autorización por petición y revalidación JWT/RLS. | Planificada por ADR-11; invalidación crear/editar/ocultar y TTL breve. Independiente de CDN; no incluye rutas de edición de RF-09. |
| Cloudflare Tunnel | Opción separada para dar acceso a una demo que sigue ejecutándose localmente. | Opcional, no configurado y sin horas añadidas a P1; no sustituye autorización de API. |
| Quick Tunnels | Variante temporal para compartir pruebas de un servicio local. | No cuenta como despliegue productivo ni prueba de DNS/CDN configurados para UniMarket. |

No se debe cachear información de sesión, pagos, comprobantes, enlaces privados ni respuestas personalizadas. Esta prohibición aplica tanto a T05 como a CDN; también se preservan las exclusiones de acuerdos, reservas, disponibilidad privada de tutorías y evidencias privadas de ADR-10. Se propone excluir inicialmente toda la API `/api/v1` de la caché CDN y habilitar solo recursos públicos explícitos; esto no impide la caché de aplicación del catálogo prevista en T05.

La configuración futura debe combinar exclusiones explícitas en CDN y directivas de no almacenamiento de respuestas sensibles en el origen. No se debe confiar únicamente en cookies, cabeceras de autorización o valores predeterminados de Cloudflare para proteger datos. Se revisarán reglas efectivas y se probará que no hay reutilización de respuestas entre cuentas ni almacenamiento de archivos privados. La [documentación de control de caché](https://developers.cloudflare.com/cache/concepts/cache-control/) sirve como referencia técnica; aquí no se implementan reglas, cabeceras ni configuración.

Según la [documentación oficial de Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), su URL es temporal y el servicio está orientado a pruebas y desarrollo, sin garantía de disponibilidad. Usarlo no cambia la ubicación de ejecución del sistema ni demuestra despliegue productivo. Compartir frontend/API requiere resolver rutas accesibles, orígenes permitidos y redirecciones de autenticación, manteniendo datos sintéticos y permisos; no se presupone que publicar una URL local resuelva esas dependencias. No se instala ni ejecuta Tunnel en esta etapa.

DP-10 conserva dominio, proveedores, presupuesto, DNS/proxy/CDN y comprobación real como pendientes. Elegir Tunnel para una sesión de demo es una decisión separada de ese despliegue y de P1; deberá acordarse su uso y preparación antes de habilitarlo. No se fijan dominio, plan comercial ni certificados como contratados. TTL de respaldo de aplicación se concreta en ADR-11; no equivale a un TTL CDN contratado.

## Pendientes y revisión de coherencia

Permanecen abiertos DP-01 a DP-10: dominio institucional; bloqueo de franjas; falta de pago/revisión; cancelaciones/inasistencias; reembolsos; reprogramación económica; retención/respaldo/eliminación; archivos y duración de enlaces; correo; despliegue/metas. Nada de este diseño fija vencimientos, penalizaciones, proveedor contratado o plazos de conservación. Ver el [registro completo](../sdd/02-decisiones-pendientes.md).

No se encontraron contradicciones estructurales entre stack, módulos y capas. Se registran dos ambigüedades de cobertura sin modificar los archivos base: la fila P1 de RF-33 a RF-37 del MVP describe un medio P2P de ejemplo, de modo que RF-33 sigue parcial si faltan medios originales; y el día 3 menciona fallo de correo aunque RF-48 está diferido. Se propone probar persistencia/reintento con un adaptador de fallo controlado y dejar entrega real como pendiente, sin atribuir cumplimiento completo a CA-48. El plan distingue ambos casos.

M02/M08 no duplican propiedad de categorías: M02 conserva modelo y catálogo, M08 autoriza gestión mediante contrato. La paleta técnica azul/verde/crema del PDF corresponde a diagramas; granate/dorado orienta UI. Tampoco son contradicciones el alcance completo frente a demo parcial o frontend separado frente a backend monolítico. GitHub, CI/CD y k6 se planifican por solicitud actual; las fuentes no incluyen una rúbrica detallada que permita afirmar satisfacción del curso.

## CI/CD y viabilidad de destino actualizadas

[ADR-11](03-cloudflare-ci-cache.md) es la referencia vigente para Pages, gate de CI, CDN y caché autenticada. GitHub Actions debe publicar únicamente el artefacto Vite verificado; Workers es destino aprobado el 2026-11-26; T062 conserva su aceptación técnica pendiente. Express 5.3.0 y su arranque con host/señales/cargador requieren auditoría y adaptador de entrada; no se afirma compatibilidad por importar un paquete. No adoptar D1 ni dividir los ocho módulos. La API local sigue disponible mientras se verifica el destino remoto.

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
