# 03. Requisitos funcionales - UniMarket

Son 14 requisitos agrupados por módulo del backend. El asistente de IA (**RF-13**) pertenece al módulo **Search & AI**, no a un módulo aparte.

---

## Módulo 1: Gestión de Usuarios y Accesos 
| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-01 | Registro de estudiantes | Crear una cuenta con nombre, correo institucional y contraseña. |
| RF-02 | Verificación del correo | Enviar un enlace o código para verificar el acceso al correo institucional. |
| RF-03 | Inicio y cierre de sesión | Permitir autenticarse y cerrar la sesión. |
| RF-04 | Recuperación de acceso | Restablecer la contraseña mediante un procedimiento enviado al correo registrado. |
| RF-05 | Gestión del perfil | Actualizar nombre visible, escuela profesional, descripción y fotografía opcional. |
| RF-06 | Control de acceso | Autorizar por rol, cuenta habilitada y participación en la operación. |


---

## Módulo 2: Publicación y Catálogo 

| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-07 | Publicación de productos | Registrar libros, separatas y artículos usados con título, descripción, categoría, precio, imágenes y conservación. |
| RF-08 | Publicación de servicios | Registrar tutorías, programación, diseño e impresiones con modalidad, descripción y precio o cotización. |
| RF-09 | Gestión de publicaciones | Editar, pausar, reactivar y marcar ofertas como vendidas o no disponibles. |
| RF-10 | Consulta del catálogo | Mostrar publicaciones disponibles y su detalle. |
| RF-11 | Búsqueda | Buscar publicaciones por palabras clave. |
| RF-12 | Filtros | Filtrar por tipo, categoría, precio y modalidad; conservar facultad y valoración como filtros del documento base. |
| RF-13 | Consulta del oferente | Consultar perfil público, correo verificado y reputación. |

---

## Módulo 3: Servicios y tutorías

| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-14 | Datos de tutorías | Registrar curso, tema, duración, precio y modalidades disponibles; seleccionar una modalidad por sesión. |
| RF-15 | Disponibilidad | Permitir al tutor publicar y actualizar horarios. |
| RF-16 | Solicitud de reserva | Solicitar una tutoría disponible y vincularla con un acuerdo. |
| RF-17 | Resolución y confirmación de reserva | Permitir al tutor aceptar continuar o rechazar la solicitud; confirmar la reserva solo al confirmar recepción del pago. |
| RF-18 | Control de solapamiento | Evitar reservas confirmadas superpuestas del mismo tutor mediante validación transaccional. |
| RF-19 | Registro de acceso | Permitir al tutor registrar o actualizar el lugar presencial o enlace de reunión externa. |
| RF-20 | Consulta de acceso | Restringir lugar o enlace a los participantes de una reserva confirmada y al administrador autorizado para una incidencia. |
| RF-21 | Reprogramación | Proponer y resolver cambios de horario con aceptación de la contraparte y comprobación de disponibilidad. |

---

## Módulo 4: Acuerdos y operaciones

| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-22 | Solicitud de operación | Enviar una solicitud estructurada desde una publicación. |
| RF-23 | Resolución de solicitudes | Permitir al oferente aceptar continuar o rechazar una solicitud. |
| RF-24 | Condiciones del acuerdo | Registrar participantes, publicación, monto, condiciones y plazo o fecha de cumplimiento. |
| RF-25 | Versiones de condiciones | Conservar versiones y vincular cada aceptación a su versión. |
| RF-26 | Aceptación conjunta | Marcar el acuerdo aceptado cuando ambos participantes aceptan la misma versión vigente. |
| RF-27 | Seguimiento separado | Mostrar estados del acuerdo, pago y entrega de forma independiente. |
| RF-28 | Cumplimiento informado | Permitir al vendedor o prestador informar que cumplió la entrega o servicio. |
| RF-29 | Recepción del producto o servicio | Permitir al comprador confirmar recepción después del cumplimiento informado. |
| RF-30 | Finalización | Completar cuando el acuerdo está aceptado, el pago recibido y la recepción del producto o servicio confirmada. |
| RF-31 | Cancelaciones | Registrar solicitud, motivo y resolución conforme a la política que se acuerde. |
| RF-32 | Historial | Consultar solicitudes, acuerdos, compras, ventas y reservas propias. |

---

## Módulo 5: Pagos P2P

| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-33 | Datos del receptor | Registrar medio, titular y dato necesario para Yape, Plin o transferencia; QR opcional del receptor. |
| RF-34 | Consulta de datos de pago | Mostrar datos del receptor al comprador de un acuerdo aceptado. |
| RF-35 | Reporte de pago externo | Registrar monto, fecha, medio y referencia cuando exista. |
| RF-36 | Comprobantes privados | Adjuntar un comprobante al reporte y guardarlo con acceso restringido. |
| RF-37 | Recepción del dinero | Permitir al receptor confirmar manualmente la recepción tras revisar su cuenta. |
| RF-38 | Pago observado | Permitir observar el pago con motivo cuando no se identifica o presenta inconsistencias. |
| RF-39 | Aclaración de pago | Permitir corregir o aclarar reportes observados sin borrar versiones anteriores. |
| RF-40 | Reembolso externo | Registrar monto, motivo, evidencia y seguimiento de una devolución externa. |

---

## Módulo 6: Reputación e incidencias

| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-41 | Valoración | Permitir a cada participante valorar a su contraparte tras completar la operación. |
| RF-42 | Reputación | Mostrar resumen e historial de valoraciones verificadas. |
| RF-43 | Registro de incidencias | Reportar usuarios, publicaciones u operaciones y aportar evidencias privadas. |
| RF-44 | Seguimiento de incidencias | Consultar estado y resolución de reportes propios según permisos. |
| RF-45 | Protección de evidencias | Restringir evidencias al reportante y personal autorizado, con otros accesos expresamente justificados. |

---

## Modulo 7: Notificaciones
 
| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-46 | Generación de avisos | Notificar solicitudes, acuerdos, reservas, pagos, reprogramaciones e incidencias. |
| RF-47 | Consulta de avisos | Consultar notificaciones propias y marcarlas como leídas. |
| RF-48 | Correo del sistema | Enviar verificación, recuperación y avisos seleccionados con enlaces al detalle autenticado. |

---

## Modulo 8: Administración
 
| ID | Requisito | Comportamiento requerido |
|---|---|---|
| RF-49 | Categorías | Crear, editar y desactivar categorías. |
| RF-50 | Moderación de publicaciones | Revisar y restringir publicaciones con motivo registrado. |
| RF-51 | Moderación de cuentas | Restringir o rehabilitar cuentas registrando motivo. |
| RF-52 | Revisión de incidencias | Revisar evidencias autorizadas y registrar resoluciones. |
| RF-53 | Auditoría | Registrar actor, acción, entidad y fecha de acciones sensibles. |
| RF-54 | Dashboard y reportes | Mostrar usuarios y publicaciones activas, operaciones y montos reportados o confirmados, por categoría o facultad; exportar a Excel. |

---

## 4.3.1 Reglas de negocio
 
| Código | Regla |
|---|---|
| RN-01 | Una cuenta de estudiante puede asumir ambas participaciones en diferentes operaciones; no hay alta de una cuenta distinta para vender. |
| RN-02 | Verificar correo demuestra acceso a esa dirección; no acredita matrícula vigente ni conducta. |
| RN-03 | Los participantes son distintos y el vendedor corresponde al propietario de la publicación. |
| RN-04 | El acuerdo requiere la aceptación de ambos sobre la versión vigente antes de mostrar datos para pago. |
| RN-05 | Los comprobantes no verifican automáticamente el dinero; solo el receptor confirma su recepción. |
| RN-06 | La reserva de tutoría se confirma después de confirmar recepción del pago y validar disponibilidad. |
| RN-07 | Un pago recibido no se borra ni se revierte porque una reserva encuentre conflicto. |
| RN-08 | El lugar o enlace permanece restringido al estudiante hasta confirmar su reserva; el tutor puede registrarlo antes. |
| RN-09 | La reprogramación conserva horario vigente hasta la aceptación de la contraparte y validación del nuevo horario. |
| RN-10 | Completar requiere acuerdo aceptado, recepción del pago confirmada y recepción del producto o servicio confirmada. |
| RN-11 | Una incidencia y su resolución se registran separadamente; no sustituyen aceptaciones ni confirmaciones de los participantes. |
| RN-12 | Cancelar no demuestra reembolso. Toda devolución ocurre fuera de la plataforma. |
| RN-13 | Se permite una valoración por participante y acuerdo completado. Se conserva la escala de 1 a 5 del documento base. |
| RN-14 | No existen vencimientos automáticos ni penalizaciones hasta aprobar las políticas y sus plazos. |