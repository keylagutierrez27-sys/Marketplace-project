**Incremento aprobado 04/12/2026:** las 47 filas originales se conservan como línea base; RF-01, RF-02 y RF-04 se adelantan mediante [registro público](../../docs/sdd/07-registro-publico-storage.md), con RF-03/06/07/10 ampliados según criterios PUB-A/PUB-I. No se marcan aceptados por pruebas con dobles ni se cancelan requisitos.

# Backlog trazado del alcance completo de UniMarket

Fecha: 2026-11-25. Complementa la [especificación de fase 1](spec.md).
Fuente de identidad y sentido: [matriz original](../../docs/sdd/00-trazabilidad.md).
Se conservan 54 RF, 29 HU y 54 CA. Esta organización no modifica esa fuente.

**Los 47 RF de fases posteriores están pendientes, no cancelados ni eliminados.**
No se declaran implementados por asignarles una fase. El orden F2-F5 es propuesto
y deberá revisarse al planificar cada entrega; no supone fechas ni esfuerzo aprobado.
Se crea un solo feature Spec Kit en esta invocación; estas fases son backlog,
no nuevas especificaciones ni autorizaciones de ejecución.

## Fases propuestas y dependencias

| Fase | Alcance | RF asignados | Dependencias y condiciones |
| --- | --- | ---: | --- |
| F1 | Sesión de prueba, productos, solicitudes y decisión del propietario | 7 | Identidad/persistencia de desarrollo, revisión de datos y autorización antes de aplicar; aceptación según spec.md. |
| F2 | Identidad completa, gestión/descubrimiento de catálogo, avisos, categorías y moderación básica | 15 | Base de F1; confirmar dominio institucional y correo, permisos administrativos y segundo factor antes de habilitarlos. Reputación y eventos futuros condicionan el cierre de algunos RF. |
| F3 | Condiciones/versiones, acuerdos, pagos P2P externos, cumplimiento y seguimiento de devoluciones | 16 | F1, identidad/permisos y avisos de F2; decisiones de cancelación, devolución, archivos y retención aplicables. Sin pasarela ni movimiento de dinero. |
| F4 | Reputación, incidencias protegidas, resolución y reportes | 7 | Operaciones completadas F3 para valorar; permisos F2 para revisar/moderar; protección de evidencias desde su primer uso. Los reportes deben ampliarse a servicios cuando exista F5. |
| F5 | Publicación de servicios y tutorías, disponibilidad, reservas, acceso privado y reprogramación | 9 | Catálogo/permisos F2, acuerdos/pagos F3 e incidencias F4; políticas de bloqueo, falta de pago y reprogramación económica aprobadas antes de automatizarlas. |
| Total | Alcance completo conservado | **54** | F1 = 7; F2-F5 = **47**. |

Esta secuencia no permite posponer privacidad cuando se introducen datos sensibles.
Si una dependencia de seguridad debe adelantarse, se revisa el orden sin cambiar
identificadores ni ampliar silenciosamente la fase 1. Un RF transversal como filtros,
perfil público, avisos o reportes no se cierra mientras falten datos/eventos de otra
fase necesarios para satisfacer su CA original.

## Los 47 RF pendientes, uno por fila

Se conserva el texto original de requisito/comportamiento y resultado esperado,
normalizando solo el formato de tabla. La fase es una propuesta de organización.
La columna de estado se refiere al requisito del proyecto, no al estado comercial
de una cancelación o solicitud.

