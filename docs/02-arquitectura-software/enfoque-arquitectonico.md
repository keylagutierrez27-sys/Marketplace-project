# Enfoque arquitectónico: DDD dentro del monolito

Se utiliza el enfoque **Clean Architecture** para separar las reglas del negocio de los detalles tecnológicos en el backend de UniMarket.
 
| Elemento | Descripción aplicada a UniMarket |
|---|---|
| Patrón / enfoque arquitectónico | Clean Architecture (Arquitectura Limpia), aplicada dentro de cada módulo del monolito modular (ADR-02). |
| Objetivo | Separar responsabilidades y controlar las dependencias para que siempre apunten hacia el dominio. |
| ¿Qué problema resuelve? | Evita el acoplamiento entre la API REST, las reglas del negocio (estados del acuerdo, del pago y de la reserva) y las tecnologías externas, como la base de datos, el almacenamiento de archivos, la autenticación y el servicio de correo. |
| Capas definidas | Presentación, Aplicación, Dominio e Infraestructura. |
| Contenido de cada capa | **Presentación:** rutas, controladores y middlewares. **Aplicación:** casos de uso. **Dominio:** entidades, reglas de negocio y contratos (puertos). **Infraestructura:** adaptadores a PostgreSQL, almacenamiento, autenticación y correo. |
| Reglas de dependencia | 1. El dominio no importa nada de las capas externas. 2. Los casos de uso solo conocen entidades y contratos. 3. Los adaptadores implementan los contratos del dominio y son intercambiables. 4. Cambiar de tecnología es cambiar la raíz de composición, no el dominio. |
| Drivers que atiende | DA-06 (modificar funcionalidades sin afectar otros módulos), DA-02 (integridad: las reglas de estado viven en el dominio) y DA-12 (equipo de dos estudiantes y plazo del curso). |
| Beneficios | • Facilita el mantenimiento y las pruebas unitarias: las reglas de estado se prueban sin base de datos ni red.<br>• Permite cambiar implementaciones técnicas (por ejemplo, el servicio de correo) sin modificar las reglas del negocio.<br>• Mejora la organización del código y respalda la regla de que cada módulo se comunica con otro solo por su interfaz pública. |
 
![Clean Architecture de UniMarket](../../img/clean_architecture_unimarket.png)
 
> El diagrama muestra como ejemplo los módulos Acuerdos y Pagos P2P. Los demás módulos siguen la misma estructura.