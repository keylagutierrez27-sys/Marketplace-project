# Diagnóstico offline de la segunda actualización — intento 07

2026-12-03. Revisión de los registros existentes y del código fijado de Wrangler
4.170.0 y Miniflare 5.20261129.0-beta. No se ejecutó preparación, k6 ni HTTP.

## Causa comprobable y límite de la evidencia

El [registro histórico](sprint2-k6-validacion-integrada-07-preparacion.json)
confirma que terminó el primer reemplazo: aplicación ordinal 2 retirada mediante
setOptions, nueva aplicación ordinal 3, update_completed y runtime_ready de la
generación 1. Después se observó update_started, ordinal 3, generación 2.
La guarda rechazó esa segunda invocación antes de ejecutar el setOptions original;
no hubo ACK válido de play ni inicio de k6. La generación es un contador del
arnés, **no una versión del bundle**.

El registro no contiene identidad del evento bundleComplete, productor, identidad
del bundle ni comparación de opciones. Por ello no permite determinar si la
segunda actualización fue una entrega duplicada, un nuevo evento con el mismo
bundle o un bundle diferente. No se atribuye a un cambio de archivo concreto.

En el código fijado, LocalRuntimeController procesa bundleComplete y llama a
setOptions cuando ya existe Miniflare. BundlerController tiene productores
distintos: custom_build, bundle_callback y asset_refresh. Este último puede emitir
la referencia del bundle vigente. Esas rutas son posibilidades estáticas; ninguna
queda identificada como origen del intento 07. Miniflare puede reiniciar el
runtime al aplicar opciones aunque se reutilice una referencia: no es seguro
permitir otra actualización basándose en su ordinal.

## Instrumentación añadida; sin cambio de política

- Transformación solo en memoria del CLI fijado, con comprobaciones de estructura
  y los pins existentes. No se modifica node_modules.
- Ordinales locales separados de evento, bundle y configuración; productor y fase
  received/construct/set_options. El mismo evento conserva su procedencia incluso
  con entrega diferida.
- Comparación en memoria del código de entrada, módulos con contenido disponible
  y un subconjunto público de configuración. No se leen archivos de módulos como
  alternativa; un contenido no disponible se clasifica como unavailable.
- Solo se emiten ordinales, booleanos y categorías cerradas. No se guardan código,
  contenidos, rutas, argumentos, bindings, secretos ni la configuración completa.
- Se distinguen repeated_event_identity, reused_bundle_reference,
  changed_bundle_payload, public_configuration_changed,
  same_visible_payload_new_reference y new_reference_unclassified_payload.
  Una identidad repetida puede contener una mutación; las relaciones de contenido
  se conservan por separado. **configurationFullyCompared siempre es false**:
  igualdad del subconjunto visible no demuestra equivalencia completa ni seguridad
  para omitir una actualización.
- La selección se consume una sola vez al construir/aplicar opciones. Una llamada
  directa posterior sin evento observado no hereda la identidad anterior.
- La segunda actualización sigue rechazada, incluso cuando la clasificación es
  repeated_event_identity. No se cambia el límite, readiness, timeout ni perfil.

[Diff del cambio local](sprint2-k6-bundles-clasificacion-offline.diff).

## Verificaciones locales

```powershell
node --test --test-isolation=none --test-reporter=dot tests/worker-bundle-observer.test.mjs tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

70 pruebas correctas, cero fallidas; salida 0. Incluyen eventos repetidos,
referencias nuevas con contenido visible igual, contenido modificado, mutaciones
de bytes, contenido no observable, productor diferido, filtrado del diagnóstico,
transformación del código exacto fijado y rechazo de la segunda actualización aun
clasificada como duplicada. Son pruebas de VM y dobles, sin preparación real.

Se verificó sintaxis de los cuatro scripts instrumentados y del clasificador.
Se compararon con la instantánea local los hashes de los intentos históricos,
tasks.md, perfil y arnés de ejecución: sin cambios. En worker-lifecycle solo se
añadió la recepción de dos eventos observacionales; el resto coincide exactamente
con la instantánea, incluidas todas las guardas.

## Corrección propuesta y siguiente condición

No se propone aumentar el límite ni descartar automáticamente eventos. Una futura
preparación, autorizada por separado, podrá identificar el productor y correlación
de la segunda llamada con esta instrumentación. Si aparece una repetición, aún
habrá que demostrar equivalencia de las opciones efectivas relevantes antes de
proponer coalescer el evento redundante antes de setOptions. Si cambia el bundle
o la configuración, deberá corregirse el origen/orden de esa actualización y
revisar el ciclo de vida; no tratarla como duplicada por similitud parcial.

Los datos ausentes del intento 07 no se reconstruyeron. No se alteraron intentos
anteriores, tareas, umbrales ni perfil; T057 no pasa a medición completada.
