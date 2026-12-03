# Contrato de aceptación local: arranque directo o un reemplazo inicial

2026-12-03. Revisión estática y pruebas offline, sin preparación, k6 ni HTTP real.

## Conclusión y procedencia de la configuración

Un reemplazo inicial **no es obligatorio**. En Wrangler 4.170.0 fijado,
LocalRuntimeController convierte el evento bundleComplete actual a configBundle,
construye sus opciones y ejecuta convertV4MiniflareOptions. Si todavía no hay
Miniflare, construye una instancia con esas opciones; solo una instancia ya
existente pasa por setOptions. Ambas ramas esperan mf.ready y, si el identificador
del evento sigue vigente, publican reloadComplete. ProxyController solicita play
a partir de ese reloadComplete y sus proxyData.

Se verificó ese método exacto del CLI instalado en VM con conversiones y Miniflare
dobles: la referencia de las opciones entregadas al constructor proviene del
evento actual; no se llama a setOptions, no se publica reloadComplete antes de
ready y se descartan eventos obsoletos antes de construir o después de ready.
Los pins de las fuentes siguen cubiertos por la suite existente. Estos dobles
prueban el flujo, no sustituyen workerd ni demuestran equivalencia completa de
opciones de dos bundles.

Además, el arnés genera en cada ejecución un application.mjs desde la entrada
local con proveedor en memoria y un wrangler.toml temporal, usa no_bundle=true,
config explícita, un archivo de entorno vacío y un entorno hijo aislado. No
reutiliza una instancia persistente ni importa variables de .env. El observador
vincula el evento seleccionado antes del constructor al ordinal de la aplicación
y espera el ready de esa misma instancia. El ACK se valida contra su generación
y ordinal vivo. Eso permite la ruta directa con la configuración de esta
ejecución, sin exigir un setOptions artificial.

La guarda ordinaria ya aceptaba el arranque directo. La puerta adicional del
intento 09 exigió observar un reemplazo por el texto de aquella autorización;
esa evaluación histórica se conserva sin alterarla. No se transforma ahora en
una medición de carga ni se reescribe su JSON.

## Aceptación vigente compartida por preparación y carga

WorkerLifecycle.startupAcceptance exige primero la guarda completa de readiness
y un ACK ya aceptado, y distingue únicamente:

| Ruta | Condiciones adicionales |
| --- | --- |
| direct | Generación 0 y cero reemplazos; aplicación original lista y viva; ACK 204 vigente del proxy vivo. No requiere setOptions. |
| single-initial-replacement | Generación 1 y un reemplazo pre-ACK; solicitud/aceptación de cierre y salida del ordinal anterior correlacionadas; ordinal nuevo vivo y ready; setOptions terminado; ACK 204 de generación 1. |

No se aceptan solo el log Ready, play_requested, un ACK antiguo, un runtime muerto
ni un reemplazo incompleto. El reporte indica startupPath, generation e
initialReplacements, exclusivamente valores cerrados o numéricos. prepare-only
y la ruta de carga consultan el mismo método; antes de iniciar carga se revalida
readiness dentro del plazo restante original.

En **ambas rutas**, el primer ACK válido cierra permanentemente la ventana de
actualización de esa ejecución. Se conserva el bloqueo en el hijo antes de llamar
al setOptions original y en el supervisor, aun antes de k6 y después de una pausa.
Se mantiene el máximo de un reemplazo pre-ACK. No se omiten actualizaciones por
suposición de equivalencia; no se generan solicitudes adicionales de play.

El plazo total sigue siendo 35 segundos; el timeout HTTP del perfil, 2 segundos.
No se cambian perfil 1 VU/10 s/máximo 20 GET, umbrales ni permisos de ejecución.

## Verificación y diff

```powershell
node --test --test-isolation=none --test-reporter=dot tests/worker-bundle-observer.test.mjs tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

Resultado final: **83 correctas, cero fallidas, salida 0**. Cinco casos nuevos
cubren aceptación directa, aceptación con reemplazo, uso compartido del contrato
en preparación/carga y dos casos del método exacto del CLI sobre configuración
actual/obsoleta. Los casos existentes siguen comprobando ACK, procesos vivos,
plazo compartido y rechazo de actualizaciones posteriores al ACK en ambas rutas.
En la primera ejecución hubo 82 correctas y un fallo por un doble VM que todavía
no proporcionaba startupAcceptance; se completó ese doble y pasó la suite final.

[Diff revisado](sprint2-k6-dos-rutas-arranque.diff). Cambios de código: método de
aceptación explícita y su inclusión en los reportes de preparación/carga. Las
guardas del observador, sus permisos, pins y código comercial no cambiaron.
Cuatro verificaciones de sintaxis pasaron. Los hashes de tareas, perfil, política
del perfil, observador y evidencias históricas coincidieron con la instantánea.

No se ejecutaron preparación, k6, HTTP, SQL ni operaciones remotas; no hay métricas
nuevas y no se modificaron estados de tareas, T034 o F03. La ejecución real con
este contrato explícito queda pendiente de autorización; las dos rutas quedaron
verificadas localmente con dobles, no mediante una nueva carga real.
