# 02. Historias de Usuario - UniMarket

A continuación se detallan las historias de usuario clave agrupadas por módulos funcionales del sistema UniMarket.

---

## Módulo 1: Gestión de Usuarios y Accesos

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-01 | Como estudiante, quiero registrarme y verificar mi correo, para utilizar mi cuenta universitaria. | RF-01, RF-02 | El correo se valida y no se crean cuentas duplicadas. La cuenta se marca verificada únicamente después de validar el mecanismo enviado. |
| HU-02 | Como estudiante, quiero iniciar sesión y recuperar mi acceso, para acceder a mi cuenta cuando lo necesite. | RF-03, RF-04 | Las rutas privadas rechazan solicitudes sin una sesión válida. Una solicitud inválida o vencida no permite cambiar la contraseña. |
| HU-03 | Como estudiante, quiero actualizar mi perfil, para presentar información vigente. | RF-05, RF-06 | Solo el titular puede actualizar su perfil por las rutas de estudiante. Un estudiante no obtiene permisos administrativos ni acceso a operaciones ajenas. |

---

## Módulo 2: Publicación y Catálogo 

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-04 | Como vendedor, quiero publicar y gestionar mis productos, para ofrecer artículos disponibles. | RF-07, RF-09 | Una publicación incompleta es rechazada y una válida queda asociada a su propietario. Solo el propietario autorizado modifica la oferta y se conserva la información de acuerdos previos. |
| HU-05 | Como prestador, quiero publicar servicios con modalidad y tarifas, para dar a conocer mi oferta. | RF-08 | La oferta identifica al prestador y expresa cómo se determina el precio. |
| HU-06 | Como comprador, quiero buscar, filtrar y consultar publicaciones y oferentes, para comparar opciones. | RF-10, RF-11, RF-12, RF-13 | Las ofertas restringidas o no disponibles no se presentan como contratables. Los resultados corresponden a la consulta y no requieren asistencia automática. Los resultados cumplen los filtros aplicados y los precios no cotizados no se tratan como cero. El perfil no expone comprobantes, datos de pago ni enlaces privados. |

---

## Módulo 3: Servicios y tutorías

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-07 | Como tutor, quiero registrar curso, tema, modalidad y horarios, para ofrecer sesiones de tutoría. | RF-14, RF-15 | La reserva identifica si la tutoría será presencial o virtual. El inicio es anterior al fin y no se altera una reserva sin el procedimiento correspondiente. |
| HU-08 | Como solicitante, quiero solicitar un horario de tutoría, para iniciar su contratación. | RF-16 | La solicitud identifica tutor, estudiante, sesión y condiciones pendientes de aceptación. |
| HU-09 | Como tutor, quiero resolver solicitudes y confirmar la reserva tras recibir el pago, para asegurar el horario contratado. | RF-17, RF-18 | Aceptar la solicitud o adjuntar un comprobante no marca la reserva como confirmada. Dos confirmaciones concurrentes incompatibles no se completan ambas. |
| HU-10 | Como tutor, quiero registrar el lugar o enlace externo de la sesión, para facilitar su acceso. | RF-19 | El enlace se guarda como referencia externa, sin crear una reunión desde UniMarket. |
| HU-11 | Como solicitante, quiero consultar el acceso de mi reserva confirmada, para asistir a la tutoría. | RF-20 | Un tercero o estudiante con reserva sin confirmar no obtiene esos datos. |
| HU-12 | Como participante, quiero proponer y resolver reprogramaciones, para acordar otro horario. | RF-21 | Una propuesta no cambia el horario vigente hasta su aceptación y validación. |


---

