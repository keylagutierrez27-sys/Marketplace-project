# Integración local de UI en la copia de publicación

2026-12-03. Rama review/unimarket-sprint2, origin Marketplace-project; revisión
local sin publicación. Commit existente 0ad6063a6857a64925fbb4fb5aef024363e9cec4
conservado. Fuente UniMarket sin cambios. La documentación de Sprint 1 no se toca.

Se revisaron README, ARCHIVOS y ambos diffs del paquete de aislamiento antes de
copiar. La base de esta operación es el árbol de la copia previo a esta revisión,
no un supuesto estado anterior a la ampliación de UI.

## Alcance y trabajo previo incorporado

Se importan 84 archivos: **69 nuevos y 15 modificados** en esta copia. Se añaden
este informe y el [inventario JSON](ui-publicacion-integracion-2026-12-03.json):
**86 archivos en el diff de esta operación, 71 nuevos y 15 modificados**.

No se afirma aislamiento respecto del trabajo anterior. Los 15 archivos mixtos
del paquete se incluyen completos, con estas incorporaciones previas:

- unimarket/apps/web/src/features/experience/LocalImages.tsx: El previsualizador existía; ahora incluye picker, validación, carga/error y retirada.
- unimarket/apps/web/src/features/experience/local-market.ts: Modelo ampliado previo; mezcla normalización, fotos y guardas/historial P2P nuevos.
- unimarket/apps/web/src/features/experience/ExperiencePublic.tsx: Exploración previa; mezcla limpiar consulta, cantidad, labels y fotos.
- unimarket/apps/web/src/features/experience/ExperienceAccount.tsx: Perfil/editor previos; mezcla picker y conservación de fotos.
- unimarket/apps/web/src/features/experience/ExperienceOperations.tsx: Acuerdos previos; mezcla selector de medios e integración de PaymentPanel.
- unimarket/apps/web/src/features/catalog/ProductForm.tsx: Formulario previo; mezcla picker y validación antes de publicar.
- unimarket/apps/web/src/features/catalog/ProductDetail.tsx: Detalle previo; mezcla portada real y galería.
- unimarket/apps/web/src/shared/styles.css: El diff contra HEAD incluye toda la UI anterior además de fotos, búsqueda y P2P nuevos.
- unimarket/tests/ui-expanded-market.test.mjs: Pruebas anteriores; fixtures ahora configuran medio de RF-33 antes de reportar.
- unimarket/tests/e2e/offline/ui-expanded-journeys.spec.ts: Cuatro recorridos previos y ampliaciones nuevas; no se conserva su base exacta anterior.
- unimarket/tests/e2e/offline/ui-synthetic-demo.spec.ts: Regresión previa; solo se cambió el destino de capturas, pero la base completa aún no está registrada.
- unimarket/tests/e2e/offline/openapi-ui.spec.ts: Swagger previo; diagnóstico sanitizado de arranque añadido tras el fallo inicial.
- unimarket/docs/testing/ui-sprint2-matriz-ampliada.md: Matriz anterior; actualización de filas y cierre local mezclados.
- unimarket/specs/002-first-delivery/contracts/ui-ampliada-local.md: Contrato previo más enmienda de búsqueda, fotos y P2P.
- unimarket/docs/entregables/sprint2-demo-ui-local.md: Guías previas más el recorrido actualizado.

Además se incorpora la base necesaria de navegación/sesión, runtime sintético,
componentes públicos/solicitudes, comando de demo y regresión anterior. Las rutas
y motivos exactos se enumeran en la tabla. Las evidencias anteriores se conservan
como antecedentes y no se presentan como ejecuciones nuevas.

Antes de sustituir cada archivo existente se compararon sus bytes y se guardó
una copia íntegra en .tools/ui-publication-2026-12-03/before/ dentro de esta copia
de publicación (ignorada por Git). Ningún destino coincidía con los diez cambios
previos pendientes. De la documentación existente solo se actualizan ui.md
(enmiendas de acceso/alcance local) y 01-alcance-mvp.md (nota inicial de UI
sintética); se conservan el resto del contenido y los estados. Otros documentos
de UI son nuevos en esta copia. UNIMARKET-SPRINT2.md no se sobrescribe.

