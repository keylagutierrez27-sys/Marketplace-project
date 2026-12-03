# 8 Escenarios de Atributos de Calidad

Son pruebas concretas para medir cada atributo. Los valores son metas; se reportan con concurrencia, tasa de errores y percentiles de latencia.

## ESC-01. Mantenibilidad: cambios sin afectar otras funciones
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-01 – Mantenibilidad |
| **Fuente** | Equipo de desarrollo |
| **Estímulo** | Se modifica una regla de negocio (por ejemplo, la política de cancelación) o se necesita cambiar un servicio externo. |
| **Condición** | El sistema está organizado en módulos y capas, y dispone de pruebas para las reglas afectadas. |
| **Respuesta esperada** | El cambio se concentra en el módulo responsable sin afectar funciones no relacionadas, salvo dependencias justificadas. |
| **Medida** | Las pruebas del módulo modificado y las de regresión acordadas deben aprobarse. Las reglas del dominio deben poder probarse sin base de datos ni servicios externos. |
| **Verificación** | Revisar los cambios de código, ejecutar las pruebas e inspeccionar las dependencias entre módulos. |
| **Estado** | Pendiente de definir las reglas de dependencias y las pruebas obligatorias. |
 
## ESC-02. Integridad: transiciones de estado inválidas
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-02 – Integridad y concurrencia |
| **Fuente** | Estudiante (comprador o proveedor) |
| **Estímulo** | Intenta una acción fuera de orden, por ejemplo confirmar la recepción antes de que se informe el cumplimiento, o repetir una confirmación. |
| **Condición** | Existe un acuerdo en curso con sus estados de acuerdo, pago y entrega. |
| **Respuesta esperada** | El sistema rechaza la acción, conserva el estado vigente y no genera registros duplicados. |
| **Medida** | El 100 % de las transiciones inválidas definidas en las pruebas es rechazado sin modificar el estado. |
| **Verificación** | Ejecutar pruebas de dominio con la tabla de transiciones permitidas y probar solicitudes repetidas. |
| **Estado** | Pendiente de fijar la tabla final de transiciones. |
 
## ESC-03. Concurrencia: reservas superpuestas
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-02 – Integridad y concurrencia |
| **Fuente** | Varios estudiantes que solicitan la misma franja de un tutor |
| **Estímulo** | Se envían confirmaciones simultáneas para horarios que se superponen. |
| **Condición** | El tutor tiene una franja disponible y el sistema opera con carga normal. |
| **Respuesta esperada** | Solo una reserva queda confirmada; las demás son rechazadas con un mensaje claro y el pago recibido no se borra ni se revierte. |
| **Medida** | **Propuesta por validar:** con 50 solicitudes simultáneas para una misma franja, exactamente una reserva queda confirmada en el 100 % de las ejecuciones. |
| **Verificación** | Prueba de concurrencia que lanza las solicitudes en paralelo y revisa que no existan reservas confirmadas superpuestas. |
| **Estado** | Pendiente de aprobar la cantidad de solicitudes y el entorno de prueba. |
 
## ESC-04. Seguridad: acceso a operaciones protegidas
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-03 – Seguridad |
| **Fuente** | Usuario sin sesión, con credenciales inválidas o sin permisos suficientes |
| **Estímulo** | Intenta acceder a una función protegida o a una operación ajena. |
| **Condición** | Se realizan pruebas sobre las rutas privadas y las de administración. |
| **Respuesta esperada** | El sistema rechaza la solicitud, no ejecuta el cambio y no expone información sensible. |
| **Medida** | Rechazar el 100 % de los intentos no autorizados incluidos en las pruebas, y exigir doble factor en las acciones administrativas. |
| **Verificación** | Ejecutar pruebas con y sin sesión, con distintos roles y con identificadores de operaciones ajenas; revisar las respuestas. |
| **Estado** | Pendiente de definir la matriz de permisos por rol y participación. |
 
## ESC-05. Seguridad (privacidad): comprobantes y accesos privados
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-03 – Seguridad (privacidad) |
| **Fuente** | Estudiante ajeno a la operación |
| **Estímulo** | Intenta descargar un comprobante, ver datos de pago o abrir el enlace de una reunión de otra operación. |
| **Condición** | Existen comprobantes y accesos guardados de operaciones de otros usuarios. |
| **Respuesta esperada** | El sistema niega el acceso, aunque se conozca la ruta o el identificador del archivo. |
| **Medida** | El 100 % de los intentos de acceso ajeno en las pruebas es denegado; los registros y correos no contienen comprobantes, datos de pago ni credenciales. |
| **Verificación** | Probar descargas con rutas e identificadores de otros usuarios y revisar el contenido de los registros y correos enviados. |
| **Estado** | Pendiente de definir el tiempo de vida de los accesos temporales. |
 
