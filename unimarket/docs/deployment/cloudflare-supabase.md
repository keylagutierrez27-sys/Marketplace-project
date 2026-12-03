# UniMarket: preparación Pages + Workers + Supabase

**Prioridad vigente, 2026-12-02:** Cloudflare local pertenece a Sprint 2;
publicación, dominio, tokens y GitHub Secrets se ejecutarán en Sprint 3, no ahora.
Los pasos operativos inferiores son preparación futura. Wrangler 4.170.0 ya está
instalado/fijado localmente; el proyecto vacío unimarket-development, rama main y
URL `https://unimarket-development.pages.dev/` fueron reportados por la usuaria,
sin despliegue. No se verificó remotamente ese alta. No recrear el proyecto ni
solicitar secretos por chat. [Cierre local](../sdd/06-cierre-sprint2-local.md).

Estado 2026-12-02: **preparado localmente, no desplegado**. No se ha conectado
GitHub/Cloudflare ni modificado Supabase. T034 sigue pendiente, F03 failed y
corrida blocked; no se reanuda ni se cambian sus puertas. Preparar/publicar
estáticos no demuestra que el recorrido comercial funcione remotamente.

## Arquitectura y artefactos

React/Vite → API única Express en Workers → Supabase Auth/PostgreSQL/RLS.
Auth del navegador usa el SDK Supabase y su clave publicable. El negocio usa
la API con JWT del actor; no usa una clave privilegiada para evitar RLS.
Supabase mantiene Storage, sin buckets ni funcionalidad de archivos nueva.
Se conservan ocho módulos y cuatro capas, sin D1, microservicios o nueva base.

| Destino | Preparación | Límite actual |
|---|---|---|
| Pages | `apps/web/dist`, build release del mismo SHA tras CI; primera URL pages.dev | Proyecto, variables, permisos y publicación reales pendientes |
| Worker Express | `deploy/cloudflare/worker.ts`, reutiliza `spikes/t062-workers/application.ts`; bundle `apps/api/dist-worker/index.mjs` | workerd local verificado; integración real Supabase y despliegue pendientes |
| Entorno Worker | Bindings explícitos, sin cargador de archivos ni `server.ts` | Sin valores configurados, responde 503/no-store |
| Caché | `_headers` para estáticos; toda respuesta Worker no-store | Reglas/HIT efectivos solo se comprueban tras publicación autorizada |

La caché de aplicación sigue en bypass en Workers. No se presenta memoria de un
isolate como caché compartida. Sesiones, solicitudes, comprobantes, enlaces privados
y toda la API (incluido catálogo público) quedan fuera de CDN. No se usa
`caches.default` ni una regla Cache Everything. `_headers` no configura Workers.

## Variables y secretos

| Lugar | Nombre | Cómo se usa |
|---|---|---|
| Build frontend, GitHub environment `pages-development` | `VITE_SUPABASE_URL` | URL pública del proyecto dedicado de desarrollo |
| Mismo build | `VITE_SUPABASE_PUBLISHABLE_KEY` | Solo clave publicable actual, incorporada al navegador intencionalmente |
| Mismo build | `VITE_API_BASE_URL` | URL HTTPS real del Worker terminada en `/api/v1`; nunca localhost en Pages |
| Mismo environment | `UNIMARKET_WEB_ORIGIN` | Origen exacto `https://<nombre-confirmado>.pages.dev`, sin ruta |
| Worker Settings → Variables and Secrets | `SUPABASE_URL` | El mismo proyecto Supabase; texto público |
| Mismo Worker | `SUPABASE_PUBLISHABLE_KEY` | La misma clave publicable, preferiblemente binding de tipo Secret por higiene operacional |
| Mismo Worker | `UNIMARKET_WEB_ORIGIN` | El mismo origen Pages exacto, sin comodines ni previews automáticos |
| GitHub environment secrets | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Solo acción de publicación; no se pasan al compilador |

La aplicación actual **no necesita** service_role, clave secreta Supabase,
contraseña PostgreSQL, token Management, DATABASE_URL ni credenciales de migración.
Si una función backend futura necesitara un secreto, deberá ser binding Secret
del Worker y tener autorización específica; nunca VITE_, frontend, Git, build,
argumentos o logs. No añadirlo al recorrido comercial ni omitir RLS.

El build de release fuerza `UNIMARKET_ENV_SOURCE=process`; Vite usa envDir=false,
envPrefix vacío y definiciones seleccionadas. No carga .env ni variantes. Las
variables se incorporan en build: cambiar Dashboard Pages después no modifica
un bundle ya subido. `VITE_API_BASE_URL` se inyecta por proceso; la plantilla no
implica que Vite la lea automáticamente de un archivo.

## Verificaciones que pueden hacerse ahora, sin servicios

```powershell
npm run test:cloudflare
npm run check:pages:local
npm run build:worker
npm run check:worker:local
npm run verify
```

No ejecutan la candidata ni SQL. `check:worker:local` requiere el workerd Windows
ya instalado del spike; no busca/descarga otro. Usa sockets=[] y salida dirigida
a un servicio local denegador. El smoke comprueba paquete real, CORS, health y
Swagger, no JWT/RLS o red Supabase. El smoke Pages usa configuración fabricada
example.org y un directorio temporal; no genera un release publicable.

## Pasos manuales posteriores: Cloudflare y GitHub

Estos pasos no se han ejecutado. No habilitar publicación sin revisión del
destino/configuración y autorización operativa. No requieren aplicar SQL.

