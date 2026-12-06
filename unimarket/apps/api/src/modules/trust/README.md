# M06 — Reputación e incidencias

Implementación en dominio/aplicación/adaptadores Supabase/rutas Express. `public.ts` exporta contratos; composición en `apps/api/src/composition/app.ts`.

- Valoración única por participante/acuerdo completado, contraparte derivada, entero 1–5; promedio público sin publicar autores ni acuerdos.
- Incidencia idempotente sobre acuerdo propio/publicación/perfil autorizado; seguimiento con revisiones, motivo e historial. Reportante y administración MFA acceden al detalle.
- Evidencias privadas: `unimarket-incidents`, 5 MiB JPEG/PNG; cliente normaliza JFIF. Ruta `incidencia/usuario/objeto.ext`. Solo reportante sube; administrador lee únicamente referencias enlazadas. Sin DELETE/UPDATE Storage ni borrado de historial.
- API: `/profiles/:id/reputation`, `/agreements/:id/review`, `/incidents`, `/incidents/:id`, `/incidents/:id/evidence`.
- SQL: candidatas 20261206000200–00300 y 00500; autoridad 00400. Aplicadas únicamente en Desarrollo. 00300 migra conflictos de negocio de valoración a PT409; no reejecutar 00200 después de esa actualización.

Pruebas: `tests/trust-reviews.test.mjs`, `tests/new-modules.test.mjs`, `tests/review-sql.test.mjs`, `tests/incident-sql.test.mjs`, `tests/incident-storage.test.mjs`, E2E agrupadas `account-vertical.spec.ts`; aceptación real en `docs/qa/supabase-desarrollo-20261206.json`. No certifica correo ni producción.
