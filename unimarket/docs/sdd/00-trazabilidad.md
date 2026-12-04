**Incremento Inicio/productos API (04/12/2026):** [INI-01–08](08-inicio-productos-api.md) mapea RF-06/07/09/10/11/12/13 y las brechas RF-08/14/41. Se conserva la matriz original, sin cerrar aceptación real o T034.

**Enmienda operativa aprobada 04/12/2026:** registro público con cualquier correo válido, confirmación y Storage de publicaciones según [criterios PUB-A/PUB-I](07-registro-publico-storage.md). Conserva identificadores y requisitos originales como históricos; la restricción institucional queda sustituida para este incremento. Sin aceptación remota ni cambios en T034.

# Línea base SDD y trazabilidad de UniMarket

Fecha: 24 de noviembre de 2026. Fuente normativa funcional: [Propuesta v4.1.1](../../UniMarket_Propuesta_v4_1_1.pdf), leída en sus 35 páginas, incluidos anexos y siete figuras. Fuente visual: [prototipo](../referencias/prototipo-unimarket.png), imagen completa de 1487 × 1058 píxeles. La aclaración arquitectónica del solicitante ratifica ADR-01 y ADR-02 de la propuesta.

## Estado y autoridad de esta línea base

Actualización de prioridad del 25 de noviembre de 2026: el
[alcance vigente](01-alcance-mvp.md) y el [plan vigente](04-plan-implementacion.md)
reemplazan el recorte anterior de tres días por sesión de prueba, productos y
solicitudes con decisión del propietario. Se priorizan RF-03, RF-06, RF-07,
RF-10, RF-22, RF-23 y RF-32, varios parcialmente; los otros 47 RF se difieren.
La matriz y los identificadores originales no cambian. No se declara completado
ningún RF comercial: SQL candidato/pruebas locales no equivalen a implementación
de API/UI o integración real. No se autoriza aplicar la migración remota.

Se conserva el alcance definido en v4.1.1 como referencia autorizada para esta documentación. Esto no acredita implementación, aprobación docente, aceptación de políticas abiertas ni mediciones de calidad. Los identificadores originales se conservan; las prioridades de [01-alcance-mvp.md](01-alcance-mvp.md) son propuestas pendientes de aprobación. Las decisiones abiertas están en [02-decisiones-pendientes.md](02-decisiones-pendientes.md); la referencia de diseño está en [03-sistema-visual.md](03-sistema-visual.md).

## Visión y alcance original

UniMarket centraliza ofertas de productos y servicios de estudiantes de la UNSCH durante clases y vacaciones, facilita su comparación y registra solicitudes, condiciones aceptadas, reservas de tutorías, seguimiento de pagos directos P2P, cumplimiento, reputación e incidencias. Verificar correo demuestra acceso a una dirección; no acredita matrícula vigente ni garantiza ausencia de fraude (pp. 5-8).

Existe una cuenta por estudiante. Comprador, vendedor, solicitante y tutor son participaciones según la operación; Administrador tiene permisos diferenciados. El recorrido principal es buscar, solicitar, aceptar la misma versión del acuerdo, consultar datos de pago, pagar externamente, reportar, confirmar recepción del dinero, cumplir, confirmar recepción del producto o servicio, completar y valorar.

El alcance original incluye los ocho módulos siguientes, dashboard, exportación Excel y doble factor administrativo. Pagos y reuniones ocurren fuera de UniMarket; el receptor confirma manualmente el dinero y el tutor registra lugar o enlace externo. No se presume un sistema construido.

