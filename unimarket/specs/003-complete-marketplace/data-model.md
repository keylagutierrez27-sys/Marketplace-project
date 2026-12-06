# Modelo incremental 003

No es una afirmación del esquema remoto. Primero auditar metadatos.

- Profile: reutiliza candidata 20261205000200; user_id derivado; name 160, school 80 y description 5000 puntos Unicode, recorte ASCII; correo no público. Avatar requiere bucket privado y referencia autorizada; imagen JPEG/PNG decodificable <=5 MiB, UUID de objeto nuevo, sin sobrescritura.
- Product: conserva esquema/view y siete campos públicos de 002; title 160, description 5000, category 80 y condition_description 200; precio no negativo exactamente representable en centavos antes de redondear; owner/campos protegidos no editables por cliente. Imagen ruta producto/objeto, RPC owner/detach solo si faltan realmente.
- Offer/Slot: servicio/tutoría; propietario; título/descripción/categoría/precio o cotización, modalidad, curso/duración para tutoría; inicio anterior a fin. No afirmar disponibilidad de ejemplo. Datos de acceso separados de catálogo.
- Request/Agreement/Version/Approval: participantes distintos, vendedor derivado; versión positiva; monto decimal validado; términos y plazo requeridos; aceptar corresponde a versión actual. Guardar historial, no reemplazar versiones previas. Estados de pago/entrega/acuerdo separados.
- Receiver/Report/Receipt: receptor privado reutiliza candidata 20261205000200; medios Yape/Plin/Transferencia, holder 160/destination 200; reporte versionado del comprador, revisión exclusiva del receptor con motivo para observación; comprobante privado, sin PIN/claves. Compartir datos solo en acuerdo aceptado.
- Reservation/Reschedule: sesión identificada; confirmación exclusivamente tras pago/ausencia de solapamiento. Propuesta de horario no modifica vigente hasta aceptación de contraparte y validación. No cambiar condiciones económicas sin versión nueva.
- Review/Notice/Incident/Audit: valoración 1–5 y única por autor/acuerdo completado, contraparte derivada; aviso propio con evento/destino; incidencia privada y motivo; auditoría sin secretos.

Campos exactos y restricciones adicionales deben constar en cada SQL candidato y su contrato antes de implementación; estas entidades no autorizan inventar políticas DP pendientes. El modelo remoto existente se conserva.

## Incrementos exactos preparados el 05/12/2026, sin aplicación

- Product.is_available: boolean explícito; RPC unimarket_product_availability(uuid,boolean) deriva propietario de auth.uid, exige membresía y bloquea fila. Ningún DELETE, ningún UPDATE directo concedido. API POST /products/:id/availability; respuesta OwnedProduct acepta disponible/oculto. Proyección pública permanece de siete campos, solo disponibles.
- ProfilePhoto: tabla unimarket_private.profile_photos(user_id UUID PK/FK auth.users, path texto único nullable); path usuario/objeto UUID.jpg|png. Bucket unimarket-avatars privado, 5 MiB, JPEG/PNG. RPC devuelve a público solo foto enlazada de perfil existente/cuenta confirmada/habilitada; el dueño puede leer objetos aún no enlazados para resolver respuesta incierta. Solo dueño habilitado sube; no sobrescritura. Retirar referencia no borra objeto; reemplazar no purga históricos. No se implementa política de retención/purga.
- Notice: tabla unimarket_private.notices(id UUID,recipient_id UUID,request_id UUID,event,created_at timestamptz,read_at nullable); UNIQUE(recipient_id,request_id,event). Eventos exactos request_created/request_accepted/request_rejected. Trigger candidato únicamente para INSERT/UPDATE futuros de solicitudes; sin backfill. RPC own_notices devuelve hasta 100 JSON mínimos propios; read_notice deriva destinatario y marca fecha idempotentemente. Sin correo comercial ni datos P2P.

Los candidatos 20261205000300/00400/00500 son independientes de migraciones activas y artefactos T034. Requieren auditoría de metadatos antes de cualquier aplicación: propietario/ACL efectivos, conflictos, roles y políticas Storage ajenas. Un REVOKE directo no prueba ausencia de privilegios heredados.


## Modelo aplicado en Desarrollo — incremento del 06/12/2026

- `reviews_v1`: UUID, operación, autor/contraparte, estrellas 1–5, fecha; UNIQUE operación/autor. Cliente no fija contraparte ni actualiza la valoración. Promedio/cantidad públicos separados del historial privado.
- `incidents_v1`/`incident_events_v1`: reportante, objetivo autorizado, motivo, estado, revisión, clave idempotente, hasta 10 referencias; historial append-only por RPC. Ruta Storage incidente/usuario/objeto, privado 5 MiB JPEG/PNG. Admin solo lee evidencia enlazada y requiere aal2.
- `administrators_v1`: autoridad protegida sin autoasignación; `audit_entries_v1`: actor/acción/objetivo/motivo/antes/después/clave; categorías con revisión/archivo y restricciones de publicación separadas. No cambia trigger original de productos ni políticas ajenas.
- `tutor_slots_v1`: tutor derivado, inicio/fin timestamptz, activo; duración 15 min–8 h, publicación futura hasta un año. `reservations_v1`: acuerdo único, comprador/tutor derivados, slot/versión, estado, revisión, ubicación, propuesta/autor/estado e historial. No se confirma sin pago y doble aceptación vigentes. `tutoring_attempts_v1`: clave por actor/intención, replay proyecta estado autorizado actual.
- No se equipara este modelo de reserva al `Offer` aún pendiente. La solicitud/acuerdo existente sigue originándose en producto. T307/T308 y aceptación integral M03 continúan abiertos. No se altera una condición económica al reprogramar.

SQL exacto, interfaces y pruebas: docs/qa/modulos-transaccionales-20261206.md. No se marca implementación completa por analogía con los fixtures.
