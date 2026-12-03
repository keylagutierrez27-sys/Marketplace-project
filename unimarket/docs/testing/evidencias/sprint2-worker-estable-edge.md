# Worker estable, Edge local y medición loopback — intento 12

2026-12-03. [Diff local completo](sprint2-worker-estable-edge.diff) y
[salida sanitizada de la única ejecución integrada](sprint2-k6-validacion-12-integrada.json).

## Diagnóstico y corrección de estabilidad

El intento 11 conservó un nuevo objeto bundle_callback después del ACK, con fuente
visible igual, pero no identificó el archivo que disparó el evento. No es posible
recuperar ese nombre desde sus registros. No se atribuye el cambio a un archivo
concreto ni se demuestra equivalencia completa de las opciones efectivas.

Sí se comprobó en Wrangler 4.170.0 fijado que no_bundle no desactiva watch:
BundlerController pasa config.dev.watch ?? true a runBuild. Su rama noBundle &&
watch observa entry.moduleRoot; cada change ejecuta refreshExports/updateBundle
y entrega otro newBundle al callback aunque la fuente de entrada permanezca igual.
Esto explica el mecanismo de callbacks visibles iguales y referencias nuevas.
El arnés tenía state y otros temporales en ese árbol; el archivo exacto causante
del intento 11 sigue sin conocerse.

Para la medición se conserva una compilación previa autocontenida y se establece
**dev.watch=false** en el setupDevEnv de la copia en memoria del CLI fijado. No se
inventa una opción CLI --no-watch, no se modifica node_modules, no se descartan
callbacks recibidos y no se toca el Worker comercial. Las transformaciones siguen
componiendo con la observación de bundle/generaciones y los pins de código.

Desactivar rebuilds no autoriza ignorar cambios reales: un monitor comprueba la
integridad de application.mjs, wrangler.toml y configuration.fixture cada 100 ms,
y también antes y después de la carga. Los checkpoints esperan una lectura en
curso. Un cambio o archivo ilegible produce una categoría cerrada y detiene el
supervisor; no hay fallback ni contenido/rutas en el diagnóstico. El monitor se
retira antes de limpiar los temporales propios. No detecta ni pretende impedir
una alteración transitoria restaurada íntegramente entre comprobaciones; el
directorio es aislado y el arnés no escribe esos inputs durante la carga.

Las guardas de productor, ACK, runtime vivo, actualizaciones post-ACK y límite
pre-ACK se conservan intactas. No se cambió timeout HTTP de 2 s, plazo de 35 s,
perfil 1 VU/10 s/máximo 20 GET ni umbrales.

## Edge local y alcance E2E

Se comprobó la instalación existente de **Microsoft Edge 158.0.4370.45**. La nueva
selección local usa channel=msedge solo en Windows, modo offline, fuera de CI y
si el ejecutable existe. Respeta el canal explícito ya admitido. Si falta Edge,
no instala nada ni finge éxito; conserva el comportamiento previo de Chromium.
Las suites remotas no reciben selección automática. El workflow CI y su instalación
de Chromium permanecen byte a byte intactos.

Se ejecutó, sin descargas:

```powershell
node scripts/run-tests.mjs e2e
```

**12 E2E correctas, cero fallidas, salida 0; 18,1 s reportados por Playwright.**
El selector efectivo se comprobó como msedge. Cubren contextos aislados, UI local
adaptable, sesión/publicaciones/solicitudes con contratos sustituidos, catálogo
público y Swagger local sin tráfico externo. Los proveedores son dobles; estas
pruebas no acreditan Auth/RLS ni recorridos reales en Supabase.

Para repetirlas manualmente sin descargar Chromium:

```powershell
npm run test:e2e
```

No se ejecutó npm run verify completo en esta tarea: **no se declara aprobado**.
Tampoco se ejecutó GitHub Actions.

## Verificaciones sin red

```powershell
node --test --test-isolation=none --test-reporter=dot tests/frozen-worker-edge.test.mjs tests/worker-bundle-observer.test.mjs tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
node node_modules/typescript/bin/tsc -p tsconfig.playwright.json
```

**97 pruebas correctas, cero fallidas, salida 0; tipos salida 0.** Las ocho nuevas
pruebas cubren la transformación watch=false, el runBuild real en VM con/sin
watcher, inputs estables/cambiados/ilegibles, checkpoint concurrente, selección
Edge/CI/remoto y limpieza del monitor. Con watch=false el runBuild emitió solo la
construcción inicial; con watch=true un change simulado produjo otro callback.
No se usó red en esas pruebas. Seis comprobaciones de sintaxis pasaron.

## Única medición k6 real del Worker local

Tras verificar el arreglo y revisar el diff se ejecutó una sola vez:

```powershell
node scripts/check-wrangler-local.mjs --benchmark-k6 E:\UniMarket\.tools\k6\2.4.0\k6.exe
```

**Salida del comando 0; k6 0; passed-local-native-k6.** Arranque directo, generación
0, aplicación ordinal 2 y proxy ordinal 1 vivos, ACK 204 vigente. Se recibió un
solo bundle inicial; no hubo updates ni callbacks posteriores al ACK durante esta
ejecución. El monitor no detectó cambios en inputs y se retiraron los temporales.

| Métrica producida por k6 | Resultado |
| --- | --- |
| VUs | 1 |
| Ventana configurada | 10 s |
| Duración reportada de ejecución | 10140,8154 ms |
| GET medidos de catálogo | 18 |
| GET totales, incluido marcador | 19 (máximo permitido: 20) |
| Checks medidos | 100 % |
| Tasa de errores HTTP medida | 0 % |
| Latencia mínima / mediana | 10,5709 / 23,57665 ms |
| p95 / p99 | 236,50434 / 259,118148 ms |
| Latencia máxima | 264,7716 ms |
| RPS medidos / totales | 1,775005 / 1,873617 |

El marcador y las lecturas se validaron con HTTP 200 y sin error de transporte.
No se modificaron umbrales para pasar la ejecución. No hubo reintentos.

Estos resultados son de loopback con Wrangler/workerd, Express y **Supabase
simulado en memoria**, un producto sintético y carga deliberadamente pequeña.
Incluyen calentamiento y sobrecarga de esta laptop; no prueban capacidad de
Supabase, RLS, 500/2000 usuarios, 10000 cuentas, despliegue ni escalabilidad real.
CPU/RAM no se midieron. No se extrapolan resultados al entorno remoto.

## Archivos, integridad y pendientes

Se modificaron check-wrangler-local.mjs, wrangler-play-preload.mjs,
runtime-diagnostic.mjs y playwright.config.ts. Se añadieron frozen-worker-inputs.mjs,
local-browser.mjs y frozen-worker-edge.test.mjs, además de este informe, el diff
y el JSON del intento 12. No se instalaron herramientas ni dependencias.

Los hashes confirmaron que CI, perfil, umbrales, tasks.md, guardas post-ACK,
pins y todos los intentos históricos permanecen intactos. No se modificaron
migraciones, candidata, checkpoint, manifiesto o lock de T034; no hubo acciones
remotas, F03, cuentas, fixtures remotos, push o despliegue.

La medición local acotada ya tiene evidencia válida. No se convierte en cierre
de T058/T059 ni de criterios remotos: las dependencias de T034/RLS, integración
Supabase y CI real siguen pendientes. No se cambian tareas ni el conteo por esta
medición diagnóstica independiente. El archivo histórico que registraba bloqueos
anteriores se conserva, y este informe registra el resultado posterior.
