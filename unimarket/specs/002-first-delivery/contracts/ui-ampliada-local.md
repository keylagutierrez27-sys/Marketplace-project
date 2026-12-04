# Contrato de interfaz ampliada — laboratorio local del Sprint 2

2026-12-03. Autoridad: petición posterior de la usuaria en el chat para implementar
las ventanas principales de la propuesta, sin reducirlas al recorte anterior.
Complementa [UI de primera entrega](ui.md). Conserva los 54 RF, 29 HU, 54 CA y el
backlog de 47 RF de implementación/integración. No cambia tasks.md ni declara
completados esos requisitos. [Matriz por RF/HU/CA y brechas](../../../docs/testing/ui-sprint2-matriz-ampliada.md).

## Separación de proveedores y arquitectura

La ampliación funciona exclusivamente en el modo opt-in de demo sintética. El
proveedor de presentación `local-market.ts` conserva estado en memoria, sin
transporte, almacenamiento del navegador, archivos de entorno, SQL o claves
privilegiadas. Reutiliza productos/solicitudes del proveedor sintético anterior:
acuerdos y avisos derivan de acciones, no son listas de relleno.

La API Express/Workers, sus capas/módulos y los adaptadores Supabase se conservan.
No se incorporan D1 ni servidores nuevos. Fuera de la demo, las pantallas ampliadas
informan integración pendiente; no hacen fallback a datos ficticios. Los siete RF
de la API vigente conservan su contrato y verificaciones pendientes. Reiniciar la
página descarta cuentas nuevas, ofertas, acuerdos, archivos y avisos locales.

## Ventanas y comportamiento

| Área | RF / CA | Contrato local observable |
|---|---|---|
| Inicio y exploración | 10–13 | Inicio, productos, servicios, tutorías y detalles públicos; búsqueda y filtros combinados de categoría/precio/modalidad/facultad/valoración; tipo mediante navegación. Cotización no es cero. Oferente sin datos privados. |
| Cuentas | 01–06 | Registro @demo.invalid, duplicados rechazados, código de uso único y vencimiento, recuperación, login/cierre y cuenta no habilitada. Sin correo o dominio institucional real validados. |
| Retorno de acción | 03,06,16,22 | Publicar/solicitar/reservar abren acceso; destino interno e intención conservados. Sesión de tutoría solo en memoria. Volver requiere confirmar, sin envío automático. Registro/recuperación en la misma pestaña conservan la intención previa. |
| Perfil y publicaciones propias | 05,07–09 | Edición del titular, foto y fotografías locales, producto/servicio/tutoría con precio o cotización y horarios; editar/pausar/reactivar sin borrar historial. |
| Tutorías | 14–21 | Sesión/modalidad identificadas; solicitar no bloquea ni confirma. Recibir dinero y comprobar disponibilidad confirma reserva. En conflicto se conserva dinero recibido y se exige revisión. Acceso privado tras confirmación; reprogramación sin cambio económico aceptada por contraparte y sin conflicto. |
| Solicitudes y acuerdos | 22–32 | Enviadas/recibidas y decisión del propietario. Condiciones/plazo versionados con aceptaciones históricas conservadas; editar invalida las actuales. Ambos aceptan la misma versión antes del pago. Estados separados. |
| Pagos externos | 33–40 | Datos sintéticos del receptor. Reportar/adjuntar no transfiere ni confirma dinero. Solo receptor confirma u observa con motivo; aclarar agrega reporte y conserva historia. Adjunto en memoria de participantes. Cancelación/devolución pendientes de política, sin resolución automática. |
| Cumplimiento y reputación | 28–30,41–42 | Oferente informa; comprador confirma después. Completar exige acuerdo aceptado, dinero recibido y recepción. Valoración única por autor/acuerdo completado; promedio desde esas reseñas. Valores iniciales de tarjetas ilustrativos. |
| Incidencias y avisos | 43–48 | Reporte/lista propios y adjuntos privados locales; sin resolución administrativa simulada. Avisos por destinatario y lectura individual/todas. Correo/reintentos persistentes pendientes. |
| Administración | 49–54 | Pendientes autorización/MFA, contratos, moderación, auditoría persistente, dashboard y Excel. No se concede un rol administrativo desde la UI. |

