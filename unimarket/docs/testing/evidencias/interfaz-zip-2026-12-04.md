> Nota posterior: esta es la adaptación previa, conservada como evidencia histórica. El portado de JSX, Tailwind y componentes originales se documenta en `docs/sdd/11-portado-interfaz-original.md` y `docs/testing/evidencias/portado-interfaz-original-2026-12-04.md`. Las capturas de las rutas compartidas son regeneradas por la regresión actual; no son una instantánea inmutable de esta ejecución anterior.

# Interfaz ZIP — evidencia local del 04/12/2026

Repositorio `E:/Marketplace-project-publication`, aplicación `unimarket`, rama `principal`, base `c6c8cc4`. Se revisó status antes de editar y se preservó el trabajo de la tarea interrumpida. Índice sin preparar; no hay commit/push. Referencia: ZIP aportado por la usuaria, leído estáticamente; no se ejecutó su backend ni sus comandos.

## Resultado comprobado

| Comprobación | Resultado observado | Alcance |
|---|---|---|
| `npm run verify` | Salida **0**, 12 etapas, `VERIFY_PASS profile=offline-no-sql` | Solo local; no SQL ni aceptación de proveedor real. |
| Jest | **691/691**, **15/15 suites** | API y contratos con dobles existentes. |
| Cobertura Jest | Statements/lines **96.85% (709/732)**; branches **88.22% (397/450)**; functions **95.45% (84/88)** | Solo módulos compilados API users/catalog/agreements; no cobertura frontend global ni artefacto nuevo de CI. |
| Clientes | **27/27** | Auth público, correo confirmado, persistencia/recuperación, MIME JPEG/JFIF, subida/RPC y errores con dobles. |
| E2E | **31/31**, **1.4 min** | Edge local instalado; desktop 1280 y móvil 390, rutas API interceptadas o proveedor sintético; sin descargas. |
| OpenAPI | **18/18**; perfil 11 operaciones, 8 rutas, 11 esquemas, 74 ejemplos, 121 fixtures | Contrato existente intacto; capturas HTTP API de loopback con infraestructura doble. |
| Builds | Web/API aprobados; web 96 módulos; JS **547.11 kB / gzip 152.84 kB**, CSS **51.08 kB / gzip 11.14 kB** | Compilación local. Advertencia **chunk >500 kB** conservada; no se alteran umbrales. |
| Recursos del ZIP | **6/6** tests, salida 0 | SHA-256 exacto de cada JPEG copiado; sin descarga o reconstrucción. |
| Smoke agrupado/fallo corregido | **2/2**, 8.7 s | Exploración pública y nuevo smoke del ZIP. Un run previo dejó 29 E2E pass / 1 fail por el nombre accesible de «Explorar servicios»; se restauró y el verify final pasó completo. |
| `git diff --check` | Salida 0 | Sin errores de whitespace. |

## Pantallas y comportamiento

Adaptadas: cabecera/navegación, Inicio, catálogo/filtros, detalle de producto/tutoría, galería, publicación/edición por pasos, acceso/registro/recuperación, perfil/publicaciones propias, solicitudes/acuerdos, notificaciones, configuración/reporte P2P y portal SDD. Se conserva el código de negocio existente; no se importan los tipos, Auth demo automático, endpoints, seed ni backend del ZIP.

La búsqueda real sigue en `api.products`; alta/edición de producto usan API y Storage existentes con JWT del usuario. La galería usa `storage.read`, sin otro cliente, y revoca object URLs. Las pruebas interceptan proveedor y API: **no se acredita funcionamiento remoto de Supabase**. Mensajes de carga/error/vacío y guardado parcial se conservan. Volver tras login no publica, reserva ni solicita automáticamente; el formulario conserva el borrador por identidad en la pestaña.

Tutorías/servicios, perfil ampliado, acuerdos, notificaciones y P2P permanecen sintéticos donde no existe API. En modo real se muestra la falta de integración. No se inventan reseñas, horarios ni confirmaciones de dinero; no se suben presets de referencia haciéndolos pasar por fotos del usuario. La vista previa local no significa subida a Storage. QR persistente no implementado. Las imágenes ilustrativas de la demo están rotuladas; productos reales sin fotos mantienen placeholder.

## Capturas revisadas y accesibilidad

Smoke agrupado, sin E2E por imagen. `interfaz-zip-2026-12-04/` contiene Inicio, P2P y portal a 1280/390; `publicar-tutoria-2026-12-04/` contiene detalles/revisión de publicación y tutoría a esos tamaños. La regresión también captura el Inicio API interceptado en `inicio-productos-2026-12-04/` y las pantallas previas en `ui-sprint2-cierre-brechas-2026-12-03/`. Estas salidas existentes se regeneran y se conservan; no se descartan para limpiar el diff.