| Módulo | Carpeta prevista | RF | HU | CA | Responsabilidad |
| --- | --- | --- | --- | --- | --- |
| M01 Usuarios y acceso | users | RF-01 a RF-06 | HU-01 a HU-03 | CA-01 a CA-06 | Cuenta, verificación, sesión, recuperación, perfil y permisos. |
| M02 Publicaciones y catálogo | catalog | RF-07 a RF-13 | HU-04 a HU-06 | CA-07 a CA-13 | Productos, servicios, imágenes, consulta, búsqueda y filtros. |
| M03 Servicios y tutorías | tutoring | RF-14 a RF-21 | HU-07 a HU-12 | CA-14 a CA-21 | Datos, disponibilidad, reserva, acceso y reprogramación. |
| M04 Acuerdos y operaciones | agreements | RF-22 a RF-32 | HU-13 a HU-18 | CA-22 a CA-32 | Solicitudes, versiones, aceptación, entrega, cierre e historial. |
| M05 Pagos P2P | payments | RF-33 a RF-40 | HU-19 a HU-23 | CA-33 a CA-40 | Receptor, reportes privados, confirmación, observación, aclaración y devolución externa. |
| M06 Reputación e incidencias | trust | RF-41 a RF-45 | HU-24 a HU-25 | CA-41 a CA-45 | Valoración de operaciones completadas, reputación y evidencias protegidas. |
| M07 Notificaciones | notifications | RF-46 a RF-48 | HU-26 | CA-46 a CA-48 | Avisos internos, lectura, correo y seguimiento de entrega. |
| M08 Administración | administration | RF-49 a RF-54 | HU-27 a HU-29 | CA-49 a CA-54 | Categorías, moderación, revisión, auditoría, dashboard y Excel. |

M02 organiza el catálogo por categorías; su gestión administrativa corresponde a RF-49 en M08. Las responsabilidades compartidas se coordinan mediante contratos, sin duplicar requisitos.

## Arquitectura obligatoria

React, TypeScript y Vite en presentación web; una sola aplicación backend Node.js, Express y TypeScript; Supabase Auth, PostgreSQL y Storage. El backend es un **monolito modular con arquitectura limpia**, compuesto por M01-M08 en el mismo despliegue. No son microservicios ni ocho servidores. Cada módulo separa presentación, aplicación, dominio e infraestructura; el dominio no depende de Express, Supabase ni SDK externos. Los puertos pertenecen a aplicación y los adaptadores de infraestructura los implementan. Se comparten contratos públicos, identificadores y eventos, no repositorios internos. PostgreSQL es compartido con propiedad lógica de datos por módulo.

La API REST JSON bajo `/api/v1` autoriza por sesión, rol, cuenta habilitada, propiedad, participación y estado. La composición conecta adaptadores. Los casos de uso coordinan transacciones; el SDK no sustituye una transacción. Se preservan pago recibido y evidencias aun si una reserva no puede confirmarse. Detalle y ADR conservados en [arquitectura](../architecture/00-arquitectura.md), conforme a pp. 16-28 y anexo B, p. 35.

## Comprobación de inventario

Se contaron definiciones en sus secciones fuente, no todas las menciones repetidas del PDF. Se contrastaron asociaciones con §7.10 y §8.1.

| Serie | Esperados | Encontrados únicos | Rango continuo | Fuente |
| --- | ---: | ---: | --- | --- |
| Requisitos funcionales | 54 | 54 | RF-01 a RF-54 | §4.3, pp. 11-14 |
| Historias de usuario | 29 | 29 | HU-01 a HU-29 | §4.2, pp. 8-11 |
| Criterios funcionales | 54 | 54 | CA-01 a CA-54 | §8.1, pp. 29-32 |
| Escenarios de calidad | 9 | 9 | ESC-01 a ESC-09 | §4.8, pp. 17-18 |

Resultado: sin discrepancias de conteo, huecos ni definiciones duplicadas en esas series. Cada RF tiene un CA y una HU asociada; una HU puede cubrir varios RF. También constan AC-01 a AC-09, CQ-01 a CQ-09, RN-01 a RN-14, RC-01 a RC-10 y ADR-01 a ADR-10. Estos grupos son distintos y no aumentan los 54 RF. Los estados de reserva de §6.1.1 son una propuesta técnica; no convierten políticas abiertas en aprobadas.

## Matriz RF → HU → CA → módulo

Se transcriben requisito y comportamiento de §4.3 y resultado esperado de §8.1, normalizando únicamente espacios y saltos de página. El catálogo de HU que sigue conserva su formulación.

