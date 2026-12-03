# k6 local — puerta por ACK de play y supervisión asíncrona

2026-12-02. Se corrige únicamente el arnés local. Perfil, umbrales, timeout
HTTP **2 s**, tasks.md e intentos históricos sin cambios. No se declara medición
completa, integración Supabase/RLS o CI aprobada. Sin SQL, push o despliegue.

## Implementación

- `scripts/wrangler-play-preload.mjs` instala un observador **solo en memoria**
  del hijo directo Wrangler. No modifica node_modules ni el Worker publicable.
  Versiones/fuentes verificadas por SHA-256 en `wrangler-observer-pin.json`:
  Wrangler 4.170.0 y Miniflare 5.20261129.0-beta. Si cambian, se bloquea.
- `wrangler-runtime-observer.mjs` envuelve las llamadas de control existentes
  a Miniflare. Confirma play solo al terminar su dispatch con **204**, con
  generación vigente y runtime observado vivo. El handler instalado del proxy
  aplica proxyData/procesa la cola antes de devolver ese 204. No se genera un
  GET adicional de readiness ni se llama al endpoint de control desde el padre.
- El observador registra spawn/error/exit de los workerd creados en el contexto
  de cada instancia Miniflare. No transmite PID, argumentos, headers, cuerpos
  o logs: solo ID ordinal interno, rol y evento por IPC privado de esta corrida.
- `worker-lifecycle.mjs` exige Ready del puerto esperado, observador disponible,
  proxy y aplicación observados vivos, y ACK. Ready solo nunca habilita k6.
  Pausa/play nuevo invalida la señal. Salida/error bloquea o cancela la carga;
  reinicio no se convierte automáticamente en autorización de reintento.
- Preparación máxima 35 s; faltante de ACK y vencimiento tienen categorías
  sanitizadas distintas. El spawn de k6 pasa a ser asíncrono: se siguen drenando
  pipes y recibiendo eventos de procesos mientras corre. Se conserva el límite
  del proceso k6 de 25 s, separado del timeout HTTP de 2 s.
- Sigue existiendo una carrera inevitable entre comprobar liveness e iniciar
  un proceso; la supervisión continúa después y cancela k6 ante pérdida de la
  señal. No se presenta un evento observado como prueba permanente de salud.

## Pruebas sin red

```powershell
node --test --test-isolation=none tests/worker-lifecycle.test.mjs
node --test --test-isolation=none tests/local-worker-readiness.test.mjs
```

Resultado final: **18 + 8 = 26 correctas, 0 fallidas**. Sintaxis de arnés,
preloader, observador y supervisor correcta. Sin k6, HTTP, sockets o runtimes
reales durante las pruebas. Usan hijos EventEmitter, transporte y temporizadores
dobles; no certifican todavía el observador en todos los caminos del runtime.

Cobertura: Ready antes de play; salidas antes de play; falta de señal; timeout
de preparación; salida de proxy/aplicación durante carga y cancelación del hijo;
ACK no 204 o tardío tras pause; coincidencia de fuentes con los hashes fijados;
filtrado de eventos sin datos privados. Se conserva la demostración estática de
que el texto Ready original no es un ACK de play.

## Única preparación real autorizada — detenida sin perfil

[Resultado sanitizado separado](sprint2-k6-local-intento-04.json).

El arnés se invocó una sola vez mediante el mismo punto de entrada que
`npm run measure:worker:local`. El verificador identificó el binario fijado;
la puerta de preparación **no inició el perfil k6**. No se realizó el GET del
marcador ni lectura de catálogo desde k6.

Secuencia observada: observer_ready, dos runtime_spawned, runtime_exited.
No hubo play confirmado. Resultado de aquella implementación:
**local_worker_exited**, salida del comando 1, k6ExitCode null,
profileExecutionsThisIntervention **0**. Los temporales se retiraron. No hay
métricas de carga ni reintento. No hubo destinos de proveedor remotos.

### Límite de clasificación y corrección offline posterior

Tras detenerse se contrastó el conversor instalado: Miniflare V5 recibe el
nombre como `workers[].config.name`, mientras que el primer observador buscaba
solo `workers[].name`. Por ello la etiqueta worker del intento 04 **no distingue
fiablemente si el proceso que terminó era proxy o aplicación**. La terminación
de un workerd y la ausencia de ACK sí quedaron observadas; no se atribuye causa
a un proceso concreto ni se reconstruyen código de salida o mensaje no guardados.

Se corrigió localmente la lectura del nombre V5 y se ajustaron los dobles a esa
estructura real. Las 18 pruebas afectadas volvieron a pasar sin red. No se
repitió preparación, perfil o petición tras esa corrección. El resultado del
intento 04 se conserva como ocurrió y no se convierte en éxito retroactivo.

## Estado final y bloqueo

La implementación espera un ACK comprobable y supervisa los eventos en paralelo,
pero **readiness real todavía no quedó acreditado**. La clasificación V5 corregida
y el ciclo completo necesitan una futura preparación revisada; no hay otro
intento autorizado ejecutado en esta intervención. La terminación observada no
demuestra la causa de los timeouts 1050 de los intentos previos.

No se ha aumentado timeout, eliminado checks o aceptado respuestas inválidas.
T057 conserva su estado anterior, sin atribuirle una medición válida. T034,
F03/corrida bloqueada e integración real no cambian. El observador depende de
internos fijados; no usarlo como interfaz estable ni trasladarlo a producción.
