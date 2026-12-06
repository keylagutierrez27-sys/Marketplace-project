# Tareas del incremento 003

Plan de ejecución completo; las marcas de 002 no cambian. Una tarea persistente solo se completa tras evidencia local y real de Desarrollo. Los estados preparados/locales se registran separadamente.

## Dependencias, criterios y evidencia

### Fase 1 — inventario, marca e identidad

- [ ] T301 Inventario íntegro de rutas/controles/módulos y matriz acción → persistencia → autorización → prueba. **Traza:** RF-01–54; ACC-301. **Depende:** ninguna. **Aceptación/evidencia:** scripts/audit-e2e-coverage.mjs, docs/sdd/09-completitud-integracion.md; repetir inventario y contrastar handlers/casos, sin equiparar AST a aceptación.

- [x] T302 Logo/favicon y accesos de dispositivo. **Traza:** transversal; ACC-307. **Depende:** ninguna (recurso de marca independiente). **Aceptación/evidencia:** apps/web/index.html, public/brand, tools/generate-brand-icons.py; PNG/ICO/tamaños/manifest y carga real en navegador local.

- [ ] T303 Registro público, confirmación, recuperación, sesión y retorno real. **Traza:** RF-01–04/06; HU-01–03; CA-01–04/06. **Depende:** T301. **Aceptación/evidencia:** Auth existente; comprobar confirmación/membresía en Desarrollo; no habilitación por cliente.

### Fase 2 — cuenta, imágenes y productos

- [ ] T304 Perfil propio/público y avatar persistente. **Traza:** RF-05/13; HU-03/06; CA-05/13. **Depende:** T303. **Aceptación/evidencia:** Profile.name/school/description y Avatar según data-model.md; API/Storage y pruebas de terceros, referencia y reintento.

- [ ] T305 Imágenes propias: completar solo RPC faltantes. **Traza:** RF-07/09; HU-04; CA-07/09. **Depende:** T303. **Aceptación/evidencia:** candidata 20261205000100; firmas exactas SETOF text/void, JPEG/JFIF/PNG <=5 MiB, ruta producto/objeto; revisar remoto antes de crear.

- [ ] T306 Productos: búsqueda/orden/edición/retirada y permisos. **Traza:** RF-07/09–12; HU-04/06; CA-07/09–12. **Depende:** T303,T305. **Aceptación/evidencia:** Product y restricciones en data-model.md; no borrar historial, propietario y estado derivados/protegidos.

### Fase 3 — ofertas y solicitudes

- [ ] T307 Ofertas persistentes de servicios/tutorías y horarios. **Traza:** RF-08/14/15; HU-05/07; CA-08/14/15. **Depende:** T303,T305. **Aceptación/evidencia:** Offer/Slot en data-model.md; DTO/campos, catálogo y formularios, vacíos/error y Storage sin datos de ejemplo.

- [ ] T308 Solicitudes/historial con idempotencia y resolución. **Traza:** RF-16/22/23/32; HU-08/13/14/17; CA-16/22/23/32. **Depende:** T306,T307. **Aceptación/evidencia:** Request en data-model.md; participante/propietario, disponibilidad y repetición por actor/clave, sin chat.

### Fase 4 — acuerdos, P2P y reservas

- [ ] T309 Acuerdos versionados y doble aceptación. **Traza:** RF-24–27; HU-15/16; CA-24–27. **Depende:** T308. **Aceptación/evidencia:** Agreement/Version/Approval en data-model.md; snapshot/participantes/versión y concurrencia; nueva versión invalida aceptaciones.

- [ ] T310 Datos privados del receptor y comprobantes/reportes. **Traza:** RF-33–36/38/39; HU-19/20/21/22; CA-33–36/38/39. **Depende:** T309. **Aceptación/evidencia:** Receiver/Report/Receipt en data-model.md; privado, acuerdo aceptado, comprador reporta y receptor revisa, aclaraciones versionadas.

- [ ] T311 Confirmación manual de dinero y exclusión de reserva. **Traza:** RF-17/18/37; HU-09/21; CA-17/18/37. **Depende:** T309,T310. **Aceptación/evidencia:** Reservation y recepción en data-model.md; concurrencia y pago recibido conservado si no se puede confirmar reserva.

- [ ] T312 Horario, acceso privado y reprogramación. **Traza:** RF-19–21; HU-10–12; CA-19–21. **Depende:** T311. **Aceptación/evidencia:** Reservation/Reschedule en data-model.md; propuesta no altera horario, contraparte acepta; acceso solo reserva confirmada.

- [ ] T313 Cumplimiento, recepción y cierre. **Traza:** RF-28–30; HU-16/17; CA-28–30. **Depende:** T309,T311. **Aceptación/evidencia:** Agreement en data-model.md; vendedor informa, comprador recibe, cierre con tres condiciones sin confundir estados.

