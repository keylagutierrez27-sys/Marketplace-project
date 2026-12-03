# T052 — evidencia documental del contrato de caché

Fecha: 2026-11-25. Única tarea ejecutada: **T052**.
Dependencia T044 completada. Checklist requirements.md: 16/16 PASS.

Se seleccionó como siguiente pendiente con dependencias satisfechas: T005
requiere acceso operativo aún no acreditado; T007 depende de T006 y T045,
T046 de T027 y T045. T052 depende únicamente de T044 y no requiere resolver
SQL-R01–R04 para documentar la estrategia ya aprobada. No se reintentaron CLI,
preview o servicios. T062 permanece parcial; no se eligió como tarea completada.

## Aceptación y resultado

**Contrato completado**, no caché implementada:
[contracts/cache.md](../../../specs/002-first-delivery/contracts/cache.md).
Se añadió enlace desde [ADR-11](../../architecture/03-cloudflare-ci-cache.md).

El documento concreta orden JWT/habilitación antes de lookup, proyección común
disponible, claves por entorno/proyecto/DTO/recurso, revalidación por JWT/RLS
sin privilegios, TTL máximo 15 s, límites 100 entradas/10 MiB, generación,
invalidación tras persistir y cambios externos. Registra fallos sin stale,
separación de CDN/API y casos futuros de ACC-S2-05–08. Sin updated_at/version,
releer/comparar proyección autorizada; no se añade SQL para resolver coherencia.

S2-D01 se mantiene resuelto documentalmente; no se abre SELECT anon ni se pide
aprobación de catálogo público. No se resuelven política de moneda/trim/precisión,
aprobación SQL, infraestructura distribuida o destino Workers. T053 conserva
dependencia T018 y T054 sus puertas de integración: no se inició ninguna.

## Verificaciones realmente realizadas

- Prerrequisitos Spec Kit: funcionalidad activa `002-first-delivery`.
- Revisión de tareas/dependencias, checklist y fuentes ADR-11/spec/modelo/HTTP/
  constitución, con contexto vigente de plan, investigación y quickstart.
- Inspección documental: cobertura de todas las obligaciones de T052 y cuatro
  ACC-S2 de caché; coincidencia de DTO, TTL y límites con las fuentes.
- Verificación de enlaces locales de contrato/evidencia y enlace desde ADR-11.
- Comparación de hashes de fuentes preservadas y SQL, y comparación de tareas:
  solo T052 cambia de pendiente a completada; se conservan 65 IDs.
- Sin hooks before/after: `.specify/extensions.yml` ausente. Git/ignores revisados;
  no se necesitan nuevos patrones por un cambio exclusivamente documental.

No se ejecutaron pruebas unitarias, integración, E2E, carga ni mediciones de caché:
no existe implementación nueva en esta tarea. No se ejecutaron SQL, migraciones,
CLI Supabase, preview o navegador, ni se conectó un servicio. No se instalaron
paquetes, escribió código ni abrieron archivos privados `.env` o literal protegido.

Cambios: contrato nuevo, enlace ADR-11, esta evidencia y registro T052 en tasks.md.
Spec/plan/backlog/modelo/HTTP/constitución/SQL y manifiestos conservados. Los
54 RF/29 HU/54 CA y 47 RF posteriores no cambian. T052 no acredita cumplimiento
de ACC-03/07/08/20 ni ACC-S2-05–08. **Parada tras esta única tarea.**