| RF | Requisito y comportamiento original | HU | CA | Resultado esperado original | Módulo |
| --- | --- | --- | --- | --- | --- |
| RF-01 | Registro de estudiantes Crear una cuenta con nombre, correo institucional y contraseña. | HU-01 | CA-01 | El correo se valida y no se crean cuentas duplicadas. | M01 |
| RF-02 | Verificación del correo Enviar un enlace o código para verificar el acceso al correo institucional. | HU-01 | CA-02 | La cuenta se marca verificada únicamente después de validar el mecanismo enviado. | M01 |
| RF-03 | Inicio y cierre de sesión Permitir autenticarse y cerrar la sesión. | HU-02 | CA-03 | Las rutas privadas rechazan solicitudes sin una sesión válida. | M01 |
| RF-04 | Recuperación de acceso Restablecer la contraseña mediante un procedimiento enviado al correo registrado. | HU-02 | CA-04 | Una solicitud inválida o vencida no permite cambiar la contraseña. | M01 |
| RF-05 | Gestión del perfil Actualizar nombre visible, escuela profesional, descripción y fotografía opcional. | HU-03 | CA-05 | Solo el titular puede actualizar su perfil por las rutas de estudiante. | M01 |
| RF-06 | Control de acceso Autorizar por rol, cuenta habilitada y participación en la operación. | HU-03 | CA-06 | Un estudiante no obtiene permisos administrativos ni acceso a operaciones ajenas. | M01 |
| RF-07 | Publicación de productos Registrar libros, separatas y artículos usados con título, descripción, categoría, precio, imágenes y conservación. | HU-04 | CA-07 | Una publicación incompleta es rechazada y una válida queda asociada a su propietario. | M02 |
| RF-08 | Publicación de servicios Registrar tutorías, programación, diseño e impresiones con modalidad, descripción y precio o cotización. | HU-05 | CA-08 | La oferta identifica al prestador y expresa cómo se determina el precio. | M02 |
| RF-09 | Gestión de publicaciones Editar, pausar, reactivar y marcar ofertas como vendidas o no disponibles. | HU-04 | CA-09 | Solo el propietario autorizado modifica la oferta y se conserva la información de acuerdos previos. | M02 |
| RF-10 | Consulta del catálogo Mostrar publicaciones disponibles y su detalle. | HU-06 | CA-10 | Las ofertas restringidas o no disponibles no se presentan como contratables. | M02 |
| RF-11 | Búsqueda Buscar publicaciones por palabras clave. | HU-06 | CA-11 | Los resultados corresponden a la consulta y no requieren asistencia automática. | M02 |
| RF-12 | Filtros Filtrar por tipo, categoría, precio y modalidad; conservar facultad y valoración como filtros del documento base. | HU-06 | CA-12 | Los resultados cumplen los filtros aplicados y los precios no cotizados no se tratan como cero. | M02 |
| RF-13 | Consulta del oferente Consultar perfil público, correo verificado y reputación. | HU-06 | CA-13 | El perfil no expone comprobantes, datos de pago ni enlaces privados. | M02 |
| RF-14 | Datos de tutorías Registrar curso, tema, duración, precio y modalidades disponibles; seleccionar una modalidad por sesión. | HU-07 | CA-14 | La reserva identifica si la tutoría será presencial o virtual. | M03 |
| RF-15 | Disponibilidad Permitir al tutor publicar y actualizar horarios. | HU-07 | CA-15 | El inicio es anterior al fin y no se altera una reserva sin el procedimiento correspondiente. | M03 |
| RF-16 | Solicitud de reserva Solicitar una tutoría disponible y vincularla con un acuerdo. | HU-08 | CA-16 | La solicitud identifica tutor, estudiante, sesión y condiciones pendientes de aceptación. | M03 |
| RF-17 | Resolución y confirmación de reserva Permitir al tutor aceptar continuar o rechazar la solicitud; confirmar la reserva solo al confirmar recepción del pago. | HU-09 | CA-17 | Aceptar la solicitud o adjuntar un comprobante no marca la reserva como confirmada. | M03 |
| RF-18 | Control de solapamiento Evitar reservas confirmadas superpuestas del mismo tutor mediante validación transaccional. | HU-09 | CA-18 | Dos confirmaciones concurrentes incompatibles no se completan ambas. | M03 |
| RF-19 | Registro de acceso Permitir al tutor registrar o actualizar el lugar presencial o enlace de reunión externa. | HU-10 | CA-19 | El enlace se guarda como referencia externa, sin crear una reunión desde UniMarket. | M03 |
| RF-20 | Consulta de acceso Restringir lugar o enlace a los participantes de una reserva confirmada y al administrador autorizado para una incidencia. | HU-11 | CA-20 | Un tercero o estudiante con reserva sin confirmar no obtiene esos datos. | M03 |
| RF-21 | Reprogramación Proponer y resolver cambios de horario con aceptación de la contraparte y comprobación de disponibilidad. | HU-12 | CA-21 | Una propuesta no cambia el horario vigente hasta su aceptación y validación. | M03 |
| RF-22 | Solicitud de operación Enviar una solicitud estructurada desde una publicación. | HU-13 | CA-22 | La solicitud registra al interesado y la publicación sin crear una conversación. | M04 |
| RF-23 | Resolución de solicitudes Permitir al oferente aceptar continuar o rechazar una solicitud. | HU-14 | CA-23 | La resolución queda registrada y se notifica al solicitante. | M04 |
| RF-24 | Condiciones del acuerdo Registrar participantes, publicación, monto, condiciones y plazo o fecha de cumplimiento. | HU-15 | CA-24 | Comprador y vendedor son distintos y el vendedor corresponde a la oferta. | M04 |
| RF-25 | Versiones de condiciones Conservar versiones y vincular cada aceptación a su versión. | HU-15 | CA-25 | Las aceptaciones de distintas versiones no habilitan el pago. | M04 |
| RF-26 | Aceptación conjunta Marcar el acuerdo aceptado cuando ambos participantes aceptan la misma versión vigente. | HU-15 | CA-26 | Una sola aceptación mantiene el acuerdo pendiente. | M04 |
| RF-27 | Seguimiento separado Mostrar estados del acuerdo, pago y entrega de forma independiente. | HU-16 | CA-27 | Confirmar dinero recibido no marca la entrega como recibida. | M04 |
| RF-28 | Cumplimiento informado Permitir al vendedor o prestador informar que cumplió la entrega o servicio. | HU-16 | CA-28 | El cumplimiento informado no sustituye la confirmación del comprador. | M04 |
| RF-29 | Recepción del producto o servicio Permitir al comprador confirmar recepción después del cumplimiento informado. | HU-16 | CA-29 | El vendedor no puede confirmar en nombre del comprador. | M04 |
| RF-30 | Finalización Completar cuando el acuerdo está aceptado, el pago recibido y la recepción del producto o servicio confirmada. | HU-17 | CA-30 | Si falta una condición, no se habilitan las valoraciones. | M04 |
| RF-31 | Cancelaciones Registrar solicitud, motivo y resolución conforme a la política que se acuerde. | HU-18 | CA-31 | Cancelar no elimina el historial ni registra por sí solo una devolución. | M04 |
| RF-32 | Historial Consultar solicitudes, acuerdos, compras, ventas y reservas propias. | HU-17 | CA-32 | El historial solo entrega operaciones autorizadas al usuario. | M04 |
| RF-33 | Datos del receptor Registrar medio, titular y dato necesario para Yape, Plin o transferencia; QR opcional del receptor. | HU-19 | CA-33 | No se solicitan claves bancarias, PIN ni credenciales de billeteras. | M05 |
| RF-34 | Consulta de datos de pago Mostrar datos del receptor al comprador de un acuerdo aceptado. | HU-19 | CA-34 | El catálogo y los usuarios ajenos no obtienen esos datos. | M05 |
| RF-35 | Reporte de pago externo Registrar monto, fecha, medio y referencia cuando exista. | HU-20 | CA-35 | El registro pasa a reportado y no ejecuta una transferencia. | M05 |
| RF-36 | Comprobantes privados Adjuntar un comprobante al reporte y guardarlo con acceso restringido. | HU-20 | CA-36 | Una ruta o identificador de archivo ajeno no permite descargarlo. | M05 |
| RF-37 | Recepción del dinero Permitir al receptor confirmar manualmente la recepción tras revisar su cuenta. | HU-21 | CA-37 | Solo el receptor autorizado confirma; se conserva actor y fecha. | M05 |
| RF-38 | Pago observado Permitir observar el pago con motivo cuando no se identifica o presenta inconsistencias. | HU-21 | CA-38 | La observación no cancela automáticamente la operación ni declara fraude. | M05 |
| RF-39 | Aclaración de pago Permitir corregir o aclarar reportes observados sin borrar versiones anteriores. | HU-22 | CA-39 | La aclaración vuelve a reportado y requiere revisión del receptor. | M05 |
| RF-40 | Reembolso externo Registrar monto, motivo, evidencia y seguimiento de una devolución externa. | HU-23 | CA-40 | El sistema no transfiere dinero ni considera reembolsado por la sola solicitud. | M05 |
| RF-41 | Valoración Permitir a cada participante valorar a su contraparte tras completar la operación. | HU-24 | CA-41 | Se admite como máximo una valoración por autor y acuerdo completado. | M06 |
| RF-42 | Reputación Mostrar resumen e historial de valoraciones verificadas. | HU-24 | CA-42 | El promedio se calcula sobre valoraciones válidas de operaciones completadas. | M06 |
| RF-43 | Registro de incidencias Reportar usuarios, publicaciones u operaciones y aportar evidencias privadas. | HU-25 | CA-43 | El reporte registra autor, objetivo y motivo. | M06 |
| RF-44 | Seguimiento de incidencias Consultar estado y resolución de reportes propios según permisos. | HU-25 | CA-44 | El usuario no consulta evidencias de reportes ajenos sin autorización. | M06 |
| RF-45 | Protección de evidencias Restringir evidencias al reportante y personal autorizado, con otros accesos expresamente justificados. | HU-25 | CA-45 | La moderación no publica comprobantes ni evidencias en el catálogo. | M06 |
| RF-46 | Generación de avisos Notificar solicitudes, acuerdos, reservas, pagos, reprogramaciones e incidencias. | HU-26 | CA-46 | El aviso corresponde al evento y se dirige a sus destinatarios autorizados. | M07 |
| RF-47 | Consulta de avisos Consultar notificaciones propias y marcarlas como leídas. | HU-26 | CA-47 | El usuario no marca ni consulta notificaciones de otra cuenta. | M07 |
| RF-48 | Correo del sistema Enviar verificación, recuperación y avisos seleccionados con enlaces al detalle autenticado. | HU-26 | CA-48 | El correo no incluye comprobantes, datos bancarios ni enlaces privados de sesión. | M07 |
| RF-49 | Categorías Crear, editar y desactivar categorías. | HU-27 | CA-49 | Solo administración ejecuta cambios; las referencias históricas se preservan. | M08 |
| RF-50 | Moderación de publicaciones Revisar y restringir publicaciones con motivo registrado. | HU-27 | CA-50 | Una restricción impide nuevas solicitudes sin borrar operaciones anteriores. | M08 |
| RF-51 | Moderación de cuentas Restringir o rehabilitar cuentas registrando motivo. | HU-27 | CA-51 | La decisión queda auditada y se aplica a las operaciones permitidas. | M08 |
| RF-52 | Revisión de incidencias Revisar evidencias autorizadas y registrar resoluciones. | HU-28 | CA-52 | Una resolución no simula una confirmación bancaria ni completa sin condiciones. | M08 |
| RF-53 | Auditoría Registrar actor, acción, entidad y fecha de acciones sensibles. | HU-28 | CA-53 | Los registros no contienen contraseñas, tokens completos ni claves financieras. | M08 |
| RF-54 | Dashboard y reportes Mostrar usuarios y publicaciones activas, operaciones y montos reportados o confirmados, por categoría o facultad; exportar a Excel. | HU-29 | CA-54 | Las métricas distinguen estados y no presentan montos declarados como verificación bancaria. | M08 |

