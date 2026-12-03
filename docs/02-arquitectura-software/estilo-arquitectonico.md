# Estilo arquitectónico

**Monolito modular** con **Clean Architecture**

| Elemento | Descripción aplicada a UniMarket |
|---|---|
| Estilo arquitectónico | Monolito modular organizado en capas (ADR-01). |
| Descripción | Un único backend (un proceso y un despliegue) dividido en ocho módulos de negocio. Cada módulo se organiza internamente en cuatro capas: presentación, aplicación, dominio e infraestructura. |
| Módulos | Usuarios y acceso, Publicaciones y catálogo, Servicios y tutorías, Acuerdos y operaciones, Pagos P2P, Reputación e incidencias, Notificaciones y Administración. |
| ¿Por qué este estilo? | El equipo es de dos estudiantes y el plazo es el del curso (DA-12). Un solo despliegue reduce la complejidad y el costo (DA-11), y los módulos permiten cambiar funcionalidades sin afectar innecesariamente a las demás (DA-06). |
| Cómo se comunican las partes | El frontend llama a la API mediante REST/JSON (DA-10). Entre módulos, las llamadas son en memoria y solo mediante la interfaz pública de cada uno; las notificaciones se activan por eventos. |
| Datos | Una única base de datos PostgreSQL con un esquema por módulo. Cada módulo es dueño de sus tablas y no accede a las de otro. |
| Alternativa descartada | **Microservicios:** exigen varios despliegues, comunicación por red y más infraestructura, algo que el equipo, el presupuesto (S/ 100 mensuales) y el plazo no permiten. |
| Beneficios | • Un solo despliegue, simple de operar y de probar.<br>• Límites claros entre módulos que permiten separarlos en servicios más adelante si fuera necesario.<br>• Transacciones en una sola base de datos, útiles para la validación de reservas y para los estados del acuerdo. |
| Limitaciones | • Todo el sistema escala junto: no se puede escalar un módulo por separado.<br>• Exige disciplina para respetar los límites entre módulos (reglas 2 y 3 del diagrama).<br>• Una falla grave en el proceso afecta a todos los módulos. |

![Estilo arquitectonico de UniMarket](../../img/estilo_monolitico_capas.png)