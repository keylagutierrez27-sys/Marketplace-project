# Verificación y ejecución

Desde E:\Marketplace-project-publication\unimarket. No instalar dependencias ni leer .env para el agente. Para ejecución real, operadora configura variables localmente sin compartir valores; confirmar proyecto dedicado antes de cualquier consulta/escritura.

- Inventario: `node scripts/audit-e2e-coverage.mjs`.
- Regresión: `npm run verify` (proveedores sustituidos, HTTP de loopback; sin aceptación remota).
- API y web: scripts existentes `npm run dev:api` y `npm run dev:web`, cuando esté disponible su configuración válida. No usar demo como integración real.
- Spec Kit: scripts .specify/scripts/powershell con SPECIFY_FEATURE_DIRECTORY apuntando a este directorio; no comandos ficticios. setup-plan conserva plan existente.
- Despliegue: bloqueado hasta confirmar servicio/rama de desarrollo y root `/unimarket`; no cambiar variables de producción.