## Historias de usuario originales

| ID | Historia |
| --- | --- |
| HU-01 | Como estudiante, quiero registrarme y verificar mi correo, para utilizar mi cuenta universitaria. |
| HU-02 | Como estudiante, quiero iniciar sesión y recuperar mi acceso, para acceder a mi cuenta cuando lo necesite. |
| HU-03 | Como estudiante, quiero actualizar mi perfil, para presentar información vigente. |
| HU-04 | Como vendedor, quiero publicar y gestionar mis productos, para ofrecer artículos disponibles. |
| HU-05 | Como prestador, quiero publicar servicios con modalidad y tarifas, para dar a conocer mi oferta. |
| HU-06 | Como comprador, quiero buscar, filtrar y consultar publicaciones y oferentes, para comparar opciones. |
| HU-07 | Como tutor, quiero registrar curso, tema, modalidad y horarios, para ofrecer sesiones de tutoría. |
| HU-08 | Como solicitante, quiero solicitar un horario de tutoría, para iniciar su contratación. |
| HU-09 | Como tutor, quiero resolver solicitudes y confirmar la reserva tras recibir el pago, para asegurar el horario contratado. |
| HU-10 | Como tutor, quiero registrar el lugar o enlace externo de la sesión, para facilitar su acceso. |
| HU-11 | Como solicitante, quiero consultar el acceso de mi reserva confirmada, para asistir a la tutoría. |
| HU-12 | Como participante, quiero proponer y resolver reprogramaciones, para acordar otro horario. |
| HU-13 | Como comprador, quiero enviar una solicitud estructurada, para iniciar una operación. |
| HU-14 | Como vendedor, quiero aceptar continuar o rechazar solicitudes, para gestionar el interés en mis publicaciones. |
| HU-15 | Como participante, quiero definir y aceptar la misma versión de las condiciones, para tener constancia de lo acordado. |
| HU-16 | Como participante, quiero consultar el seguimiento y registrar cumplimiento o recepción, para conocer el avance real de la operación. |
| HU-17 | Como participante, quiero completar una operación y consultar su historial, para conservar su trazabilidad. |
| HU-18 | Como participante, quiero solicitar cancelación con motivo, para registrar su revisión. |
| HU-19 | Como receptor, quiero registrar y compartir mis datos de pago de forma restringida, para recibir pagos directos. |
| HU-20 | Como comprador, quiero reportar mi pago y adjuntar comprobante, para comunicar la transferencia realizada. |
| HU-21 | Como receptor, quiero confirmar u observar la recepción del dinero, para registrar lo verificado en mi cuenta. |
| HU-22 | Como comprador, quiero aclarar un pago observado, para permitir una nueva revisión. |
| HU-23 | Como participante, quiero registrar el seguimiento de un reembolso externo, para conservar evidencia de su resolución. |
| HU-24 | Como participante, quiero valorar una operación completada y consultar reputación, para apoyar decisiones de otros usuarios. |
| HU-25 | Como estudiante, quiero reportar incidencias y consultar su resolución, para solicitar revisión con evidencias protegidas. |
| HU-26 | Como usuario, quiero recibir y consultar avisos internos y correos del sistema, para conocer eventos relevantes. |
| HU-27 | Como administrador, quiero gestionar categorías y moderar publicaciones y cuentas, para mantener el orden de la plataforma. |
| HU-28 | Como administrador, quiero revisar incidencias y auditar mis intervenciones, para registrar decisiones trazables. |
| HU-29 | Como administrador, quiero consultar el dashboard y exportar reportes, para supervisar la actividad registrada. |

