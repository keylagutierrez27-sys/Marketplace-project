# Reemplazo inicial entre play solicitado y ACK — revisión offline

2026-12-03. No se ejecutó preparación, Wrangler/workerd, k6, HTTP, SQL ni servicio
remoto. Se conservan íntegros los intentos históricos y sus resultados.

## Orden comprobado

El registro de la preparación 08 conserva: construcción por bundle_callback;
proxy_paused; runtime_ready; Ready de Wrangler; play_requested de generación 0;
segundo evento bundle_callback; selección para set_options; update_started de
generación 1 y rechazo local_update_invalid. No contiene ACK 204 ni inicio de k6.
Ese segundo evento no es una segunda llamada a setOptions: es la primera llamada
posterior al constructor.

Se contrastó el código fijado de Wrangler 4.170.0:

- ProxyController.sendMessageToProxyWorker encola el control mediante su mutex y
  espera dispatchFetch. El observador emite play_requested antes de esperar su
  respuesta: solicitud y ACK son hechos distintos.
- LocalRuntimeController procesa bundleComplete bajo su mutex. Si ya existe
  Miniflare, espera setOptions, espera mf.ready y solo después emite reloadComplete.
- ProxyController.onReloadComplete solicita play con los datos del runtime nuevo.
- La generación se conserva desde el enqueue; una respuesta del play anterior no
  puede convertirse en confirmación de la generación nueva.

Por tanto, en el intento 08 la primera actualización todavía ocurrió dentro de
la ventana de inicialización sin ACK. La ausencia de k6 por sí sola **no** autoriza
actualizaciones: tras un ACK válido quedan prohibidas aun si k6 no comenzó.
No se demuestra equivalencia completa de opciones ni se suprime un bundle por
igualdad parcial de contenido.

## Cambio acotado del arnés

[Diff revisado de scripts y pruebas](sprint2-k6-preack-inicializacion.diff).

- Se separan playRequested y acknowledgedOnce. Antes del primer ACK, el control
  puede estar pausado o esperando la respuesta de play; solo se admite un
  reemplazo inicial sobre el ordinal vivo y la generación siguiente.
- Permanecen obligatorias la solicitud y aceptación correlacionadas de SIGKILL
  por setOptions, la salida del ordinal anterior, el spawn de un ordinal nuevo,
  la finalización de setOptions y la disponibilidad del runtime nuevo.
- No se inventa un ACK ni se generan controles adicionales. Se espera el play
  que Wrangler solicita tras reloadComplete. Solo su respuesta 204, con generación
  vigente, época de control vigente y ambos procesos vivos, confirma readiness.
- Una respuesta 204 antigua puede descartarse únicamente mientras sigue pendiente
  el reemplazo inicial y no existe ACK aceptado. No libera readiness. Una respuesta
  antigua no 204 sigue siendo fallo. Una respuesta vieja tras el ACK vigente
  tampoco se acepta como inicialización.
- La aplicación hija conserva un cerrojo de ACK: cualquier setOptions posterior
  se rechaza **antes de llamar al método original**, incluso si es el primero y
  no comenzó k6. El supervisor también lo rechaza como local_update_after_ack.
  Una pausa posterior no reabre la puerta. Durante carga conserva
  local_update_during_load. Un segundo reemplazo pre-ACK sigue bloqueado por
  local_startup_update_limit.
- El plazo total original de **35 segundos** no cambia ni se reinicia. El timeout
  HTTP del perfil sigue en **2 segundos**. No se modifican perfil ni umbrales.

## Evidencia local y límites

```powershell
node --test --test-isolation=none --test-reporter=spec tests/worker-bundle-observer.test.mjs tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

**78 pruebas correctas, cero fallidas, salida 0**. Ocho casos nuevos cubren:

1. Play solicitado sin ACK, reemplazo completo, respuesta antigua descartada y
   ACK nuevo de generación 1 requerido.
2. Primer setOptions posterior al ACK rechazado sin kill ni nuevo proceso,
   también después de otra pausa y sin iniciar k6.
3. Actualización sin pausa/control inicial observado rechazada.
4. ACK nuevo sin finalización o sin ready rechazado.
5. ACK antiguo posterior al ACK vigente rechazado.
6. Respuesta antigua no 204 rechazada.
7. Runtime nuevo muerto antes de la respuesta no produce ACK.
8. Orden setOptions → ready → reloadComplete y solicitud play en las fuentes
   exactas fijadas de Wrangler.

Se ajustaron las expectativas anteriores donde la nueva regla es más estricta
tras el ACK. Continúan pasando los casos de segundo reemplazo pre-ACK, muerte
de procesos, SIGKILL sin correlación, actualización durante carga y plazo total
compartido (35000 ms iniciales, 23000 ms restantes tras 12000 ms simulados).
Las cuatro comprobaciones de sintaxis pasaron. El diff se revisó contra la
instantánea previa; pins y dependencias permanecen intactos.

Estas pruebas usan VM, relojes, respuestas y procesos simulados: verifican la
máquina de estados y que el método original no se invoca tras el ACK, pero **no
acreditan una preparación real con esta versión corregida**. Esa validación queda
pendiente; no se ejecutó automáticamente. Tampoco se acredita una medición k6.

Los hashes de tareas, arnés de ejecución, perfil, pins y evidencias históricas
coincidieron con la instantánea previa. Se modificaron únicamente los tres
scripts del observador/guarda/diagnóstico, sus pruebas y estos artefactos nuevos.
No se cambió código comercial ni estado de tareas, T034 o F03.
