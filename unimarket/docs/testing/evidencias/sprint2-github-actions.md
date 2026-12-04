# Actividad 7 — evidencia de GitHub Actions y aceptación T055

Actualización documental 2026-12-04. Fuente: resultado comunicado por la usuaria;
no se consultó GitHub ni se ejecutó CI en esta revisión.

| Dato | Evidencia recibida o comprobación local |
|---|---|
| Título de ejecución comunicado | ci: verify UniMarket from repository root |
| Rama / commit | main / 11fdb4b |
| Job / conclusión / duración | verify / success / 2 min 26 s (146 s) |
| Archivo reconocido | .github/workflows/ci.yml en la raíz |
| Nombre name del YAML | UniMarket CI (offline) |
| Asunto local de 11fdb4b | ci: verify UniMarket from repository root |
| URL/run | No aportada |
| Artifacts | Ninguno, según captura reportada por la usuaria |

El título comunicado coincide con el asunto local del commit. No debe confundirse
con el nombre declarado por el YAML ni interpretarse como otro workflow.
[Registro estructurado](sprint2-ci-11fdb4b-reportada.json).

## Lo acreditado

**CI positiva del job verify para main/11fdb4b**, según evidencia de la usuaria.
El workflow de ese commit usa Node 24, proyecto unimarket, lockfile anidado,
permisos contents:read y eventos push a main/pull_request. Ejecuta npm run verify
con configuración sintética offline: arquitectura, configuración, tipos, pruebas,
cobertura/gates, OpenAPI, E2E y builds. El código detiene verify al primer error.
Esto demuestra que esa ejecución superó la verificación configurada; no aporta
por sí solo números de pruebas/cobertura ni logs individuales del runner. Las
cifras locales registradas tienen su evidencia propia y no se atribuyen al run.
Tampoco acredita un run de pull request, de cambios posteriores sin publicar, ni
una prueba negativa/cancelación real: solo la ejecución positiva comunicada.

## Contraste con la aceptación exacta de T055

| Elemento | Estado |
|---|---|
| Ejecución real, SHA, rama, job y conclusión | Acreditados por reporte de la usuaria |
| Duración | 146 s, comunicada por la usuaria |
| URL del run | Pendiente de aportar; no se inventa |
| Artefactos Jest/cobertura/build/OpenAPI | Ninguno en esa ejecución; entrega descargable sin acreditar. Workflow sin upload-artifact |
| Entrega local y despliegue futuro documentados | Disponibles en informe y ficha; no despliegue acreditado |
| Cierre integral T055 | Pendiente; checkbox sin cambiar |

La prueba de publicación bloqueada ante CI fallida/cancelada corresponde a
T063/T064 y ACC-S2-01. No se añade como aceptación nueva de T055 ni se declara
aprobada por un run positivo. El criterio 12 CI/CD queda **parcial: CI positiva
acreditada; CD pendiente**. La actividad C7 conserva pruebas/cobertura locales
y esta CI como evidencias separadas, sin cierre integral por inferencia.

## Pendientes concretos y límites

Aportar la URL de esa ejecución y sus detalles disponibles; revisar por separado
cómo satisfacer la evidencia de artefactos exigida por T055. Los archivos
generados dentro del runner no equivalen a artefactos publicados/descargables.
No se modifica el workflow ni se exige repetir esta ejecución positiva.

No demuestra Supabase/RLS T034, integración real, capacidad, Pages/Worker
publicados, DNS/CDN ni despliegue CI/CD. T063/T064/T065 conservan sus pendientes
y el despliegue corresponde al Sprint 3. T034 sigue pendiente; **52/69**.
No se ejecutaron Supabase, k6, pruebas, despliegues, commit o push.

## Precisión de la captura reportada: Artifacts ninguno

main / 11fdb4b / ci: verify UniMarket from repository root / verify / exitoso /
2 min 26 s. **Artifacts: ninguno**, según confirmación de la usuaria. Consultar
**Actions → esa ejecución → All jobs → verify** para los resultados en logs.
No hay cobertura/build/OpenAPI descargables de esa ejecución. Cifras locales:
[evidencia vigente](ui-reparacion-2026-12-04.json).
URL/run no aportada; no se consultó Actions otra vez. T055 integral sigue
pendiente: URL y revisión del requisito de entrega de artefactos ante ausencia
confirmada, sin inventarlos ni rebajar aceptación. No CI de cambios posteriores,
CD o RLS acreditados.
