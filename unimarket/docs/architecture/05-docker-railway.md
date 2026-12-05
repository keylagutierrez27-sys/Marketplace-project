# Preparación de producción Docker para Railway

Estado: preparación local, no desplegado. T034/RLS e integración/aceptación completas pendientes. No se ejecutaron SQL, migraciones, conexiones Supabase ni cambios de la corrida histórica.

La usuaria eligió Railway. Este paquete permite una alternativa de alojamiento: una imagen Linux con React/Vite compilado y la misma API Express en un único servicio HTTP. Conserva el monolito modular y las capas; no introduce D1, una base local ni microservicios. Pages/Workers sigue siendo la estrategia Cloudflare documentada; esta alternativa no acredita ese despliegue ni ejecuta el adaptador Workers dentro de Node.

## Construcción y arranque

`Dockerfile` usa etapas separadas de validación OpenAPI, dependencias, compilación y runtime. La imagen final contiene JavaScript compilado, frontend estático, Swagger local y dependencias de producción de la API. Ejecuta como `node`, escucha `0.0.0.0:$PORT` y gestiona SIGTERM. No usa Vite dev, volúmenes de desarrollo, semillas ni migraciones. `.dockerignore` utiliza una lista de inclusión y excluye archivos de entorno y artefactos T034. No se han descargado ni construido las imágenes; los tags de imagen deben fijarse por digest y auditarse antes de liberar una versión.

El frontend y `/api/v1` comparten origen HTTPS. No se necesita habilitar CORS global para esta topología. `/api/docs` sirve Swagger; las rutas API desconocidas conservan su error API, sin devolver el HTML de la SPA. Solo `/assets` admite caché pública inmutable; HTML y API usan `no-store`. Sesiones, solicitudes, pagos, comprobantes y enlaces privados no se publican como assets ni se cachean.

## Variables en Railway

Crear manualmente en el servicio → **Variables → New Variable**, sin pegar archivos `.env`, sin subir claves al repositorio y sin compartirlas por chat:

| Nombre | Momento | Valor a obtener |
|---|---|---|
| `VITE_SUPABASE_URL` | build, pública | URL HTTPS del proyecto aprobado |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | build, pública | Clave **publicable**, nunca secret/service_role |
| `VITE_API_BASE_URL` | build, pública | `https://<dominio-real-del-servicio>/api/v1` |
| `SUPABASE_URL` | runtime | Misma URL de proyecto aprobada |
| `SUPABASE_PUBLISHABLE_KEY` | runtime | Clave publicable del mismo proyecto |
| `UNIMARKET_ENV_SOURCE` | runtime | `process` (también fijado en la imagen) |
| `NODE_ENV` | runtime | `production` (también fijado en la imagen) |
| `PORT` | runtime | Railway lo proporciona; alternativamente configurar `8080` y el puerto destino igual |

El bundle Vite expone las tres variables `VITE_*`: son configuración pública y requieren reconstrucción cuando cambian. Los `ARG` del Dockerfile se limitan a ellas. **Ningún secreto debe pasarse por ARG**. La API actual usa JWT del usuario y clave publicable para respetar RLS; no requiere una clave privilegiada. Si una futura función necesita un secreto, debe usar variables selladas del servicio y código exclusivamente backend; no incorporarlo al frontend, imagen, comandos ni logs. No agregar DATABASE_URL o credenciales de migración.

## Pasos de publicación a realizar por la operadora