Comprobados: sin desbordamiento horizontal, skip-link, foco y mensajes de validación, menú con Escape/foco devuelto, selección de destino que cierra el menú, formulario de pago sintético y portal público; selección/retiro/preview de PNG/JPEG/JFIF, guardado fallido sin éxito falso, galería de Blob Storage con doble y selección de sesión retenida sin envío automático.

## Abrir localmente

Desde `E:/Marketplace-project-publication/unimarket`, la siguiente invocación reutiliza el entorno sintético ya existente, ignora `.env` y no necesita API/Supabase. No modifica variables del proceso padre:

```powershell
node --input-type=module -e "import {spawnSync} from 'node:child_process'; import {offlineEnvironment} from './scripts/test-environment.mjs'; const r=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],{cwd:'apps/web',env:{...offlineEnvironment(),UNIMARKET_UI_DEMO:'synthetic'},stdio:'inherit',windowsHide:true}); process.exitCode=r.status??1;"
```

Abrir `http://127.0.0.1:5173/#/inicio`. Cuenta de demo `comprador@demo.invalid` o `vendedor@demo.invalid`, contraseña **ilustrativa** `demo-local` (no credencial real). Publicar: `#/publicar`; tutoría: `#/ofertas/40000000-0000-4000-8000-000000000003`; pagos: `#/configuracion-pagos`; portal: `#/sdd`. Rutas privadas abren acceso; se requiere pulsar explícitamente para guardar. `npm run dev:web` y `npm run dev:api` conservan el modo integrado existente: requieren configuración propia y pueden contactar proveedores; no se arrancaron así en esta tarea.

## Límites y protección

No se tocaron backend, SQL, candidatas, políticas RLS, variables, credenciales, manifiestos/lockfile ni artefactos/estado T034. No SQL, conexiones remotas, cuentas reales, fixtures remotos, limpieza, New/Continue, despliegues, commit ni push. No se cierran tareas o criterios reales por tener documentación/UI. T034 y aceptación real siguen pendientes.

Diseño/trazabilidad y límites: `../../sdd/10-adaptacion-zip-frontend.md`. Inventario exacto, recursos con hashes y resultados estructurados en `interfaz-zip-2026-12-04.json`. Las fuentes de portal se verificaron existentes. No hay dependencias nuevas; las familias de fuentes tienen fallback local porque el ZIP no aporta archivos de fuente.

## Archivos frontend y pruebas (lista exacta del diff)

- `apps/web/public/reference-unimarket/hero_unsch_campus_1796402114549.jpg`
- `apps/web/public/reference-unimarket/product_calculus_book_1796402114725.jpg`
- `apps/web/public/reference-unimarket/product_physics_notes_1796402115403.jpg`
- `apps/web/public/reference-unimarket/product_tech_gear_1796402115310.jpg`
- `apps/web/public/reference-unimarket/service_design_web_1796402116021.jpg`
- `apps/web/public/reference-unimarket/tutoria_calculo_virtual_1796402116326.jpg`
- `apps/web/src/app/App.tsx`
- `apps/web/src/app/main.tsx`
- `apps/web/src/app/navigation.ts`
- `apps/web/src/features/access/PublicAccountFlow.tsx`
- `apps/web/src/features/catalog/CatalogView.tsx`
- `apps/web/src/features/catalog/ProductForm.tsx`
- `apps/web/src/features/catalog/PublishLayout.tsx`
- `apps/web/src/features/catalog/StorageImages.tsx`
- `apps/web/src/features/experience/ExperienceAccount.tsx`
- `apps/web/src/features/experience/ExperienceOperations.tsx`
- `apps/web/src/features/experience/ExperiencePublic.tsx`
- `apps/web/src/features/experience/LocalImages.tsx`
- `apps/web/src/features/experience/PaymentSettings.tsx`
- `apps/web/src/features/experience/SddPortal.tsx`
- `apps/web/src/shared/AccountMenu.tsx`
- `apps/web/src/shared/AccountNavigation.tsx`
- `apps/web/src/shared/ReferenceVisuals.tsx`
- `apps/web/src/shared/styles.css`
- `apps/web/src/shared/zip-design.css`
- `tests/e2e/offline/first-delivery-ui.spec.ts`
- `tests/e2e/offline/home-products.spec.ts`
- `tests/e2e/offline/public-auth-storage.spec.ts`
- `tests/e2e/offline/ui-expanded-journeys.spec.ts`
- `tests/e2e/offline/ui-synthetic-demo.spec.ts`
- `tests/frontend-reference-assets.test.mjs`
- `docs/sdd/09-publicar-detalle-tutoria.md`
- `docs/sdd/10-adaptacion-zip-frontend.md`
- `docs/testing/evidencias/interfaz-zip-2026-12-04.json`
- `docs/testing/evidencias/interfaz-zip-2026-12-04.md`
- `docs/testing/evidencias/publicar-tutoria-2026-12-04.md`

El JSON enumera individualmente todas las capturas regeneradas y previas. Los cambios de la tarea interrumpida se conservan y se identifican; este conjunto no se presenta como aislado de ellos.
