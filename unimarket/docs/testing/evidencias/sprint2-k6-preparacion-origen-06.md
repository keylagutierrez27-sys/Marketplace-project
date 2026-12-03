# Preparación 06 — solicitud y salida correlacionadas por ordinal

2026-12-03. Autorizada una sola preparación local tras revisar instrumentación
y pruebas. Se revisaron como altas completas los seis archivos aún no rastreados
por Git; no se inventó una comparación con una versión indexada inexistente.
Se comprobó que solicitud, aceptación/rechazo y salida usan el mismo processRecord
por hijo y que el esquema de salida admite solo campos y categorías cerrados.

Pruebas previas:

```powershell
node --test --test-isolation=none tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

**43 correctas, cero fallidas, salida 0**; sintaxis correcta. Sin red durante
las pruebas. Los hashes de instrumentación, perfil, tasks.md y evidencias
históricas se protegieron antes de ejecutar y coincidieron después.

## Ejecución única

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

Se ejecutó exactamente una preparación, sin k6 ni llamadas de negocio/remotas.
[Resultado sanitizado](sprint2-k6-preparacion-origen-06.json).
El arnés se detuvo por local_worker_exited antes del ACK 204 de play.

| Dato | Observación |
|---|---|
| Proceso | Aplicación Worker, ordinal 2 |
| Etapa | preparation |
| Contexto de la solicitud de terminación | miniflare_set_options |
| Señal solicitada | SIGKILL |
| Solicitud aceptada por ChildProcess.kill | true |
| Evento de salida | runtime_exited del mismo Worker/ordinal 2 |
| Código / señal de salida | null / SIGKILL |
| Última categoría del proceso | process_signaled |
| Estado observado antes de la solicitud | Registrado vivo, sin salida previa observada |
| Estado tras runtime_exited | Terminado |
| Proxy | Ordinal 1; sin ACK y sin salida previa observada antes del cierre |

Secuencia conservada para el ordinal 2: lifecycle_operation_started con ámbito
miniflare_set_options → termination_requested(SIGKILL) →
termination_request_accepted → runtime_exited(SIGKILL). La limpieza del arnés
se registra después, en etapa cleanup y como objetivo Wrangler. Su código 1
no se confunde con el exitCode null del workerd terminado por señal.

## Interpretación y límites

Ahora sí se observó una solicitud local de terminación aceptada mientras se
ejecutaba setOptions, seguida de una salida compatible del mismo ordinal.
Es coherente con la ruta estática de actualización de Miniflare que dispone
del runtime anterior mediante SIGKILL. **No demuestra un fallo comercial del
Worker ni explica por qué Wrangler solicitó esa actualización**. No hay auditoría
del emisor del SO; el campo de origen de runtime_exited permanece unobserved,
y el contexto proviene explícitamente del evento de solicitud correlacionado.

El estado vivo anterior es el estado observado por eventos spawn/exit, no un
sondeo continuo del SO. La salida confirma que el proceso ya no seguía vivo.
exitCode null es el valor recibido al terminar por señal, no un código perdido
ni una conversión a 137. No se declara que el proxy continuara vivo después
de la limpieza; solo que no se observó su salida antes de ella.

El arnés conserva su política de detenerse ante cualquier runtime terminado:
no se ignoró la salida ni se esperó automáticamente una sustitución. No se
modificó la política de recarga, timeout HTTP de 2 s o umbrales para forzar éxito.
No se realizó otra preparación tras este resultado.

No se guardaron mensajes completos, cuerpos, rutas, argumentos, PID o secretos.
Los temporales propios se retiraron. Los intentos anteriores conservan sus
conclusiones históricas; el hallazgo nuevo no rellena retroactivamente sus datos
desconocidos. T057/tasks.md, T034/F03/corrida e integración real no cambian.
