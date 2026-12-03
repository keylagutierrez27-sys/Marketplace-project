# 06. Drivers arquitectónicos - UniMarket

Los drivers son los factores que dirigen el diseño. Cada uno cita su origen (restricción RC, atributo AC o requisito RF) y la decisión ADR que lo resuelve.

| ID | Driver arquitectónico | Origen | ¿Por qué influye en la arquitectura? |
|---|---|---|---|
| DA-01 | El sistema debe gestionar operaciones cuyo pago ocurre fuera de la plataforma, sin custodiar dinero. | RC-05 – Pagos P2P externos | Obliga a separar los estados de acuerdo, pago y entrega, y a basar la confirmación en el receptor y no en una pasarela. |
| DA-02 | El sistema debe rechazar transiciones inválidas, duplicados y reservas superpuestas. | AC-02 – Integridad y concurrencia | Influye en las reglas del dominio, las transacciones y las restricciones en la base de datos. |
| DA-03 | El sistema debe proteger las cuentas y las operaciones mediante autenticación y autorización en el servidor. | AC-03 – Seguridad | Influye en la gestión de sesiones, el control de acceso por rol y participación, y el doble factor del administrador. |
| DA-04 | El sistema debe mantener privados los comprobantes, los datos de pago y los accesos a reuniones. | AC-04 – Privacidad, RC-10 – Protección de datos | Influye en el almacenamiento de archivos, los permisos por registro y en qué datos se envían por correo. |
| DA-05 | El sistema debe permitir modificar funcionalidades sin afectar innecesariamente otros módulos. | AC-01 – Mantenibilidad | Influye en la separación en capas, los contratos entre módulos y las pruebas de reglas sin infraestructura. |
| DA-06 | El sistema debe mantener tiempos de respuesta adecuados con muchos usuarios simultáneos. | AC-06 – Rendimiento y escalabilidad | Influye en el diseño de consultas, el catálogo y la estrategia de despliegue. |
| DA-07 | El sistema debe usar una API REST para la comunicación entre frontend y backend. | RC-04 – API REST | Limita las alternativas de comunicación y define los contratos entre las partes. |
| DA-08 | El sistema debe mantenerse disponible y poder recuperarse ante fallos. | AC-07 – Disponibilidad y recuperación | Influye en la elección de infraestructura, las copias de respaldo y la monitorización. |
| DA-09 | El sistema debe operar dentro de un presupuesto limitado apoyándose en servicios gestionados. | RC-07 – Presupuesto, RC-03 – Servicios gestionados, AC-08 – Costo operativo | Condiciona qué servicios externos se usan y evita administrar infraestructura propia. |
| DA-10 | El sistema debe construirse como un único sistema modular que un equipo de dos estudiantes pueda completar en el plazo del curso. | RC-02 – Monolito modular, RC-09 – Plazo del curso | Limita la complejidad de despliegue y favorece módulos con límites claros en vez de servicios separados. |
| DA-11 | El sistema debe dejar registro de las acciones sensibles y de los avisos enviados. | AC-09 – Trazabilidad y fiabilidad | Influye en la auditoría, el registro persistente de notificaciones y los reintentos sin duplicar cambios. |