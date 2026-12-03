# T001 — revisión de preparación local

Fecha: 2026-11-25. Funcionalidad: specs/002-first-delivery. Alcance ejecutado:
solo revisión local de T001, sin conexión comercial ni ejecución de SQL.

## Criterio, dependencias y resultado

T001 no tiene dependencias. Exige revisar Node/npm, scripts, proxy y cargador;
registrar disponibilidad/responsables/modo process; comprobar nombres mediante
configuración sintética y exclusión Git sin leer archivos privados.

**Resultado: revisión técnica completada.** No significa Supabase conectado,
calendario confirmado ni permisos para T005/T006/T034.

| Comprobación | Evidencia observada |
| --- | --- |
| Node/npm | Node v24.19.0 y npm 11.17.0, dentro de los rangos Node24/npm11 de package.json. |
| Scripts | dev:web/dev:api, typecheck, build y verificaciones existen. No se ejecutaron check:supabase, preview:mvp, test o verify. |
| TypeScript | npm run typecheck revisó web/API sin errores. |
| Proxy local | Vite 127.0.0.1:5173, strictPort; /api/v1 → Express 127.0.0.1:3000. Es proxy de desarrollo, no de Pages. |
| Cargador | Importación sin lectura de archivos; modo process selecciona únicamente nombres permitidos. El modo file predeterminado no se invocó. |
| Configuración sintética | Validación web/API correcta y ausencia de variables rechazada; se inyectó un lector prohibido como espía: cero llamadas. No se imprimieron valores. |
| Frontera pública | publicEnvironmentDefinitions solo devuelve los dos nombres VITE permitidos actuales; no variables backend. |
| Git | .env y el archivo literal !.env.example están ignorados y no registrados; .env.example es registrable. Se comprobó metadata, sin leer esos archivos privados. |
| Generados | node_modules/dist/coverage ya están ignorados; dist del spike también. No fue necesario modificar .gitignore. |
| Arquitectura | Check existente: ocho módulos, 32 capas, diez archivos TypeScript revisados; sin funciones comerciales nuevas. |

Nombres actuales, sin valores: frontend VITE_SUPABASE_URL y
VITE_SUPABASE_PUBLISHABLE_KEY; backend SUPABASE_URL y
SUPABASE_PUBLISHABLE_KEY. UNIMARKET_ENV_SOURCE=process evita el archivo privado.
VITE_API_BASE_URL pertenece al trabajo futuro de T063, no se añade en T001.

## Disponibilidad y responsables registrados

El plan contempla una persona implementadora, sin identidad personal asignada en
las fuentes. Su dedicación neta diaria no está confirmada. Operador del proyecto
Supabase y revisor/autoridad de cambios remotos tampoco están identificados por
nombre en la documentación revisada. Se registran como **pendientes de confirmar**;
no se inventan responsables, horas ni aprobación de calendario. Esto no impide
terminar la revisión técnica de T001 y no cierra ninguna puerta remota.

## Comandos y límites

- node --version; npm --version.
- npm run typecheck.
- node scripts/check-architecture.mjs.
- Comprobación Node por stdin: importó config/environment.mjs y fixtures sintéticos, validó web/API y faltantes, verificó nombres públicos y cero llamadas al lector.
- git rev-parse --git-dir; git check-ignore --no-index con rutas privadas, ejemplo y generados; git ls-files --error-unmatch para comprobar que los dos archivos privados no están registrados. El código no cero de las rutas ausentes/registrables es esperado.

La aserción automatizada de metadata Git requirió repetir fuera del sandbox con
permiso porque Node no podía iniciar Git; el reintento pasó. No fue un fallo de
las reglas de exclusión ni se leyó contenido de archivos privados.

No se ejecutó el suite completo porque incluye SQL efímero y esta intervención
prohíbe ejecutar SQL. No se abrió, leyó, modificó ni imprimió .env o !.env.example.
No se instalaron paquetes ni se cambiaron scripts/configuración de aplicación.

Traza de soporte: ACC-02/03/20; RF-03→HU-02→CA-03,
RF-06→HU-03→CA-06, RF-10→HU-06→CA-10, RF-32→HU-17→CA-32.
No se declara ninguno de esos criterios funcionales aprobado por esta revisión.