Cada número refiere al RF/CA original; no es renumeración. HU y textos exactos de
aceptación constan en las 54 filas de la matriz.

## Configuración exclusivamente del laboratorio

Contraseña pública precargada: `demo-local`. Registro local: ocho caracteres y
códigos de uso único con diez minutos de vigencia, **solo parámetros sintéticos**,
sin aprobar política institucional. PNG/JPEG se previsualizan por Blob local,
revocado al desmontar; sin subida ni URL pública. La agenda es ilustrativa.

DP-01–09 conservan dominio institucional, bloqueos/vencimientos, cancelaciones,
devoluciones, cambio económico, retención, archivos y correo pendientes. No se
inventan multas, plazos de negocio o transferencias automáticas. RF-18 se prueba
secuencialmente en memoria; no acredita concurrencia, aislamiento, JWT o RLS.

## Verificación

LUI-01–07 de la matriz: pruebas puras sin red y cuatro E2E agrupadas de exploración,
cuentas/gestión, solicitud/acuerdo/pago/avisos y adaptación móvil/escritorio, más
regresión anterior. [Evidencia](../../../docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03.md).
T034, F03 histórico, corrida y puertas remotas permanecen intactos.

## Enmienda local: búsqueda, fotografías y reporte P2P

2026-12-03; alcance autorizado en el chat. No cambia el contrato de API ni las
políticas pendientes. RF-07/09–12 y RF-33–39, HU/CA originales en la matriz.

- Búsqueda: coincidencia parcial por título/descripción/curso, mayúsculas y tildes
  de vocales ignoradas, ñ distinta de n. El SDD no exige otra normalización.
  Aplicar respeta los filtros, actualiza cantidad y muestra vacío; limpiar búsqueda
  conserva filtros, limpiar filtros restablece todo. Sin asistencia de IA.
- Fotografías: selector múltiple PNG/JPEG con extensión y MIME compatibles,
  tamaño positivo y hasta 5 MiB/archivo como límite técnico de memoria. No es
  aprobación de DP-08. Previsualizar, mostrar carga/error de decodificación y
  retirar; conservar fotos al editar y permitir retirarlas en ofertas pausadas.
  Catálogo/detalle usan la primera foto; las restantes aparecen en galería.
  Sin fotos se usa la ilustración decorativa. Blob revocado al desmontar.
  Validación de metadatos y decodificación del navegador no prueban contenido
  seguro, antivirus, reconocimiento con IA o subida/persistencia en Storage.
- P2P: medios definidos por RF-33: Yape, Plin y Transferencia. Receptor configura
  medio/titular/destino ficticios en Mis acuerdos; sin esa configuración no se
  permite reportar. Datos visibles solo a participantes habilitados tras ambas
  aceptaciones de la misma versión. Sin QR obligatorio ni medio inventado.
- Reporte: monto, fecha válida, medio acordado, referencia, nota y comprobante
  opcional PNG/JPEG/PDF. Misma guarda técnica de 5 MiB, DP-08 abierta. Archivo
  de imagen privado previsualizable/retirable; PDF identificado por nombre, sin
  visor o descarga pública. No hay transacción financiera ni comprobación bancaria.
- Un reporte pendiente espera al receptor y no se duplica. Observar requiere
  motivo; conserva nota original y respuesta con actor/fecha derivados de la
  sesión/reloj. Aclarar agrega reporte y exige revisión nueva. Confirmar recepción
  es una respuesta manual simulada, independiente de entrega/reserva.
- Acceso: lectura pública conservada. Publicar/comprar/reservar/solicitar exigen
  acceso y habilitación; retorno conserva destino/intención y exige confirmación
  explícita. Datos de pago, comprobantes y enlaces privados no se serializan en
  catálogo/perfil públicos. Esto prueba el simulador, no RLS/Storage.

Cinco recorridos ampliados agrupados, más la regresión existente, cubren estos
casos en escritorio/móvil; no se añade una E2E por captura.
[Evidencia de esta enmienda](../../../docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03.md).