1. Revisar y subir el commit a GitHub sin archivos privados, después de las pruebas
   locales. Proteger `main`; exigir CI y revisión. Crear environment
   `pages-development`, restringido a main y con aprobación de deployment si el
   plan GitHub lo permite. Si no permite revisores, documentar el control que
   efectivamente se dispone; no afirmar que existe.
2. En Cloudflare elegir la cuenta del equipo y **Pages con Direct Upload**, no
   Workers Static Assets ni un proyecto Git que publique automáticamente. GitHub
   Actions será quien construya/publique; no crear un segundo pipeline en Pages.
   Direct Upload/Git integration son elecciones de proyecto diferentes. Para
   crear un proyecto vacío sin hacer un primer deploy manual, usar una instalación
   Wrangler revisada y fijada (no disponible/provisionada por esta tarea):

   ```text
   wrangler pages project create <nombre-pages> --production-branch main
   ```

   Este comando futuro crea el proyecto, no sube assets. Revisar en Workers & Pages
   el nombre y la URL asignados; no adivinar que el nombre solicitado está libre.
   No usar Drag and drop → Deploy site para saltarse CI. Pages no requiere dominio
   propio: se conserva pages.dev; DNS personalizado queda pendiente.
3. En Cloudflare API Tokens crear un token específico para Pages: Account →
   Cloudflare Pages → Edit, restringido a la cuenta elegida. Guardarlo mediante
   la interfaz de secrets de GitHub; no pegarlo en comandos, chat o archivos.
   Guardar también account ID en el secret indicado. El token Pages no se
   reutiliza para administrar Supabase ni desplegar Workers.
4. Preparar la API única con el artefacto verificado y
   `deploy/cloudflare/wrangler.toml` (name, main, fecha/flags, workers.dev y sin
   bases Cloudflare). Revisar cuenta, nombre, URL esperada, límites y tamaño
   comprimido del build antes de autorizar su primer despliegue. No usar la
   entrada `worker.ts`/`application-probe.ts` del spike. El comando de publicación
   futuro, **no ejecutado ni habilitado en CI aquí**, es:

   ```text
   wrangler deploy --config deploy/cloudflare/wrangler.toml
   ```

   Debe usarse tooling fijado/revisado y el paquete del commit CI verificado.
   La configuración no incluye cuenta/credenciales. No ejecutar login/deploy
   por inferencia de este documento. El despliegue inicial sin bindings quedará
   en 503; no lo interpretar como integración probada. En la configuración del
   Worker introducir las tres entradas anteriores mediante Dashboard; keep_vars
   preserva variables de Dashboard en posteriores publicaciones, sin almacenar
   valores en el repositorio. No añadir claves privilegiadas.
5. Confirmar privadamente la URL y clave publicable del proyecto dedicado de
   Supabase; registrar en GitHub y Worker los mismos valores. No modificar ahora
   tablas, ACL, Auth, Storage o fixtures. El login existente es email/contraseña,
   sin OAuth, magic links ni callbacks: si se añaden después, deberán revisarse
   Site URL y redirect allowlist exactos; no habilitar comodines o proveedores
   como parte de esta preparación.
6. En GitHub environment `pages-development` configurar las variables públicas de
   la tabla, `CLOUDFLARE_PAGES_PROJECT` con el nombre confirmado y
   `UNIMARKET_RELEASE_APPROVED=approved` solo tras revisar esos destinos. Mantener
   la variable **de repositorio** `UNIMARKET_PAGES_DEPLOY_ENABLED` ausente hasta
   autorizar publicación; el job evalúa su gate antes de acceder al environment.
7. Tras la autorización operativa, poner esa variable de repositorio en
   `approved` y ejecutar el flujo mediante un push revisado a main. El workflow
   no tiene workflow_dispatch. Orden: verify (pruebas/cobertura/build offline) →
   release-pages (nuevo build público del mismo SHA, validación/checksums) →
   deploy-pages (descarga ese artefacto, comprueba integridad y Direct Upload).
   PR/fork, otra rama, fallo/cancelación o gate ausente no publican. El build
   sintético de verify nunca es el artefacto de release. Si se cambian variables
   después de construir un release, el check lo rechaza: generar un nuevo build.
8. En Workers & Pages comprobar el deployment y URL pages.dev, SHA/run/artefacto,
   HTML y assets cargados, HTTPS y cabeceras efectivas. Comprobar en la API el
   origen Pages permitido y rechazo de orígenes ajenos, no-store/bypass y que
   ninguna regla de caché la incluya. Requiere autorización para esas peticiones
   futuras; no se realizan ahora. Registrar primero publicación de **estáticos**.
   Mientras T034 siga pendiente, no reanudar F03 ni inventar un recorrido de
   compra remoto aprobado por haber publicado la UI.

## Evidencia y pendientes

[Resultados locales](../testing/evidencias/sprint2-cloudflare-preparacion-local.md).
T063/T065 continúan parciales y T055/T064 pendientes de contexto externo; el
conteo sigue 50/69. La CI preparada no prueba ejecuciones reales Actions, los
umbrales de cobertura conservan su estado aprobado/pendiente previo y no se
afirma despliegue, integración Supabase, rendimiento o capacidad medida.

Fuentes oficiales revisadas para el procedimiento (sin acceder a cuentas):
[Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/),
[Direct Upload desde CI](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/),
[reglas _headers y detach](https://developers.cloudflare.com/pages/configuration/headers/),
[httpServerHandler](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/),
[Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
y [claves Supabase](https://supabase.com/docs/guides/getting-started/api-keys).
