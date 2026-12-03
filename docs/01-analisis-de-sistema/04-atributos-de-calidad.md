# 04. Atributos de Calidad (Requisitos No Funcionales) - UniMarket

Son nueve atributos (requisitos no funcionales). Las metas numéricas se verifican con las pruebas de la sección 4.8 del documento; no se afirma que la plataforma las cumple sin resultados de prueba.

| ID | Atributo de calidad | Escenario de calidad |
|---|---|---|
| AC-01 | **Mantenibilidad** | El sistema debe estar organizado en capas y módulos con contratos públicos, de modo que permita realizar cambios y correcciones sin afectar innecesariamente otras funcionalidades, y probar las reglas sin infraestructura. |
| AC-02 | **Integridad y concurrencia** | El sistema debe rechazar transiciones inválidas, registros duplicados y reservas confirmadas superpuestas del mismo tutor. |
| AC-03 | **Seguridad** | El sistema debe proteger las cuentas y las operaciones mediante HTTPS, permisos verificados en el servidor, doble factor administrativo, privacidad de comprobantes y accesos (con datos mínimos y registros sin credenciales), y trazabilidad de las acciones sensibles y de los avisos. |
| AC-04 | **Rendimiento y escalabilidad** | El sistema debe responder con rapidez y soportar un aumento de usuarios y solicitudes; meta de prueba de 500 usuarios concurrentes y p95 de la API menor de 300 ms, condicionada al entorno y a la medición. |
| AC-05 | **Disponibilidad y recuperación** | El sistema debe permanecer disponible y recuperarse ante fallos; objetivo medido y reportado de 99,5 % mensual y recuperación en 2 minutos, sin garantía de planes gratuitos. |
| AC-06 | **Usabilidad y acceso web** | El sistema debe ofrecer un diseño adaptable a móvil y computadora, formularios claros, etiquetas y navegación por teclado. |