# Contratos del incremento 003

Se conservan los 19 endpoints documentados en ../002-first-delivery/contracts/openapi.yaml y API única /api/v1. Este incremento no los duplica ni cambia Auth/Storage existentes. Nuevos endpoints se añaden a OpenAPI con schemas, ejemplos, errores seguros y no-store antes de dar por probado cada bloque.

| Área | Contrato previsto | Autorización |
| --- | --- | --- |
| Favicon/brand | GET /brand/favicon.ico, PNG de tamaños, site.webmanifest | Público, assets locales |
| Perfil y avatar | /me/profile, /profiles/:id y RPC de avatar propias | Actor habilitado escribe; proyección pública mínima |
| Catálogo | /products existentes; /offers y /offers/:id de servicios/tutorías | Lectura pública, sin receptor ni acceso de sesión |
| Gestión ofertas | /me/offers, crear/editar/estado, slots | Propietario habilitado; campos protegidos derivados |
| Solicitudes/acuerdos | /requests existentes; acuerdos/versiones/aceptaciones/entrega | Participantes habilitados; vendedor/comprador por acción |
| P2P | /me/payment-settings existente; reportes/revisión/comprobantes | Solo estado aceptado y parte correspondiente |
| Reservas | horario, reprogramación, acceso | Participantes y reserva confirmada; transacción contra solapamiento |
| Confianza/avisos | reseñas, incidencias, notificaciones propias | Operación completada o actor autorizado |
| Administración | categorías/moderación/auditoría/dashboard/exportación | Rol administrativo + MFA verificados |

Los endpoints previstos no se presentan como existentes. Falta especificar/implementar/probar los que el inventario marque ausentes. Cuenta nueva confirmada no obtiene rol administrador. CORS de loopback solo en API de desarrollo y opt-in, nunca producción.

## Contratos implementados localmente en este incremento

- POST /products/:id/availability, cuerpo exclusivo {is_available:boolean}; acceso habilitado, propietario consultado, RPC con JWT; invalida caché tras confirmación y conserva historial. Errores 400/401/403/404/422/503 según validación/proveedor; no cambio de owner/metadata.
- GET /notifications, POST /notifications/:id/read, cuerpo vacío; identidad/habilitación antes del repositorio. DTO Notice mínimo, destinatario no controlable por cliente. Respuestas privadas no-store. Leer todos se procesa explícitamente por IDs; un fallo informa éxito parcial posible, no marca los restantes localmente.
- Avatar usa el SDK Storage existente/configuración compartida, bucket distinto unimarket-avatars. RPC unimarket_profile_avatar(uuid), unimarket_set_profile_avatar(text nullable); no service_role. Lectura blob autorizada; no URLs públicas inventadas. Retiro explícito verifica referencia ausente, sin borrar objetos remotos automáticamente.

OpenAPI actualizado en 002 por ser el contrato de la API existente, sin alterar su spec/tareas históricas. Incluye 19 operaciones/14 rutas/20 esquemas; las candidatas no están desplegadas por documentarlas.