## Módulo 4: Acuerdos y operaciones 

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-13 | Como comprador, quiero enviar una solicitud estructurada, para iniciar una operación. | RF-22 | La solicitud registra al interesado y la publicación sin crear una conversación. |
| HU-14 | Como vendedor, quiero aceptar continuar o rechazar solicitudes, para gestionar el interés en mis publicaciones. | RF-23 | La resolución queda registrada y se notifica al solicitante. |
| HU-15 | Como participante, quiero definir y aceptar la misma versión de las condiciones, para tener constancia de lo acordado. | RF-24, RF-25, RF-26 | Comprador y vendedor son distintos y el vendedor corresponde a la oferta. Las aceptaciones de distintas versiones no habilitan el pago. Una sola aceptación mantiene el acuerdo pendiente. |
| HU-16 | Como participante, quiero consultar el seguimiento y registrar cumplimiento o recepción, para conocer el avance real de la operación. | RF-27, RF-28, RF-29 | Confirmar dinero recibido no marca la entrega como recibida. El cumplimiento informado no sustituye la confirmación del comprador. El vendedor no puede confirmar en nombre del comprador. |
| HU-17 | Como participante, quiero completar una operación y consultar su historial, para conservar su trazabilidad. | RF-30, RF-32 | Si falta una condición, no se habilitan las valoraciones. El historial solo entrega operaciones autorizadas al usuario. |
| HU-18 | Como participante, quiero solicitar cancelación con motivo, para registrar su revisión. | RF-31 | Cancelar no elimina el historial ni registra por sí solo una devolución. |

---

## Módulo 5: Pagos P2P

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-19 | Como receptor, quiero registrar y compartir mis datos de pago de forma restringida, para recibir pagos directos. | RF-33, RF-34 | No se solicitan claves bancarias, PIN ni credenciales de billeteras. El catálogo y los usuarios ajenos no obtienen esos datos. |
| HU-20 | Como comprador, quiero reportar mi pago y adjuntar comprobante, para comunicar la transferencia realizada. | RF-35, RF-36 | El registro pasa a reportado y no ejecuta una transferencia. Una ruta o identificador de archivo ajeno no permite descargarlo. |
| HU-21 | Como receptor, quiero confirmar u observar la recepción del dinero, para registrar lo verificado en mi cuenta. | RF-37, RF-38 | Solo el receptor autorizado confirma; se conserva actor y fecha. La observación no cancela automáticamente la operación ni declara fraude. |
| HU-22 | Como comprador, quiero aclarar un pago observado, para permitir una nueva revisión. | RF-39 | La aclaración vuelve a reportado y requiere revisión del receptor. |
| HU-23 | Como participante, quiero registrar el seguimiento de un reembolso externo, para conservar evidencia de su resolución. | RF-40 | El sistema no transfiere dinero ni considera reembolsado por la sola solicitud. |
---

## Módulo 6: Reputación e incidencias

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-24 | Como participante, quiero valorar una operación completada y consultar reputación, para apoyar decisiones de otros usuarios. | RF-41, RF-42 | Se admite como máximo una valoración por autor y acuerdo completado. El promedio se calcula sobre valoraciones válidas de operaciones completadas. |
| HU-25 | Como estudiante, quiero reportar incidencias y consultar su resolución, para solicitar revisión con evidencias protegidas. | RF-43, RF-44, RF-45 | El reporte registra autor, objetivo y motivo. El usuario no consulta evidencias de reportes ajenos sin autorización. La moderación no publica comprobantes ni evidencias en el catálogo. |
---

## Módulo 7: Notificaciones

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-26 | Como usuario, quiero recibir y consultar avisos internos y correos del sistema, para conocer eventos relevantes. | RF-46, RF-47, RF-48 | El aviso corresponde al evento y se dirige a sus destinatarios autorizados. El usuario no marca ni consulta notificaciones de otra cuenta. El correo no incluye comprobantes, datos bancarios ni enlaces privados de sesión. |
---

## Módulo 8: Administración

| ID | Historia | Requisitos | Criterios de aceptación |
|---|---|---|---|
| HU-27 | Como administrador, quiero gestionar categorías y moderar publicaciones y cuentas, para mantener el orden de la plataforma. | RF-49, RF-50, RF-51 | Solo administración ejecuta cambios; las referencias históricas se preservan. Una restricción impide nuevas solicitudes sin borrar operaciones anteriores. La decisión queda auditada y se aplica a las operaciones permitidas. |
| HU-28 | Como administrador, quiero revisar incidencias y auditar mis intervenciones, para registrar decisiones trazables. | RF-52, RF-53 | Una resolución no simula una confirmación bancaria ni completa sin condiciones. Los registros no contienen contraseñas, tokens completos ni claves financieras. |
| HU-29 | Como administrador, quiero consultar el dashboard y exportar reportes, para supervisar la actividad registrada. | RF-54 | Las métricas distinguen estados y no presentan montos declarados como verificación bancaria. |