## Reglas de negocio conservadas

Resumen de §4.3.1, pp. 14-15; no agrega políticas nuevas.

| Código original | Regla |
| --- | --- |
| RN-01 | Una cuenta de estudiante puede comprar y vender en operaciones diferentes, sin alta separada. |
| RN-02 | Correo verificado acredita acceso a la dirección, no matrícula ni conducta. |
| RN-03 | Participantes distintos; vendedor propietario de la publicación. |
| RN-04 | Ambos aceptan versión vigente antes de mostrar datos de pago. |
| RN-05 | Comprobante no verifica dinero; solo receptor confirma recepción. |
| RN-06 | Reserva se confirma después del pago recibido y de validar disponibilidad. |
| RN-07 | Conflicto de reserva no borra ni revierte un pago recibido. |
| RN-08 | Lugar/enlace restringido al estudiante hasta confirmación; tutor puede registrarlo antes. |
| RN-09 | Reprogramación mantiene horario vigente hasta aceptación y validación. |
| RN-10 | Completar exige acuerdo aceptado, pago recibido y recepción del producto/servicio confirmada. |
| RN-11 | Incidencia y resolución independientes; no sustituyen confirmaciones de participantes. |
| RN-12 | Cancelar no acredita reembolso; devolución externa. |
| RN-13 | Una valoración por participante/acuerdo completado; escala de 1 a 5. |
| RN-14 | Sin vencimientos automáticos ni penalizaciones antes de aprobar políticas y plazos. |

