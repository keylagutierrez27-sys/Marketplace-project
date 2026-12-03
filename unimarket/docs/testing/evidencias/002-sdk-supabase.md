# T002 — SDK Supabase fijado para web/API

Fecha: 2026-11-25. Única tarea ejecutada en esta intervención: T002.
Dependencia T001 completada y documentada en [preparación](002-preparacion.md).
Checklist requirements.md: 16/16, sin cambiar marcadores.

## Aceptación y alcance

**Completada:** SDK compatible incorporado como dependencia runtime exacta en
ambos workspaces, lockfile actualizado y resolución/importación/tipos comprobados.
No se implementaron clientes, autenticación ni operaciones de negocio. El SDK
instalado no acredita conexión a Supabase ni compatibilidad en Workers.

| Archivo | Cambio |
| --- | --- |
| apps/web/package.json | @supabase/supabase-js = 2.118.0, sin rango. |
| apps/api/package.json | Misma dependencia exacta; Express 5.3.0 conservado. |
| package-lock.json | Declaraciones de ambos workspaces y 13 entradas nuevas con integridad; ninguna versión previamente fijada cambió. |

La metadata local del paquete declara Node >=22.0.0; el entorno usa Node24 y el
proyecto conserva TypeScript 5.9.3. Los subpaquetes Auth, Functions, PostgREST,
Realtime y Storage quedan en 2.118.0; se añaden phoenix 0.4.5, iceberg-js 0.8.1 y
copias requeridas de tslib 2.8.1. Los requisitos de motor declarados son compatibles
con Node24. No se instalan Jest, Playwright ni herramientas Workers.

## Comandos y resultados reales

```text
npm view --offline @supabase/supabase-js@2.118.0 version engines dependencies --json
npm install --offline --ignore-scripts --no-audit --no-fund --engine-strict --save-exact --save-prod @supabase/supabase-js@2.118.0 --workspace @unimarket/web --workspace @unimarket/api
npm ls @supabase/supabase-js --workspaces --depth=0 --offline
npm run typecheck
node scripts/check-architecture.mjs
```

| Comprobación | Resultado |
| --- | --- |
| Metadata y motor | Versión/engines/dependencias verificadas desde caché local. La consulta inicial en sandbox devolvió ENOTCACHED; con permiso fuera del sandbox funcionó offline. |
| Instalación | Correcta: 13 paquetes añadidos desde caché, con scripts/auditoría/funding desactivados y engine-strict. Se requirió permiso para usar la caché fuera del sandbox; no se habilitó red. |
| Resolución | npm ls muestra 2.118.0 en web y API, deduplicado. |
| Typecheck del proyecto | Web y API correctos, salida 0. |
| Typecheck específico del SDK | Programas TypeScript virtuales bajo la configuración real de cada workspace importaron createClient y SupabaseClient; cero errores, noEmit, sin archivos de prueba emitidos ni clientes creados. |
| Importación sin conexión | Dos comprobaciones Node por stdin, una en cada workspace: import del SDK correcto, createClient es función y no se invocó. Guardas sobre fetch/WebSocket/http/https/net/tls registraron cero intentos de red. |
| Arquitectura | Ocho módulos, 32 capas y diez archivos TypeScript revisados; sin nuevas dependencias SDK en dominio ni código de aplicación. |
| Lockfile | Comparación estructural: solo apps/web y apps/api cambiaron entre las entradas previas; las otras entradas se conservaron. Trece entradas nuevas con integrity. |
| Integridad de aplicación | Hashes sin cambios de package.json raíz, cargador, app.ts/server.ts, Vite, SQL candidato y backlog. |

Los programas virtuales y las guardas se ejecutaron por stdin, sin añadir pruebas
de negocio ni invocar configuración real. No se llamaron métodos Auth, consultas
REST, sockets externos o constructores de clientes. La configuración existente
sigue sin efectos al importarse y permanece sin modificar.

## Estado y límites

T002 se marca completada solo por estos criterios técnicos; sus ACC-01/02/20 son
trazas de soporte, no funcionalidades aprobadas. T003 y las demás tareas no se
inician. T005/T006/T034 permanecen pendientes. T062 permanece sin marcar y su
prueba de Workers no se repitió; ahora deberá incluir esta versión fijada del SDK
en una revisión posterior. La evidencia anterior de T062 describe su inventario
en aquel momento, no una validación de esta dependencia nueva.

No se abrió, leyó, modificó ni imprimió .env o !.env.example. Solo se consultaron
sus reglas de exclusión por metadata Git. No se ejecutaron npm test, verify,
check:supabase o preview:mvp: incluyen SQL o conexiones fuera de esta tarea.
No se ejecutó SQL ni se conectó servicio externo alguno.

Traza de soporte: RF-03→HU-02→CA-03, RF-06→HU-03→CA-06,
RF-10→HU-06→CA-10 y RF-32→HU-17→CA-32. Se conservan Node24/TypeScript,
workspaces, monolito modular, capas y los 47 RF posteriores del backlog.
