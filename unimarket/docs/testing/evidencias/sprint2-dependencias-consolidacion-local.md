# Sprint 2 — consolidación local de manifiestos y dependencias

2026-12-03. Alcance autorizado: revisión y commit local de package.json,
apps/api/package.json, apps/web/package.json, package-lock.json y esta evidencia.
No incluye código de aplicación, scripts/configuración de pruebas, SQL, contratos
T034, archivos de corrida, .env, herramientas descargadas ni otros pendientes.
El commit registra un corte de metadatos de dependencias, no una entrega ejecutable
autónoma: los scripts apuntan a código existente en el árbol de trabajo que no se
incorpora por esta autorización. No acredita CI, despliegue ni seguridad remota.

## Base y alcance del diff revisado

La base Git disponible es f788bba, anterior a varias tareas del Sprint 2. No
corresponde a la base fijada en el contrato por fases T034. Por tanto, este
conjunto no se describe como una instalación exclusiva de Wrangler.

Se revisó el diff completo mediante comparación estructural de ambos JSON y
todos los campos de las entradas del lockfile, además de los scripts declarados:

| Cambio acumulado | Evidencia local consultada / motivo |
| --- | --- |
| @supabase/supabase-js 2.118.0 en API y web | 002-sdk-supabase.md, T002: SDK exacto en ambos workspaces. |
| @playwright/test 1.65.1 | 003-playwright.md, T003: runner y separación de pruebas offline/remotas, sin descargar navegador en esta revisión. |
| jest 30.5.2 | sprint2-jest.md, T045: pruebas ESM/TypeScript compilado; los porcentajes y suites se documentan por separado. |
| node-pty 1.1.0 | 002-dry-run.md, sección de cambios del transporte ConPTY manual T005. No se ejecuta ese transporte. |
| supabase 3.4.0 | Perfil explícito y diagnósticos fijan esa CLI; incorporación local previa. No se ejecutó la CLI para este commit. |
| swagger-ui-dist 5.36.0 en API y @scarf/scarf 1.4.0 transitiva | 049-swagger-local.md, T049: assets locales y versión exacta; sin CDN. |
| wrangler 4.170.0 | cloudflare-supabase.md y sprint2-cierre-local.md: tooling local y pruebas previas con workerd. No se afirma disponer de un snapshot preinstalación exacto. |
| Scripts raíz de pruebas/coverage/OpenAPI, preview manual, Pages/Worker, demo y medición | Preparación de Sprint 2 documentada en las evidencias anteriores, sprint2-cloudflare-preparacion-local.md, sprint2-demo-medicion-local.md y sprint2-worker-estable-edge.md. Declararlos no autoriza ejecutarlos. |
| predev/prebuild de API | Generación OpenAPI local documentada por T049; no cambio de arquitectura ni de dependencias comerciales existentes. |

Los antecedentes citados son archivos locales consultados; no se incorpora su
contenido completo al commit de manifiestos ni se presentan como runs nuevos.
Node >=24 <25, npm >=11 <12, workspaces API/web y versiones originales del stack
se conservan. No se añaden D1, microservicios, proveedores ni requisitos nuevos.

## Comprobaciones offline realmente realizadas

- Los tres manifiestos coinciden con sus entradas raíz/workspaces del lockfile
  en dependencies/devDependencies/optionalDependencies y engines.
- Versiones de todas las dependencias directas coinciden con el lockfile y con
  los metadatos de los paquetes ya instalados. Solo se leyeron package.json;
  no se importó/ejecutó código de esos paquetes ni se instalaron dependencias.
- Lockfile v3: 587 entradas, 422 añadidas frente a HEAD, ninguna eliminada.
  De las 165 entradas anteriores, 162 permanecen idénticas en todos sus campos;
  las otras tres son declaraciones raíz/API/web. Ninguna versión, integridad,
  URL u otro metadato de paquete preexistente cambió inesperadamente.
- Las URLs resueltas de paquetes son HTTPS de registry.npmjs.org, sin usuario ni
  contraseña, con integrity de formato válido. Esto revisa metadata, no recalcula
  integridades de tarballs ni sustituye una auditoría de vulnerabilidades.
- Se inspecciona exclusivamente la lista permitida del commit para detectar
  credenciales, claves privadas, valores de claves Supabase/tokens y URLs con
  contraseña. No se leen .env ni otros archivos de credenciales para compararlos.
- No se repitieron verify, E2E, workerd, k6 o pruebas remotas. Se conserva como
  antecedente sprint2-verify-2026-12-03.md: verify offline salida 0; no es un run
  nuevo ni un run de CI. No se ejecutan hooks de Git al crear este commit local.

## Discrepancia T034 preservada

La quinta entrada de scripts/t034-phased.contract.json sigue esperando:

```text
4d80d800c945ea1d7a2428686a3dcec50748bf4619bb3750af8e8d10b5aa32c3
```

El package-lock.json actual tiene SHA-256:

```text
708e88bf291f026bc3d85fa822d5b5d365aa6a765e3ce2a69a2d26e9391d7bd0
```

Este commit **no actualiza ni aprueba ese contrato**. phase_hash_mismatch sigue
pendiente de una revisión/rebaseline separada; versionar los manifiestos no
abre la puerta T034 ni elimina el bloqueo de F04–F11/JWT previo de D.
Se conserva T034 pendiente, 52/69; el resultado aislado F03-only no sobrescribe
F03 failed histórico ni el estado blocked de la corrida.

Sin push, SQL, conexiones, migraciones, instalación/activación del hook, F03,
cuentas/fixtures o limpieza. No se inspeccionan ni modifican checkpoint,
manifiesto, origen, lock o cualquier otro archivo de la corrida bloqueada.