## Requisitos de calidad y restricciones

Se conserva la nomenclatura AC de §4.4; no se renombra como nuevos RF o RNF. Todas las metas cuantitativas quedan pendientes de medición/viabilidad.

| ID original | Atributo | Requisito o meta conservada |
| --- | --- | --- |
| AC-01 | Mantenibilidad | Capas, contratos públicos y pruebas de reglas sin infraestructura. |
| AC-02 | Integridad y concurrencia | Rechazar transiciones inválidas, duplicados y reservas confirmadas superpuestas. |
| AC-03 | Seguridad | HTTPS, permisos en backend, verificación de sesión y doble factor administrativo. |
| AC-04 | Privacidad | Comprobantes y accesos privados, datos mínimos y registros sin credenciales. |
| AC-05 | Usabilidad y acceso web | Diseño adaptable, formularios claros, etiquetas y teclado. |
| AC-06 | Rendimiento y escalabilidad | Meta: 500 usuarios concurrentes y p95 de API menor de 300 ms, condicionada a entorno y medición. |
| AC-07 | Disponibilidad y recuperación | Metas: 99.5% mensual y recuperación en 2 minutos; sin garantía de planes gratuitos. |
| AC-08 | Costo operativo | Objetivo: hasta S/ 100 mensuales; cotización vigente y alertas pendientes. |
| AC-09 | Trazabilidad y fiabilidad | Auditoría y avisos persistentes con reintentos, sin duplicar cambios de negocio. |

