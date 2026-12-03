# setOptions durante arranque — causa comprobable y propuesta para revisión

2026-12-03. Investigación estática y pruebas sin red. No se ejecutó preparación,
k6, HTTP, SQL o conexión remota. No se modificaron arnés ejecutable, código
comercial, perfil, timeout, tareas o intentos históricos.

## Quién llama y en qué orden

En Wrangler **4.170.0**, con el único config local que usa el arnés, la ruta es:

1. BundlerController emite bundleComplete.
2. LocalRuntimeController.#onBundleComplete construye opciones desde config/bundle,
   añade handleUncaughtError y usa convertV4MiniflareOptions.
3. Sin instancia existente, crea `new Miniflare(miniflareOptions)`.
4. Con instancia existente, llama a `await this.#mf.setOptions(miniflareOptions)`.
5. Espera `this.#mf.ready` y emite reloadComplete del bundle vigente.
6. ProxyController procesa reloadComplete y solicita play con los datos actuales.

Los sitios de la distribución fijada están en cli.js, aproximadamente líneas
219028 (LocalRuntimeController), 219201 (MultiworkerRuntimeController) y 97800
(ProxyController). El de Multiworker es una ruta alternativa; el de ProxyController
es para el proxy, no el proceso de aplicación identificado en el intento 06.
No se guardó un stack/caller ID histórico: esta identificación del llamador
concreto es reconstrucción estática de la ruta single-config del arnés.
El observador no origina setOptions: intercepta y reenvía una llamada existente.

El [intento 06](sprint2-k6-preparacion-origen-06.json) sí observó este orden:
spawn de aplicación ordinal 2 → ámbito miniflare_set_options → solicitud SIGKILL
aceptada → salida del mismo ordinal. Por tanto, la actualización ocurre **después
de crear el primer proceso Worker y antes del ACK de preparación**, no antes de
iniciar ese proceso. Esto no demuestra que se hubiera servido una petición de negocio.

## Qué opción cambió: dato no conservado

No existen snapshots, categorías de diferencias o firmas de opciones anteriores
y nuevas en el intento 06. **No se puede identificar un campo cambiado** ni
afirmar que fueran idénticas. Tampoco se conoce qué provocó el nuevo bundleComplete.
No se atribuye a puerto, bindings, inspector, handler, archivos o configuración.

Hay un hecho importante en **Miniflare 5.20261129.0-beta** fijado:

- setOptions pasa por su mutex a #setOptions, valida/reemplaza opciones y vuelve
  a #assembleAndUpdateConfig sin exigir una comparación de igualdad.
- El ensamblado invoca Runtime.updateConfig.
- Runtime.updateConfig comienza con `await this.dispose()`; dispose solicita
  SIGKILL al proceso anterior y espera su salida antes de arrancar el siguiente.
- Incluso pasar dos veces el mismo objeto de opciones alcanza dos ensamblados.
  La prueba usa los métodos reales con dependencias sustituidas; no se inicia runtime.

La comparación didMiniflareOptionsChange de Wrangler corresponde al proxy;
no debe extrapolarse al camino de setOptions de la aplicación.

**Causa comprobable del bloqueo:** hay una terminación solicitada dentro de
setOptions, compatible con el reemplazo que implementa Miniflare. El arnés
actual falla inmediatamente ante cualquier salida y cierra Wrangler antes de
verificar un posible reemplazo. No prueba un crash comercial. El motivo del
evento de actualización y el campo eventualmente cambiado siguen pendientes.

## Corrección propuesta — no integrada en producción del arnés

No recomiendo descartar setOptions ni coalescer eventos por un sleep: podrían
contener el bundle final que debe aplicarse. Hacer toda la configuración antes
del primer constructor exigiría controlar el ciclo de bundling con otra API;
no se ha demostrado que el CLI actual tenga esa barrera estable.

Para conservar Wrangler y sus actualizaciones, se propone una excepción acotada:

1. Solo durante preparación y con el proxy pausado, abrir una generación de
   actualización ligada a la misma instancia Miniflare y al ordinal anterior.
   Incrementar generación al entrar en setOptions e invalidar readiness previo.
2. Considerar candidata a reemplazo esperado únicamente la salida del ordinal
   anterior con solicitud/aceptación SIGKILL observada dentro de ese setOptions
   y esa generación. No tolerar salidas de proxy, externas, sin correlación o
   durante la carga. Aceptar una solicitud no basta para aprobar disponibilidad.
3. Esperar salida del anterior, spawn de un ordinal fresco y verificación de
   ready del runtime nuevo. Exigir finalización de setOptions para esa generación.
   Asociar proceso/generación dentro del observador de la instancia, sin publicar
   valores de opciones, rutas, secretos o direcciones.
4. Dejar que Wrangler emita reloadComplete y solicite play por su canal actual;
   **no enviar play manualmente**. El arnés solo acepta su ACK 204 después de
   verificar la instancia nueva y para la generación vigente. ACK previo u
   obsoleto no habilita k6.
5. Propuesta conservadora para revisión: como máximo un reemplazo inicial y
   dentro del plazo total actual de preparación (35 s, sin reiniciar el reloj).
   Si son necesarios más, detenerse para revisar; no crear bucles de reintentos.
6. Mantener timeout HTTP 2 s, perfil 1 VU/10 s/máximo 20 GET, checks y no-store.
   No añadir GET de preparación ni ampliar el timeout. El marcador conserva su
   función de comprobar la fixture al iniciar el perfil, si se autoriza después.

El protocolo real necesitaría eventos de generación, ready del reemplazo y
finalización, correctamente ligados al ordinal. **El modelo de prueba no sustituye
esa instrumentación ni modifica hoy la regla fail-fast del arnés.**

Para identificar en una futura preparación el tipo de diferencia, podría
añadirse una comparación en memoria limitada a categorías públicas aprobadas
(manifest/compatibilidad/conjunto estructural de bindings), publicando solo
booleanos por categoría. No serializar/hachear valores secretos ni opciones
completas. Sin cubrir todos los campos, «sin diferencias observadas» no significa
opciones idénticas. Esa comparación todavía no se implementó.

## Pruebas nuevas, sin red

```powershell
node --test --test-isolation=none tests/worker-startup-order.test.mjs
```

**12 correctas, 0 fallidas, salida 0.** No se repitieron las 43 pruebas anteriores
porque no cambió código ejecutable del arnés. Una primera ejecución de la suite
nueva falló por extraer el método privado como si fuera público; se corrigió el
anclaje de extracción y se repitió solo esta suite. No fue un fallo de Miniflare.

Separación de evidencia:

- Cuatro pruebas sobre fuentes exactas fijadas: SHA/versiones; controlador
  constructor→setOptions→ready; mismo objeto alcanza dos ensamblados; y
  updateConfig/dispose espera la salida antes del reemplazo. Se ejecutan fragmentos
  reales en VM con límites externos sustituidos, no Miniflare completo/workerd.
- Ocho pruebas del **modelo propuesto**, en
  tests/fixtures/worker-startup-reload.model.mjs: reemplazo conocido; kill sin
  solicitud; salida del proxy; ordinal/generación obsoletos; ACK anticipado/no 204;
  falta de ready; plazo vencido y recarga durante carga. No se importan desde el
  arnés o producto y no acreditan funcionamiento nativo.

Se requiere revisar la excepción propuesta antes de integrarla y antes de
autorizar otra preparación. No se repitió la preparación; T057/T034 y los
resultados históricos permanecen sin cambios.
