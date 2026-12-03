# ADR-11 — CI, Pages, viabilidad Workers y caché autenticada

## Delimitación Sprint 2 / Sprint 3 — 2026-12-02

Por instrucción expresa: Cloudflare sigue en Sprint 2 en diseño, empaquetado y
verificación **local** Pages/Worker, conexión prevista Supabase, CORS y caché.
Publicación real, dominio, tokens y GitHub Secrets pasan a Sprint 3. No se cambia
destino ni arquitectura, ni se interpreta ese aplazamiento como criterios remotos
cumplidos. [Cierre local y bloqueos](../sdd/06-cierre-sprint2-local.md). T034 sigue
pendiente y sus puertas permanecen cerradas.

## Preparación local — 2026-12-02

Primera publicación prevista bajo pages.dev con Direct Upload desde GitHub
Actions tras verify y build público verificado del mismo SHA. El paquete
`deploy/cloudflare/worker.ts` reutiliza la composición real `application.ts` de
T062, sin sus rutas/datos probe; añade CORS de origen HTTPS exacto y no-store.
Swagger queda embebido. No se cambia Express, los ocho módulos o capas, ni se
añade D1. La caché de aplicación de Worker sigue en bypass, no distribuida.
Cabeceras Pages solo cachean assets versionados y revalidan HTML; no configuran
la API externa. Ningún servicio desplegado o cuenta conectada en esta etapa.
[Configuración y pasos manuales](../deployment/cloudflare-supabase.md).
T034 sigue pendiente y sus puertas no se abren por preparar hosting.

## Precisión vigente — 2026-12-01

Pages para React/Vite y Workers para la única API Express, reutilizando el
adaptador existente (`spikes/t062-workers/application.ts` y composición
`apps/api/src/composition/worker-bindings.ts`). T062 está completa en su alcance
de viabilidad local; la operación en Workers queda condicionada a integración
real con Supabase Auth/PostgreSQL/RLS, configuración y límites operativos.
Supabase también conserva Storage; sin D1 por ahora. No se ha acreditado el
despliegue. Se conserva el monolito modular de ocho módulos y arquitectura limpia.
Las menciones históricas inferiores a T062 pendiente no revierten ese cierre local.

El catálogo público de T069 sí permite consulta anónima de su proyección de siete
campos; las referencias históricas a no abrir el catálogo no anulan ese contrato.
Eso no concede escritura ni convierte en públicos los procesos autenticados.
F03 sigue failed, corrida blocked y T034 pendiente, 50/69.
Consultar [matriz de evaluación](../sdd/05-arquitectura-evaluacion.md) y
[diseño de conexión propuesto](04-conexion-migraciones-diagnostico.md).

Fecha: 2026-11-25. Autoridad: instrucción explícita del solicitante. Estado:
**decisión de diseño aprobada; implementación, configuración y despliegue pendientes**.
Resuelve S2-D01 sin abrir el catálogo al público ni alterar RF/HU/CA. Conserva una
API Express, ocho módulos, arquitectura limpia y Supabase Auth/PostgreSQL/Storage.
La [constitución](../../.specify/memory/constitution.md) incorpora esta decisión
como enmienda 1.1.0 antes del análisis; no se inventa ratificación original.

## Topología y responsabilidades

| Componente | Decisión actual | Lo que no acredita esta decisión |
| --- | --- | --- |
| GitHub Actions | CI con regresión técnica, Jest/cobertura, tipos y compilación. | Ningún run remoto aprobado todavía. |
| Cloudflare Pages | Publicar frontend Vite precompilado solo después de CI verde del mismo commit. | Ningún proyecto ni URL creados. |
| API Express | Destino Workers aprobado expresamente el 2026-11-26; una aplicación modular y ejecución local conservada. | La elección no acredita aceptación técnica integral T062 ni autoriza desplegar. |
| Supabase desarrollo | Auth, PostgreSQL y Storage del proyecto dedicado; acceso comercial con JWT del actor/RLS. | No se aplica ni modifica el SQL candidato. |
| Cloudflare CDN | Archivos estáticos versionados y recursos explícitamente aprobados como públicos. | No convierte catálogo autenticado en público ni reemplaza caché de aplicación. |
| Caché de aplicación | Datos comunes del catálogo para usuarios autenticados/habilitados, tras comprobaciones por petición. | No almacena datos personalizados ni sustituye autorización o persistencia. |

