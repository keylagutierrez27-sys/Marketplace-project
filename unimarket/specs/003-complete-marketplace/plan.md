# Plan técnico 003

## Contexto técnico

React/TypeScript/Vite y estilos Tailwind ya instalados, API única Express/TypeScript en ocho módulos/capas, Supabase Auth/PostgreSQL/RLS/Storage. No añadir D1, microservicios, otro Auth ni dependencias innecesarias. Reutilizar infraestructura de 002 y el incremento local 98405cf, presente también sin commit en el árbol fuente. El adaptador Workers se conserva; Railway es destino operativo solicitado, aún sin rama de desarrollo confirmada.

## Constitución

SDD y trazabilidad de todos los RF originales; dominio independiente de proveedores, puertos en aplicación, autorización JWT/propiedad/estado tanto en API como RPC/RLS. No operaciones comerciales con service_role; no cachear sesiones, comprobantes, P2P o enlaces. Migraciones nuevas, transaccionales/no destructivas y auditadas; ninguna modificación de la corrida/historia T034. La autorización actual permite aplicar cambios no destructivos solo tras confirmar Desarrollo. Sin variables/sesión confirmadas: continuar localmente, no escribir remoto.

## Diseño y dependencias

1. Inventario previo y feature 003; matriz 09 como línea base, actualizar con cada bloque.
2. Marca/favicon independiente.
3. Perfil/Storage y retiro de productos: dueños y referencias; no reejecutar SQL grande.
4. Ofertas de servicios/tutorías y horarios: catálogo público mínimo, datos sensibles separados.
5. Solicitudes y acuerdos/versiones/aceptaciones transaccionales; publicar eventos internos persistentes.
6. Receptor/reportes/comprobantes/revisión manual; reserva confirmada solo con pago y disponibilidad bajo bloqueo transaccional. Conservar recepción si conflicto.
7. Cumplimiento/recepción/cierre, calificaciones únicas y avisos propios.
8. Incidencias y administración con rol/MFA verificables; decisiones abiertas bloquean acciones de política, sin asignar privilegios desde cliente.
9. Contratos OpenAPI y frontend usando adaptadores reales; demos aisladas no se convierten en persistencia.
10. Pruebas, auditoría Supabase, validación con fixtures independientes y despliegue de desarrollo. Producción solo después de confirmar servicio/alcance.

## Modelado y reglas

Ver data-model.md y contracts/http.md. Entidades privadas separadas de proyecciones públicas. Toda transición se valida en servidor y en la transacción SQL. Operaciones reintentables incluyen clave por actor/operación, sin deduplicación entre usuarios. Actualizaciones concurrentes usan versión esperada; error preserva estado anterior y no confirma éxito.

## Pruebas y evidencia

Unitarias de invariantes/DTO, HTTP con puertos sustituidos, SQL/RLS en PGlite efímero o PostgreSQL local disponible y E2E agrupados móvil/escritorio; no una E2E por imagen. Mantener verify. Pruebas remotas solo después de verificar destino y acceso, con manifiesto de IDs separado y limpieza exclusiva autorizada. Reportar por separado local, simulado, Supabase real y despliegue observado.

## Herramientas disponibles

`specify --help` y scripts PowerShell .specify disponibles. No existen subcomandos CLI `speckit-implement/plan/tasks`: son guías del agente, no comandos de terminal inventados. Se usan resolve-template, setup-plan, setup-tasks y check-prerequisites reales; sin instalar herramientas. No hay extensions.yml/hook registrado al iniciar. .specify/feature.json apunta al incremento 003; 002 conserva su ubicación/historia.
