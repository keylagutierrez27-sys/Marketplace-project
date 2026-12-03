# Sprint 2 — cierre local y pendientes reales

Decisión de la usuaria, 2026-12-02: el trabajo ocurre exclusivamente en
`E:/UniMarket`. Marketplace-project conserva documentación Sprint 1; no se
mezclan repositorios ni se publica aquí código en ese destino.

Cloudflare **permanece en Sprint 2**: frontend React/Vite preparado para Pages,
API única Express en Workers, con arquitectura limpia y ocho módulos. Supabase
conserva Auth/PostgreSQL/RLS/Storage; no D1. Sprint 3 recoge publicación real,
dominio, tokens, GitHub Secrets y configuración remota de despliegue. Tener un
proyecto Pages vacío no equivale a haber desplegado.

## Qué permite una presentación local honesta

- UI/validación/accesibilidad, clientes y casos de uso reales verificados con
  proveedores sustituidos, descritos como pruebas locales, no como RLS aprobado.
- Paquete Worker real, Swagger local, CORS y no-store, ejecutados en workerd.
  El SDK Supabase recorre Auth/Data API hacia un servicio de prueba **en memoria**
  sin sockets y sin claves reales. Se prueban producto, solicitud, reintento y
  ambas decisiones. No es persistencia PostgreSQL ni seguridad del proveedor.
- Build Pages con configuración pública fabricada y política de assets revisada;
  la prueba no acredita CDN de un hostname real.
- Los comandos de desarrollo normales conservan la integración prevista con el
  proyecto dedicado, pero pueden realizar llamadas reales. **No deben usarse como
  atajo para reanudar la corrida bloqueada**. Los comandos de verificación local
  evitan leer .env o conectar al proveedor.

No se añade registro, chat, pagos o funcionalidad comercial al alcance. Los 54 RF,
29 HU, 54 CA, 21 ACC y backlog de 47 RF se conservan. Las partes parciales de los
RF originales no se convierten en completas por demostrar el flujo reducido.

## Dependencias y prioridad actual

| Bloque/tareas | Estado y acción |
|---|---|
| T027–T033, T040/T041 | Implementación/pruebas locales cerradas previamente; repetir regresión pertinente y preparar guía de presentación |
| T062, preparación T063 y parte local T065 | Prioridad local: validar paquete real, protocolo SDK con dobles, Wrangler/workerd, CORS y caché segura. No se borran las partes remotas de aceptación |
| T053/T054 | Caché de catálogo local preparada y probada; T054 sigue parcial hasta T036. Worker conserva bypass de caché de aplicación entre isolates. Sesiones, rutas privadas, solicitudes, pagos, comprobantes y enlaces privados no se almacenan |
| T034 | Sigue pendiente y corrida bloqueada. La aplicación/metadatos previos no probaron RLS; F03 failed. No hay repetición o limpieza automática |
| T035–T039, T051 | Bloqueadas por T034 y sucesores: integración, RLS, concurrencia, E2E/usabilidad remotos y planes de consulta reales |
| T042/T043/T061 | Se puede consolidar evidencia parcial; no cerrar aceptación integral ni inventar revisión humana mientras falten sus dependencias |
| T057/T060 | Preparación e informe de bloqueo completos; k6 2.4.0 e inspect offline verificados. Intento loopback abortó tras 1 GET de setup, sin mediciones del catálogo |
| T058/T059 | Carga con Supabase bloqueada por T034/T038/T051 y autorización/capacidad/datos. No se extrapolan dobles |
| T055 | CI real pendiente de repositorio Sprint 2 y permisos autorizados; no publicar código en Marketplace-project ni inferir un run remoto desde verify |

## Bloqueo T034 revisado localmente

La candidata hook conserva hash
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
El diagnóstico psql ya admite Buffer/texto, pero el pin del cliente es 17.12 y
los nativos encontrados por metadatos son 18.6/18.7: no se aceptaron ni probaron
para el flujo remoto. El lanzador se detiene en
`transactional_installation_review_pending`. Activación/reversión mantienen
`activation_channel_unreviewed`; requieren implementación y validación separadas,
no ampliar la allowlist o usar db query para lotes.

Las autorizaciones remotas anteriores no equivalen a un flujo actualmente listo.
No se conectó Supabase ni se ejecutaron SQL, F03, cuentas, fixtures o limpieza
remotos durante este cierre local. La seguridad RLS real sigue sin acreditarse.
Checkpoint, manifiesto, original y lock se conservan.

## Cómo verificar y presentar

```powershell
$env:PLAYWRIGHT_CHANNEL='msedge'
npm run verify
npm run test:cloudflare
npm run check:pages:local
npm run build:worker
npm run check:worker:local
npm run check:wrangler:local
```

