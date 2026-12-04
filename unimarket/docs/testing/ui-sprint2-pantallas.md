# Sprint 2 — mapa de ventanas y recorrido público

**Antecedente del primer recorte de UI.** La petición posterior de la usuaria
amplía la experiencia local. El inventario vigente de 54 RF/HU/CA y sus brechas
está en [la matriz ampliada](ui-sprint2-matriz-ampliada.md); los resultados de esta
versión anterior se conservan como antecedente, no como límite de la ampliación.

2026-12-03. Fuentes: spec/contratos UI y HTTP de 002-first-delivery,
docs/sdd/00-trazabilidad.md y doce capturas aportadas por la usuaria en el chat.
Las capturas orientan color, jerarquía, tarjetas, navegación y disposición; sus
personas, imágenes, precios, conteos y moneda no se convierten en datos reales
o nuevas reglas. No se amplía el alcance de los siete RF priorizados ni se
eliminan los 47 RF del backlog. T034/RLS/integración y CI real siguen pendientes.

## Inventario anterior a esta intervención

| Ventana exigida por fase activa | RF → HU → CA | ACC | Estado inicial comprobado en código |
| --- | --- | --- | --- |
| Catálogo público | RF-10 → HU-06 → CA-10; RF-06 → HU-03 → CA-06 | 02,07,08,20,21; S2-05/06 | Existe: tarjetas/paginación; login aparece antes del catálogo, sin URL de navegación. |
| Detalle público | RF-10 → HU-06 → CA-10 | 07,08,20,21 | Existe: siete campos; sin CTA anónimo de acceso con retorno. |
| Acceso y cuenta no habilitada | RF-03 → HU-02 → CA-03; RF-06 → HU-03 → CA-06 | 01–03,20,21 | Existe: credenciales/cierre/denegación; falta destino de retorno. |
| Crear producto y confirmación | RF-07 → HU-04 → CA-07 | 04–06,18,21 | Existe: cinco campos, validación, éxito/relectura; falta presentación visual y guardia por URL. Imágenes siguen diferidas. |
| Enviar solicitud y confirmación | RF-22 → HU-13 → CA-22; RF-06 → HU-03 → CA-06 | 08–12,20,21 | Existe para miembro; clave de intento conservada; falta entrar desde visitante sin perder producto. |
| Solicitudes enviadas/recibidas | RF-32 → HU-17 → CA-32 (solo solicitudes) | 17,18,20,21 | Existe lista con estados, referencias y refresco. |
| Detalle de solicitud y decisión | RF-23 → HU-14 → CA-23; RF-32 → HU-17 → CA-32 | 13–19,21 | Decisión existe en lista; falta ventana de detalle navegable. Notificación automática sigue diferida. |
| Estados carga/vacío/error/denegación | RF-06 → HU-03 → CA-06; soporte RF-07/10/22/23/32 | 02,03,05,08,20,21 | Parciales en componentes; se deben conservar y probar con navegación/retorno y dos tamaños. |

## Capturas y ventanas posteriores, conservadas en backlog

| Captura / ventana | RF / HU / CA originales | Delimitación |
| --- | --- | --- |
| 1, notificaciones | RF-46–48 / HU-26 / CA-46–48 | Diferida; el estado de una solicitud no se llama notificación. |
| 2, pago/comprobante | RF-33–40 / HU-19–23 / CA-33–40 | Diferida; no formulario, subida, transferencia ni confirmación ficticia. |
| 3, perfil y reputación | RF-05 / HU-03 / CA-05; RF-13 / HU-06 / CA-13; RF-41/42 / HU-24 / CA-41/42 | Diferidas; una etiqueta de sesión no implementa perfil/reseñas. |
| 4, registro/verificación | RF-01/02 / HU-01 / CA-01/02 | Diferidas; se usan cuentas sintéticas preparadas, no se crean usuarios. |
| 5, acceso/recuperación | RF-03/04 / HU-02 / CA-03/04 | Login activo; recuperación y recordar sesión persistida no se añaden. |
| 6, solicitudes, acuerdos y calificación | RF-22/23/32 / HU-13/14/17 / CA-22/23/32; RF-24–31 / HU-15–18 / CA-24–31; RF-41 / HU-24 / CA-41 | Solo solicitudes/decisiones activas; no pago, cancelación, completado o valoración. |
| 7 y 11, catálogo/búsqueda/filtros/oferente | RF-10–13 / HU-06 / CA-10–13 | Listado/detalle activos; búsqueda, filtros, orden comercial y perfil de oferente diferidos. |
| 8 y 10, tutorías/reservas | RF-14–21 / HU-07–12 / CA-14–21 | Diferidas; no horarios, reserva o enlaces de sesión ficticios. |
| 9, publicar/gestionar/fotos | RF-07/09 / HU-04 / CA-07/09; RF-08 / HU-05 / CA-08 | Crear producto activo con cinco campos. Servicios, fotos, borradores y gestión posterior diferidos. |
| 12, servicios | RF-08 / HU-05 / CA-08; RF-10–13 / HU-06 / CA-10–13 | Servicios/cotización/modalidad diferidos, sin tarjetas presentadas como oferta real. |
| Acuerdos, incidencias y administración sin captura específica | RF-24–31 / HU-15–18 / CA-24–31; RF-43–45 / HU-25 / CA-43–45; RF-49–54 / HU-27–29 / CA-49–54 | Siguen posteriores; no pantallas de relleno que aparenten aceptación o moderación. |

