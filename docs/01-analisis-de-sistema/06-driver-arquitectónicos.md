# 06. Drivers arquitectónicos - UniMarket

Los drivers son los factores que dirigen el diseño. Cada uno cita su origen (restricción RC, atributo AC o requisito RF) y la decisión ADR que lo resuelve.

| ID | Controlador arquitectónico | Origen | ¿Por qué influye en la arquitectura? |
|---|---|---|---|
| DA-01 | El sistema debe gestionar operaciones cuyo pago ocurre fuera de la plataforma, sin custodiar dinero. | RC-05 – Pagos P2P externos | Condiciona la separación de los estados de acuerdo, pago y entrega, y la confirmación manual por parte del receptor. |
| DA-02 | El sistema debe rechazar transiciones inválidas, duplicados y reservas superpuestas. | AC-02 – Integridad y concurrencia | Puede influir en las reglas del dominio, las transacciones y las restricciones de la base de datos. |
| DA-03 | El sistema debe proteger los datos de las cuentas y de las operaciones mediante autenticación y autorización en el servidor. | AC-03 – Seguridad | Puede influir en la gestión de sesiones, el control de acceso por rol y participación, y el doble factor del administrador. |
| DA-04 | El sistema debe mantener privados los comprobantes, los datos de pago y los accesos a reuniones. | AC-03 – Seguridad (privacidad); RC-10 – Protección de datos | Puede influir en el almacenamiento de archivos, los permisos por registro y los datos que se envían por correo. |
| DA-05 | El sistema debe dejar registro de las acciones sensibles y de los avisos enviados. | AC-03 – Seguridad (trazabilidad) | Puede influir en la auditoría, el registro persistente de notificaciones y los reintentos sin duplicar cambios de negocio. |
| DA-06 | El sistema debe permitir modificar funcionalidades sin afectar innecesariamente otros módulos. | AC-01 – Mantenibilidad | Influye en la separación de responsabilidades, modularidad y dependencias internas. |
| DA-07 | El sistema debe mantener tiempos de respuesta adecuados con muchos usuarios simultáneos. | AC-04 – Rendimiento y escalabilidad | Puede influir en el diseño de consultas, el catálogo y la estrategia de despliegue. |
| DA-08 | El sistema debe mantenerse disponible y poder recuperarse ante fallos. | AC-05 – Disponibilidad y recuperación | Puede influir en la elección de infraestructura, las copias de respaldo y la monitorización. |
| DA-09 | El sistema debe poder usarse desde navegadores de computadora y de móvil. | AC-06 – Usabilidad y acceso web; RC-01 – Aplicación web | Puede influir en el diseño adaptable de la interfaz y en la accesibilidad. |
| DA-10 | El sistema debe utilizar una API REST para la comunicación entre frontend y backend. | RC-04 – API REST | Limita las alternativas de comunicación entre las partes del sistema. |
| DA-11 | El sistema debe operar dentro de un presupuesto limitado apoyándose en servicios gestionados. | RC-07 – Presupuesto limitado; RC-03 – Servicios de datos gestionados | Condiciona los servicios externos que se pueden usar y evita administrar infraestructura propia. |
| DA-12 | El sistema debe construirse como un único sistema modular que un equipo de dos estudiantes pueda completar en el plazo del curso. | RC-02 – Arquitectura monolítica modular; RC-09 – Plazo del curso | Limita la complejidad del despliegue y favorece módulos con límites claros en lugar de servicios separados. |