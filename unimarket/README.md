# UniMarket — API e interfaz local

**Inicio/productos API — 04/12/2026:** la ruta inicial real consulta productos de API/Supabase, con búsqueda/filtros y edición propia preparados. No se acredita integración alojada; foto independiente del campus, oferente/reputación y servicios/tutorías reales siguen pendientes. [Criterios, contratos y pasos SQL](docs/sdd/08-inicio-productos-api.md). No cambia T034 ni aplica candidatas.


**Incremento Auth/Storage — 04/12/2026:** registro público para cualquier correo válido,
confirmación, recuperación PKCE, sesión persistente y fotos JPEG/JFIF/PNG implementados
y verificados **localmente con proveedor interceptado/dobles**. Requiere configuración
Auth/SMTP y revisión/aplicación autorizada de la nueva candidata para funcionar en el
proyecto real; no está aceptado ni desplegado por estas pruebas. [Criterios SDD](docs/sdd/07-registro-publico-storage.md),
[variables/URLs y pasos manuales](docs/architecture/06-auth-publico-storage.md),
[SQL revisable](supabase/candidates/20261204000100_public_registration_storage.sql).
No cambia el historial o estado de T034. Las notas de cuentas solo de prueba inferiores
describen la línea base anterior; la ruta sintética continúa separada del registro real.

**Cierre Sprint 2 local:** conservar Pages/Worker y Supabase; verificar UI,
Worker, CORS y caché sin publicar. Despliegue real, dominio, tokens y GitHub
Secrets quedan para Sprint 3. [Guía de presentación y pendientes reales](docs/sdd/06-cierre-sprint2-local.md).
Trabajar solo en este repositorio; Marketplace-project es documentación Sprint 1.

**Preparación Cloudflare, 2026-12-02:** frontend React/Vite previsto en Pages
(primero pages.dev), API Express única en Workers y Supabase dedicado para
Auth/PostgreSQL/RLS/Storage, sin D1. Hay paquete Worker y pipeline Pages preparados,
pero **ningún despliegue acreditado**. T034 sigue pendiente, F03 failed y corrida
blocked; las puertas de aplicación no se modifican. Véase el
[procedimiento completo Cloudflare/Supabase](docs/deployment/cloudflare-supabase.md)
para variables, pasos GitHub/Cloudflare y límites de la validación local.

Workspace npm con frontend React/TypeScript/Vite y una sola API Express/TypeScript.
El backend es un monolito modular con arquitectura limpia: ocho módulos con
presentación, aplicación, dominio e infraestructura. No hay microservicios.

Durante el plazo inicial, frontend y API corren localmente en la laptop. Auth,
PostgreSQL y Storage usarán un proyecto Supabase dedicado de desarrollo en la nube;
no se usará producción ni el proyecto de otro curso. El entorno requiere red.
**API e interfaz implementadas y probadas localmente; integración del recorrido
con Supabase aún no verificada.** No hay datos de demostración incorporados a la
aplicación ni un proveedor ficticio activado al arrancar.

## Requisitos y comandos

Plan vigente: [primera entrega](specs/002-first-delivery/plan.md), centrada en sesión,
productos y solicitudes; el alcance completo permanece trazado en el backlog. Se ha
preparado [SQL candidato y datos mínimos](docs/architecture/02-datos-mvp.md),
sin aplicarlo al proyecto remoto. `npm run preview:mvp` intenta únicamente dry-run
de CLI v3 en un workspace temporal aislado; no lee archivos privados del repo.
Requiere CLI y variables operativas del proceso SUPABASE_PROJECT_ID,
SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD y confirmación UNIMARKET_TARGET=development.
No se incorporan esas credenciales a .env.example ni al runtime de la aplicación.
No se debe ejecutar un push real sin autorización posterior.

Node 24 y npm 11; Python 3.11 o posterior para validar TOML sin dependencias.
Después de obtener el repositorio, ejecutar `npm ci --ignore-scripts`.
OpenAPI requiere las versiones Python fijadas en tools/openapi/requirements.txt;
para pruebas de navegador, Chromium de Playwright o Edge/Chrome ya instalado.

