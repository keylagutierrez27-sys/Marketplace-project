# M03/M06/M08 — implementación y aceptación del 06/12/2026

Rama: `development/completitud-local-20261205`. Base: `6fa45090f33991d7e92f6382afd2c4183f3ec44f`. Único destino remoto: UniMarket Desarrollo, ref autorizada. No producción ni Railway. T034 conserva su corrida e historial.

## Matriz de pantalla/control → persistencia → autorización → prueba

Todas las rutas REST llevan `/api/v1`. Todos los endpoints de este incremento usan `no-store`; las lecturas de catálogo existentes conservan su caché previa.

| Pantalla/control | Acción y endpoint / RPC | Tabla o bucket | Autorización / resultado | Prueba |
| --- | --- | --- | --- | --- |
| `#/reservas`, publicar/retirar horario | POST `/tutoring/commands`: publish_slot/retire_slot; `unimarket_tutoring_command` | `unimarket_private.tutor_slots_v1`, `tutoring_attempts_v1` | Tutor derivado de JWT habilitado; no retiro de horario confirmado | `tests/tutoring-sql.test.mjs`, `tests/new-modules.test.mjs` |
| Acuerdo, selector de horario | GET `/tutoring/availability?provider_id=UUID`; `unimarket_tutor_availability` | `tutor_slots_v1` | Público, solo horarios futuros activos de cuentas confirmadas/habilitadas; hasta 100 | Concordancia HTTP y E2E agrupada |
| Acuerdo, solicitar reserva | POST `/tutoring/commands`: request | `reservations_v1`, `operations_v1` existente | Comprador del acuerdo vigente aceptado por ambos; una reserva por acuerdo | SQL local, E2E y aceptación API real |
| Confirmar reserva | command confirm | Mismas tablas | Misma versión + recepción manual de pago. Advisory lock por tutor y bloqueo de operación. Dos peticiones simultáneas: una confirmada y otra conflicto; pago conservado | Prueba real concurrente y SQL local |
| Lugar / Meet / Zoom | command location; GET `/tutoring/:id`, `unimarket_reservation` | `reservations_v1.location` | Escribe tutor; solo participantes confirmados leen ubicación, acuerdo vigente no cancelado y pago recibido | API real niega tercero; SQL local invalida acceso tras cancelación |
| Reprogramar / aceptar | commands propose/accept_reschedule | Propuesta e historial en `reservations_v1` | Solo contraparte acepta; propuesta no cambia horario; conflicto mantiene anterior | SQL local y API real, éxito y conflicto |
| Reintentar reserva | misma clave/payload | `tutoring_attempts_v1` | Reproyecta estado autorizado actual, sin repetir respuesta privada obsoleta | SQL 008 y prueba de replay tras cancelación |
| Acuerdo completado, estrellas | GET/POST `/agreements/:id/review`; `unimarket_own_review`, `unimarket_review` | `reviews_v1` | Participante, contraparte derivada, 1–5; misma puntuación idempotente, cambio rechazado | `tests/trust-reviews.test.mjs`, SQL local y API real |
| Perfil público, reputación | GET `/profiles/:id/reputation`; `unimarket_reputation` | Agregado de `reviews_v1` | Solo promedio/cantidad de perfil público autorizado; sin reseñas inventadas | API real: fixture vendedor 5 de 1, comprador 3 de 1; eliminado al limpiar |
| `#/incidencias`, registrar/reintentar | GET/POST `/incidents`; `unimarket_own_incidents`, `unimarket_report_incident` | `incidents_v1`, `incident_events_v1` | Cuenta habilitada; reporte propio idempotente; objetivo autorizado | E2E error conserva datos/clave; SQL y API reales |
| Incidencia, adjuntar imagen | Storage upload y POST `/incidents/:id/evidence`; `unimarket_attach_incident_file` | `unimarket-incidents`, referencia en `incidents_v1` | Privado, 5 MiB JPEG/PNG; JFIF normalizado. Ruta incidencia/usuario/objeto. Solo reportante sube | `tests/incident-storage.test.mjs`, SQL y Storage real |
| Ver seguimiento/evidencia | GET `/incidents/:id`; `unimarket_incident`, Storage download | Eventos y objeto privado | Reportante o administrador MFA; admin solo evidencia enlazada; tercero denegado | SQL/RLS y Storage real; bytes y autorización de fixtures |
| `#/administracion`, MFA/acceso | GET `/admin/access`; `unimarket_admin_access` y Auth MFA existente | `administrators_v1` | Sin autoasignación. Rol protegido + JWT aal2. Usuario común y admin aal1 denegados | SQL local y sesión MFA real temporal |
| Crear/editar/archivar categoría | POST `/admin/commands`; `unimarket_admin_command` | `categories_v1`, `audit_entries_v1` | Motivo/revisión/clave; archivo conserva historia. GET `/categories` público solo activas | API real CRUD lógico; E2E reintento conserva motivo |
| Moderar publicación/cuenta | mismo command: publication_moderate/account_moderate | `publication_blocks_v1`, membresía y producto existentes, auditoría | No suspenderse a sí mismo ni habilitar correo sin confirmar; dueño no elude restricción | SQL y API real con fixtures, JWT comprador suspendido rechazado |
| Resolver/seguir incidencia | command incident_update | Incidencia + evento + auditoría | Admin MFA, CAS de revisión; no confirma dinero ni altera acuerdos | API real: reportante relee seguimiento actualizado |
| Dashboard / Excel | GET `/admin`, `/admin/report.xlsx`; `unimarket_admin_snapshot` | Conteos de estados + auditoría/categorías | Admin MFA. Métricas sin montos/verificación bancaria; inventarios/exportación acotados a 100 por sección | ZIP/XML local, concordancia MIME/binario y descarga API real |
| Caché al moderar | comando confirmado → invalidateCatalog existente | Generación de caché en memoria | Invalida tras éxito; rutas privadas siempre no-store | Aplicación Jest y regresión de caché conservada |

