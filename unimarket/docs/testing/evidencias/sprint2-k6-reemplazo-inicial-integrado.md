# Reemplazo inicial de Miniflare integrado — revisión offline

2026-12-03. Se integra la excepción acotada solicitada en el arnés real,
no solo en el modelo anterior. **Sin preparación, k6, HTTP, SQL o conexiones**.
No se cambian Worker comercial, perfil, timeout HTTP de 2 s, tasks.md o resultados
históricos. T057 no se declara medición completada; T034/F03 siguen pendientes.

## Condiciones implementadas

1. El observador admite una aplicación Miniflare. Cada OS hijo conserva ordinal
   propio y generación de configuración. Inicialmente generación 0; solo se
   admite una actualización inicial a generación 1.
2. update_started liga setOptions al ordinal anterior vivo, antes de carga y
   con pausa del proxy observada. Invalida cualquier readiness/ACK anterior.
3. Solo se tolera la salida de ese ordinal si hubo solicitud y aceptación de
   SIGKILL en miniflare_set_options para la misma generación. Exige el evento de
   salida por SIGKILL con código null; cualquier otra salida/error queda bloqueada.
4. Se exige salida del anterior y spawn de un ordinal nuevo de la generación 1.
   El observador espera resolución de setOptions y ready de Miniflare; verifica
   un único reemplazo vivo de esa generación y emite update_completed/runtime_ready.
   Ninguna de esas señales, aislada, abre la puerta.
5. Solo se acepta ACK 204 del proxy para la generación actual, con aplicación
   nueva ready/viva y actualización completada. Una actualización durante carga,
   un segundo reemplazo, muerte del proxy/reemplazo, generación incorrecta,
   rechazo de actualización o plazo vencido detienen el arnés.

## Cómo se evita atribuir un ACK viejo a la generación nueva

El campo de generación se fija **al entrar en sendMessageToProxyWorker**, antes
de esperar su mutex. Se añade una clave privada numérica al mensaje de control
local; los reintentos conservan esa clave y no se reetiquetan.

`wrangler-control-generation.mjs` genera una inserción mínima sobre el código
CJS de Wrangler **solo en memoria**, cargada por el preloader de este arnés.
Se verifican antes versión/SHA de las fuentes instaladas. No se modifica
node_modules ni se añade lógica al bundle de negocio o del Worker publicable.
No se invoca play manualmente: se observa la llamada que Wrangler ya realiza.
El handler del proxy ignora el campo extra y conserva el control existente.

Si llega una operación/confirmación antigua, no se acepta como readiness de la
generación actual. El evento stale_play_ignored del observador produce bloqueo
de generación en la guarda; no se usa para eludir la validación. Si el formato
fuente o protocolo no coincide, el arnés falla cerrado. No se presume que una
interfaz interna sea estable fuera de las versiones fijadas.

## Plazos y datos conservados

Se mantienen **35 s totales** para preparación. Si cambia configuración mientras
el arnés prepara archivos locales, revalida readiness antes de la carga con
el plazo **restante**, nunca otros 35 s. Incluso un ACK válido no permite iniciar
después de vencer el plazo. HTTP conserva 2 s; el perfil conserva 1 VU/10 s y
máximo 20 GET (1 marcador + hasta 19 medidos), sin cambios de umbrales.

Los eventos añaden únicamente generation numérica al esquema cerrado previo.
El reporte permite ver generación actual, ordinal de aplicación y reemplazos
consumidos. Sin cuerpos, mensajes completos, URLs, rutas, argumentos, PID,
claves o tokens en el diagnóstico persistido. Se mantiene la correlación entre
solicitud de terminación y salida; no se reescriben los intentos anteriores.

## Pruebas realizadas

```powershell
node --test --test-isolation=none tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

Resultado final: **57 correctas, 0 fallidas, salida 0**. Sintaxis de los cinco
scripts afectados comprobada. Se usan el observador y la guarda reales con
ChildProcess/Miniflare/temporizadores dobles; no procesos workerd reales.
También se ejecuta el método exacto del CLI instrumentado en VM para comprobar
que un play encolado antes de la actualización no cambia de generación al
desbloquear su mutex.

Casos cubiertos: reemplazo completo correlacionado; SIGKILL sin solicitud o
con generación incorrecta; segundo reemplazo; actualización durante carga
simulada; fallo antes/después del cierre anterior; salida del proxy o del nuevo
runtime; falta de ready o fin de actualización; ACK anticipado/antiguo/no 204;
timeout total sin reinicio de reloj; vencimiento pese a un ACK previo; esquema
sanitizado y rechazo de doble instrumentación de fuente.

Las repeticiones locales de esta suite respondieron a cambios posteriores en
la integración y al endurecimiento del plazo; no se ejecutaron suites globales
ni se repitió la preparación o la carga para obtener éxito.

## Diff y revisión

[Diff de scripts](sprint2-k6-reemplazo-inicial-integrado.diff): comparación contra
la copia exacta anterior a esta integración para los cinco scripts existentes,
más alta del nuevo módulo de etiquetado. Pruebas actualizadas en
tests/worker-lifecycle.test.mjs. Se revisó especialmente la asociación de ordinal/
generación, el etiquetado anterior al mutex y la ausencia de ampliación de plazos.

Cambios: scripts/wrangler-runtime-observer.mjs, worker-lifecycle.mjs,
runtime-diagnostic.mjs, wrangler-play-preload.mjs, wrangler-control-generation.mjs,
check-wrangler-local.mjs y tests/worker-lifecycle.test.mjs, además de esta evidencia.
Las fuentes de Wrangler/Miniflare siguen coincidiendo con los hashes fijados.

**Límite:** las pruebas prueban control de flujo con dobles, no disponibilidad
real de la nueva instrumentación. La carga y preparación siguen sin ejecutar
en esta intervención. Una futura preparación requiere revisión/autorización
separada; no se inicia automáticamente ni se marca tarea remota completa.