| Comando | Resultado |
| --- | --- |
| `npm run dev:web` | Vite en `http://127.0.0.1:5173`. |
| `npm run dev:api` | Una API en `http://127.0.0.1:3000`; salud técnica en `/api/v1/health`. |
| `npm run typecheck` | TypeScript de ambas aplicaciones. |
| `npm run check:architecture` | Ocho módulos, cuatro capas y límites de imports. |
| `npm run check:supabase` | Consulta real GET de salud Auth con el cargador del `.env` raíz y precedencia de terminal, sin escribir datos. |
| `npm run check:supabase:config` | Comprobación TOML local sin CLI, Docker ni base de datos. |
| `npm test` | Regresión técnica sin SQL, sin proveedor remoto ni archivo privado de entorno. |
| `npm run test:sql` | SQL de candidata y fixtures exclusivamente en PGlite en memoria; requiere autorización local explícita. |
| `npm run test:docs` | Swagger UI real en navegador local, sin CDN ni llamadas externas. |
| `npm run test:composition` | API única y arquitectura con infraestructura sustituida; sin SQL. |
| `npm run test:jest` | Casos de uso, reglas, routers y adaptadores con dobles; sin SQL ni proveedor real. |
| `npm run test:web-clients` | Clientes/validación web con dependencias inyectadas; sin SQL ni red externa. |
| `npm run test:e2e` | UI local con Auth/API interceptados; no demuestra persistencia remota. |
| `npm run test:ui:running` | Interfaz ya activa en loopback 5173, sin reiniciar Vite; Auth/API interceptados. |
| `npm run test:coverage` | Cobertura backend Jest y LCOV/HTML; umbral pendiente de aprobación. |
| `npm run build` | Artefactos separados frontend/API; un único backend. |
| `npm run verify` | Perfil offline-no-sql: tipos, arquitectura, OpenAPI, Jest/cobertura, UI y builds; no conecta Supabase ni lee entorno privado. |
| `npm run test:cloudflare` | Gates Pages, integridad de cabeceras y CORS Worker, sin servicios. |
| `npm run check:pages:local` | Build Vite temporal fabricado y smoke estático; no publicable. |
| `npm run build:worker` | Bundle Express/Swagger reutilizando el adaptador T062; no despliega. |
| `npm run check:worker:local` | Smoke del paquete en workerd Windows ya disponible, sin sockets ni proveedores. |
| `npm run check:wrangler:local` | Wrangler local temporal en loopback, rutas técnicas y CORS; sin Supabase ni publicación. |
| `npm run demo:sprint2:visible` | UI automatizada visible con Inspector; Auth/API simulados, sin sesión real. |
| `npm run check:k6:worker-local` | Verifica k6 2.4.0 local y su hash; sin Worker/HTTP ni descargas. |
| `npm run check:worker:measurement` | Verifica la fixture de medición en memoria; no ejecuta carga ni genera percentiles. |
| `npm run measure:worker:local` | 1 VU/10 s, máximo 20 GET total, solo Worker loopback y proveedor en memoria. Último intento abortó en setup; no hay latencia válida. Véase [evidencia](docs/testing/evidencias/sprint2-k6-local.md) antes de repetir. |