| RF original | Requisito y comportamiento original | HU original | CA original | Resultado esperado original | Módulo | Fase propuesta | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RF-01 | Registro de estudiantes Crear una cuenta con nombre, correo institucional y contraseña. | HU-01 | CA-01 | El correo se valida y no se crean cuentas duplicadas. | M01 | F2 | Pendiente — fase posterior |
| RF-02 | Verificación del correo Enviar un enlace o código para verificar el acceso al correo institucional. | HU-01 | CA-02 | La cuenta se marca verificada únicamente después de validar el mecanismo enviado. | M01 | F2 | Pendiente — fase posterior |
| RF-04 | Recuperación de acceso Restablecer la contraseña mediante un procedimiento enviado al correo registrado. | HU-02 | CA-04 | Una solicitud inválida o vencida no permite cambiar la contraseña. | M01 | F2 | Pendiente — fase posterior |
| RF-05 | Gestión del perfil Actualizar nombre visible, escuela profesional, descripción y fotografía opcional. | HU-03 | CA-05 | Solo el titular puede actualizar su perfil por las rutas de estudiante. | M01 | F2 | Pendiente — fase posterior |
| RF-08 | Publicación de servicios Registrar tutorías, programación, diseño e impresiones con modalidad, descripción y precio o cotización. | HU-05 | CA-08 | La oferta identifica al prestador y expresa cómo se determina el precio. | M02 | F5 | Pendiente — fase posterior |
| RF-09 | Gestión de publicaciones Editar, pausar, reactivar y marcar ofertas como vendidas o no disponibles. | HU-04 | CA-09 | Solo el propietario autorizado modifica la oferta y se conserva la información de acuerdos previos. | M02 | F2 | Pendiente — fase posterior |
| RF-11 | Búsqueda Buscar publicaciones por palabras clave. | HU-06 | CA-11 | Los resultados corresponden a la consulta y no requieren asistencia automática. | M02 | F2 | Pendiente — fase posterior |
| RF-12 | Filtros Filtrar por tipo, categoría, precio y modalidad; conservar facultad y valoración como filtros del documento base. | HU-06 | CA-12 | Los resultados cumplen los filtros aplicados y los precios no cotizados no se tratan como cero. | M02 | F2 | Pendiente — fase posterior |
| RF-13 | Consulta del oferente Consultar perfil público, correo verificado y reputación. | HU-06 | CA-13 | El perfil no expone comprobantes, datos de pago ni enlaces privados. | M02 | F2 | Pendiente — fase posterior |
| RF-14 | Datos de tutorías Registrar curso, tema, duración, precio y modalidades disponibles; seleccionar una modalidad por sesión. | HU-07 | CA-14 | La reserva identifica si la tutoría será presencial o virtual. | M03 | F5 | Pendiente — fase posterior |
| RF-15 | Disponibilidad Permitir al tutor publicar y actualizar horarios. | HU-07 | CA-15 | El inicio es anterior al fin y no se altera una reserva sin el procedimiento correspondiente. | M03 | F5 | Pendiente — fase posterior |
| RF-16 | Solicitud de reserva Solicitar una tutoría disponible y vincularla con un acuerdo. | HU-08 | CA-16 | La solicitud identifica tutor, estudiante, sesión y condiciones pendientes de aceptación. | M03 | F5 | Pendiente — fase posterior |
| RF-17 | Resolución y confirmación de reserva Permitir al tutor aceptar continuar o rechazar la solicitud; confirmar la reserva solo al confirmar recepción del pago. | HU-09 | CA-17 | Aceptar la solicitud o adjuntar un comprobante no marca la reserva como confirmada. | M03 | F5 | Pendiente — fase posterior |
| RF-18 | Control de solapamiento Evitar reservas confirmadas superpuestas del mismo tutor mediante validación transaccional. | HU-09 | CA-18 | Dos confirmaciones concurrentes incompatibles no se completan ambas. | M03 | F5 | Pendiente — fase posterior |
| RF-19 | Registro de acceso Permitir al tutor registrar o actualizar el lugar presencial o enlace de reunión externa. | HU-10 | CA-19 | El enlace se guarda como referencia externa, sin crear una reunión desde UniMarket. | M03 | F5 | Pendiente — fase posterior |
| RF-20 | Consulta de acceso Restringir lugar o enlace a los participantes de una reserva confirmada y al administrador autorizado para una incidencia. | HU-11 | CA-20 | Un tercero o estudiante con reserva sin confirmar no obtiene esos datos. | M03 | F5 | Pendiente — fase posterior |
| RF-21 | Reprogramación Proponer y resolver cambios de horario con aceptación de la contraparte y comprobación de disponibilidad. | HU-12 | CA-21 | Una propuesta no cambia el horario vigente hasta su aceptación y validación. | M03 | F5 | Pendiente — fase posterior |
| RF-24 | Condiciones del acuerdo Registrar participantes, publicación, monto, condiciones y plazo o fecha de cumplimiento. | HU-15 | CA-24 | Comprador y vendedor son distintos y el vendedor corresponde a la oferta. | M04 | F3 | Pendiente — fase posterior |
| RF-25 | Versiones de condiciones Conservar versiones y vincular cada aceptación a su versión. | HU-15 | CA-25 | Las aceptaciones de distintas versiones no habilitan el pago. | M04 | F3 | Pendiente — fase posterior |
| RF-26 | Aceptación conjunta Marcar el acuerdo aceptado cuando ambos participantes aceptan la misma versión vigente. | HU-15 | CA-26 | Una sola aceptación mantiene el acuerdo pendiente. | M04 | F3 | Pendiente — fase posterior |
| RF-27 | Seguimiento separado Mostrar estados del acuerdo, pago y entrega de forma independiente. | HU-16 | CA-27 | Confirmar dinero recibido no marca la entrega como recibida. | M04 | F3 | Pendiente — fase posterior |
| RF-28 | Cumplimiento informado Permitir al vendedor o prestador informar que cumplió la entrega o servicio. | HU-16 | CA-28 | El cumplimiento informado no sustituye la confirmación del comprador. | M04 | F3 | Pendiente — fase posterior |
| RF-29 | Recepción del producto o servicio Permitir al comprador confirmar recepción después del cumplimiento informado. | HU-16 | CA-29 | El vendedor no puede confirmar en nombre del comprador. | M04 | F3 | Pendiente — fase posterior |
| RF-30 | Finalización Completar cuando el acuerdo está aceptado, el pago recibido y la recepción del producto o servicio confirmada. | HU-17 | CA-30 | Si falta una condición, no se habilitan las valoraciones. | M04 | F3 | Pendiente — fase posterior |
| RF-31 | Cancelaciones Registrar solicitud, motivo y resolución conforme a la política que se acuerde. | HU-18 | CA-31 | Cancelar no elimina el historial ni registra por sí solo una devolución. | M04 | F3 | Pendiente — fase posterior |
| RF-33 | Datos del receptor Registrar medio, titular y dato necesario para Yape, Plin o transferencia; QR opcional del receptor. | HU-19 | CA-33 | No se solicitan claves bancarias, PIN ni credenciales de billeteras. | M05 | F3 | Pendiente — fase posterior |
| RF-34 | Consulta de datos de pago Mostrar datos del receptor al comprador de un acuerdo aceptado. | HU-19 | CA-34 | El catálogo y los usuarios ajenos no obtienen esos datos. | M05 | F3 | Pendiente — fase posterior |
| RF-35 | Reporte de pago externo Registrar monto, fecha, medio y referencia cuando exista. | HU-20 | CA-35 | El registro pasa a reportado y no ejecuta una transferencia. | M05 | F3 | Pendiente — fase posterior |
| RF-36 | Comprobantes privados Adjuntar un comprobante al reporte y guardarlo con acceso restringido. | HU-20 | CA-36 | Una ruta o identificador de archivo ajeno no permite descargarlo. | M05 | F3 | Pendiente — fase posterior |
| RF-37 | Recepción del dinero Permitir al receptor confirmar manualmente la recepción tras revisar su cuenta. | HU-21 | CA-37 | Solo el receptor autorizado confirma; se conserva actor y fecha. | M05 | F3 | Pendiente — fase posterior |
| RF-38 | Pago observado Permitir observar el pago con motivo cuando no se identifica o presenta inconsistencias. | HU-21 | CA-38 | La observación no cancela automáticamente la operación ni declara fraude. | M05 | F3 | Pendiente — fase posterior |
| RF-39 | Aclaración de pago Permitir corregir o aclarar reportes observados sin borrar versiones anteriores. | HU-22 | CA-39 | La aclaración vuelve a reportado y requiere revisión del receptor. | M05 | F3 | Pendiente — fase posterior |
| RF-40 | Reembolso externo Registrar monto, motivo, evidencia y seguimiento de una devolución externa. | HU-23 | CA-40 | El sistema no transfiere dinero ni considera reembolsado por la sola solicitud. | M05 | F3 | Pendiente — fase posterior |
| RF-41 | Valoración Permitir a cada participante valorar a su contraparte tras completar la operación. | HU-24 | CA-41 | Se admite como máximo una valoración por autor y acuerdo completado. | M06 | F4 | Pendiente — fase posterior |
| RF-42 | Reputación Mostrar resumen e historial de valoraciones verificadas. | HU-24 | CA-42 | El promedio se calcula sobre valoraciones válidas de operaciones completadas. | M06 | F4 | Pendiente — fase posterior |
| RF-43 | Registro de incidencias Reportar usuarios, publicaciones u operaciones y aportar evidencias privadas. | HU-25 | CA-43 | El reporte registra autor, objetivo y motivo. | M06 | F4 | Pendiente — fase posterior |
| RF-44 | Seguimiento de incidencias Consultar estado y resolución de reportes propios según permisos. | HU-25 | CA-44 | El usuario no consulta evidencias de reportes ajenos sin autorización. | M06 | F4 | Pendiente — fase posterior |
| RF-45 | Protección de evidencias Restringir evidencias al reportante y personal autorizado, con otros accesos expresamente justificados. | HU-25 | CA-45 | La moderación no publica comprobantes ni evidencias en el catálogo. | M06 | F4 | Pendiente — fase posterior |
| RF-46 | Generación de avisos Notificar solicitudes, acuerdos, reservas, pagos, reprogramaciones e incidencias. | HU-26 | CA-46 | El aviso corresponde al evento y se dirige a sus destinatarios autorizados. | M07 | F2 | Pendiente — fase posterior |
| RF-47 | Consulta de avisos Consultar notificaciones propias y marcarlas como leídas. | HU-26 | CA-47 | El usuario no marca ni consulta notificaciones de otra cuenta. | M07 | F2 | Pendiente — fase posterior |
| RF-48 | Correo del sistema Enviar verificación, recuperación y avisos seleccionados con enlaces al detalle autenticado. | HU-26 | CA-48 | El correo no incluye comprobantes, datos bancarios ni enlaces privados de sesión. | M07 | F2 | Pendiente — fase posterior |
| RF-49 | Categorías Crear, editar y desactivar categorías. | HU-27 | CA-49 | Solo administración ejecuta cambios; las referencias históricas se preservan. | M08 | F2 | Pendiente — fase posterior |
| RF-50 | Moderación de publicaciones Revisar y restringir publicaciones con motivo registrado. | HU-27 | CA-50 | Una restricción impide nuevas solicitudes sin borrar operaciones anteriores. | M08 | F2 | Pendiente — fase posterior |
| RF-51 | Moderación de cuentas Restringir o rehabilitar cuentas registrando motivo. | HU-27 | CA-51 | La decisión queda auditada y se aplica a las operaciones permitidas. | M08 | F2 | Pendiente — fase posterior |
| RF-52 | Revisión de incidencias Revisar evidencias autorizadas y registrar resoluciones. | HU-28 | CA-52 | Una resolución no simula una confirmación bancaria ni completa sin condiciones. | M08 | F4 | Pendiente — fase posterior |
| RF-53 | Auditoría Registrar actor, acción, entidad y fecha de acciones sensibles. | HU-28 | CA-53 | Los registros no contienen contraseñas, tokens completos ni claves financieras. | M08 | F2 | Pendiente — fase posterior |
| RF-54 | Dashboard y reportes Mostrar usuarios y publicaciones activas, operaciones y montos reportados o confirmados, por categoría o facultad; exportar a Excel. | HU-29 | CA-54 | Las métricas distinguen estados y no presentan montos declarados como verificación bancaria. | M08 | F4 | Pendiente — fase posterior |