## Verificaciones desde la copia integrada

Directorio: E:/UniMarket/.tools/marketplace-integration-review/copy/unimarket.
Comando solicitado: npm run verify. **Salida 0**, VERIFY_PASS offline-no-sql,
las 12 etapas correctas: tipos, arquitectura/inventario, 96 pruebas técnicas,
10 de clientes, 676 Jest/14 suites, gates de cobertura, OpenAPI/18 pruebas,
23 E2E con Edge (55.6 s) y builds web/API. Cobertura statements/lines 97.68%,
branches 88.29%, functions 97.46%.

Se ejecutó además desde esta copia el conjunto de 62 pruebas puras de UI:
ui-gaps, ui-expanded-market, ui-navigation-demo, web-clients y pages-browser-smoke.
Salida 0, 62 correctas. Es un comando adicional: verify no incluye por sí solo
las ocho pruebas nuevas de ui-gaps. No se ejecutó k6 ni SQL local/remoto.

Advertencias: Vite conserva el aviso de chunk minificado de 513.42 kB
(143.56 kB gzip), superior a 500 kB; Node emite el aviso experimental de VM
Modules. No se relajó ningún umbral. En esta copia no apareció la colisión de
paquetes de Jest observada antes en el árbol fuente.

Sin instalaciones ni descargas: se reutilizan las dependencias existentes del
árbol antecesor y un enlace ignorado unimarket/node_modules/vite. El directorio
node_modules de la copia es propio; sus cachés quedan dentro de la copia. Ni el
enlace, ni las dependencias, cachés, builds o test-results entran en el diff.
Los E2E regeneran algunas capturas sintéticas en la copia; el JSON distingue
su hash final del hash importado. Las imágenes de la fuente se conservan.

## Límites e integridad

Búsqueda, imágenes y P2P ampliados siguen siendo demo en memoria. Sin dinero,
correo o Storage real; 5 MiB es límite técnico de demo, DP-08 pendiente.
La exploración pública y retorno con confirmación explícita se conservan.
No acredita seguridad/RLS/CI/despliegue reales. T034 pendiente y 52/69.

Los diez cambios previos de la copia, incluidos los de T034, conservan exactamente
sus hashes y no entran en el diff de esta integración. Se verificaron 64 fuentes
protegidas y las fuentes importadas; intactas. Se comprobaron también los
archivos protegidos existentes en la copia contra su propio estado previo.
No se leyeron ni copiaron checkpoint, manifiesto, lock o credenciales de corrida.
No se ejecutaron Supabase, SQL, dry-run, limpieza remota o despliegue.

Commit e índice de ambos repositorios permanecen idénticos. Sin git add, commit,
push, reset o descarte de cambios. Revisión externa al índice en
copy/.tools/ui-publication-2026-12-03/integracion-ui.diff; incluye únicamente las
rutas autorizadas de esta operación y los dos documentos nuevos de revisión.
No usar el diff global del repositorio como sustituto: incluye los diez cambios
anteriores que esta revisión excluye.

## Lista exacta importada

Las rutas son relativas a la raíz de la copia, con prefijo unimarket/.

