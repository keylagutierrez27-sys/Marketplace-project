# T027–T032 — API e interfaz local

Fecha: 2026-11-26. Autorización: composición y continuación secuencial T028–T032
solo sin servicios externos ni SQL remoto. No se leyó entorno privado.

## T027 — completa en alcance local

Dependencias T016/T066/T020/T026/T013/T068 completas. createApp compone los casos
y routers reales M01/M02/M04 con puertos inyectados. createApiDependencies usa
adaptadores Supabase y cliente por JWT; server siempre suministra esa composición.
La forma sin argumentos conserva exclusivamente el smoke técnico aislado.
Middleware común JSON 64 KiB, no-store, 404/errores seguros; caché local M02
existente con autorización/revalidación. Sin backend separado por módulo.

Verificaciones: tsc API --noEmitOnError correcto; node:test aislado API smoke y
arquitectura: 5/5; check:architecture: ocho módulos/32 capas. test:jest: 648/648,
11 suites. Se corrigió una expansión excesiva de tipos recursivos del SDK en la
frontera de composición M01 antes de repetir los checks: fachada pequeña tipada.
Smoke final recorre sesión, crear/listar/detalle, solicitud/reintento/decisión,
denegaciones, JSON inválido y no-store con infraestructura doble. No acredita
PostgREST/JWT/RLS remotos. El comando npm test completo no se usó porque incluye
SQL PGlite; no fue necesario repetir SQL para este lote.

## T028 — completa en alcance local

Auth usa SDK real, sesión solo en memoria, sin persistir tokens ni detección por
URL. Cliente API bearer/no-store, DTO mínimos, errores cerrados y sin logs.
Cancelación evita aceptar un login tardío; logout elimina bearer incluso si falla
Auth y distingue confirmación. VITE_API_BASE_URL pública validada: proxy solo en
desarrollo, API HTTPS /api/v1 en build remoto; localhost rechazado en producción.
Solo se toma del proceso; no se altera la plantilla ni el archivo privado.
test:web-clients: 5/5, tipos web correctos. Dependencias inyectadas en pruebas,
sin conexión Auth. No acredita login real, tablas ni persistencia remota.

## T029 — completa en alcance local

SessionProvider y AccessView usan Auth SDK y GET session de nuestra API; no
aceptan enabled/user_id del formulario. Sin datos comerciales durante login,
denegación para miembro no habilitado, limpieza/unmount al salir y mensaje
distinto si no se confirma logout. Tokens solo en memoria, recarga exige login.
Tipos web correctos; navegador local 3/3 (incluye aislamiento de actores previo).
Primeros intentos detectaron spawn EPERM y Chromium ausente; se usó Edge ya
instalado mediante PLAYWRIGHT_CHANNEL=msedge. Se corrigió ruta Vite del arnés y
preflight/cabecera del contrato Auth simulado; no se debilitó la aserción.
Sin acceso remoto: funcionalidad Auth/habilitación real sigue sin acreditar.

## T030 — completa en alcance local

Cinco campos, propietario no elegible, errores asociados, bloqueo de doble envío,
carga y éxito solo por respuesta API. Reconsulta explícita de publicación guardada.
UI valida U+0020, puntos Unicode y centavos con BigInt, sin floats ni redondeo.
test:web-clients 10/10; tipos tooling correctos; navegador 4/4 acumuladas. El test
de formulario exige cero POST para vacíos/precio inválido, DTO mínimo/bearer,
respuesta y reconsulta. API de prueba sustituida: no acredita persistencia remota.

## T031 — completa en alcance local

Catálogo y detalle consultan la API, sin fixtures en aplicación. Carga/vacío/error,
actualizar, producto oculto/404 uniforme; tarjetas granate/dorado, sin imágenes,
búsquedas o filtros nuevos. Renderizado React como texto (sin innerHTML).
Tipos web/tooling correctos; navegador 5/5 acumuladas. Dos tamaños probados,
1280×800 y 390×844 sin desbordamiento horizontal; captura móvil sintética en
test-results/catalog-local-mobile.png inspeccionada. Refrescos consultan servidor;
recarga limpia bearer, exige login y vuelve a consultar datos. API sustituida en
prueba: no acredita persistencia PostgreSQL remota ni accesibilidad certificada.

## T032 — completa en alcance local

RequestAction usa POST real de API; clave por producto/intento en memoria de
sesión, conservada tras error de red y navegación, sin almacenar DTO de solicitud
en caché. Solo muestra confirmación del servidor y no permite autocompra desde UI.
RequestsView consulta enviadas/recibidas sin join a detalle de producto, muestra
estado/fechas y permite decidir solo a propietario pendiente. Conflicto o respuesta
incierta exige relectura; no reabre resueltas. No hay chat, avisos o pagos.

Navegador: **9/9**, incluyendo aislamiento técnico previo y ocho pruebas UI
(dos acceso, una formulario, una catálogo y cuatro solicitudes). Envío perdido y
reintento comparan claves, dos decisiones confirman DTO mínimo y el conflicto
muestra el resultado releído. Fixtures de prueba sustituyen exclusivamente los
servicios: ninguna función remota ni ACC funcional integral se declara cumplido.

## Límite de cierre

T027–T032 cierran implementación y aceptación local de sus tareas, no aceptación
del recorrido remoto. La aplicación no trae cuentas, productos o solicitudes
simulados: utiliza SDK Auth real y API real con adaptadores Supabase. Los dobles
solo existen en pruebas. Sin tablas/membresías/cuentas autorizadas, no se puede
demostrar login habilitado y persistencia comercial reales. T034 y pruebas
remotas permanecen pendientes; no se conectó ni se intentó suplirlas con SQL.
No se inicia T033 ni otra tarea fuera del lote autorizado.

## Verificaciones finales y arranque

- node:test separado (api-smoke, architecture y test-execution), aislamiento none:
  11 resultados correctos, cero fallidos; arquitectura 8 módulos/32 capas.
- test:web-clients: 10/10. Tipos API, web y tooling correctos.
- test:jest: 648/648, 11 suites (ejecutado tras composición T027; no se cambió
  backend de negocio después). No se mezclaron runners ni ejecutó SQL.
- test:e2e con PLAYWRIGHT_CHANNEL=msedge: 9/9. Proceso Vite loopback creado solo
  dentro de beforeAll y cerrado al terminar; tráfico externo interceptado.
- Build Vite y compilación API con entorno sintético de proceso: correctos.
  Build usa API base HTTPS sintética no enrutable; no es artefacto de despliegue.
  verify conserva ese valor sintético para compilar sin servicio remoto; no se
  ejecutó verify/npm test, pues incluyen SQL local fuera de este lote.

Arranque manual: dos terminales, npm run dev:api y npm run dev:web; abrir
http://127.0.0.1:5173. UNIMARKET_ENV_SOURCE=process permite usar solo variables
previamente inyectadas del proyecto dedicado, sin lectura de archivos. API:
SUPABASE_URL/SUPABASE_PUBLISHABLE_KEY; web: VITE_SUPABASE_URL/
VITE_SUPABASE_PUBLISHABLE_KEY. Nunca copiar valores a evidencia. VITE_API_BASE_URL
puede omitirse en dev (proxy local); build remoto requiere API HTTPS aprobada.
No se intentó login real ni consulta de tablas para averiguar su estado: T034
todavía no acredita su preparación. El bloqueo operativo de la demostración real
es esa preparación/revisión/autorización externa, no un catálogo falso alternativo.