| ID original | Restricción conservada de §4.5 |
| --- | --- |
| RC-01 | React + TypeScript + Vite, web adaptable; sin nativa, Next.js ni PWA obligatorios. |
| RC-02 | Node.js + Express + TypeScript; monolito modular de ocho módulos. |
| RC-03 | Supabase Auth, PostgreSQL y Storage previstos. |
| RC-04 | REST JSON bajo `/api/v1`; autenticación/autorización privadas. |
| RC-05 | Pagos externos P2P; sin API bancaria, custodia ni ejecución de devoluciones. |
| RC-06 | Sin IA, chat ni reservas de salas. |
| RC-07 | Tutor crea/programa reunión externamente; UniMarket registra enlace. |
| RC-08 | Objetivo S/ 100 mensuales; dominio .PE y despliegue sujetos a viabilidad. |
| RC-09 | Git compartido y revisión por el equipo de dos estudiantes de portada. |
| RC-10 | Dominio institucional exacto pendiente; no afirmar validación sin comprobarlo. |

## Nueve escenarios y criterios de calidad

Fuente: §4.8, pp. 17-18, y §8.2, p. 32. Estado de ejecución de todos: **pendiente; sin resultados acreditados**. La columna de evidencia conserva el sentido de CQ y orienta la validación futura.

| Escenario | Atributo | Estímulo/contexto original | Criterio | Respuesta y evidencia requerida |
| --- | --- | --- | --- | --- |
| ESC-01 | AC-03 | Usuario sin sesión intenta reportar pago. | CQ-01 | Rechazo sin crear reporte ni exponer evidencia privada. Registrar petición, rechazo y ausencia de efectos. |
| ESC-02 | AC-04 | Estudiante intenta descargar comprobante ajeno. | CQ-02 | Acceso denegado y sin URL autorizada; comprobar también identificador o ruta conocidos. |
| ESC-03 | AC-02 | Dos reservas del mismo tutor intentan confirmarse en horarios superpuestos. | CQ-03 | Como máximo una confirmada; conservar pago de la otra para revisión. Ejecutar confirmaciones concurrentes y examinar persistencia. |
| ESC-04 | AC-06 | 500 usuarios concurrentes consultan catálogo con datos documentados. | CQ-04 | Medir p95 frente a meta de 300 ms, errores y recursos; no declarar cumplimiento previo. |
| ESC-05 | AC-01 | Cambiar proveedor de correo. | CQ-05 | Modificar adaptador y composición sin cambiar dominio ni reglas; revisar dependencias y cambios. |
| ESC-06 | AC-09 | Falla correo después de confirmar pago. | CQ-06 | Pago sigue registrado y aviso pendiente de reintento; inducir fallo y comprobar estado persistido. |
| ESC-07 | AC-07 | Falla proceso del backend. | CQ-07 | Medir recuperación frente a 2 minutos y disponibilidad mensual frente a 99.5%; registrar tiempos y observación mensual. |
| ESC-08 | AC-08 | Preparar despliegue productivo. | CQ-08 | Cotizar servicios, dominio, impuestos y límites frente a S/ 100; ajustar antes de contratar. |
| ESC-09 | AC-05 | Estudiante realiza operación desde celular. | CQ-09 | Formularios utilizables sin pérdida de acciones, etiquetas y estados comprensibles; registrar recorrido móvil y revisar teclado. |