| Ruta | Estado respecto del árbol anterior | Procedencia | Motivo y trabajo previo incluido |
|---|---|---|---|
| unimarket/apps/web/src/features/experience/demo-files.ts | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/apps/web/src/features/experience/payment-methods.ts | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/apps/web/src/features/experience/PaymentPanel.tsx | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/tests/ui-gaps.test.mjs | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/tests/helpers/synthetic-image.mjs | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03.md | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/acuerdo-pago.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/acceso.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-768.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-desktop.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/detalle-publico.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/publicar.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitud-detalle.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitudes-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitudes-768.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitudes-recibidas.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/imagenes-publicas-1280.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/imagenes-publicas-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/inicio.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/notificaciones.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-pendiente-1280.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-pendiente-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-publico-1280.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-publico-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/perfil.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/resultado-local.json | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/servicios-1280.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/servicios-390.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/tutorias.png | Nuevo | reviewed_block_file | Archivo nuevo o evidencia del cierre local documentado. |
| unimarket/apps/web/src/features/experience/LocalImages.tsx | Nuevo | mixed_block_and_prior_UI | El previsualizador existía; ahora incluye picker, validación, carga/error y retirada. |
| unimarket/apps/web/src/features/experience/local-market.ts | Nuevo | mixed_block_and_prior_UI | Modelo ampliado previo; mezcla normalización, fotos y guardas/historial P2P nuevos. |
| unimarket/apps/web/src/features/experience/ExperiencePublic.tsx | Nuevo | mixed_block_and_prior_UI | Exploración previa; mezcla limpiar consulta, cantidad, labels y fotos. |
| unimarket/apps/web/src/features/experience/ExperienceAccount.tsx | Nuevo | mixed_block_and_prior_UI | Perfil/editor previos; mezcla picker y conservación de fotos. |
| unimarket/apps/web/src/features/experience/ExperienceOperations.tsx | Nuevo | mixed_block_and_prior_UI | Acuerdos previos; mezcla selector de medios e integración de PaymentPanel. |
| unimarket/apps/web/src/features/catalog/ProductForm.tsx | Modificado | mixed_block_and_prior_UI | Formulario previo; mezcla picker y validación antes de publicar. |
| unimarket/apps/web/src/features/catalog/ProductDetail.tsx | Modificado | mixed_block_and_prior_UI | Detalle previo; mezcla portada real y galería. |
| unimarket/apps/web/src/shared/styles.css | Modificado | mixed_block_and_prior_UI | El diff contra HEAD incluye toda la UI anterior además de fotos, búsqueda y P2P nuevos. |
| unimarket/tests/ui-expanded-market.test.mjs | Nuevo | mixed_block_and_prior_UI | Pruebas anteriores; fixtures ahora configuran medio de RF-33 antes de reportar. |
| unimarket/tests/e2e/offline/ui-expanded-journeys.spec.ts | Nuevo | mixed_block_and_prior_UI | Cuatro recorridos previos y ampliaciones nuevas; no se conserva su base exacta anterior. |
| unimarket/tests/e2e/offline/ui-synthetic-demo.spec.ts | Nuevo | mixed_block_and_prior_UI | Regresión previa; solo se cambió el destino de capturas, pero la base completa aún no está registrada. |
| unimarket/tests/e2e/offline/openapi-ui.spec.ts | Modificado | mixed_block_and_prior_UI | Swagger previo; diagnóstico sanitizado de arranque añadido tras el fallo inicial. |
| unimarket/docs/testing/ui-sprint2-matriz-ampliada.md | Nuevo | mixed_block_and_prior_UI | Matriz anterior; actualización de filas y cierre local mezclados. |
| unimarket/specs/002-first-delivery/contracts/ui-ampliada-local.md | Nuevo | mixed_block_and_prior_UI | Contrato previo más enmienda de búsqueda, fotos y P2P. |
| unimarket/docs/entregables/sprint2-demo-ui-local.md | Nuevo | mixed_block_and_prior_UI | Guías previas más el recorrido actualizado. |
| unimarket/apps/web/src/app/App.tsx | Modificado | prior_UI_dependency | Base previa: composición de pantallas, navegación pública y guardas con retorno. |
| unimarket/apps/web/src/app/navigation.ts | Nuevo | prior_UI_dependency | Base previa: rutas validadas y destino/intención privados. |
| unimarket/apps/web/src/app/session.tsx | Modificado | prior_UI_dependency | Base previa: sesión y proveedor sintético explícito. |
| unimarket/apps/web/src/environment.d.ts | Modificado | prior_UI_dependency | Base previa: modo de interfaz tipado, sin variables secretas. |
| unimarket/apps/web/src/features/access/AccessView.tsx | Modificado | prior_UI_dependency | Base previa: acceso visual, cuentas ficticias y retorno. |
| unimarket/apps/web/src/features/catalog/CatalogView.tsx | Modificado | prior_UI_dependency | Base previa: catálogo público, navegación y tarjetas. |
| unimarket/apps/web/src/features/catalog/PublicationArt.tsx | Nuevo | prior_UI_dependency | Base previa: ilustraciones CSS decorativas, sin imágenes de personas reales. |
| unimarket/apps/web/src/features/requests/RequestAction.tsx | Modificado | prior_UI_dependency | Base previa: solicitud explícita y navegación tras respuesta. |
| unimarket/apps/web/src/features/requests/RequestDetail.tsx | Nuevo | prior_UI_dependency | Base previa: pantalla privada de detalle de solicitud. |
| unimarket/apps/web/src/features/requests/RequestsView.tsx | Modificado | prior_UI_dependency | Base previa: listas/decisiones y enlace al detalle. |
| unimarket/apps/web/src/infrastructure/synthetic-runtime.ts | Nuevo | prior_UI_dependency | Base previa: proveedores Auth/productos/solicitudes sintéticos y modelo ampliado. |
| unimarket/apps/web/src/infrastructure/web-runtime.ts | Nuevo | prior_UI_dependency | Base previa: separación entre proveedor real y demo sin fallback. |
| unimarket/apps/web/vite.config.ts | Modificado | prior_UI_dependency | Base previa: demo opt-in local y CSP/proxy, sin lectura de .env. |
| unimarket/scripts/demo-ui-local.mjs | Nuevo | prior_UI_dependency | Base previa: comando visible de demo loopback sin proveedor remoto. |
| unimarket/tests/ui-navigation-demo.test.mjs | Nuevo | prior_UI_dependency | Base previa: regresión pura de navegación y guardas. |
| unimarket/tests/e2e/offline/first-delivery-ui.spec.ts | Modificado | prior_UI_dependency | Base previa: regresión de rutas, retorno y solicitud existente. |
| unimarket/specs/002-first-delivery/contracts/ui.md | Modificado | prior_UI_dependency | Documento comparado: enmiendas de acceso público y alcance de demo; conserva el contrato previo. |
| unimarket/docs/sdd/01-alcance-mvp.md | Modificado | prior_UI_dependency | Documento comparado: solo añade nota inicial autorizada de UI sintética; conserva backlog/52 de 69/T034. |
| unimarket/docs/testing/ui-sprint2-pantallas.md | Nuevo | prior_UI_dependency | Base documental previa: mapa de pantallas como antecedente de la matriz ampliada. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03.md | Nuevo | prior_UI_evidence | Evidencia anterior enlazada por contratos/matriz; se incorpora como antecedente, no como prueba nueva. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/acceso.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/catalogo-390.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/catalogo-768.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/catalogo-desktop.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/detalle-publico.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/publicar.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/solicitud-detalle.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/solicitudes-390.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/solicitudes-768.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-2026-12-03/solicitudes-recibidas.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03.md | Nuevo | prior_UI_evidence | Evidencia anterior enlazada por contratos/matriz; se incorpora como antecedente, no como prueba nueva. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/acuerdo-pago.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/inicio.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/notificaciones.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/perfil.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/resultado-local.json | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/servicios-1280.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/servicios-390.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |
| unimarket/docs/testing/evidencias/ui-sprint2-ampliacion-2026-12-03/tutorias.png | Nuevo | prior_UI_evidence | Captura sintética de la evidencia anterior, referencia documental. |

Archivos nuevos generados por esta revisión (además de los 84 importados):

- unimarket/docs/testing/evidencias/ui-publicacion-integracion-2026-12-03.md
- unimarket/docs/testing/evidencias/ui-publicacion-integracion-2026-12-03.json