Son verificaciones, no lanzadores de la corrida ni despliegues. verify ejecuta
la UI con Auth/API interceptados; check:worker:local recorre el backend real con
SDK/proveedor simulado, sin sustituir routers/casos de uso. Presentar esa
diferencia explícitamente. check:wrangler:local arranca solo un servidor temporal
loopback para rutas técnicas; no llama a Supabase. Si no pasa, informar el bloqueo,
no darlo por listo. Los resultados efectivamente obtenidos se registran en
[evidencia del cierre local](../testing/evidencias/sprint2-cierre-local.md).

Para mostrar la UI en navegador visible mediante el recorrido automatizado:

```powershell
Set-Location E:\UniMarket
npm run demo:sprint2:visible
```

Pasos para la operadora:

1. Abrir PowerShell 7 y ejecutar las dos líneas anteriores. El lanzador utiliza
   Edge instalado, fija modo offline/process y configuración sintética; no lee
   .env ni copia credenciales del entorno. No hay que iniciar dev:api/dev:web.
2. Se abrirán Edge y Playwright Inspector. Pulsar **Resume** para avanzar;
   el navegador navega y actúa según los tests. No es un login manual real.
3. Mostrar acceso/denegación, validación y creación, catálogo/detalle, solicitud,
   aceptación y rechazo, además de teclado/tamaños. Los datos son sintéticos;
   las respuestas Auth y API están interceptadas por la suite existente.
4. Al terminar se cierran los contextos y Vite de pruebas. Para interrumpir,
   Ctrl+C en la terminal y esperar el cierre del ejecutor. No limpiar recursos
   de Supabase o liberar locks de T034 por detener esta demo.
5. Para mostrar el backend por separado: `npm run check:worker:local` (API/SDK
   reales con proveedor en memoria) y `npm run check:wrangler:local` (HTTP técnico
   en loopback). Son comprobaciones que terminan; no dejan un servidor abierto.

Esta demo **automatizada** no conecta UI→Worker→PostgreSQL como un flujo real.
El navegador usa Auth/API sustituidos; la prueba del backend es independiente.
No se ejecutó headed automáticamente en esta tarea. Un aprobado local no es
sesión remota, persistencia PostgreSQL o RLS comprobado.

## Medición solo del Worker local — intento abortado en setup

`npm run check:k6:worker-local` comprueba k6 2.4.0 y su hash sin descargarlo ni
iniciar el Worker. Se instaló por autorización expresa desde la release oficial,
fuera de Git y sin PATH global. El perfil separado configura 1 VU/10 s,
máximo **20 GET total** (un marcador + hasta 19 medidos), pacing 0,5 s.
No se reutiliza catalog.k6.js ni se abren sus puertas remotas.

La fixture puede comprobarse ahora con `npm run check:worker:measurement`; esto
solo valida su preparación con lecturas puntuales y **no produce métricas k6**.
`npm run measure:worker:local` se ejecutó una vez: k6 108, npm 1, un GET al
marcador, cero peticiones medidas y sin ventana cronometrada iniciada. No hay
percentiles/RPS válidos; causa concreta pendiente de diagnóstico local, sin
repetir carga. [Resultado](../testing/evidencias/sprint2-k6-local.md) y
[consolidación T060](../testing/evidencias/sprint2-k6.md). No instalar herramientas
como parte de estos comandos. [Alcance y guardas](../../tests/load/worker-local.README.md).

La presentación debe explicar que aceptar una solicitud no confirma pago/venta,
que la meta de 10 000 cuentas no está medida y que los escenarios de calidad no
se demuestran solo por pasar tests. El resultado global es parcial mientras
falte seguridad/integración real; no se promete cerrar esos bloqueos hoy.


## Preparación local adicional T063 — 2026-12-03

Para comprobar en Edge el frontend **compilado** de Pages, con artefacto temporal y API pública sintética:

```powershell
npm run check:pages:local -- --browser
```

Es headless y termina al verificar catálogo/detalle públicos en escritorio/móvil, sin acciones privadas del visitante. No deja un servidor para interacción manual. Para la demo visible usar el lanzador existente descrito arriba; sus proveedores siguen interceptados. [Resultado local T063](../testing/evidencias/063-smoke-interfaz-build.md): 7 pruebas y smoke correctos; T063 parcial, sin aceptación cloud. No se ejecuta carga, Supabase o T034 desde este comando.

La medición k6 válida posterior a los abortos históricos está en [el intento 12](../testing/evidencias/sprint2-worker-estable-edge.md): 1 VU, loopback y Supabase simulado. No repetir carga para mostrar esta preparación ni extrapolarla a RLS o capacidad real.