1. Revisar este diff y completar la validación real de T034 antes de aceptar el producto como integrado. Un empaquetado de producción no demuestra seguridad funcional.
2. En Railway crear un proyecto y **servicio vacío**, configurar variables y evitar desplegar automáticamente antes de revisarlas. Conectar el repositorio correcto cuando el cambio revisado esté publicado; aquí no se hizo commit ni push.
3. Configurar **Root Directory `/unimarket`** en el repositorio integrado. El contexto debe contener su `package-lock.json` y `Dockerfile`. Seleccionar Dockerfile; no definir build/start command alternativo: usar su `CMD`.
4. En **Settings → Networking → Public Networking**, generar el dominio del servicio. Copiarlo a `VITE_API_BASE_URL` con HTTPS y `/api/v1` antes de la build definitiva. Si la plataforma exige un primer despliegue para generar dominio, ese despliegue no será una aceptación funcional; reconstruir con el dominio definitivo.
5. Configurar healthcheck `/api/v1/health`. Es liveness técnica: no consulta Supabase ni demuestra integración. Mantener una única réplica inicialmente; la caché actual es de proceso y no coordina múltiples réplicas.
6. No asociar volumen, base de datos Railway ni comandos de predeploy/migración. Revisar el coste/plan y aprobar el despliegue manualmente en Railway.
7. Después de una publicación autorizada: comprobar HTTPS, recarga de rutas SPA, Swagger, catálogo y Auth con cuentas sintéticas autorizadas. Configurar las URLs permitidas de Auth para el dominio real mediante una operación separada revisada. No declarar completados Storage, pagos, servicios o tutorías: sus recorridos ampliados siguen siendo demostrativos donde el SDD lo indica.

## Evidencia y límites locales

Resultado local del 04/12/2026: `node --test tests/docker-production.test.mjs`, **5 aprobadas, 0 fallidas**; `node --check docker/server.mjs`, salida **0**. No son una build Docker ni prueba HTTP del contenedor. En esta revisión no se encontró `docker` en PATH ni Docker Desktop en su ruta habitual; no se instaló nada. Quedan pendientes build Linux, arranque y smoke del contenedor, escaneo de imagen, digest de bases, conexión real, aceptación RLS, límites de recursos y publicación. No se modificaron tareas ni se afirmó producción lista/segura por esas comprobaciones.

Fuentes: [Docker: argumentos y secretos](https://docs.docker.com/build/building/variables/), [Railway: Dockerfiles](https://docs.railway.com/builds/dockerfiles), [Variables](https://docs.railway.com/variables), [Monorepos](https://docs.railway.com/deployments/monorepo). La configuración sigue el contrato actual de `config/environment.mjs`, `apps/web/vite.config.ts` y la composición Express existente.


## Desarrollo local contra la API HTTPS — corrección CORS 2026-12-04

La topología anterior de mismo origen sigue siendo el valor predeterminado. Si Vite local llama directamente a Railway, la petición GET /api/v1/session con Authorization/JSON requiere preflight. Se añade una excepción **opt-in solo para un servicio de desarrollo**, sin habilitar CORS de producción ni modificar Supabase.

Variables nuevas de runtime del servicio API de desarrollo (no variables VITE ni build args):

| Variable | Configuración del caso confirmado |
|---|---|
| UNIMARKET_DEPLOYMENT_ENV | development |
| UNIMARKET_DEV_CORS_ORIGINS | http://127.0.0.1:5173 |

La segunda admite una lista separada por comas de hasta cinco orígenes loopback exactos, con puerto; sin wildcard, rutas, credenciales ni parámetros. localhost y 127.0.0.1 son orígenes distintos y no se permiten implícitamente. Si hay lista pero la primera variable no es development, el proceso se detiene. No activar estas variables en un servicio realmente productivo. NODE_ENV=production del build Docker no identifica por sí solo si el servicio es el entorno dedicado de desarrollo; debe confirmarlo la operadora. El texto production en un dominio generado tampoco lo demuestra.

Middleware en composición bajo /api/v1, antes del parseo/routers/Auth; preflight permitido 204, orígenes desconocidos 403, métodos GET/HEAD/POST/PATCH y solo Authorization/Content-Type. Respuesta con origen exacto, Vary y no-store; sin Access-Control-Allow-Credentials. CORS no reemplaza Auth/RLS. Sin configuración no se añaden cabeceras CORS, y se conserva la aplicación del mismo host detrás de TLS. Assets y adaptador CORS Workers no cambian.

[Diagnóstico y evidencia](../testing/evidencias/cors-desarrollo-2026-12-04.md). Requiere publicar el código revisado en el servicio de desarrollo y configurarlo allí para cambiar la respuesta remota; este trabajo no hace commit/push ni redeploy. No se cambia la validación HTTPS de VITE_API_BASE_URL.
