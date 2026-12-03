# Validación integrada 07 — preparación detenida, sin carga

2026-12-03. La autorización permitía una preparación y, únicamente si pasaba
todos sus criterios, un perfil k6. **La preparación falló; no se inició k6 ni
se repitió ninguna ejecución.** Validación de medición pendiente.

## Verificaciones previas

El diff de scripts archivado en sprint2-k6-reemplazo-inicial-integrado.diff se
regeneró contra su base exacta y coincidió byte a byte con los archivos actuales.
Los hashes de Wrangler/Miniflare coincidieron con el pin. Se ejecutó:

```powershell
node --test --test-isolation=none --test-reporter=dot tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

**57 pruebas correctas, cero fallidas, salida 0**, antes de la preparación.
No se alteró código para forzar éxito ni se repitieron suites generales.

## Única preparación

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

[JSON sanitizado](sprint2-k6-validacion-integrada-07-preparacion.json).

Se confirmó la secuencia de generación 1: setOptions sobre Worker ordinal 2,
solicitud SIGKILL aceptada, salida correlacionada, nuevo ordinal 3, finalización
de setOptions y runtime_ready. Ambos runtimes estaban observados vivos antes
del cierre del arnés: proxy ordinal 1 y aplicación ordinal 3.

Después apareció update_started sobre el ordinal 3 con generación **2**.
El límite permite solo una actualización inicial: se detuvo con
**local_startup_update_limit**, etapa **proxy_play_preparation**, salida del
comando **1**. Esa segunda llamada fue rechazada antes de aplicar otro setOptions;
no se afirma que se haya creado o terminado un segundo reemplazo.

No llegó un ACK 204 de play para la generación vigente. Por tanto **la puerta
completa de preparación no pasó**, aunque el primer reemplazo sí se verificó.
La señal SIGKILL conservada pertenece al ordinal 2, cuya salida fue esperada;
no es una señal de fallo atribuible al ordinal 3 o al proxy que seguían vivos
según los eventos previos a cleanup. El código 1 pertenece al comando, no al
runtime anterior, cuyo exitCode fue null por terminación por señal.

## Alcance y estado final

- Preparaciones: una. Perfil k6: cero. Sin marcador/catálogo desde k6.
- Sin métricas de carga, latencias o RPS nuevos; sin cierre ficticio de medición.
- Sin proveedor Supabase real, servicios remotos, SQL, migraciones, cuentas,
  fixtures remotos, F03, push o despliegue.
- Se retiraron los temporales propios. No se modificó timeout HTTP de 2 s,
  perfil 1 VU/10 s/máximo 20 GET o umbrales.
- Los hashes de todos los artefactos anteriores de k6, tasks.md, perfil y
  arnés probado coincidieron después. T057 conserva su estado documental de
  preparación; no se convierte en medición completada. T058/T059 y validación
  real permanecen pendientes, sin nuevos checkboxes.
- No se corrigió ni reintentó el arnés después de fallar. Se añadieron solo
  este informe y el JSON separado; el diff final no contiene cambios de código.

La razón por la que Wrangler solicita otra actualización no se investigó en
esta ejecución: corresponde a una revisión posterior, sin elevar automáticamente
el límite ni omitir los criterios de readiness.