- [ ] T314 Registro de cancelación/reembolso sin políticas inventadas. **Traza:** RF-31/40; HU-18/23; CA-31/40. **Depende:** T309. **Aceptación/evidencia:** Registrar motivo y seguimiento; resolución automática bloqueada por DP-04/05/06; no transferencias ni borrado.

### Fase 5 — confianza, avisos y administración

- [x] T315 Valoraciones y reputación verificables. **Traza:** RF-41/42; HU-24; CA-41/42. **Depende:** T313. **Aceptación/evidencia:** Review en data-model.md; unicidad autor/acuerdo, contraparte derivada y solo operaciones completadas.

- [x] T316 Incidencias y evidencias privadas. **Traza:** RF-43–45; HU-25; CA-43–45. **Depende:** T303,T309. **Aceptación/evidencia:** Incident en data-model.md; autor/objetivo, evidencias autorizadas, sin exposición a terceros.

- [ ] T317 Notificaciones persistentes y lectura propia. **Traza:** RF-46/47; HU-26; CA-46/47. **Depende:** T308,T309,T310,T313. **Aceptación/evidencia:** Notice en data-model.md; eventos idempotentes, destinatarios propios, filtros/leído y enlaces al contexto autorizado.

- [ ] T318 Correo de avisos con proveedor real. **Traza:** RF-48; HU-26; CA-48. **Depende:** T317. **Aceptación/evidencia:** Proveedor/configuración pendientes DP-09; no marcar enviado por guardar aviso local ni incluir datos privados.

- [x] T319 Administración, moderación, auditoría y reportes. **Traza:** RF-49–54; HU-27–29; CA-49–54. **Depende:** T303,T306,T309,T316. **Aceptación/evidencia:** Rol protegido y MFA configurado; categorías, motivos/auditoría, métricas por estados/exportación. No asignar admin implícito.

### Fase 6 — regresión y aceptación remota

- [ ] T320 Regresión local completa y cobertura negativa. **Traza:** ACC-302–308; todos los RF implementados. **Depende:** T302,T304,T305,T306,T307,T308,T309,T310,T311,T312,T313,T314,T315,T316,T317,T319. **Aceptación/evidencia:** npm run verify y SQL local; sin sustituir aceptación Supabase por mocks, sin T034 histórico.

- [ ] T321 Auditoría y aceptación real Supabase Desarrollo. **Traza:** ACC-302–308; todos los RF persistentes. **Depende:** T320. **Aceptación/evidencia:** Confirmar destino privadamente, metadatos, cambios mínimos autorizados, fixtures separados y limpieza exclusiva verificada. Bloqueado sin acceso.

- [ ] T322 Despliegue y aceptación en servicio de desarrollo confirmado. **Traza:** ACC-309. **Depende:** T321. **Aceptación/evidencia:** Servicio/dominio/rama/root /unimarket y Dockerfile confirmados; build y flujos observados. No producción por conjetura.

## Estado inicial

- T301: inventario anterior reutilizado; pendiente comprobar todos los controles contra sus flujos reales.
- T303–T306/T310: existen incrementos parciales y pruebas locales; no aceptación remota.
- T318/T319: configuración real de correo, alta administrativa/MFA y políticas abiertas siguen bloqueantes.
- T321/T322: faltan variables/sesión/destino y rama de desarrollo confirmados. No se ejecutan acciones remotas por conjetura.

## Cobertura de identificadores

Los 54 RF originales están incluidos arriba y permanecen en docs/sdd/00-trazabilidad.md. Se conservan 29 HU/54 CA y el backlog histórico de 47 RF; este plan es priorización de trabajo, no cancelación ni aceptación.

## Avance local de esta continuación

- T302: código y assets generados, 1 prueba Node de formatos/bytes y E2E de carga/decode de navegador aprobados; completada en alcance local tras verify salida 0; no acredita despliegue. No acredita despliegue.
- T304: avatar con Storage privado, retiro de referencia y reintento seguro implementados, 7 pruebas del cliente y E2E con dobles; SQL candidato probado en PGlite. Aceptación real pendiente.
- T306: retirada/reactivación de producto propio implementada en aplicación/infraestructura/router/UI; pruebas dominio/HTTP/RPC y E2E; SQL candidato no aplicado. Otros estados RF-09 y aceptación remota pendientes.
- T317: solo eventos de solicitudes de producto, lectura/filtros/marcado persistentes preparados. Candidata sin backfill y pruebas locales. Eventos de acuerdos/pagos/reservas, aceptación remota y correo aún pendientes: no tarea completa.
- CORS: lector de configuración restringido al único origen autorizado http://127.0.0.1:5173 y opt-in development; sin variables/configuración remotas cambiadas. Diez pruebas enfocadas aprobadas; producción no habilitada.

## Evidencia de cierre local de este lote