Vercel/Render quedan como antecedentes de la propuesta; frontend actual previsto:
Pages. Si Workers no es viable, la API permanece local mientras se decide otro
destino Node compatible mediante una revisión separada; no se cambia framework,
dominio, ocho módulos ni base de datos para acomodar un proveedor. No adoptar D1
ni otro almacén de negocio por seguir un ejemplo de Cloudflare.

## CI y publicación frontend

Un mismo workflow tendrá job verify y job deploy-pages con dependencia explícita
needs: verify; fallo/cancelación de tests, cobertura con umbral aprobado o build
impide publicar. Desplegar el artefacto apps/web/dist del SHA verificado, no
reconstruir otro commit ni descargar artefactos de una ejecución no confiable.
Publicación solo en rama/entorno autorizado, con permisos mínimos; PR/fork no
recibe credenciales ni publica. Usar Direct Upload desde Actions, evitando una
publicación Git automática paralela que pueda saltar el gate de CI.

El verify actual fuerza configuración sintética, incluso al compilar. Su salida
no es un artefacto publicable. Después de esa regresión, el job de verificación
de release debe compilar nuevamente el mismo SHA con configuración pública de
desarrollo aprobada y modo process, validar que no contiene fixtures ni archivos
privados y ejecutar el smoke estático/configuración pertinente. Solo ese build
de release identificado se sube como artefacto de publicación. Fallo en cualquiera
de estos pasos impide deploy-pages; no recompilar dentro del job de despliegue.
No conectar Supabase para validar la configuración del bundle.

Los tokens operativos de Cloudflare quedan en secrets del entorno GitHub, nunca
en Vite/Git/logs. Los nombres operativos previstos son CLOUDFLARE_API_TOKEN,
CLOUDFLARE_ACCOUNT_ID y nombre de proyecto Pages; son entradas de despliegue, no
credenciales de Supabase. No se crean ni leen valores en esta tarea. El build
frontend solo recibe configuración pública aprobada. El artefacto no incluye
archivos privados, tokens JWT, contraseñas, datos sintéticos de sesiones ni claves
privilegiadas. Los reportes sanitizados identifican SHA, run/job, artefacto,
deployment ID/URL y resultado observado.

El proxy /api/v1 de Vite funciona solo en desarrollo. Pages requiere un endpoint
HTTPS de API aprobado y accesible: VITE_API_BASE_URL será una configuración pública
futura validada para ese build, con /api/v1 local por defecto solo en desarrollo.
No se añade ahora al código ni a plantillas. CORS del backend permite únicamente
orígenes Pages exactos aprobados y localhost de desarrollo; no comodines ni aceptar
cualquier preview. Registrar redirects/orígenes Auth autorizados donde correspondan.
Publicar estáticos puede probar Pages sin backend listo, pero no se declara demo
funcional desplegada hasta probar login y recorrido contra esa API HTTPS. Nunca
publicar un build que prometa funcionar apuntando al localhost del visitante.

Un subdominio pages.dev puede servir para la primera verificación de Pages sin
dominio personalizado; confirmar su disponibilidad al configurar. DNS personalizado
continúa pendiente de dominio. La CDN de los estáticos se verifica cuando haya
despliegue; no se condiciona artificialmente a comprar dominio propio. Quick Tunnel
sigue siendo opción temporal separada, no despliegue productivo.

## Viabilidad de la API en Workers: puerta T062

La documentación oficial muestra Express mediante httpServerHandler y compatibilidad
Node, pero no demuestra que el esqueleto completo funcione sin adaptación. La
revisión local encontró Express 5.3.0; server.ts arranca listen(port, host),
registra señales de proceso y llama al cargador de configuración. Ese entrypoint
no es un Worker listo: revisar firmas HTTP soportadas, ciclo de vida, módulos de
Node y el adaptador de entrada. La revisión documental no ejecutó compatibilidad.

T062 debe inventariar dependencias directas/transitivas fijadas y también SDK/
Swagger futuros al quedar fijados; distinguir herramientas de build/tests de
dependencias runtime. Revisar Express, fetch/WebCrypto/JWT, cliente Supabase,
bibliotecas de Swagger, fs/path/parseEnv, señales y APIs parciales de Node.
No cargar archivos de entorno en Worker: inyectar bindings validados mediante
infraestructura/composición; dominio/aplicación permanecen puros.

