# T007 — fundamento HTTP y cliente por petición

Fecha: 2026-11-26. Resultado: **completada localmente**, sin rutas comerciales.
Dependencias: T006 completa como revisión de políticas (no aprobación para
aplicar la candidata) y T045 completa. Checklist requirements.md: 16/16 PASS,
sin cambios. Skill utilizado: speckit-implement, limitado a la instrucción del
solicitante. Hooks before/after ausentes: `.specify/extensions.yml` no existe.

## Alcance y trazabilidad

Soporte ACC-02 y ACC-20: RF-03 → HU-02 → CA-03, RF-06 → HU-03 → CA-06,
RF-10 → HU-06 → CA-10, RF-32 → HU-17 → CA-32. Esta infraestructura no acredita
sesión verificada, habilitación, RLS real o cumplimiento funcional de esos CA.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF no se modificaron.

| Artefacto | Implementación y evidencia |
|---|---|
| `apps/api/src/shared/infrastructure/supabase-client.ts` | Fábrica con configuración explícita y JWT por petición, sin cargar entorno, singleton ni sesión mutable compartida. Acepta claves modernas sb_publishable_ y rechaza claves secretas/legacy no verificadas; no comprueba validez remota. persistSession/autoRefreshToken/detectSessionInUrl desactivados. Transporte/fábrica inyectables. |
| `apps/api/src/shared/presentation/http-errors.ts` | Middleware no-store, 404 y traducción de errores con códigos/mensajes estáticos y campos permitidos sin valores. JSON mal formado/excesivo produce 400. Errores inesperados 500; fallo de proveedor 503; credenciales inválidas explícitas 401. No se traduce todo error SQL a conflicto. |
| `tests/helpers/http-harness.mjs` | Express aislado: JSON, no-store, fábrica de router bajo /api/v1, puertos inyectados y errores comunes. Sin importar composition/app, servidor, entorno privado ni cliente Supabase. Listener efímero en loopback cerrado en finally, incluso ante fallo del callback. |
| `tests/http-foundation.test.mjs` | Suite Jest: fábrica doble y SDK real con fetch doble que devuelve respuestas sintéticas, dos actores concurrentes sin sesión compartida, errores/configuración seguros, router técnico asíncrono, JSON/404 y cierre de listener. Ninguna ruta de negocio falsa ni proveedor real. |

El bearer proporcionado no se considera identidad verificada: M01 deberá invocar
Auth y comprobar membresía en su tarea. La composición final tampoco se modifica.
Los módulos conservan sus límites; estas utilidades no incorporan reglas de negocio.
Las fábricas comerciales reales se incorporarán en sus tareas y usarán el harness
con puertos dobles; T027 no es prerrequisito de sus pruebas HTTP.

## Verificaciones ejecutadas

| Comando/comprobación | Resultado observado |
|---|---|
| `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks` | Funcionalidad activa 002-first-delivery. |
| `npm run test:jest` | Primera ejecución: 25/25. Tras ampliar casos Auth 400/403/desconocido: **28/28**, 2 suites; 25 pruebas de fundamento y 3 de bootstrap. Compila API y fixture TS, sin SQL. |
| `npm run typecheck` | Web y API correctos. |
| `npm run check:architecture` | 8 módulos, 32 capas, 12 archivos TS; correcto. |
| `node --test tests/architecture.test.mjs` | El sandbox impidió spawn: EPERM, antes de ejecutar los casos. |
| `node --test --test-isolation=none tests/architecture.test.mjs` | **3/3** correctas, sin proceso hijo. |
| `git check-ignore .env` / `.env.example` | Archivo privado ignorado; plantilla no ignorada. Solo rutas, sin abrir contenido. |
| Hash SHA-256 de candidata | Sin cambio: 62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708. |

Jest emite la advertencia esperada de VM Modules experimental en Node; no hay
fallos ni snapshots. No se instala ningún paquete. No se ejecutan npm test/verify
porque incluyen SQL efímero y la instrucción actual prohíbe ejecutar SQL.

## Límites y parada

Solo dobles y HTTP de loopback. Sin conexión Supabase, CLI, migraciones, consultas,
datos reales, archivos privados de entorno, navegador o despliegue. Los errores de
proveedor se simulan; no se registra salida remota. No se acredita Workers con
estas pruebas de Node. T034/T062 permanecen pendientes y no se avanza a T008.

T006 registra políticas aprobadas en [002-revision-sql.md](002-revision-sql.md).
La candidata sigue necesitando correcciones/verificaciones antes de aplicación;
la salida filtrada de T005 no confirmó detalle del plan ni historial remoto.
