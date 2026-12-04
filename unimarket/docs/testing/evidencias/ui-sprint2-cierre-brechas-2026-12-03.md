# Sprint 2: cierre local de brechas de interfaz

Fecha de registro: 2026-12-03 (Lima). Autoridad: solicitud de la usuaria en el chat.
Se revisaron trazabilidad, matriz, contrato ampliado, decisiones pendientes,
interfaz y regresión existentes. Se reutilizan sesión, rutas, guardas y proveedor
sintético. No cambia el backend modular, la API real ni los DTO de productos.

[Matriz completa: 54 RF / 29 HU / 54 CA](../ui-sprint2-matriz-ampliada.md).
[Contrato de demo](../../../specs/002-first-delivery/contracts/ui-ampliada-local.md).
[Resultado estructurado](ui-sprint2-cierre-brechas-2026-12-03/resultado-local.json).

## Funciones y pantallas

| Pantalla/recorrido | Resultado local | Brecha real conservada |
|---|---|---|
| Inicio, productos, servicios y tutorías | Públicos; búsquedas/filtros, cantidad y vacío. Coincidencia por título/descripción/curso, sin mayúsculas/tildes vocálicas; ñ conserva distinción. Limpiar consulta conserva filtros; limpiar filtros restablece todo. | No se añade búsqueda al backend ni se acredita catálogo ampliado remoto. |
| Detalles públicos | Primera imagen seleccionada prioritaria; galería restante, alternativa decorativa sin imágenes. | No hay URLs de Storage ni persistencia de fotos. |
| Publicar/editar y perfil | Seleccionar PNG/JPEG, previsualizar, retirar; mantener imágenes al editar/pausar. Errores MIME/extensión, vacío, tamaño y decodificación visibles. | 5 MiB es guarda técnica de memoria, DP-08 real abierta. No antivirus ni IA. |
| Acceso/retorno | Invitado explora; publicar/comprar/solicitar/reservar requieren acceso/habilitación. Se conserva destino/intención y no se envía automáticamente al volver. | Auth/RLS reales no se verifican por la demo. |
| Registro/verificación/recuperación/perfil | Conservados y cubiertos por regresión: datos/códigos sintéticos, propios y efímeros. | No correo real, validación institucional ni Storage. |
| Solicitudes enviadas/recibidas, decisiones y acuerdos | Recorrido existente conservado: propietario decide, condiciones versionadas, ambas aceptaciones antes de pago. | Integración ampliada y RLS pendientes. |
| Datos y reporte P2P | Yape/Plin/Transferencia, titular/destino ficticios; sin configuración del receptor no se reporta. Reporte pendiente no duplicable; comprobante privado, vista previa/retirada y errores. | No transferencia, pasarela ni verificación bancaria. |
| Revisión y aclaración P2P | Solo receptor observa/confirma; actor/fecha derivados, nota original y respuestas conservadas. Aclarar agrega reporte. Entrega/reserva separadas. | Respuestas son simuladas; no acreditan dinero recibido ni permiso remoto. |
| Notificaciones/cumplimiento/valoración | Regresión de bandeja propia, estados separados y valoración tras completar conservada. | Correo, auditoría y entrega persistentes pendientes. |
| Administración, devolución integral y políticas abiertas | Se conserva el inventario pendiente, sin conceder un rol ficticio o inventar reglas económicas. | RF-49–54, DP abiertas y concurrencia real requieren definición/integración; no se cierran desde esta UI. |

Los medios provienen de RF-33/HU-19/CA-33. RF-34–39/HU-19–22/CA-34–39
exigen privacidad, reporte, revisión y aclaración, no una transferencia procesada.
Búsqueda corresponde a RF-11/12-HU-06-CA-11/12. Fotos corresponden a
RF-07/09/10-HU-04/06-CA-07/09/10 y perfil RF-05-HU-03-CA-05.

## Pruebas ejecutadas

- TypeScript: web sin emisión, configuración Playwright y compilación de fixtures
  web correctas, salida 0.
- 62 pruebas sin red, 0 fallos: ocho nuevas de búsqueda, archivos y P2P; las 54
  existentes de mercado ampliado, navegación, clientes y smoke estático conservadas.
- Regresión Playwright offline completa: **23 correctas, 0 fallos**, Edge instalado,
  sin descargas; resultado persistido en test-results/e2e/.last-run.json: passed.
  Cinco recorridos ampliados agrupados, más regresión; no una E2E por captura.