Fijar y documentar compatibility_date y capacidades/flags según la versión
probada, no copiar flags antiguos sin revisar documentación. Evaluar adaptador
Node/Worker únicamente en presentación/composición/infraestructura, manteniendo
la misma API REST y los ocho módulos dentro del mismo backend. Revisar límites de
CPU/memoria/subpeticiones, costos, cold starts, logs, CORS y TLS. Verificar localmente
build y runtime compatible con puertos dobles y configuración sintética cuando la
implementación de la prueba de viabilidad sea autorizada; no desplegar para probar.

La memoria de un proceso local puede compartir caché entre sus usuarios; memoria
de un isolate Worker no demuestra caché compartida coherente entre instancias.
Antes de cerrar la aceptación técnica T062, se exige estrategia probada de coordinación/invalidation
o bypass seguro de caché; no atribuir consistencia global a variables globales,
Cache API de borde o un almacén eventual. Un adaptador técnico de caché no convierte
módulos en microservicios ni mueve datos persistentes fuera de PostgreSQL.

Conclusiones permitidas: viable con evidencia, viable condicionado o no viable,
con motivos y dependencias. Un estudio documental con SDK aún no instalado queda
condicionado; no aprueba por sí solo el destino. La eventual aplicación de SQL o
publicación del backend exige tarea/autorización separada; T062 no las realiza.

## CDN: frontera explícita

- Permitir caché de assets de Vite con hash de contenido: JS/CSS/otros estáticos aprobados; política prevista public, max-age=31536000, immutable solo para nombres versionados. HTML de entrada se revalida y no se marca immutable.
- Ningún DTO de catálogo se considera público por ser visible a todos los miembros. No hay endpoint comercial anónimo nuevo.
- Excluir /api/v1 y demás respuestas autenticadas/sensibles de toda caché de Cloudflare: reglas de bypass y Cache-Control: no-store en origen. No usar Cache Everything ni reglas de TTL que anulen esa exclusión.
- Sesiones, solicitudes, acuerdos, pagos, comprobantes, evidencias y enlaces privados no entran en CDN ni caché de aplicación; tampoco en artefactos estáticos. Tratar presencia de Authorization/credenciales y rutas sensibles como exclusiones explícitas.
- _headers de Pages sirve para assets estáticos; no sustituye cabeceras de API/Workers. Las reglas aplicables dependen del hostname/dominio elegido, deben comprobarse efectivamente; no asumir que una regla de una zona cubre pages.dev o workers.dev.
- Evidencia: recursos versionados reutilizables y contenido correcto por versión; API autenticada nunca HIT ni reutilización entre actores. DYNAMIC/BYPASS puede variar; contrastar cabeceras, reglas efectivas y observación sanitizada de origen, no depender solo de una etiqueta.

## Caché de aplicación del catálogo autenticado

Contrato técnico concretado en [T052 — caché autenticada](../../specs/002-first-delivery/contracts/cache.md).
Implementación y evidencia de ejecución siguen pendientes en T053/T054.

Caché derivada compartida por cohorte de demo habilitada, no por sesión. Flujo de
cada GET comercial: verificar JWT con Auth → consultar habilitación actual por
JWT/RLS, sin cachear ese resultado → validar consulta/DTO y elegibilidad → recién
entonces consultar caché. Anónimo, JWT inválido o miembro deshabilitado provocan
cero accesos a la caché. Una entrada calentada por A no habilita a B sin su propia
verificación. La contratación y el reintento de solicitudes siguen sus lecturas/
invariantes autoritativas, nunca usan caché como permiso o disponibilidad final.

Solo almacenar la proyección común Product de productos disponibles cuyo oferente
esté habilitado, según contratos. No mezclar filas propias ocultas que RLS permita
al propietario, ni listas de solicitudes, permisos, membresías, headers o JWT.
Claves por proyecto/entorno, versión de DTO, listado/detalle e identificador de
producto cuando corresponda; no añadir búsquedas/filtros diferidos.