[Resultado detallado y bloqueos](../../docs/testing/evidencias/003-completitud-local.md). T302 completa únicamente como recurso local servido y comprobado en navegador. T304/T306/T317 implementadas parcialmente en local, SIN aceptación real: permanecen pendientes. T301 sigue abierta hasta revisar cada control frente a todo el backend persistente del alcance, no solo inventariarlo. T320 no se completa con la regresión de este lote mientras falten los demás módulos.

No se ejecutó ni modificó la corrida histórica T034. T321/T322 siguen bloqueadas por destino/acceso Supabase y rama/servicio de desarrollo no confirmados. La falta de acceso remoto no sustituye el trabajo local aún pendiente en T307–T319 ni los contratos/modelos detallados que faltan.

## Incremento local M04/M05 del 06/12/2026

T309/T310/T313/T314: repositorio RPC por JWT, comandos de acuerdo con revisión e idempotencia, UI conectada e historial de pagos/comprobantes privados preparados en candidata 20261206000100_operations.sql. Verificación local: 744 Jest/41 E2E y prueba PGlite aprobados; resultado detallado en docs/qa/transaccionales-en-curso.md. Permanecen SIN completar: QR, contrato Swagger consolidado, reporte estructurado completo, E2E de ambos participantes y aceptación remota. La candidata nueva aborta ante tabla existente y no se aplica automáticamente. T034, su estado e historial no cambian.

## CI y auditoría de destino, 06/12/2026

Configuración local contrastada privadamente con la referencia autorizada de Desarrollo; consulta de esquema REST: 401. No demuestra ausencia de objetos ni integración válida. Sin credenciales SQL/gestión en las configuraciones revisadas, no se aplicó nada remoto. Se añadió npm test aislado, build:offline y lint estático; workflow raíz preparado para cada push/PR. Verificación local de este incremento: 97 pruebas técnicas, 744 Jest/41 E2E, builds y verify aprobados. Informe: docs/INFORME_FINAL_ARQUITECTURA.md. Tareas de módulos y aceptación real permanecen pendientes; no se alteran T034 ni candidatas previas.


## Verificación remota y caché pública, continuación del 06/12/2026

El acceso CLI a Desarrollo quedó confirmado: seis candidatas aplicadas previamente y auditadas, operaciones/pagos con cinco cuerpos de funciones coincidentes, RLS/grants/bucket verificados. No se reaplicó el SQL existente ni se ejecutó db push sobre el historial. La limitación anterior de acceso CLI está superada; T321 sigue pendiente por falta de aceptación integral de los actores/Storage y de los módulos restantes, no por falta de autenticación CLI.

Caché pública: TTL 3 s, cotas de memoria, generación compartida con invalidación de escrituras, ETag/304 y cliente sin bearer; privadas/errores no-store. Verify local aprobado con 746 Jest/41 E2E. Véanse docs/INFORME_FINAL_ARQUITECTURA.md y docs/qa/supabase-desarrollo-20261206.json. No se completan T307/T315/T316/T319 ni la aceptación final; no se altera T034.


## Incremento de reservas, confianza y administración — 06/12/2026

Resultado vigente: `npm run verify` salida 0, 759 Jest/20 suites, 45 E2E, 163 capturas HTTP/38 operaciones OpenAPI, builds web/API. Cobertura de los ocho directorios API: líneas 96,52 % (1054/1092), ramas 85,78 % (851/992), funciones 89,77 % (202/225). Registro sanitizado en docs/qa/supabase-desarrollo-20261206.json; matriz en docs/qa/modulos-transaccionales-20261206.md.

T315/T316/T319 cuentan con implementación vertical, SQL/políticas locales, UI con API interceptada y aceptación API/Auth/JWT/MFA/RPC/Storage en Desarrollo. El administrador fue exclusivamente un fixture temporal; no se asignó un rol real. Se verificaron categoría alta/edición/archivo, moderación y acceso ajeno denegado. Evidencias y datos de fixture retirados; auditoría Auth de los intentos no se purga.

T311/T312: protocolo de reserva implementado/verificado, incluyendo dos confirmaciones concurrentes (un ganador/un conflicto, pago conservado), lugar privado y reprogramación de contraparte; conflicto conserva reserva anterior. Siguen abiertas como tareas integrales porque T307/T308 aún no tienen la vertical de ofertas persistentes de servicios/tutorías: la aceptación parte del acuerdo vigente de productos existente. No se inventa un catálogo real ni se marca M03 completo.

T309/T313: el fixture real recorrió versiones/doble aceptación/cumplimiento/recepción, sin cerrar automáticamente todas sus precondiciones SDD. T310 mantiene QR/reporte estructurado pendientes. T317/T318 no se cierran por esta aceptación. T320/T321 conservan estado parcial respecto del alcance entero; T322 no ejecutada. El informe NO certifica ocho módulos completos. T034, caché previa y k6 preservados; sin push/despliegue.
