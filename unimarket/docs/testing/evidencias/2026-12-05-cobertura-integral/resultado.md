# Evidencia del incremento local de cuenta y auditoría integral — 05/12/2026

## Alcance demostrado

Se inspeccionaron los ocho directorios de módulos y el frontend con AST: 283 controles JSX y 16 declaraciones de rutas comerciales. Es inventario estático, no aceptación de cada control. [Matriz por pantalla/RF/HU/CA](../../../sdd/09-completitud-integracion.md), [inventario completo](inventario.md), [lista exacta de archivos de este incremento](archivos.json).

Se implementaron perfil propio/público y receptor P2P privado con capas separadas, JWT solicitante, membresía habilitada y RPC de campos acotados. La UI conserva diseño portado y lógica existente. Las rutas nuevas se montan con las dependencias reales; los dobles de suites previas no adquieren capacidades ficticias. No se usa service_role ni un nuevo sistema de Auth. El perfil público no incluye correo ni pagos; no muestra un botón de publicaciones propias sin una acción válida. La lista de publicaciones no consultada se identifica expresamente.

El receptor se guarda como configuración privada; no se comparte todavía con contraparte, no añade QR ni reportes, no confirma dinero. Foto real de perfil/reputación siguen pendientes. Estos límites se muestran en la UI, no solo en este informe.

## Comandos y resultados locales

| Comprobación | Resultado real | Límite |
| --- | --- | --- |
| `npm run verify` (ejecución final) | Salida 0; VERIFY_PASS offline-no-sql | No consulta Supabase, no acredita servicio desplegado |
| Jest / cobertura dentro de verify | 726/726, 16 suites | Núcleo y adaptadores con proveedores sustituidos |
| Líneas y sentencias | 97,03 % (819/844) | API cubierta por configuración Jest, no toda la aplicación ni RLS real |
| Ramas | 90,27 % (501/555) | No evidencia remota |
| Funciones | 95,49 % (106/111) | No equivale a aceptación de todos los RF |
| Técnicas de verify | 97 aprobadas | Entorno local sintético |
| Clientes web | 33 aprobadas | Auth/Storage con dobles; JPEG/JFIF/PNG según pruebas existentes |
| E2E | 36 aprobadas, incluido smoke escritorio/móvil | Edge local, toda salida externa interceptada; dos E2E agrupadas nuevas |
| OpenAPI | 16 operaciones, 11 rutas, 16 esquemas; 114 ejemplos, 121 fixtures | Contrato local; no exposición remota confirmada |
| Concordancia HTTP/OpenAPI | 141 capturas para las 16 operaciones | Routers reales, persistencia sustituida |
| Pruebas del validador | 18 aprobadas | Perfil OpenAPI offline |
| `node --test --test-isolation=none --test-reporter=dot tests/account-candidates.test.mjs` | 2 pruebas aprobadas, salida 0 | PGlite nuevo en memoria; sin URL ni almacenamiento persistente; no PostgreSQL/PostgREST de Supabase |
| Regresión `public-registration-sql.test.mjs` y `product-owner-edit-sql.test.mjs` | 2 pruebas aprobadas, salida 0 | PGlite efímero, no proyecto remoto ni corrida histórica |
| Compilación | Frontend y API aprobados; JS 619,75 kB/gzip 170,76; CSS 77,91 kB/gzip 19,64 | Advertencia >500 kB; sin medición de carga ni 2.000 VU |

Los 35 casos Jest nuevos prueban validación/overposting, Unicode, actor habilitado, fallos de proveedor, correspondencia de identidad, acceso HTTP y RPC con JWT del solicitante. Las dos pruebas SQL nuevas incluyen múltiples aserciones de permisos, aislamiento por cuenta, idempotencia y aborto por colisión. No evalúan permisos heredados del proyecto real. Las dos E2E nuevas agrupan acceso, guardado/reconsulta, perfil público sin bearer/P2P, preservación de campos ante error y adaptación a 1280/390 px.

Primer verify: falló por `uncovered_operation` porque la captura HTTP aún no cubría las cinco operaciones nuevas. Se amplió la prueba con los routers nuevos sin relajar la guarda. Segundo verify pasó; se hizo una revisión final del botón del perfil ajeno, se añadió su comprobación al E2E y el tercer verify completo volvió a pasar. Los logs locales completos de estos intentos están en `.tools/acceptance-20261205/` (ignorados por Git), sin credenciales.

Antes del verify se copiaron las 25 capturas ya modificadas a `.tools/acceptance-20261205/pre-verify/`, con SHA-256, para conservar el trabajo anterior. La regresión puede regenerar capturas; esas imágenes no forman parte del nuevo incremento seleccionable.

## SQL revisable, no aplicado

- `supabase/candidates/20261205000100_missing_owner_image_rpcs.sql`: SHA-256 `8b684f1c2968d13542eea17f94bae41c4c2311733d668b54b861ad5e258eb372`.
- `supabase/candidates/20261205000200_account_profile_receiver.sql`: SHA-256 `6fa810889af55c8be54b3184347d6ffa6ac3dbcf273f2b673fdf35aef1e159f9`.

El parche 001 crea solo las dos RPC reportadas como ausentes; devuelve SETOF text/void como el cliente existente espera. Verifica propietario habilitado y ruta producto/archivo. Retira referencia; nunca borra objetos Storage. Solo authenticated ejecuta esas RPC. Reejecutar con definiciones exactas no duplica objetos; una firma/configuración/cuerpo/propietario conflictivo aborta.

El incremento 002 añade dos tablas privadas y cuatro RPC. RLS habilitada, sin acceso directo API a tablas. Los cambios son candidatos; no se presupone que esas tablas falten en el proyecto real. Requieren inspección previa de definiciones, restricciones, ACL heredadas, membresías y permisos efectivos. No se recreó el bucket ni se ejecutó la candidata grande.

## Operaciones NO realizadas y bloqueos

- Ninguna conexión remota, SQL remoto, aplicación, dry-run, cuenta/fixture remotos, limpieza, carga, despliegue o cambio de variables de producción.
- Ninguna modificación de migración activa, candidatas previas, hook, tareas o artefactos/corrida T034. El estado permanece 52/69, T034 pendiente. No se ejecutó New, Continue ni F04–F11; el JWT previo de D no se recupera con otro login.
- No están presentes en el proceso las variables operativas/públicas de Supabase; no se abrió .env. El host de navegador no ofreció una sesión conectada. Destino Supabase de desarrollo aún no confirmado por este agente: las operaciones remotas quedan bloqueadas.
- Producción confirmada por usuaria: `marketplace-project-production-91a162e6.up.railway.app`, frontend/API, rama principal. API desarrollo: `marketplace-dev-f294643e.up.railway.app`, rama NO confirmada. Falta frontend de desarrollo. Root Directory `/unimarket`, nunca una rama como carpeta. No se corrige Railway por conjetura.
- Servicios/tutorías, reservas reales, acuerdos completos, reportes/comprobantes, notificaciones, reputación e incidencias/administración requieren los incrementos verticales de la matriz. No se presentan como implementados por existir sus pantallas de demo.
- Cancelaciones/reembolsos/retención y autoridad administrativa requieren decisiones de negocio pendientes; no se inventaron plazos ni estados automáticos.

Próximo paso seguro: confirmar destino y acceso de desarrollo privadamente; ejecutar solo la inspección de metadatos revisada; comparar objetos; revisar/aplicar únicamente los faltantes autorizados; validar con cuentas/IDs sintéticos independientes de T034. No se declara UniMarket completo de extremo a extremo.
