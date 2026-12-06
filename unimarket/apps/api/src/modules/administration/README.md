# M08 — Administración protegida

Dominio/aplicación/infraestructura/presentación conectados. Rol en tabla privada sin grants de cliente y JWT firmado `aal2`; no existe endpoint para autoasignarse administrador. No se asignó ningún administrador real. La aceptación utilizó un rol y MFA temporales de fixture, retirados al terminar.

API: GET `/categories` público; GET `/admin/access`, GET `/admin`, POST `/admin/commands`, GET `/admin/report.xlsx` privados. UI `#/administracion` usa Auth/MFA existentes.

Categorías: alta, edición y archivo/reactivación conservando historial. Moderación de publicaciones/cuentas con motivo y auditoría antes/después; no se puede suspender a sí mismo ni habilitar una cuenta sin correo confirmado. Un trigger adicional impide al propietario reactivar una publicación restringida. Levantar restricción no publica automáticamente. Escritura exitosa invalida la generación de caché existente.

Incidencias: seguimiento con revisión optimista e historial, sin alterar pagos. Métricas son conteos por estado; no acreditan transferencias bancarias. Inventarios y Excel limitados a 100 filas por sección; métricas totales. Excel es OOXML .xlsx con cadenas inline (no fórmulas), sin dependencia nueva.

SQL 20261206000400 y 00600, comprobado con PostgreSQL aislado y actores/MFA reales en Desarrollo. Evidencia: `docs/qa/supabase-desarrollo-20261206.json`. Sin despliegue ni alta administrativa real.
