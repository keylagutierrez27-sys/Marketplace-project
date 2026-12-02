# 05. Restricciones - UniMarket



| ID | Restricción | Descripción |
|---|---|---|
| RC-01 | Aplicación web | El sistema debe desarrollarse como una aplicación accesible mediante un navegador web, adaptable a computadora y móvil, sin aplicación nativa. |
| RC-02 | Arquitectura monolítica modular | El backend debe organizarse como un único sistema dividido en módulos, sin separarlo en servicios independientes. |
| RC-03 | Servicios de datos gestionados | La identidad, la base de datos y el almacenamiento de archivos deben apoyarse en servicios gestionados, sin administrar servidores propios. |
| RC-04 | API REST | La comunicación entre el frontend y el backend debe realizarse mediante una API REST en formato JSON, con autenticación y autorización para las operaciones privadas. |
| RC-05 | Pagos P2P externos | Los pagos deben realizarse directamente entre estudiantes, fuera de la plataforma; el sistema no se integra con APIs bancarias, no custodia dinero ni ejecuta devoluciones. |
| RC-06 | Reuniones externas | Las reuniones virtuales deben crearse fuera de UniMarket; el sistema solo registra el enlace. |
| RC-07 | Presupuesto limitado | El costo de operación no debe superar S/ 100 mensuales. |
| RC-08 | Control de versiones | El código debe gestionarse con Git en un repositorio compartido por el equipo. |
| RC-09 | Plazo del curso | El sistema debe entregarse dentro del plazo del curso, con un alcance que un equipo de dos estudiantes pueda completar. |
| RC-10 | Protección de datos | El tratamiento de datos personales y comprobantes debe respetar la normativa peruana de protección de datos personales. |