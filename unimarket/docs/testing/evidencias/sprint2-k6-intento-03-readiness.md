# Intento 03 — diagnóstico offline de readiness, proxy y cierre

2026-12-02. Sin k6, Wrangler/workerd, HTTP, sockets o conexiones reales. No se
leyeron .env/credenciales. No se modificaron arnés, timeout, perfil, umbrales,
tareas, migraciones ni los resultados de los intentos anteriores. Solo se
añadieron pruebas y este informe; T057 no se convierte en medición aprobada.

## Qué quedó conservado

[Intento 03](sprint2-k6-local-intento-03.json): salida 108,
marker_transport_error, HTTP 0, transportCode 1050, iterationDiagnostic null,
loopbackOnly true, providerContacted false y temporaryResourcesRemoved true.
No contiene timestamps de readiness/entrada al handler/play/salida de procesos.
No identifica si el proxy o Worker se detuvieron durante la petición.

El arnés conserva stdout/stderr de Wrangler solo en una cadena en memoria;
al terminar elimina su directorio temporal aislado y borra la cadena. El
envoltorio del intento 03 guardó únicamente el JSON filtrado: ni el texto de
logs ni los campos childExitCode/runtimeReadyLogged del informe interno.
No hay una traza persistida de la cronología de ese intento en sus artefactos
de evidencia. No se intenta reconstruirla desde otras corridas o locks T034.

## Orden comprobado en el código exacto

1. Se construye la fixture; se elige un puerto 127.0.0.1 y se libera la reserva.
2. Se inicia Wrangler 4.170.0 con --local y configuración/HOME temporales.
3. El modo k6 espera el mensaje Ready on del mismo puerto, verificando exitCode
   en cada vuelta. Ventana de readiness 35000 ms y máximo 120 vueltas de 250 ms;
   no realiza HTTP técnico para comprobar la preparación.
4. Después lanza k6 mediante spawnSync. El marcador tiene timeout **2 s**;
   el perfil sigue 1 VU/10 s y máximo 20 GET. El proceso k6 tiene límite 25 s;
   el envoltorio superior espera hasta 100 s. No se cambiaron esos valores.
5. Solo después de que spawnSync retorna se evalúa el resultado y se entra
   en finally. Allí se detiene el árbol propio con taskkill y se eliminan sus
   temporales. **El cierre explícito del arnés no precede al timeout del GET.**

Una salida independiente del proceso sigue siendo posible: spawnSync bloquea
el event loop del padre y retrasa el procesamiento de eventos de stdout/exit.
Un exitCode null observado antes de esa espera no prueba que el hijo siguiera
vivo durante todo el GET. Además, la condición actual no contempla signalCode
ni invalida una señal Ready antigua si después hay una pausa/recarga.

## Qué significa Ready en Wrangler 4.170.0 instalado

Fuentes leídas, sin ejecutarlas como servicio:

- node_modules/wrangler/wrangler-dist/cli.js: ProxyController,
  onReloadComplete, sendMessageToProxyWorker y ProxyControllerLogger.logReady.
- node_modules/wrangler/wrangler-dist/ProxyWorker.js: fetch, processQueue y
  processProxyControllerRequest.
- node_modules/miniflare/dist/src/index.js: emisión del texto Ready on.

El logger del proxy difiere Ready hasta resolver localServerReady. Esta promesa
se resuelve en onReloadComplete del Worker. **No es correcto describir Ready
como un mero puerto abierto anterior al primer reloadComplete.** El arnés solo
puede iniciar k6 después de haber observado ese texto del puerto esperado.

Pero onReloadComplete resuelve la promesa y solicita play al proxy **sin await**
de esa operación. La disponibilidad del proxy y la del Worker son señales
separadas. Por tanto, el texto no demuestra ACK de play ni que la petición ya
pueda atravesar el proxy. ProxyWorker encola peticiones mientras proxyData esté
ausente y las libera al procesar play. La fixture, además, inicializa su producto
en memoria al entrar por primera vez; Ready no certifica ese paso de aplicación.

**Conclusión:** no se demuestra que el GET se enviara antes del primer
reloadComplete; sí existe una ventana permitida por el código entre el mensaje
y la confirmación de play. Tampoco se demuestra que esa ventana durara dos
segundos, causara el 1050 o que el Worker terminase en el intento 03.

## Pruebas sin red

```powershell
node --test --test-isolation=none tests/local-worker-readiness.test.mjs
```

Resultado final: **8 correctas, 0 fallidas, salida 0**. Se reutilizan el bucle
real del arnés y métodos del Wrangler instalado en VM con reloj/promesas y
transporte dobles. Ningún proceso de servidor o cliente HTTP real se inicia.

- Sin Ready o con otro puerto, readiness no se libera ni hace HTTP.
- Una señal fragmentada solo libera la espera al completar el puerto correcto.
- Una salida ya observada antes de la señal impide iniciar la carga.
- Se evidencian las limitaciones actuales de Ready antiguo y signalCode ignorado.
- Ready espera reloadComplete, pero puede imprimirse con play todavía pendiente.
- El ProxyWorker real en VM encola el marcador y lo libera al recibir play.
- La posición de taskkill es posterior al retorno de k6 y timeout sigue 2 s.
- El resultado histórico 108/1050 permanece idéntico.

La primera ejecución de estas pruebas tuvo un fallo del doble: Node Headers no
implementa getAll como workerd. Se añadió un shim solo en la prueba y se repitió
esa suite nueva. No es un defecto demostrado del Worker ni una reproducción del
1050. La VM prueba el control de cola, no rendimiento o equivalencia con workerd.

## Evidencia que falta y próximo paso local propuesto

Faltan tiempos relativos y orden de: creación del hijo, Ready observado,
arranque de k6, error/exit/signal del hijo, entrada a la fixture, final de su
inicialización, retorno de k6 y comienzo de limpieza. También falta confirmación
de que play se aplicó. Los logs eliminados no se pueden recuperar del JSON.

Antes de un futuro intento, proponer revisión separada del arnés para ejecutar
k6 de forma asíncrona, seguir drenando los pipes y observar error/exit/signal;
registrar únicamente eventos permitidos con tiempos relativos y códigos, sin
mensajes completos, cuerpos o destinos. Una señal de readiness debe invalidarse
ante salida/pausa/recarga y no confundirse con éxito del marcador. No atribuir
garantías adicionales a IPC o APIs internas sin revisar su implementación.

No se aplica esa propuesta en este diagnóstico. No se aumenta timeout, añade
sleep, realiza un GET extra o repite la carga para ocultar el fallo. La causa
raíz histórica permanece **no confirmada por falta de cronología conservada**.
