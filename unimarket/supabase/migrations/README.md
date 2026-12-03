# Migración candidata del MVP acotado

Actualización: 25 de noviembre de 2026. T02 solo preparó estructura. La solicitud
actual autoriza preparar SQL y vista previa del recorte, **no aplicarlo remotamente**.

Candidata: [20261125000100_product_purchase_requests.sql](20261125000100_product_purchase_requests.sql).

Incluye membresía de prueba M01, productos M02, solicitudes M04, índices, RLS,
privilegios por columna y triggers para participantes/decisión. No incluye cuentas
Auth, semillas, buckets, perfiles personales, pagos, acuerdos ni tutorías.

Especificación y límites: [datos mínimos](../../docs/architecture/02-datos-mvp.md).
Plan: [día y medio](../../docs/sdd/04-plan-implementacion.md).
Evidencia: [MVP acotado](../../docs/testing/evidencias/mvp-acotado.md).

## Estado

- Preparada y probada en PostgreSQL efímero local con identidades sintéticas.
- No aplicada al proyecto Supabase. Ninguna tabla/política remota creada aquí.
- Intento de vista previa remota bloqueado: Supabase CLI no disponible.
- Pendientes: completar dry-run real y revisión, autorización de aplicación y
  pruebas reales de integración API/Auth/PostgreSQL.

`npm run preview:mvp` solo permite CLI v3 con --dry-run y destino remoto explícito
dedicado de desarrollo. Usa copia temporal de configuración/migración; no descubre
.env ni !.env.example del repositorio. Credenciales CLI solo por proceso, sin
valores en logs ni argumentos de contraseña. No configura link ni ejecuta push real.
No confundir la prueba local con un dry-run remoto completado.

Antes de aplicar se debe revisar el esquema remoto existente, propiedad de las
funciones, habilitación de usuarios y política de catálogo autenticado. No se
modifica ni rellena .env para realizar estas comprobaciones. Las migraciones
restantes del alcance original permanecen diferidas.
