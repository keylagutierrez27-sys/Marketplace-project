# UniMarket: completar recorridos persistentes

Autoridad: solicitud del 05/12/2026. Incremento 003; 002 conserva sus 69 tareas/52 completas y T034 pendiente. No reemplaza el backlog ni convierte sus 47 RF posteriores en cancelados. Promueve todo el alcance a trabajo ordenado, con aceptación separada local/remota. Fuente: docs/sdd/00-trazabilidad.md, 02-decisiones-pendientes.md, 09-completitud-integracion.md y constitución.

## Escenarios y aceptación

- US1 Identidad y cuenta (RF-01–06/13): cualquier correo válido; conservar confirmación; provisionar membresía en servidor; perfil propio editable, foto persistida, proyección pública sin correo privado ni datos de pago. Login/registro/recuperación y retorno nunca ejecutan la acción automáticamente.
- US2 Publicaciones (RF-07–16): catálogo público de productos, servicios y tutorías; búsqueda/filtros/orden en servidor; solo propietario habilitado publica/edita/retira. Imágenes PNG/JPEG/JFIF normalizadas y referenciadas solo tras Storage confirmado; errores parciales no duplican objetos ni muestran éxito.
- US3 Operaciones (RF-17–32): solicitar/decidir, historial propio; acuerdos versionados, aceptación de la misma versión por ambos; estados separados; vendedor informa cumplimiento y comprador recepción; completar requiere aceptación, dinero recibido y recepción. Reservas solo se confirman tras pago manual y exclusión transaccional; confirmar pago en conflicto conserva dinero recibido y deja reserva sin confirmar. Enlace solo a participantes de reserva confirmada. Cancelación/reembolso y cambios económicos sujetos a políticas pendientes: registrar solicitud, no inventar resolución automática.
- US4 P2P (RF-33–40): medio/titular/destino propios; compartir solo en acuerdo aceptado. Comprobante privado; comprador reporta, receptor observa/confirma manualmente con actor/fecha; aclaraciones conservan versiones. No dinero procesado ni verificación bancaria automática.
- US5 Confianza/avisos (RF-41–48): calificación única por autor/acuerdo completado y destinatario derivado; incidencias privadas; avisos persistentes por eventos autorizados, lectura propia. No inventar correo comercial enviado si no hay proveedor configurado.
- US6 Administración (RF-49–54): solo administrador autorizado, MFA según especificación, categorías/moderación con motivos/auditoría, métricas con estados y exportación. La ausencia de un proceso autorizado para asignar administrador no concede ese rol a estudiantes.
- US7 Marca y adaptación (transversal): logo adjunto exacto, favicon ICO/PNG, iconos de dispositivo y manifest sin afirmar PWA/offline; navegación y formularios accesibles, estados honestos, móvil/escritorio. Prototipos no son datos de usuarios.

## Criterios verificables del incremento

ACC-301: toda ruta/control existente tiene inventario y relación acción/endpoint/persistencia/autorización/prueba.
ACC-302: cada escritura derivada de JWT, con validación en servidor y RLS/RPC; terceros no acceden ni alteran recursos ajenos.
ACC-303: cambios de condiciones invalidan aceptaciones y no habilitan pagos prematuros; confirmar dinero no equivale a recibir entrega.
ACC-304: reserva concurrente incompatible no se confirma; conflicto tras recepción del dinero conserva el hecho financiero.
ACC-305: comprobantes, receptor y accesos no aparecen en catálogo ni cachés públicas; ACL efectivas y políticas se prueban con actores diferentes.
ACC-306: UI conserva campos ante fallos y muestra éxito solo tras respuesta confirmada. Vista previa no es subida confirmada.
ACC-307: favicon/logo servido correctamente en navegador local con recursos propios.
ACC-308: verify y pruebas específicas locales registradas; aceptación remota solo con destino confirmado y cuenta/fixtures independientes de T034. No se sustituye JWT D histórico.
ACC-309: despliegue de desarrollo requiere servicio/dominio/rama/root confirmados; producción no se modifica por conjetura.

## Éxito y límites

No se declara completitud por código, SQL candidato o mocks. Cada bloque requiere pruebas locales y, cuando persiste, prueba real en Supabase Desarrollo. Cero cambios en producción o T034; cero secretos en evidencias; ningún mensaje privado ni cobro automático. No se promete capacidad de 2.000 VU.

## Decisiones abiertas que no se inventan

Retención, penalizaciones, vencimientos, bloqueo de solicitudes pendientes, devoluciones y resolución de cancelaciones: DP vigentes. Puede implementarse registro/seguimiento sin cambiar unilateralmente el estado económico. Proveedor de correo de avisos y alta/MFA de administrador requieren configuración/autorización real. Infraestructura, acceso y datos operativos del proyecto deben confirmarse privadamente antes de operaciones remotas.
