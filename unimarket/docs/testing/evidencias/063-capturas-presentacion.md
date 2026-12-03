# T063 — entregable visual local de presentación

2026-12-03. Continuación acotada de la preparación local de T063, cuyas
dependencias T040/T052 están completas. Se revisaron las 17 tareas pendientes:
ninguna tarea restante de interfaz/aceptación integral puede cerrarse sin la
cadena de T034; T055 exige CI real y T064/T065 exigen publicación o sus pruebas
posteriores. T054 permite preparación local, pero ya dispone de sus casos offline
y no cierra sin T036. No se repiten tareas completas para incrementar conteos.

El avance útil elegido es conservar material verificable del artefacto frontend
ya probado: cuatro imágenes y un índice SHA-256, sin nuevas pantallas, RF o CA.
T063 sigue **parcial**, sin modificar checkboxes o dependencias.

## Archivos y alcance

- scripts/check-pages-local.mjs: modo opt-in --browser --capture.
- scripts/pages-browser-smoke.mjs: captura en memoria de catálogo/detalle, solo
  tras comprobar UI pública y contraseña vacía, en ambos tamaños.
- scripts/pages-presentation-captures.mjs: exporta únicamente cuatro PNG con
  nombres permitidos e índice cerrado de hashes; directorio exclusivo, sin
  sobrescribir evidencia anterior ni volcar configuración/respuestas/sesiones.
- tests/pages-presentation-captures.test.mjs: integridad, no sobrescritura y
  rechazo de nombres/contenido/juegos incompletos antes de escribir.
- [Carpeta entregable](063-capturas-presentacion/README.md): cuatro capturas reales,
  índice y guion breve para mostrar este alcance público local.

El build usa configuración pública fabricada example.org y API interceptada. El
navegador es Edge instalado, headless, con contexto vacío. No se utiliza sesión
real ni se muestra una contraseña. Los nombres y precios son sintéticos. No se
lee .env, no se descarga ningún navegador ni dependencia, y no se hacen pruebas
de carga. Se conservan las guardas de las peticiones y los límites del smoke T063.

## Verificaciones ejecutadas

```powershell
node --test --test-isolation=none --test-reporter=dot tests/pages-presentation-captures.test.mjs tests/pages-browser-smoke.test.mjs tests/pages-release.test.mjs
node scripts/check-pages-local.mjs --browser --capture
```

**9 pruebas correctas, cero fallidas, salida 0.** Build y smoke de Edge salida 0,
dos viewports, dos lecturas de detalle interceptadas, cero peticiones inesperadas,
providerContacted=false y privateWrites=false. Se generaron **4 capturas**,
source=compiled-vite-local, provider=intercepted-public-synthetic,
releaseApproved=false. El temporal del build y los procesos propios se retiraron.

Se inspeccionaron visualmente las cuatro imágenes y se verificaron sus hashes
contra index.json. No se repitieron verify completo, otras E2E ni k6 porque el
cambio afecta solo a la exportación opcional de este smoke.

No se tocó la corrida bloqueada ni se leyeron o cambiaron su checkpoint, origen,
manifiesto, lock o SQL. Tampoco se cambiaron migraciones, candidatas, servicios
remotos, CI, tokens, Secrets o despliegue.

## Estado y límites

El material apoya presentación y evidencia de la UI local, no sustituye ensayo
humano (T043), aceptación integral (T042/T061), RLS/integración (T034–T039) ni
pruebas cloud de T063. El guion no se presenta como ensayado. No se marca ningún
criterio de la lista 1–16 como aprobado por añadir imágenes.

T063 parcial; **52/69 completas y 17 pendientes**. Para el futuro cierre siguen
faltando configuración/destinos reales aprobados, evidencia de GitHub y pruebas
cloud. Publicación/dominio/tokens/Secrets permanecen en Sprint 3. La medición k6
anterior conserva su alcance 1 VU, loopback y Supabase simulado; no se repitió.
