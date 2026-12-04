# Contrato observable de UI — primera entrega

**Ampliación local posterior (2026-12-03):** la usuaria autoriza las ventanas del
recorrido completo de estudiantes en la demo sintética. Ver el
[contrato ampliado](ui-ampliada-local.md) y su matriz de 54 RF/CA. Las exclusiones
del recorte descrito debajo siguen aplicando a la API/integración de primera
entrega; ya no limitan la preparación de UI local autorizada. No se cambian los
estados del backlog ni se acreditan requisitos remotos desde la simulación.

Fecha: 2026-11-25; actualización 2026-11-26. T029–T032 implementan estas pantallas con SDK/API reales y verificaciones locales con proveedores sustituidos. No acredita login/persistencia remotos. Fuente de comportamiento: [spec.md](../spec.md); datos/interfaces en [HTTP](http.md). Referencia visual: [sistema visual SDD](../../../docs/sdd/03-sistema-visual.md).

## Enmienda T069 — catálogo público

Actualización UI solicitada 2026-12-03: catálogo como entrada sin login obligatorio;
CTA de publicar/solicitar/consultar solicitudes dirige a acceso cuando no hay cuenta
habilitada, conservando exclusivamente un destino interno validado. Volver tras
login no ejecuta la acción: requiere confirmación explícita. Esta entrada informativa
sustituye la restricción de ocultar toda CTA a visitantes, sin permitir escrituras
anónimas. [Mapa de ventanas y alcance](../../../docs/testing/ui-sprint2-pantallas.md).
Registro, reservas, servicios, pagos, perfiles y notificaciones conservan su backlog.

Visitantes ven catálogo y detalle, sin iniciar sesión y sin owner_id, imágenes,
datos de miembros o solicitudes. La entrada muestra el catálogo público; el acceso
tiene su propia pantalla con retorno al destino interno. Publicar, solicitar y
consultar/decidir solicitudes exigen cuenta habilitada.
No se incorpora registro público. El envío de solicitud se ofrece solo a miembros;
autocompra/propiedad se verifican en la API, sin revelar propietario en DTO público.

Listado con limit técnico 20 (máximo 50), offset 0..1000000 y next_offset nullable;
botones anterior/siguiente. Orden created_at descendente/id ascendente, sin
snapshot garantizado entre páginas si se crean/ocultan productos. No es búsqueda
o filtros comerciales. Toda lectura omite bearer de usuario, caché autenticada y
usa no-store. Capacidad 10000 cuentas registradas: objetivo no medido, no concurrencia.
La fuente es la vista segura a través de la API; el navegador no consulta tablas.

## Recorrido mínimo (lectura actualizada por la enmienda anterior)

| Área | Interacción y resultado esperado | ACC |
| --- | --- | --- |
| Acceso | Correo/contraseña de cuenta sintética preparada, etiquetas y error seguro; mientras valida no mostrar datos comerciales. Credenciales inválidas o red fallida no simulan acceso. Miembro no habilitado ve denegación y puede salir. | 01–03,20–21 |
| Sesión | Estado identificable sin mostrar tokens; cerrar sesión limpia datos privados de UI y deja de enviar bearer. Volver a acción privada exige acceso. No se promete revocación instantánea de JWT emitido. | 01–03,20 |
| Catálogo | Público: tarjetas y detalle con siete campos seguros, sin referencia del propietario, imágenes, búsqueda ni filtros. Paginación técnica; se puede leer sin sesión. | 07–08,20–21 |
| Crear producto | Cinco campos obligatorios: título, descripción, categoría, precio y conservación. Indicar invalidación por campo; mostrar éxito solo tras persistencia confirmada y refrescar datos del servidor. No permitir elegir propietario. | 04–06,18,21 |
| Solicitar | Acción sobre producto de otro usuario disponible; una clave de intento por acción, conservada si hay doble pulsación/reintento de red. Estado pendiente del servidor; no conversación ni venta final. | 08–12,20–21 |
| Mis solicitudes | Listas enviadas y recibidas con producto/referencia, estado y fechas, sin datos ajenos. Producto oculto no rompe la lectura de solicitud histórica: mostrar referencia sin intentar revelar su contenido. Refrescar/reentrar consulta persistencia. | 17–18,20–21 |
| Detalle de solicitud | URL interna por UUID, acceso habilitado y lectura autorizada en API; mostrar referencia, estado y fechas sin consultar datos de un producto oculto. 404/denegación no muestran la operación. | 13–19,20–21 |
| Resolver recibida | Propietario ve aceptar para continuar/rechazar solo si pendiente. Confirmación desde respuesta persistida. Estado resuelto sin controles que reabran; conflicto concurrente obliga actualizar resultado real. | 13–16,19,21 |

El estado consultado por el comprador no se llama notificación. No hay mensajería, pagos, acuerdo contractual, editar/pausar productos, perfiles ni administración de miembros. Preparar casos ocultos/deshabilitados para pruebas es operación técnica autorizada fuera del recorrido.

La demo manual opt-in `node scripts/demo-ui-local.mjs --serve` sustituye Auth/API
por un proveedor en memoria, sin proxy ni persistencia. El aviso es visible en
todas sus pantallas. Solo se admite en Vite serve con configuración de proceso;
no se habilita mediante la URL ni para un build de producción. Las ilustraciones
CSS son decorativas, no imágenes del DTO ni carga de archivos. La integración
real conserva SDK/Auth/API existentes y requiere sus verificaciones pendientes.
Resultados locales y recorrido: [evidencia UI](../../../docs/testing/evidencias/ui-sprint2-2026-12-03.md).

## Presentación y accesibilidad mínimas

Granate/dorado, fondos claros, tarjetas redondeadas y jerarquía del prototipo como referencia, usando el documento visual para valores existentes; no copiar sus títulos/precios como requisitos o datos reales. Navegación corta entre catálogo, crear y solicitudes, más cerrar sesión. No incorporar enlaces a funciones inexistentes.

Formularios con label, foco visible, orden de teclado y errores asociados; no depender solo del color para estado pendiente/aceptado/rechazado. Cada acción muestra carga, éxito confirmado o error comprensible; lista vacía tiene mensaje. Mantener lectura y acciones utilizables en escritorio y viewport estrecho. Ensayo propuesto 1280×800 y 390×844, sin prometer una certificación de accesibilidad no medida. Datos ingresados se renderizan como texto, sin HTML ejecutable.

Prueba: contextos aislados A/B/C, dos desenlaces, al menos dos refrescos/nuevos accesos por participante, teclado y ambos tamaños. Evidencia de obstáculos y capturas solo con productos sintéticos, sin formularios con credenciales visibles, tokens, almacenamiento de sesión ni herramientas de red. Login, privacidad, persistencia y accesibilidad se marcan pendientes hasta ejecutarlos.
