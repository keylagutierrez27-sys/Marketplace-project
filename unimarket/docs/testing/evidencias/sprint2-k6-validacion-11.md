# Arranque y carga automáticos — intento integrado 11

2026-12-03. Una sola ejecución integrada; no hubo preparación separada ni reintento.

## Cambio revisado y contrato vigente

[Diff revisado](sprint2-k6-arranque-acotado.diff).

El flujo existente --benchmark-k6 arranca y supervisa el Worker y, después de
readiness válida, inicia un solo k6 sin cerrar/recrear el Worker. Se mantiene
prepare-only como opción sin carga, pero no se utilizó en este intento.

- Nueva política compartida: **máximo 8 setOptions pre-ACK**, dentro del plazo
  total original de **35 segundos**. El plazo nunca se reinicia entre generaciones.
- Solo se admiten eventos de productor **bundle_callback**, también para la
  construcción inicial. Procedencia ausente o inesperada detiene el flujo; el
  observador impide entrar al método original sin una selección válida.
- Las actualizaciones son secuenciales y se aplican completas: cada una invalida
  la generación anterior, correlaciona solicitud/aceptación/salida del ordinal
  previo, espera setOptions y ready, y exige un ordinal nuevo vivo.
- Un bundle recibido más reciente invalida un play pendiente incluso antes de
  comenzar su setOptions. Solo puede confirmar el ACK 204 de la generación y del
  bundle más recientes, con la época de control vigente y ambos procesos vivos.
- No se declara equivalencia de opciones ni se omiten actualizaciones por igualdad
  visible. Se aceptan actualizaciones de arranque por la autorización nueva, no
  por considerarlas duplicadas.
- El primer ACK vigente cierra la ventana permanentemente: nuevos bundles,
  pausas/actualizaciones durante carga y setOptions posteriores detienen el flujo.
  El observador no llama al setOptions original después del ACK.
- La copia del perfil y del archivo de configuración k6 se realiza **antes** de
  arrancar Wrangler. Se evitan esas escrituras en el directorio observado después
  del ACK. Esto elimina una fuente potencial de actualizaciones del arnés; no
  demuestra qué originó cada callback histórico.
- El diagnóstico sigue usando campos cerrados sin código, rutas, argumentos ni
  secretos. El límite del registro pasa de 64 a 512 eventos sanitizados para
  conservar la correlación de las generaciones acotadas.

La revisión del intento 10 conserva su interpretación: la generación rechazada
2 correspondía al evento/bundle 5, productor bundle_callback, aplicación ordinal
3. Se rechazó antes de llamar al setOptions original. El contenido visible era
igual, pero no se compararon todas las opciones efectivas. Esa evidencia histórica
no se modifica ni se usa como demostración de equivalencia.

## Pruebas offline previas

```powershell
node --test --test-isolation=none --test-reporter=dot tests/worker-bundle-observer.test.mjs tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

**89 correctas, cero fallidas, salida 0** en la versión final revisada. Se cubren
tres generaciones consecutivas pre-ACK; ACK antiguo y ACK de la misma generación
invalidado por un bundle nuevo; novena actualización rechazada antes de kill/spawn;
productor inesperado; actualización concurrente rechazada; muerte del runtime;
plazo global restante; bloqueo post-ACK y durante carga; y ausencia de escrituras
de perfil/configuración en el directorio observado después del arranque.

Los dobles ahora emiten procedencia sintética explícita para respetar las mismas
guardas que producción. Una primera ejecución intermedia tuvo 81 correctas y un
fallo por una expectativa de diagnóstico que no incluía bundleEventOrdinal; se
corrigió esa expectativa. La suite final pasó antes de la ejecución real.
Las siete comprobaciones de sintaxis pasaron; pins de dependencias y hash del
k6 instalado coincidieron. No se instalaron paquetes ni descargaron herramientas.

## Única ejecución real local

```powershell
node scripts/check-wrangler-local.mjs --benchmark-k6 E:\UniMarket\.tools\k6\2.4.0\k6.exe
```

[Reporte sanitizado completo](sprint2-k6-validacion-11-integrada.json).

El arranque siguió la ruta **direct**, generación 0, cero reemplazos. Se
observaron proxy ordinal 1 y aplicación ordinal 2 vivos, runtime_ready,
play_requested y **play_acknowledged** de generación 0. Pasó startupAcceptance
y se inició una única instancia de k6 con el perfil existente.

Después de k6_started se recibió otro bundle_callback: evento/bundle ordinal 2,
configuración ordinal 1, sobre aplicación ordinal 2. Era un objeto nuevo con
contenido visible igual; configurationFullyCompared siguió false. La guarda
detuvo la carga con **local_update_during_load**, etapa native_k6_local. El
registro conserva cancelación de k6 con solicitud SIGTERM por
supervision_cancellation. No contiene otra actualización aplicada o generación
nueva. La operación original de setOptions permanece bloqueada tras el ACK.

**Salida del comando: 1.** k6ExitCode=null, sin resumen JSON de métricas ni
duración reportada. No se conocen el número real de peticiones emitidas, latencias,
percentiles o RPS de esta ejecución: no se inventan valores ni se interpreta la
ausencia de métricas como cero peticiones. El perfil no terminó válidamente.
timedWindowStarted=false solo indica que no se pudo confirmar mediante el resumen.

El cierre retiró los temporales propios. No se repitió carga ni preparación.
Solo hubo destino loopback, proveedor en memoria y producto sintético. No hubo
contacto con Supabase ni otro servicio remoto, SQL, migraciones, fixtures remotos,
F03, despliegue o push. Se mantuvieron 1 VU, 10 segundos, máximo 20 GET y timeout
HTTP de 2 segundos, sin modificar umbrales.

## Estado y diff final

La preparación/herramienta ya cerrada documentalmente de T057 no se convierte en
medición completa; su validación operativa **sigue pendiente**. T058/T059, T034,
F03 y los checkboxes/conteo no cambian. La igualdad de hashes confirmó que tareas,
perfil, política del perfil, pins y todas las evidencias previas permanecieron
intactos. Solo se modificaron el arnés, su observador/diagnóstico, sus pruebas y
la nueva política; se añadieron este informe, el diff y el reporte del intento.

No se corrigió ni reintentó después del fallo. El siguiente diagnóstico deberá
identificar la fuente del callback posterior al ACK usando evidencia offline;
esta ejecución no autoriza aceptarlo ni reabrir la ventana de actualización.
