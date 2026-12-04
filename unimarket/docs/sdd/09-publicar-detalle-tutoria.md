# Publicar y detalle de tutoría — incremento local 04/12/2026

Fuentes: capturas «Tutoría virtual de Cálculo I» y «Publicar un libro en UniMarket» aportadas por la usuaria; matriz original `00-trazabilidad.md`, arquitectura vigente, `08-inicio-productos-api.md`, contratos API y puertos existentes. No se cambian los 54 RF, 29 HU, 54 CA ni se cierra aceptación remota. T034 y su corrida quedan fuera de este cambio.

| Requisito / historia / criterio original | Interfaz y verificación local | Límite de aceptación |
|---|---|---|
| RF-03/06 → HU-02/03 → CA-03/06 | Auth existente, publicación privada, retorno al destino sin envío automático; borrador por cuenta en la pestaña. | Auth/RLS no se aceptan por usar dobles. No hay segundo cliente Auth. |
| RF-07/09 → HU-04 → CA-07/09 | Productos: detalles → fotos → revisión → publicación explícita; validación exacta de centavos, campos permitidos; edición existente conservada. | API y Storage reutilizados; no se aplica la candidata SQL de edición ni de Storage. Pendiente prueba real autorizada. |
| RF-08 → HU-05 → CA-08 | Tipos Producto/Servicio/Tutoría, vista previa, precio o cotización y modalidad. Servicios/tutorías muestran su carácter sintético. | No hay endpoints/tablas/RLS reales de ofertas de servicio o tutorías. No se envían como productos. |
| RF-10/13 → HU-06 → CA-10/13 | Detalle público, galería con imágenes seleccionadas; perfil y reseñas obtenidos del proveedor local, sin inventar opiniones o promedios. | No hay API pública de tutorías. Las ilustraciones no son fotos subidas. No se exponen enlaces ni comprobantes. |
| RF-14/15 → HU-07 → CA-14/15 | Curso, duración, modalidad, fechas/horarios del modelo sintético existente. | No acreditan disponibilidad real ni solapamiento transaccional. |
| RF-16 → HU-08 → CA-16 | Selección de sesión retenida al acceder; envío solo tras pulsar otra vez el botón. | Solo solicitud sintética en memoria; no reserva persistida en PostgreSQL. |
| RF-17 → HU-09 → CA-17 | Aviso explícito: solicitar/aceptar no confirma reserva ni pago. | Confirmación, pagos y concurrencia siguen fuera de este incremento. |

## Diseño y contrato de comportamiento

Se reutilizan barra global, colores vino/crema/dorado, tarjetas redondeadas, jerarquía, dos columnas y distribución adaptable. El formulario usa indicador de tres pasos y vista previa lateral; el detalle usa galería/resumen en columnas y descripción/reseñas debajo. Se emplean ilustraciones existentes cuando no hay fotografías disponibles: no se usa la captura como fondo ni se crean fotos/reseñas/horarios reales ficticios.

Los borradores contienen texto, paso y archivos seleccionados en memoria de esta pestaña, separados por identidad y tipo; nunca tokens o claves. Permiten salir al acceso y volver sin publicar. No constituyen subida ni persistencia: cerrar/recargar la pestaña pierde esos datos. Se conserva validación de contenido PNG/JPEG/JFIF, tamaño y retirada de imágenes. La galería revoca sus object URLs al desmontarse.

Productos llaman a los adaptadores existentes de API y Storage bajo la sesión del usuario. La confirmación completa aparece únicamente tras guardar el registro y todas las fotos. Si falla Storage después del alta, se informa el estado parcial y se bloquea recrearlo automáticamente; el usuario consulta Mis publicaciones. No se alteran owner_id ni campos protegidos.

## Brechas revisables

Para tutorías/servicios faltan modelos persistentes, contratos/endpoints, autorización por usuario, repositorios y políticas; se deberá diseñar disponibilidad, acuerdos y concurrencia antes de añadir SQL. Este incremento no inventa ese contrato ni una migración genérica. Para productos permanecen las candidatas ya documentadas en `08-inicio-productos-api.md`, sujetas a revisión/aplicación separada. No se modificaron SQL, permisos, hook ni artefactos T034.

La evidencia y resultados medidos se registran en `../testing/evidencias/publicar-tutoria-2026-12-04.md`.
