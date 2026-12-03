# Preparación 08 — observación de bundles; detenida sin carga

2026-12-03. Una única ejecución autorizada:

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

[Reporte sanitizado](sprint2-k6-bundles-08-preparacion.json).

## Revisión previa

El diff de instrumentación coincidió exactamente con los scripts y pruebas
actuales; los hashes de las dependencias coincidieron con los pins existentes.
La instrumentación compara contenido solo en memoria y exporta ordinales,
categorías y relaciones de igualdad; no exporta código, rutas, bindings ni
secretos. La configuración completa no se compara y se declara siempre
configurationFullyCompared=false. No se repitieron las 70 pruebas offline ya
aprobadas porque el código no cambió.

Se verificó que prepare-only usa el proveedor en memoria, entorno temporal
aislado, Wrangler local y ninguna comprobación HTTP de negocio, catálogo o salud.
Solo participa el control interno local de Wrangler/proxy. No existe ruta a k6
en este modo. No se cambió ninguna guarda.

## Resultado observado

- Salida del comando: **1**; etapa proxy_play_preparation; categoría
  **local_update_invalid**. Sin reintento.
- Construcción inicial: evento 1, bundle 1, configuración 1, productor
  **bundle_callback**.
- Siguiente evento: evento 2, bundle 2, configuración 1, productor
  **bundle_callback**; primera entrega de ese objeto de evento.
- Código de entrada, módulos disponibles y subconjunto público de configuración:
  **same** frente a la construcción inicial. Clasificación:
  **same_visible_payload_new_reference**.
- No fue una segunda entrega del mismo objeto de evento. Fue un evento distinto
  y una referencia de bundle distinta, del mismo productor, con contenido visible
  igual. Esto no demuestra equivalencia de todas las opciones efectivas de
  Miniflare; el instrumento no compara esas opciones completas.
- Solo se observó **un update_started**, generación 1, aplicación ordinal 2.
  Es el primer setOptions posterior a la construcción. No se alcanzó un segundo
  setOptions; no se reconstruye ni se explica retroactivamente el intento 07.

La secuencia conservada es proxy_paused, runtime_ready, Ready de Wrangler,
play_requested y después update_started. En la guarda, play_requested cambia
proxyPaused a false; update_started exige que proxyPaused sea true. Las otras
condiciones observadas (identidad, generación y proceso vivo) eran coherentes.
Por tanto la guarda rechazó esta actualización por ausencia de pausa vigente
según su estado. No hubo play_acknowledged. No se modificó esa condición.

Tras el fallo se inició el cierre propio del arnés. El registro conserva entonces
lifecycle_operation_started y SIGKILL solicitado/aceptado por
miniflare_set_options sobre la aplicación ordinal 2, seguido de su salida por
señal; Wrangler salió con código 1. Esa secuencia no acredita que se completara
un reemplazo. Los temporales propios fueron retirados.

## Límites y estado conservado

No se inició k6, marcador, llamadas de negocio, servicios remotos ni Supabase.
No hay medición de carga ni métricas nuevas. La equivalencia efectiva permanece
**no demostrada**; faltan tanto la comparación completa segura de opciones como
la observación de una segunda llamada en esta ejecución.

Ante esta discrepancia se detuvo el trabajo de ejecución. No se omitió ni se
permitió automáticamente una actualización y no se aumentaron límites ni plazos.
Una revisión posterior deberá tratar el orden pause/play/update sin inferir que
el contenido visible igual hace segura la omisión de setOptions.

Los hashes capturados antes y después coinciden para scripts, pruebas, pins,
tasks.md, perfil y todas las evidencias anteriores incluidas en la instantánea.
Solo se añadieron este informe y su JSON; tareas, intentos anteriores, umbrales,
código de instrumentación y T057 permanecen sin cambios.