## Enmienda UI solicitada

El acceso inicial muestra catálogo sin sesión. Las CTA de acciones privadas
pueden verse como entrada a acceso, pero no consultan datos privados ni ejecutan
POST sin cuenta habilitada. La intención y el destino interno se conservan en
una URL hash validada: solo rutas conocidas/UUID, nunca URL externa, credenciales
o HTML. Login correcto vuelve al formulario o producto; **no envía automáticamente**
una solicitud. Credenciales inválidas, cuenta deshabilitada y sesión caducada
mantienen la restricción. Logout descarta datos/intentos privados.

En esta fase «comprar» significa solicitar compra. La reserva RF-16 es posterior:
no se añade un botón de reserva sin un contrato funcional. Todo futuro comprar,
reservar o publicar debe aplicar la misma puerta de identidad/habilitación; una
captura no autoriza esas operaciones. El retorno después del acceso se implementa
para las acciones activas, sin prometer una compra/pago/reserva confirmada.

## Referencia visual y demostración

Granate/dorado, fondo crema, cabecera de marca, héroe editorial, tarjetas amplias,
precios destacados, acceso en dos columnas, formularios con vista previa y listas
de solicitudes. Sin fuentes/CDN o recursos remotos. Ilustraciones decorativas
locales no forman parte del DTO ni suponen implementar carga de imágenes.

La demo manual separada usará datos y proveedor en memoria con aviso visible;
se restablece al recargar. No sustituye la API Express/Worker, PostgreSQL, Auth o
RLS reales, que conservan sus adaptadores. Las pruebas de UI con interceptación
deben identificarse como proveedores sustituidos; no prueban T034/T035–T039.

## Estado posterior verificado localmente

| Pantalla/estado | Resultado de esta intervención | Verificación |
| --- | --- | --- |
| Catálogo público | Listado, paginación técnica, entrada sin sesión, tarjetas y aviso de demo | Edge + API interceptada y demo en memoria; escritorio/móvil/tablet |
| Detalle público | Descripción, precio, conservación, regreso y entrada a acceso conservando el producto | Edge; sin bearer en lecturas públicas ni POST automático |
| Acceso/cuenta no habilitada | Pantalla propia, errores, cierre, retorno validado y denegación | Edge; rechaza destinos externos y no muestra solicitudes al usuario deshabilitado |
| Crear producto | Cinco campos, errores por campo, vista previa, confirmación y reconsulta | Edge y reglas unitarias; `1.231` rechazado, `1.230` guardado como `1.23` en el doble |
| Solicitar compra | Confirmación explícita después de acceder; resultado pendiente; abrir su detalle | Edge; reintento conserva clave en API sustituida |
| Enviadas/recibidas | Resumen derivado de cada lista, referencias/fechas/estados, refresco | Edge con participantes sintéticos; no se muestran supuestos acuerdos completados |
| Detalle de solicitud | Ventana nueva con referencia, estado, fechas, refresco y 404 seguro | Edge con API interceptada; no depende de volver a leer el producto |
| Aceptar/rechazar | Controles para vendedor pendiente, resultado confirmado y conflicto reconsultado | Edge con dobles; no valida permisos PostgreSQL/RLS |
| Carga/vacío/error/foco/teclado | Conservados y comprobados; campos corregidos retiran el error anterior | Regresión Edge, 1280/390 px; demo también 768 px |

Estas pantallas están terminadas **en alcance local de UI**. Persistencia, cuentas
reales, RLS, concurrencia remota y E2E con Supabase no se declaran verificados.
Las ventanas de la tabla de backlog siguen pendientes, conservando los 47 RF.
T034 permanece pendiente; tasks.md y el conteo **52/69** no se modificaron.

[Comandos, capturas y evidencia de ejecución](evidencias/ui-sprint2-2026-12-03.md).