## ESC-06. Usabilidad: uso desde distintos dispositivos
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-06 – Usabilidad y acceso web |
| **Fuente** | Estudiante |
| **Estímulo** | Registra una publicación o reporta un pago desde un teléfono móvil y desde una computadora. |
| **Condición** | Uso normal con un navegador actual. |
| **Respuesta esperada** | El estudiante completa la tarea con formularios claros, mensajes de error comprensibles y navegación por teclado. |
| **Medida** | **Propuesta por validar:** el 90 % de los participantes de una prueba de uso completa la tarea sin ayuda. |
| **Verificación** | Prueba de uso con estudiantes y revisión de accesibilidad básica (etiquetas, foco y contraste). |
| **Estado** | Pendiente de definir las tareas y el número de participantes de la prueba. |
 
## ESC-07. Rendimiento y escalabilidad: consulta del catálogo
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-04 – Rendimiento y escalabilidad |
| **Fuente** | Estudiantes que consultan el catálogo |
| **Estímulo** | Buscan y filtran publicaciones o consultan su detalle al mismo tiempo. |
| **Condición** | El sistema funciona con datos representativos en un entorno de prueba documentado. |
| **Respuesta esperada** | El sistema devuelve los resultados sin degradarse ni producir errores inesperados. |
| **Medida** | **Propuesta por validar:** con 500 usuarios concurrentes, el 95 % de las respuestas de la API tarda menos de 300 ms y los errores técnicos son menores al 1 %. |
| **Verificación** | Prueba de carga progresiva que registre tiempos, errores y uso de recursos. |
| **Estado** | Pendiente de confirmar el entorno de prueba, que condiciona la meta. |
 
## ESC-08. Disponibilidad y recuperación: falla de un componente
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-05 – Disponibilidad y recuperación |
| **Fuente** | Falla de infraestructura o de un servicio externo |
| **Estímulo** | Un componente deja de responder durante el uso normal. |
| **Condición** | El sistema está publicado y cuenta con monitorización. |
| **Respuesta esperada** | El sistema informa el error de forma controlada, conserva los datos ya registrados y se restablece sin pérdida de información. |
| **Medida** | **Objetivo medido y reportado:** disponibilidad mensual de 99,5 % y recuperación en 2 minutos, sin garantía de planes gratuitos. |
| **Verificación** | Revisar los registros de monitorización y calcular los periodos de interrupción; simular una falla y medir el tiempo de recuperación. |
| **Estado** | Pendiente de definir las operaciones críticas y la infraestructura de respaldo. |
 
## ESC-09. Seguridad (trazabilidad): auditoría y avisos
 
| Elemento | Descripción |
|---|---|
| **Atributo de calidad** | AC-03 – Seguridad (trazabilidad) |
| **Fuente** | Administrador y sistema de notificaciones |
| **Estímulo** | El administrador restringe una cuenta o resuelve una incidencia; el servicio de correo falla al enviar un aviso. |
| **Condición** | Operación normal con el registro de auditoría y de avisos activo. |
| **Respuesta esperada** | Se registra el actor, la acción, la entidad y la fecha; el aviso fallido se reintenta sin repetir el cambio de negocio. |
| **Medida** | El 100 % de las acciones sensibles definidas queda auditado; los avisos fallidos se reintentan hasta un máximo acordado sin duplicados. |
| **Verificación** | Ejecutar acciones sensibles y revisar el registro; simular fallas del correo y comprobar los reintentos. |
| **Estado** | Pendiente de definir el número de reintentos y la lista de acciones sensibles. |
 
## Resumen de escenarios
 
| Código | Atributo de calidad | Qué se busca comprobar |
|---|---|---|
| ESC-01 | Mantenibilidad | Que los cambios se hagan sin afectar innecesariamente otras funciones. |
| ESC-02 | Integridad | Que las transiciones de estado inválidas sean rechazadas. |
| ESC-03 | Concurrencia | Que no existan reservas confirmadas superpuestas. |
| ESC-04 | Seguridad (acceso) | Que las operaciones protegidas no se ejecuten sin autorización. |
| ESC-05 | Seguridad (privacidad) | Que los comprobantes y accesos privados no se expongan. |
| ESC-06 | Usabilidad | Que las tareas principales puedan completarse desde móvil y computadora. |
| ESC-07 | Rendimiento y escalabilidad | Que el catálogo responda dentro del tiempo establecido con muchos usuarios. |
| ESC-08 | Disponibilidad | Que el sistema se recupere de una falla sin perder información. |
| ESC-09 | Seguridad (trazabilidad) | Que las acciones sensibles y los avisos queden registrados. |