Usar dos terminales para desarrollo: `npm run dev:api` y `npm run dev:web`.
Abrir `http://127.0.0.1:5173`. El proxy Vite `/api/v1` apunta a la API local.
La interfaz incluye login/logout, crear producto, catálogo/detalle, enviar y
consultar solicitudes, y aceptar para continuar/rechazar. Los cinco campos de
producto, centavos exactos y recorte ASCII se validan también en API y candidata.
T069 permite leer catálogo/detalle sin sesión, con DTO de siete campos y páginas
acotadas. El visitante no recibe owner_id ni datos privados. La API consulta solo
unimarket_public_products con clave publicable; no caché autenticada, HTTP o CDN.
Publicar y solicitar siguen requiriendo cuenta habilitada. La candidata de la
vista fue aplicada y sus metadatos reportados en T034; esto no acredita el
comportamiento funcional de RLS. F03 failed y la corrida sigue blocked.
10000 cuentas registradas es objetivo de diseño, no capacidad medida o concurrencia.
No hay carga de imágenes, filtros, chat o pagos en esta primera entrega.
Login usa Auth real y consulta habilitación a la API; negocio usa adaptadores
con JWT del actor, sin acceso directo desde navegador a tablas de negocio.
Estas acciones necesitan red y el proyecto dedicado preparado. Su comprobación
remota sigue pendiente de T034: F03 failed y la corrida bloqueada se conservan.
No repetir migración, fixtures o pruebas remotas por preparar Pages/Workers.
Los cambios de la candidata/hook requieren su revisión y autorización separadas.
La sesión se mantiene solo en memoria: al recargar se debe iniciar sesión de
nuevo; catálogo y solicitudes se vuelven a consultar. Si falla logout, se limpia
el acceso local y se informa que Auth no confirmó el cierre.
El endpoint de salud no acredita conexión a Supabase ni disponibilidad productiva.
La API escucha en loopback; no se publica ni configura un túnel.

Documentación: `http://127.0.0.1:3000/api/docs` y esquema `/api/openapi.json`.
Swagger UI 5.36.0 está fijada en el workspace API y lockfile; JS/CSS se sirven
localmente. No hay CDN, validador externo, autorización persistida ni Try it out.
predev/prebuild generan el JSON desde el YAML canónico mediante el perfil local;
no se conecta Supabase para abrir la documentación. La adaptación de esos assets
a Workers está verificada localmente en T062; el paquete de despliegue conserva
los assets integrados, sin publicación ni integración Supabase real acreditada.

## Límites y secretos

T027–T032 implementan y prueban código local; no acreditan ACC completos contra
Supabase ni toda la línea base. Los contratos M01/M02/M04 exponen casos reales.
Consultar [migraciones pendientes](supabase/migrations/README.md) y
[configuración local histórica de T02](supabase/README.md). Esa configuración no
describe el proyecto remoto elegido ahora. No se aplica SQL ni se enlaza un proyecto remoto.

## Variables de esta etapa

La plantilla registrable [`.env.example`](.env.example) contiene únicamente nombres
y valores vacíos. El equipo deberá configurar manualmente las variables
del mismo proyecto dedicado de desarrollo, sin publicarlas en Git, logs o capturas:

| Destino | Variables requeridas |
| --- | --- |
| Frontend | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; `VITE_API_BASE_URL` por proceso/build al publicar |
| Backend | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |

En ejecución normal, un cargador explícito lee `.env` en la raíz del repositorio
sin depender del directorio de la terminal. Las variables del proceso tienen
precedencia, incluso si están vacías (en ese caso falla la validación). Solo se
seleccionan los nombres requeridos por cada destino; no se modifica `process.env`.
Vite mantiene `envDir: false` y `envPrefix: []` para evitar la carga automática
de variantes y expone mediante `define` solo la configuración pública seleccionada.
T028 añade `VITE_API_BASE_URL` como variable pública del proceso de build:
en dev se permite `/api/v1` mediante proxy; para publicar debe ser una API HTTPS
aprobada con ruta `/api/v1`, sin credenciales/parámetros ni localhost. La plantilla
incluye ahora su nombre vacío; el build lo recibe del proceso. Pages no utiliza
el proxy Vite. No se modificaron archivos privados.
La API valida sus dos variables antes de escuchar. `PORT` sigue siendo opcional.

Si falta una variable o está vacía, el error identifica su nombre; una URL debe
ser HTTPS de proyecto sin credenciales ni parámetros. No se imprimen valores.
Esta validación no acredita existencia del proyecto, permisos ni autenticidad de
la clave. No se incluye `DATABASE_URL` ni clave privilegiada. Auth web usa SDK;
los adaptadores API crean clientes por JWT. No se elige una conexión SQL directa.