## Trabajo restante de los siete RF de fase 1

Estas filas no suman otros siete RF: son la continuidad de los mismos identificadores
ya contados en F1. Ningún RF o HU se cierra por asociación a un escenario local.

| RF | HU | CA | Parte de fase 1 | Continuidad pendiente y fase de cierre propuesta |
| --- | --- | --- | --- | --- |
| RF-03 | HU-02 | CA-03 | Inicio/cierre y rechazo sin sesión válida en el recorrido de prueba | Evidencia funcional real de F1; conservar la protección al incorporar nuevas acciones. Recuperación de HU-02 está en RF-04/F2, no se borra. |
| RF-06 | HU-03 | CA-06 | Cuenta habilitada, propietario y participantes | Roles/permisos administrativos F2/F4 y nuevos contextos F3/F5; no se completa todo control de acceso con una lista de demo. |
| RF-07 | HU-04 | CA-07 | Crear producto con datos mínimos | Imágenes y publicación completa en F2, con reglas de archivo revisadas; sigue parcial mientras falten. |
| RF-10 | HU-06 | CA-10 | Consulta autenticada de productos disponibles | Catálogo general/otras ofertas según alcance F2/F5; no se define aquí una política nueva de acceso público. |
| RF-22 | HU-13 | CA-22 | Solicitud estructurada de producto | Evidencia de F1 y extensión al contexto de servicios F5 cuando corresponda; no cambia su identificador ni se añade chat. |
| RF-23 | HU-14 | CA-23 | Decisión persistida del propietario y consulta del resultado | Aviso al solicitante F2 y su aplicación a servicios F5. Sin aviso no se da CA-23 por completo. |
| RF-32 | HU-17 | CA-32 | Solicitudes enviadas/recibidas propias | Historial de acuerdos/operaciones F3 y reservas F5; no se cancela el resto de HU-17. |

