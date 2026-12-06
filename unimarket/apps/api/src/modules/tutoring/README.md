# M03 — Disponibilidad y reservas vinculadas a acuerdos

Dominio/aplicación/adaptador Supabase/router Express y React conectados a RPC. UI privada `#/reservas` y sección de sesión dentro del acuerdo `#/acuerdos/<uuid>`.

Publicar/retirar disponibilidad propia; consultar hasta 100 horarios futuros; comprador solicita una reserva por acuerdo vigente aceptado por ambos. Confirmación exige pago recibido manualmente, misma versión aceptada y ausencia de solapamiento. Bloqueo de operación + advisory lock por tutor serializan confirmaciones; conflicto conserva el hecho económico.

Lugar presencial o enlace HTTPS Meet/Zoom solo se proyecta a participantes de reserva confirmada/pago recibido/acuerdo vigente no cancelado. Tutor lo registra. Propuesta de reprogramación conserva horario vigente hasta aceptación de contraparte; un conflicto mantiene la reserva anterior y el pago. Las condiciones económicas permanecen en el acuerdo.

SQL `20261206000700_tutoring.sql` aplicado a Desarrollo. API `/tutoring/availability?provider_id=...`, `/tutoring`, `/tutoring/:id`, `/tutoring/commands`. Todas no-store. Disponibilidad pública no revela datos de acceso.

Límite importante: los acuerdos existentes nacen de solicitudes de productos. Este incremento acredita el protocolo de reservas sobre esos acuerdos; NO crea por equivalencia una oferta persistente de servicio/tutoría. Catálogo/alta de ofertas y su enlace nativo a solicitudes siguen pendientes T307/T308. No se muestran ofertas sintéticas como reales. No se declara M03 completo mientras falte esa vertical.

Pruebas: `tests/tutoring-sql.test.mjs`, `tests/new-modules.test.mjs`, `account-vertical.spec.ts`; aceptación real concurrente registrada en `docs/qa/supabase-desarrollo-20261206.json`.