Para usar solo variables inyectadas por proceso, definir `UNIMARKET_ENV_SOURCE=process`.
Ese modo no lee ningún archivo. `npm run verify` lo activa siempre, con datos
sintéticos no válidos como credenciales; no necesita ni consulta el `.env` local.
Dev/build/start normales sí usan el cargador y requieren configuración manual.
Para evitar toda lectura de archivos, en ambas PowerShell definir
`$env:UNIMARKET_ENV_SOURCE='process'` y usar las variables previamente inyectadas
del proyecto dedicado. No copiar valores en logs, comandos compartidos o capturas.
Reiniciar los procesos después de cambiar configuración; Vite incorpora la
configuración pública durante dev/build, no configura retrospectivamente un build.

`.env` y sus variantes permanecen ignorados por Git, excepto la plantilla raíz
`.env.example`. El archivo literal `!.env.example` permanece ignorado y no se usa.
Esta preparación no abre ni modifica esos dos archivos privados existentes.

CI ejecuta la misma verificación sintética con `npm ci --ignore-scripts` sin credenciales,
Docker, migraciones remotas ni despliegue. Preparar YAML no acredita ejecución en
GitHub. Las unitarias comerciales y UI con dobles ya tienen evidencia local;
integración Supabase, E2E remoto y k6 permanecen en sus tareas.

Cloudflare DNS/CDN: **documentado; configuración real pendiente de dominio y
despliegue**. CDN es distinta de caché T05 y no reemplaza Express/PostgreSQL.
Tunnel es una opción separada; no se configura. Destino aprobado: Pages/CDN y
API Express en Workers. T062 acredita viabilidad local; despliegue/CI real e
integración con Supabase siguen pendientes. pages.dev permite comenzar sin
dominio propio; la CDN de estáticos podrá verificarse al publicar.

Para las pruebas UI, si falta Chromium administrado pero existe Edge instalado,
usar `$env:PLAYWRIGHT_CHANNEL='msedge'` antes de `npm run test:e2e`; también se
admite `chrome`. No se descarga navegador automáticamente. El arnés arranca Vite
solo en loopback, inyecta configuración sintética sin leer archivos de entorno
y bloquea/sustituye todas las peticiones externas. No usarlo como demostración de
Supabase real. [Evidencia T027–T032](docs/testing/evidencias/027-032-api-interfaz-local.md).

Referencias: [diseño técnico](docs/architecture/01-diseno-tecnico.md),
[plan](docs/sdd/04-plan-implementacion.md) y [evidencia T02](docs/testing/evidencias/T02.md).
Preparación posterior: [evidencia de variables de entorno](docs/testing/evidencias/configuracion-entorno.md).

## Comprobación de conectividad Auth

`npm run check:supabase` utiliza SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY mediante
el mismo cargador que Vite/API: carga el `.env` raíz por defecto y da precedencia
a las variables definidas en la terminal. No cambia el archivo ni imprime sus
valores. No carga variantes ni el literal `!.env.example`. El modo opcional
UNIMARKET_ENV_SOURCE=process conserva la posibilidad de operar sin archivos.
No se deben pegar valores en comandos compartidos o logs.

Consulta una sola vez `GET /auth/v1/health`, con clave publicable en cabecera
apikey, timeout de 10 segundos y sin seguir redirecciones. Se limita a endpoints
alojados de proyecto bajo supabase.co y claves con formato publicable actual;
no admite claves secretas, JWT heredados ni dominios personalizados en esta etapa.
No muestra URL, clave, respuesta remota ni excepciones de red subyacentes.

Un éxito comprueba acceso a Auth y aceptación de la clave en el endpoint; no
comprueba PostgreSQL, Storage, RLS, sesiones ni que el proyecto sea el dedicado
de desarrollo: esa identidad debe confirmarla el equipo privadamente antes de
inyectar las variables. No se ejecutan migraciones ni operaciones de escritura.
El script devuelve 0 si pasa, 2 ante configuración faltante/inválida y 1 ante
fallo remoto; npm puede normalizar los fallos a 1.

La CI y `npm run verify` conservan ejecución offline: usan check:supabase:config
y pruebas con fetch simulado, sin lanzar la comprobación remota. Evidencia:
[conectividad Supabase](docs/testing/evidencias/conectividad-supabase.md).