Archivos de E2E: `tests/e2e/offline/account-vertical.spec.ts`. Los tests de UI interceptan Auth/API/Storage; **no equivalen a navegador contra Supabase real**. El script `scripts/accept-reviews-development.mjs` ejecuta la aceptación independiente de API/Auth/JWT/MFA/RPC/Storage reales, únicamente con activación explícita y destino confirmado.

## SQL aplicado y seguridad

Candidatas nuevas 20261206000200–00800: reviews; conflicto de negocio PT409; autoridad administrativa; incidencias/bucket privado; comandos/admin/auditoría; reservas; reintento con proyección actual. Los archivos 00200/00700 son bases históricas: después de sus upgrades 00300/00800 **no se reaplican las bases**. Cada upgrade compara la definición previa exacta, aborta ante terceros y admite repetición de su propia definición. No se reparó el historial CLI ni se ejecutó un db push indiscriminado. Se preservan las seis candidatas previas.

Auditoría real: diez tablas nuevas con RLS y sin lectura directa de anon/authenticated; doce RPC del lote administración/incidencias/reservas SECURITY DEFINER/search_path vacío; RPC públicas solo categorías/disponibilidad. Valoraciones tienen su auditoría separada. Bucket de incidencias privado, 5.242.880 bytes y MIME JPEG/PNG. No se cambió `unimarket-publications`, políticas ajenas, confirmación de correo ni Auth de usuarios existentes.

La aceptación crea tres cuentas temporales identificadas en metadata y tres acuerdos TEST ONLY. Solo el servidor del test usa credenciales administrativas en memoria para fixtures; todas las operaciones de negocio usan clave publicable + JWT propio. MFA, secreto TOTP y contraseñas nunca se registran. Se eliminan exclusivamente objetos y filas de esos fixtures, previa comprobación de etiqueta; se verifica ausencia de sus usuarios. El historial de seguridad Auth no se purga. No se transfirió dinero.

Registro sanitizado, hashes, checks y resultados vigentes: `docs/qa/supabase-desarrollo-20261206.json`. No se incluyen los manifiestos privados de ejecución ni logs de CLI. Se preservan los intentos fallidos en el área ignorada; solo se acredita la última corrida aprobada con limpieza confirmada.

## Límites que no se cierran por esta entrega

- M03: falta la vertical de ofertas reales (alta/catálogo/solicitud de servicio/tutoría). Las reservas probadas se vinculan al acuerdo existente originado por solicitud de producto; no se inventa un tipo de publicación ni una reseña real. T307/T308 y la aceptación integral M03 quedan abiertas.
- M05: QR del receptor y reporte estructurado completo siguen pendientes anteriores; el comprobante privado y revisión manual sí se comprobaron con ambos actores.
- Avisos de todos los eventos/correo, aceptación de todas las pantallas y usuario administrador operativo siguen pendientes. No se asignó un administrador real.
- No se ejecutó k6 ni se acreditan 2.000 VU/p95/error. No hubo push, CI nueva, Railway, DNS/CDN ni aceptación de producción.

No se marca aplicación completa ni ocho módulos completamente aceptados. La existencia de ocho directorios no sustituye esos criterios.
