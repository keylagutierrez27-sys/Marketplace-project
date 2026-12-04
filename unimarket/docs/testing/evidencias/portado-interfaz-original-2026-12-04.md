# Evidencia: portado de componentes originales del ZIP

Fecha: 2026-12-04, Lima. Proyecto: `E:/Marketplace-project-publication/unimarket`, rama `principal`, HEAD `c6c8cc4` sin commit ni push. Se conserva trabajo previo mixto y se regeneran las capturas utilizadas por la regresión. Inventario exacto del árbol revisado y SHA-256 de archivos frontend/pruebas en el JSON adjunto; no se afirma aislamiento de cambios anteriores.

## Resultado final ejecutado

`npm run verify`: **salida 0**, `VERIFY_PASS profile=offline-no-sql; no remote acceptance claimed.`

| Verificación local | Resultado |
|---|---|
| Arquitectura | 8 módulos, 32 capas, 36 archivos TypeScript; pasa |
| Configuración | TOML e inventario local; ninguna consulta ni migración |
| Typecheck web/API/tooling | pasa |
| Pruebas técnicas | pasan; CLI y errores remotos simulados, no ejecución de Supabase |
| Clientes/Auth/Storage | 27 pasan; dobles, validación JPEG/JFIF/PNG, upload/attach y fallos parciales |
| Jest | 15 suites, 691 pruebas pasan |
| Cobertura API | sentencias/líneas 96.85% (709/732); ramas 88.22% (397/450); funciones 95.45% (84/88). No es cobertura del frontend |
| OpenAPI | 18 pruebas pasan; 11 operaciones, 8 rutas, 11 esquemas, 74 ejemplos, 121 fixtures; 136 capturas HTTP locales |
| E2E Edge | 31 pasan, 1.9 min; escritorio/móvil, teclado, público/privado, retorno sin envío, wizard, Storage sustituido, solicitudes/conflictos y P2P sintético |
| Build | web y API pasan; JS web 613.05 kB, gzip 169.32 kB; CSS 77.82 kB, gzip 19.61 kB |
| Recursos ZIP | `node --test tests/frontend-reference-assets.test.mjs`: 6/6 pasan, bytes JPEG idénticos |
| Revisión diff | `git diff --check`: salida 0 |

Advertencias conservadas: chunk JS >500 kB y VM Modules experimental de Jest. No se cambiaron umbrales para obtener éxito.

## Correcciones encontradas durante la regresión

La lectura pública de imágenes no sirve para una oferta propia pausada: se reutiliza el lector propio existente. En conflictos de decisión se conserva visible el estado reconsultado junto al error, sin éxito optimista. Las pruebas se ajustaron a los controles originales del ZIP (botones de sesión y navegación) conservando las aserciones de negocio.

Una captura mostró ausencia de utilidades: se identificó un Vite huérfano del smoke con configuración anterior. Se detuvo solo ese proceso local verificado y se validó una instancia nueva. El escaneo explícito de Tailwind abarca `apps/web/src`; se añadió aserción de color computado `rgb(107, 18, 34)` y carga de las tres fuentes locales. La navegación mueve el foco sin ocultar la cabecera. El smoke final y las capturas finales usan Tailwind activo. Las ejecuciones intermedias fallidas no se presentan como aprobadas.

## Procedencia y conservación

Matriz origen/componente receptor: `docs/sdd/11-portado-interfaz-original.md`. ZIP SHA-256 `3c4e9160220be53d1b7b5299890cb2f0ef6887808344ffd63aa7d6af56093a2f`.

Se compararon byte por byte contra `.tools/port-original-ui-before` SessionProvider, cliente API, Auth público, Supabase Auth/configuración, Storage, runtimes, local-market, validación de producto, RequestAction y RequestDetail: idénticos. No se crea cliente Auth paralelo. Backend, config, scripts, SQL, políticas, tasks y expediente T034 sin diff. Nada de la corrida histórica se lee ni modifica.

Dependencias frontend exactas: Tailwind/plugin 4.3.3, Lucide 0.546.0, tres fuentes variables 5.3.0; licencias locales. Lockfile: 36 entradas nuevas, 0 eliminadas y 0 versiones existentes cambiadas frente a la copia anterior al portado. Se restauraron dependencias locales de desarrollo después de que npm sustituyera el enlace previo node_modules; no se ejecutaron scripts de instalación. No hay fuentes ni imágenes externas en runtime.

## Alcance conectado y pendiente

Inicio, catálogo, detalle, alta/edición, solicitudes, decisiones y Auth reutilizan contratos existentes. Seleccionar/previsualizar no equivale a subir: ProductForm conserva la secuencia API/Storage/attach y los errores de guardado. Las pruebas interceptan esas llamadas: **no se verificó persistencia real en Supabase**.

Sin endpoint real, servicios/tutorías, perfil, acuerdos, notificaciones y P2P muestran la integración pendiente; la demo sintética continúa rotulada. No se copian las semillas, sesión en memoria o transporte del ZIP como integración. Datos ausentes no se rellenan con fotografías de stock, reseñas, cinco estrellas o disponibilidad. Reportes de pago no confirman dinero ni reservas. T034/RLS, su JWT previo y aceptación remota siguen pendientes; estados de tareas intactos.

## Abrir localmente

Desde la raíz indicada, para ver el portado sin proveedores remotos ni lectura de .env:

```powershell
node --input-type=module -e "import {spawnSync} from 'node:child_process'; import {resolve} from 'node:path'; import {offlineEnvironment} from './scripts/test-environment.mjs'; const r=spawnSync(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port','5173','--strictPort'],{cwd:'apps/web',env:{...offlineEnvironment(),UNIMARKET_UI_DEMO:'synthetic'},stdio:'inherit',windowsHide:true}); process.exitCode=r.status??1;"
```

Abrir `http://127.0.0.1:5173/#/inicio`. Demo rotulada: `comprador@demo.invalid` o `vendedor@demo.invalid`, contraseña ficticia `demo-local`. Rutas: `#/publicar`, `#/configuracion-pagos`, `#/sdd`, `#/ofertas/40000000-0000-4000-8000-000000000003`. Se reinicia la memoria al recargar. El modo normal conserva `npm run dev:web` / `npm run dev:api` y su configuración existente; no se ejecutó contra credenciales reales aquí.

## Capturas revisadas

`docs/testing/evidencias/interfaz-zip-2026-12-04/`: inicio, pagos, SDD a 1280/390. `docs/testing/evidencias/publicar-tutoria-2026-12-04/`: detalles/revisión y tutoría a 1280/390. También se regeneraron las capturas existentes citadas en el inventario JSON. Revisión visual de inicio y P2P desktop/móvil; controles y ausencia de overflow comprobados por smoke agrupado, no una E2E por captura.

No hubo SQL, conexiones Supabase, pruebas remotas, despliegue, commit ni push. No se leyó .env.