## Decisiones abiertas, calidad y cierre del proyecto

La asignación de fases no decide dominio institucional, retención/eliminación,
vencimientos, penalizaciones, cancelaciones, reembolsos, bloqueo de horarios ni
cobros por reprogramación. Cada parte espera aprobación de la política que la afecta;
el resto puede planificarse sin inventarla. Ver [decisiones pendientes](../../docs/sdd/02-decisiones-pendientes.md).

Los nueve escenarios de calidad originales, atributos y restricciones se conservan
en la [línea base](../../docs/sdd/00-trazabilidad.md). Se planificará evidencia según
el alcance de cada fase; los objetivos globales no se declaran satisfechos por
aprobar fase 1 ni se sustituyen por métricas inventadas.

Para cerrar un RF se deberá revisar toda su cobertura original, incluidas partes
repartidas entre fases, permisos, pruebas y CA. Cada HU conserva sus RF asociados.
La revisión final del proyecto debe reconciliar los 54 RF, las 29 HU, los 54 CA y
los escenarios de calidad, sin convertir este backlog en una lista de cancelaciones.

Chat, IA, salas, pasarela bancaria y custodia de dinero siguen excluidos conforme
a la constitución. Los pagos externos trazados en RF-33 a RF-40 sí permanecen
incluidos para F3; no se confunden con esa exclusión.