Las pruebas de carga deben documentar entorno, plan, volumen de datos, concurrencia, duración, errores y percentiles (§8.2). La comunidad potencial de 15 000 estudiantes no es padrón comprobado ni equivale a concurrencia. Una demo local no prueba disponibilidad mensual, costos productivos ni capacidad de toda la comunidad.

## Pendientes, exclusiones y definición de terminado

Las diez políticas de anexo A.1 siguen abiertas: dominio institucional; bloqueo temporal de horarios; falta de pago/revisión; cancelaciones e inasistencias; reembolsos externos; reprogramación con cambio económico; retención/respaldo/eliminación; tipos/tamaños de archivo y vigencia de enlaces; proveedor/eventos de correo; despliegue y metas. Detalle, impacto y límites en [02-decisiones-pendientes.md](02-decisiones-pendientes.md). Ningún CA sujeto a estas políticas se da por cumplido antes de aprobarlas.

Quedan fuera del alcance original (§2.4):

- Asistentes, recomendaciones y búsqueda con IA; mensajería interna, chats y conversaciones; reservas/administración de salas de estudio.
- Custodia, procesamiento y transferencia de dinero; API o verificación bancaria automática; ejecución de reembolsos.
- Carrito, comisiones, logística de reparto y garantías de recuperación del dinero.
- Videoconferencias propias, creación automática de reuniones, cursos grabados, grabación de sesiones y repositorio educativo.
- Apps nativas, Next.js, PWA y push como obligaciones de esta entrega.
- Integración con matrícula, notas o sistemas académicos; SSO institucional sin autorización y documentación.
- Microservicios y despliegues independientes por módulo.

Diferir un RF del MVP no lo convierte en excluido de la propuesta. Conforme a §8.3, el terminado futuro exige CA aplicables aprobados y evidenciados, permisos de backend, pruebas de transiciones/reintentos/concurrencia, dominio independiente, archivos y secretos protegidos, fallos de correo reintentables, documentación coherente y revisión de costos/límites. Hoy solo se consolida documentación.

## Lectura, revisión y limitaciones

Se extrajo texto de las 35 páginas con PDF.js y se renderizaron las 35 con Poppler. Se revisó el conjunto y las siete figuras individualmente, incluido el anexo B, cuyo contenido gráfico no aparece completo en la extracción textual. La imagen del prototipo se inspeccionó íntegra. No hubo páginas o referencias inaccesibles; no se requirió instalar paquetes ni alterar las fuentes.

La captura es estática y de escritorio: no permite identificar con certeza fuente tipográfica, tokens exactos, interacciones o variantes móviles. El PDF describe un diseño y metas, no implementación ni aprobación docente. Se verificaron continuidad de identificadores, correspondencias RF/HU/CA/módulo y consistencia del stack y límites. Los hashes SHA-256 permiten comprobar que las referencias no se modificaron:

| Referencia | SHA-256 |
| --- | --- |
| PDF v4.1.1 | `47C88DFF4ECCBA5A7416951AEAE019B33A09DF224B90593D80EF41D58E4D5AA7` |
| Prototipo PNG | `1C32E06D7872FA30718C2150B84B74FCAFFC633C8A40D2EED913C9F4478FCDAF` |