- Smoke de compilación estática: salida 0, Edge en dos tamaños, listado/detalle
  interceptados sintéticos, cero peticiones inesperadas, sin escrituras privadas.
  Recursos temporales del smoke retirados. No publicación real.
- Revisión visual de foto principal móvil y pago pendiente escritorio correcta.
  Recorridos principales se ejecutan a 390 y 1280 px; se conserva la adaptación
  y cobertura de login/retorno, solicitudes, errores y estados vacíos.
- Revisión de whitespace del diff acotado: salida 0. Verificación de 61 hashes
  protegidos: todos sin cambios, incluido tasks.md, backend, migración, contrato
  de fases y ejecutor suplementario T034. No se abrieron artefactos de su corrida.

Primer pase E2E: 21/23. Falló un selector de categoría no asociado a su label:
se corrigió htmlFor/id sin relajar la aserción. Swagger agotó la espera inicial
local; la causa no quedó conservada y no se afirma una causa comprobada. Se añadió
diagnóstico cerrado de arranque/puerto/permisos/módulo/código, sin stderr completo.
El pase aislado de Swagger y ampliación pasó 6/6 sin ampliar el timeout; después
de los últimos ajustes de foto y carga se ejecutó la regresión completa 23/23.
No se ocultaron fallos ni se modificaron umbrales para forzar aceptación.

Comandos de comprobación (sin dependencias nuevas):

~~~powershell
node node_modules/typescript/bin/tsc -p apps/web/tsconfig.json --noEmit
node node_modules/typescript/bin/tsc -p tsconfig.playwright.json --noEmit
node node_modules/typescript/bin/tsc -p tsconfig.web-tests.json
node --test --test-isolation=none --test-reporter=dot tests/ui-gaps.test.mjs tests/ui-expanded-market.test.mjs tests/ui-navigation-demo.test.mjs tests/web-clients.test.mjs tests/pages-browser-smoke.test.mjs
node scripts/run-tests.mjs e2e
node scripts/check-pages-local.mjs --browser
~~~

No se declara una ejecución nueva de npm run verify completo ni CI real.
Las pruebas usan dobles de transporte o loopback y configuración sintética
con carga de entorno por proceso; no .env. Las capturas nuevas se guardan en
[carpeta propia](ui-sprint2-cierre-brechas-2026-12-03/), preservando capturas anteriores.
El PNG de prueba es un patrón granate/dorado de 96×64 generado localmente, no una
foto real ni un recurso descargado.

## Archivos del avance

UI en apps/web/src/features/:

- experience/demo-files.ts (nuevo), LocalImages.tsx y local-market.ts.
- experience/ExperiencePublic.tsx y ExperienceAccount.tsx.
- experience/payment-methods.ts y PaymentPanel.tsx (nuevos), ExperienceOperations.tsx.
- catalog/ProductForm.tsx y ProductDetail.tsx; shared/styles.css.

Pruebas:

- tests/ui-gaps.test.mjs y tests/helpers/synthetic-image.mjs (nuevos).
- tests/ui-expanded-market.test.mjs.
- tests/e2e/offline/ui-expanded-journeys.spec.ts y ui-synthetic-demo.spec.ts.
- tests/e2e/offline/openapi-ui.spec.ts: solo diagnóstico de arranque sanitizado.

Documentación: matriz, contrato ampliado, guía docs/entregables/sprint2-demo-ui-local.md,
este expediente, resultado-local.json y capturas en la carpeta nueva. El inventario
local auxiliar .tools/ui-gaps-review/protected.json permite comparar fuentes
protegidas y no pertenece a los archivos de corrida.

## Límites y preparación de commit

Todo el recorrido ampliado usa memoria del navegador en la demo explícita; recargar
lo descarta. Sin modo de demo se informa integración pendiente, sin fallback a
ficticios. Los adjuntos se validan por metadatos; errores de decodificación de imagen
se muestran, pero no prueban seguridad de contenido. PDF no tiene análisis/visor.
5 MiB no cierra DP-08 y no se afirma una política de Storage aprobada.

No se ejecutó SQL, Supabase, F03, k6, despliegue, limpieza remota, commit o push.
T034 pendiente, F03 histórico failed/corrida blocked y 52/69 sin cambios.

El avance local está revisado y sus verificaciones pasan. **No está aislado aún
como commit independiente contra HEAD**: el árbol ya contenía numerosos cambios
y archivos UI sin seguimiento de trabajos anteriores. Debe registrarse primero
o incluirse de forma explícita esa base de UI y seleccionar solo el conjunto
revisado; no usar git add . ni incluir cambios ajenos o T034. No se preparó el índice.
