# 07. Decisiones arquitectónicas - UniMarket

| ID | Decisión arquitectónica | Driver relacionado | Justificación | Resultado |
|---|---|---|---|---|
| ADR-01 | Monolito modular | DA-06 – Mantenibilidad; DA-12 – Plazo y equipo | Organizar las funcionalidades en módulos con límites claros dentro de una misma aplicación desplegable, sin separar servicios. | Ocho módulos: Usuarios, Publicaciones, Tutorías, Acuerdos, Pagos P2P, Reputación, Notificaciones y Administración. |
| ADR-02 | Clean Architecture | DA-06 – Mantenibilidad | Separar las reglas del negocio de los detalles tecnológicos para probarlas sin infraestructura. | Capas de Dominio, Aplicación, Infraestructura y Presentación. |
| ADR-03 | API REST con versionado | DA-10 – API REST | Definir un contrato estable entre el frontend y el backend. | Rutas versionadas en JSON, con autenticación en las operaciones privadas. |
| ADR-04 | Autorización en el backend por rol y participación | DA-03 – Seguridad | Evitar que los permisos dependan solo de lo que muestra la interfaz. | Control de acceso por rol, cuenta habilitada y participación en la operación; doble factor para el administrador. |
| ADR-05 | Máquina de estados independiente para acuerdo, pago y entrega | DA-01 – Pagos externos; DA-02 – Integridad | Impedir que un estado se confunda con otro (por ejemplo, dinero recibido no implica producto entregado). | Tres estados separados con transiciones validadas en el dominio. |
| ADR-06 | Validación transaccional de reservas | DA-02 – Integridad y concurrencia | Evitar que dos confirmaciones incompatibles del mismo tutor se completen a la vez. | Restricción en la base de datos contra horarios superpuestos y rechazo de la segunda confirmación. |
| ADR-07 | Almacenamiento privado de comprobantes | DA-04 – Privacidad | Impedir el acceso a archivos por ruta o identificador conocido. | Archivos privados con acceso temporal y verificación de permisos en cada descarga. |
| ADR-08 | Servicios gestionados para identidad, datos y archivos | DA-11 – Presupuesto; DA-03 – Seguridad | Reducir el costo y la administración de infraestructura propia. | Autenticación, base de datos y almacenamiento contratados como servicios, detrás de interfaces. |
| ADR-09 | Pagos P2P mediante interfaces y adaptadores | DA-01 – Pagos externos | Desacoplar los casos de uso del medio de pago, que hoy es manual. | Contrato de pagos con registro, reporte y confirmación manual; permite incorporar una pasarela después. |
| ADR-10 | Notificaciones persistentes con reintentos | DA-05 – Trazabilidad | Garantizar que los avisos se registren y se reenvíen sin duplicar cambios de negocio. | Registro de avisos internos y envío de correo con reintentos. |
| ADR-11 | Auditoría de acciones sensibles | DA-05 – Trazabilidad; DA-03 – Seguridad | Dejar constancia de quién hizo qué en moderación y resolución de incidencias. | Registro de actor, acción, entidad y fecha, sin datos sensibles. |
| ADR-12 | Estrategia de caché para el catálogo | DA-07 – Rendimiento | Reducir consultas repetidas en la consulta más frecuente. | Caché para listados y búsquedas del catálogo. |
| ADR-13 | Respaldo y monitorización | DA-08 – Disponibilidad | Poder medir la disponibilidad y recuperarse ante fallos. | Copias de respaldo, alertas y reporte mensual de disponibilidad. |
