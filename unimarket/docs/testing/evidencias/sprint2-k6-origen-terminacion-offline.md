# Origen de SIGKILL — revisión e instrumentación exclusivamente offline

2026-12-02. No se ejecutaron preparación, Wrangler/workerd, k6, HTTP o conexiones.
Solo lectura estática y pruebas con procesos simulados. Se conserva íntegra la
[preparación 05](sprint2-k6-preparacion-procesos-05.json): Worker ordinal 2,
SIGKILL, exitCode null, preparación detenida antes de play/carga.
**El emisor y la causa histórica siguen desconocidos.**

## Rutas encontradas en las fuentes instaladas

| Ruta | Qué puede terminar | Qué demuestra / qué no |
|---|---|---|
| Miniflare Runtime.dispose(), index.js alrededor de 42685 | Su workerd mediante `runtimeProcess.kill("SIGKILL")` | Existe una ruta local explícita compatible con la señal; no consta que se invocara en el intento 05 |
| Runtime.updateConfig(), alrededor de 42586 | Llama primero a dispose del runtime previo | Una actualización puede terminar el workerd anterior sin ser un crash; no se registró cuál actualización ocurrió |
| Miniflare setOptions y actualización de configuración | Puede conducir a updateConfig/dispose | Wrangler LocalRuntimeController usa setOptions al recargar; las pausas históricas no prueban que alcanzara el kill |
| Miniflare dispose y su disposeController.abort | Cierre de su runtime; Runtime.dispose ejecuta SIGKILL | Cancelación/cierre son posibilidades estáticas; no hay evento causal histórico |
| Hook de salida de Miniflare | Llama a runtime.dispose | Puede cerrar el runtime cuando termina el proceso que lo controla; el histórico no identifica ese origen |
| Limpieza del arnés | taskkill /T /F sobre el árbol propio | Se ejecuta en finally después del fallo/retorno. No explica el runtime_exited que ya había disparado local_worker_exited |
| Timeout/cancelación del generador | Mata el hijo k6; el cierre posterior retira Wrangler | No aplicó al intento 05: prepare-only nunca inició k6 |
| Timeout de preparación | Marca fallo y después entra en limpieza | No hay categoría de timeout en el intento 05; no atribuirle la señal |
| process.kill(pid,0) del arnés | Consulta liveness | No solicita terminación; no confundir con kill SIGKILL |
| SO, otro proceso, herramienta anfitriona | Posible terminación externa | No hay auditoría del emisor conservada; no se afirma que ocurriera |

Fuentes: scripts/check-wrangler-local.mjs, scripts/worker-lifecycle.mjs,
scripts/wrangler-runtime-observer.mjs, node_modules/miniflare/dist/src/index.js
y LocalRuntimeController/ProxyController del Wrangler 4.170.0 instalado.
No se modificaron dependencias ni se descargaron fuentes.

## Registros existentes y límites

Los artefactos locales del supervisor conservan el evento de salida, rol,
ordinal y señal, pero ninguna llamada kill previa, contexto setOptions/dispose
o identidad del emisor. Los logs de Wrangler se capturaron solo en memoria y
sus temporales fueron retirados. No hay una traza causal recuperable en esos
artefactos; no se reconstruye desde otras corridas ni locks de T034.

Por ello no se sustituye la causa desconocida por «recarga normal», «Miniflare
lo mató», «timeout» o «crash». Tampoco se inventa un código numérico para SIGKILL.

## Instrumentación preparada, sin nueva ejecución

El observador de cada ChildProcess workerd envuelve su método kill sin cambiar
argumentos, señal, valor devuelto o excepción original. Registra:

1. termination_requested antes de invocarlo.
2. termination_request_accepted/rejected según su resultado; un rechazo no se
   presenta como señal enviada.
3. runtime_exited independientemente, con código/señal realmente recibidos.

Se marcan los ámbitos públicos setOptions y dispose y se propaga su contexto
asíncrono. Los orígenes permitidos son miniflare_initialization,
miniflare_set_options, miniflare_dispose, wrangler_child_kill_unknown_context,
harness_cleanup, supervision_cancellation, k6_timeout, output_limit y unobserved.

El campo terminationOrigin es **un contexto observado de la solicitud local**,
no un stack, mensaje libre, identificación de una persona o prueba de causalidad
del SO. Un callback puede heredar un contexto; no inferir intención empresarial
de esa etiqueta. La salida conserva unobserved como origen causal: una solicitud
compatible y una salida deben correlacionarse por ordinal y señal, sin confundir
correlación con una auditoría del emisor externo.

El arnés marca la limpieza como etapa cleanup y conserva esos eventos al final,
sin reemplazar la primera causa de preparación. Timeout/cancelación de k6 se
etiquetan como objetivo k6, no como salida de la aplicación. Nada habilita
ignorar una salida o continuar sin ACK de play, incluso si el kill fue solicitado
en una recarga observada.

Esquema cerrado: stage, event, role, ordinal, exitCode, signal, errorCategory y
terminationOrigin. No se guardan PID, argumentos, rutas, URL, cuerpo, stack,
objetos Error o mensajes completos. No se añade ningún dump de stdout/stderr.
El timeout HTTP sigue en **2 segundos** y el perfil no cambia.

## Verificaciones offline

```powershell
node --test --test-isolation=none tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
node --check scripts/wrangler-runtime-observer.mjs
node --check scripts/check-wrangler-local.mjs
```

Resultado final: **43 correctas, cero fallidas, salida 0**, sintaxis correcta.
Son dobles EventEmitter/temporizadores, no procesos ni respuestas de negocio.
Cobertura adicional: solicitud en setOptions/dispose, contexto conservado tras
un await, salida sin solicitud observada, kill desde contexto desconocido,
solicitud rechazada/excepción, timeout simulado, cancelación y separación de la
limpieza. Los campos no permitidos se descartan. No se ejecutaron suites ajenas.

## Condición antes del siguiente intento

1. Revisar esta instrumentación y sus límites: es una observación específica de
   las fuentes fijadas, todavía sin validación real de la ruta de origen.
2. Autorizar por separado **una preparación sin carga** que conserve solicitud,
   resultado y salida para el mismo ordinal. Si falta la solicitud, el origen
   continúa desconocido; si faltan rol/código/señal se detiene sin reintentar.
3. Mantener guardas: no iniciar k6 sin ACK 204 y runtimes supervisados vivos;
   no aceptar como inocuo un SIGKILL por llevar etiqueta setOptions o dispose.
   Cambiar el tratamiento de una recarga requeriría una decisión posterior.

No se ejecuta ese paso aquí. Intentos históricos, tasks.md, T057, T034/F03 y
puertas de aplicación sin cambios; ninguna medición se declara completada.
