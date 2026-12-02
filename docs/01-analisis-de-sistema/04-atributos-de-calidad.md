# 04. Atributos de Calidad (Requisitos No Funcionales) - UniMarket

Son nueve atributos (requisitos no funcionales). Las metas numéricas se verifican con las pruebas de la sección 4.8 del documento; no se afirma que la plataforma las cumple sin resultados de prueba.

| ID | Atributo | Criterio de diseño o meta |
|---|---|---|
| AC-01 | Mantenibilidad | Capas separadas, contratos públicos entre módulos y pruebas de reglas sin infraestructura. |
| AC-02 | Integridad y concurrencia | Rechazar transiciones inválidas, duplicados y reservas confirmadas superpuestas. |
| AC-03 | Seguridad | HTTPS, permisos en backend, verificación de sesión y doble factor administrativo conservado del documento base. |
| AC-04 | Privacidad | Comprobantes y accesos privados; datos mínimos y registros sin credenciales. |
| AC-05 | Usabilidad y acceso web | Diseño adaptable, formularios claros, etiquetas y navegación por teclado. |
| AC-06 | Rendimiento y escalabilidad | Conservar como meta de prueba 500 usuarios concurrentes y p95 de API menor de 300 ms; condicionado a entorno y medición. |
| AC-07 | Disponibilidad y recuperación | Meta previa del 99.5% mensual y recuperación en 2 minutos; condicionadas a infraestructura y pruebas, sin garantía de planes gratuitos. |
| AC-08 | Costo operativo | Objetivo de hasta S/ 100 mensuales del documento base; requiere cotización vigente y alertas. |
| AC-09 | Trazabilidad y fiabilidad | Auditoría y registro persistente de avisos con reintentos, sin duplicar cambios de negocio. |