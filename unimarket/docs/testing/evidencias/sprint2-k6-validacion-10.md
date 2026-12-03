# Validación 10 — segunda actualización bloqueada; k6 no iniciado

2026-12-03. Una única preparación, sin reintento:

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

[Reporte sanitizado completo](sprint2-k6-validacion-10-preparacion.json) y
[resumen](sprint2-k6-validacion-10-resumen.json).

## Revisión previa y secuencia observada

El diff de las dos rutas de arranque coincidió exactamente con scripts y pruebas
actuales. Coincidieron los pins de dependencias y el hash del k6 local instalado;
no se ejecutó k6 para esa comprobación ni se descargó nada. Las 83 pruebas offline
ya aprobadas no se repitieron al no cambiar código.

La preparación terminó con **salida 1**, etapa proxy_play_preparation, categoría
**local_startup_update_limit**. El primer reemplazo se correlacionó correctamente:

1. Evento/bundle 1: construcción inicial, aplicación ordinal 2, generación 0.
2. Evento/bundle 2: primer setOptions, generación 1; SIGKILL solicitado/aceptado
   por miniflare_set_options y salida del ordinal 2 correlacionados.
3. Nuevo ordinal 3, generación 1, seguido de update_completed y runtime_ready.
4. Durante ese reemplazo llegaron otros eventos bundle_callback. Se seleccionó
   después el evento/bundle 5 para un segundo setOptions, generación solicitada 2.
5. La segunda invocación se rechazó antes del método original; el supervisor
   detuvo la preparación. No hubo play_acknowledged ni inicio de k6.

Todos los eventos de bundle registrados procedieron de **bundle_callback**, con
la misma referencia de configuración ordinal 1 y referencias nuevas de evento y
bundle. No fueron entregas repetidas del mismo objeto de evento. La comparación
visible de fuente, módulos disponibles y subconjunto público de configuración
fue same; clasificación same_visible_payload_new_reference. Se mantiene
configurationFullyCompared=false: esto **no prueba equivalencia completa de las
opciones efectivas**, ni autoriza ignorar o permitir otra actualización.

El ordinal 3 estaba observado vivo antes del cierre, pero faltó el ACK 204. No se
aceptó una readiness parcial. No se forzó play ni se modificó el límite.

## Estado final y revisión del diff

- Preparaciones: una; ejecuciones k6: cero. Sin métricas nuevas, marcador ni
  peticiones de catálogo/negocio. Solo control interno local de Wrangler/proxy.
- Proveedor configurado: doble en memoria. Sin contacto con Supabase ni servicios
  remotos, SQL, migraciones, cuentas, fixtures remotos, F03, push o despliegue.
- Se retiraron los temporales propios. No se repitió el intento después del fallo.
- Comparación posterior de hashes: scripts, pruebas, pins, perfil, política del
  perfil, tasks.md e históricos incluidos en la instantánea permanecen idénticos.
  El diff de esta ejecución añade únicamente este informe y sus dos JSON.
- Timeout HTTP 2 s, preparación 35 s, perfil 1 VU/10 s/máximo 20 GET y umbrales
  intactos. No se hicieron cambios de código ni se repitieron suites sin motivo.

La validación operativa/medición asociada a T057 **sigue pendiente**. tasks.md
conserva su checkbox histórico de cierre exclusivo de preparación, que ya aclara
que no acredita una medición. No se añadió ningún cierre ni cambió el conteo;
T058/T059 permanecen pendientes y T034/F03 mantienen su estado previo.

El siguiente trabajo requiere revisar offline por qué el productor bundle_callback
emite referencias nuevas durante el arranque y qué opciones efectivas cambian, si
alguna. Este intento no autoriza otro arranque ni ampliar el máximo de reemplazos.