Adaptador inicial previsto: memoria del único proceso Express, compartida entre
usuarios habilitados, acotada a 100 entradas y 10 MiB; TTL máximo de respaldo de
15 segundos, sin stale-while-revalidate. Configuración técnica de este diseño,
no valores de servicios existentes. Si caché falla, usar fuente autorizada; si
falla identidad/habilitación/fuente de autorización, denegar o informar error seguro,
nunca servir datos antiguos por disponibilidad. Reinicio descarta toda la caché.

Cada lectura desde Supabase usa clave publicable y JWT del solicitante. Antes de
servir un hit se revalida por RLS la proyección/elegibilidad actual; con el candidato
sin updated_at ni versión de fila, el fallback seguro compara la proyección actual
autorizada con la entrada. Si difiere, descartar/reconstruir. Esto puede reducir o
eliminar ahorro de consultas: medir beneficio real de serialización/transformación,
sin prometer reducción de DB ni rendimiento. No inventar columnas/migraciones ni
aceptar stale por 15 s para ocultaciones/deshabilitaciones. Un fallo de esa lectura
no permite usar el hit. En un futuro proveedor con revisión autoritativa confiable
se podrá optimizar esa validación mediante decisión y pruebas separadas.

Invalidación obligatoria después de persistir creación, edición, ocultación,
cambio de disponibilidad o habilitación del oferente. Avanzar generación e invalidar
listado y detalles afectados antes de responder éxito de la mutación; un fill solo
se publica si no cambió su generación durante la lectura. Si no puede invalidarse,
desactivar/vaciar la caché y recurrir a fuente validada. TTL es respaldo, no sustituye
invalidation ni permisos. Los cambios externos del operador también deben coordinar
invalidation; la revalidación de proyección por petición protege frente a omisiones.

RF-09 sigue en backlog. No se crean endpoints de edición/ocultación para esta fase:
sus pruebas utilizan puertos/fixtures y cambios externos expresamente autorizados.
La creación real de F1 sí invalida tras persistir. No escribir datos o usar privilegios
administrativos desde la ruta comercial para facilitar pruebas de caché.

## Criterios y evidencia

Los diez ACC-S2-01–ACC-S2-10 de [spec.md](../../specs/002-first-delivery/spec.md)
complementan los 21 ACC originales sin sustituir RF/HU/CA. Se cubren en
[tasks.md](../../specs/002-first-delivery/tasks.md): CI y Pages T040/T055/T063/T064,
CDN T065, caché T052–T054 y compatibilidad T062. Ningún criterio está ejecutado por
esta revisión. Conservar evidencia local separada de GitHub, Pages, API y Supabase.

## Fuentes oficiales revisadas

- [Pages: Direct Upload con CI](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
- [Workers: Express](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/) y [node:http](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/): adaptar entrada, no asumir proceso Node convencional. El ejemplo usa D1; UniMarket conserva Supabase.
- [Compatibilidad Node](https://developers.cloudflare.com/workers/runtime-apis/nodejs/): revisar capacidades de la fecha/runtime elegido.
- [Pages headers](https://developers.cloudflare.com/pages/configuration/headers/) y [reglas de caché](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/): separar assets, respuestas dinámicas y bypass.

## Decisión vigente de destino — 2026-11-26

Por instrucción expresa del solicitante: frontend React/Vite en Cloudflare
Pages/CDN, API única Express/TypeScript en Cloudflare Workers y CI/CD con
GitHub Actions. Esta elección reemplaza las menciones previas a Workers como
candidato o destino aún no aprobado; no equivale a aceptación técnica de T062,
configuración real ni permiso para desplegar. Monolito modular de ocho módulos,
cuatro capas y Supabase/PostgreSQL conservados; modo local continúa disponible.
T062 mantiene verificaciones y bloqueos según su evidencia actualizada. CDN
solo para estáticos versionados/públicos aprobados, API autenticada no-store/bypass.
Las verificaciones de caché de aplicación siguen separadas de CDN; sesiones,
solicitudes, pagos, comprobantes y enlaces privados quedan excluidos de caché.
DNS personalizado sigue pendiente de dominio y configuración; no se despliega aquí.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF se conservan. T005/T006/T034
no se omiten; no se autorizan migraciones ni conexión Supabase. Ver ADR-11 y
docs/testing/evidencias/sprint2-workers-viabilidad.md para estado técnico real.
