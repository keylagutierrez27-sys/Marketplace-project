# Investigación de diseño — primera entrega

Fecha: 2026-11-25. Estado: decisiones técnicas propuestas para [plan.md](plan.md), sin implementación. Fuentes funcionales: [spec.md](spec.md), [backlog.md](backlog.md), constitución y arquitectura enlazadas en el plan. Se revisó el esqueleto, el cargador de entorno, scripts y SQL candidato; no se leyeron archivos privados ni se ejecutaron operaciones remotas.

## R1. Identidad verificada y contexto por petición

**Decisión**: proponer `@supabase/supabase-js` en infraestructura. El navegador autentica cuentas ya preparadas mediante Auth; Express recibe bearer y usa `auth.getUser(jwt)` para verificar la identidad. La habilitación se consulta en M01; no se confía en un ID enviado por cliente ni en decodificar el JWT. Cada adaptador Data API lleva clave publicable y JWT del actor en contexto aislado por petición, sin cambiar una sesión global compartida. Separar cliente de verificación Auth del cliente de datos con token explícito; no persistir ni refrescar sesiones en servidor. El dominio solo ve un actor validado y puertos.

**Motivo**: `getUser` consulta Auth y permite basar autorización en identidad verificada; una clave publicable no representa al usuario. El JWT mantiene RLS al invocar Data API. Revisar la API exacta del SDK y fijar versión al implementar; `accessToken` es una forma documentada de suministrar JWT al cliente de datos. Fuentes oficiales: [getUser](https://supabase.com/docs/reference/javascript/auth-getuser), [JWT](https://supabase.com/docs/guides/auth/jwts).

**Alternativas**: `getClaims` verifica firma/claims y puede evitar llamadas según configuración, pero se pospone para no añadir decisiones sobre firma/cache a la primera fase; [documentación](https://supabase.com/docs/reference/javascript/auth-getclaims). `getSession` o decodificación sin verificar no se aceptan como autorización del servidor. Service-role omitiría la defensa de RLS y no se utilizará para negocio.

## R2. Logout y privacidad de sesión

**Decisión**: logout con Auth, limpiar estado privado/UI y dejar de enviar el token; la siguiente acción privada de la interfaz exige login. Manejar fallo de red sin afirmar que el proveedor confirmó un cierre que no confirmó. No prometer revocación inmediata de todos los access tokens ya emitidos ni fijar su duración.

**Motivo**: Supabase revoca refrescos, pero un access token puede seguir válido hasta expirar. ACC-01 se limita al comportamiento de la interfaz. Fuente: [Signing out](https://supabase.com/docs/guides/auth/signout).

**Alternativas**: denylist propia o nueva política de expiración quedan fuera del alcance y no se inventan. Almacenamiento del SDK se limita al navegador local de demostración, nunca se exporta a reportes. Proteger contra XSS evitando HTML de usuario ejecutable; no registrar sesiones ni incluirlas en screenshots/trazas.

## R3. Persistencia con SQL candidato y RLS

**Decisión**: reutilizar sin modificar [migración candidata](../../supabase/migrations/20261125000100_product_purchase_requests.sql), revisarla antes de cualquier aplicación. Tablas por módulo, RLS, grants por columna y triggers para atributos derivados/inmutables. Mantener `unimarket_private` fuera de esquemas expuestos, funciones con `search_path=''` y nombres cualificados; revisar propietario efectivo y permisos `SECURITY DEFINER` en el destino. No cambiar propietario ni añadir FORCE RLS sin evaluar consecuencias.

**Motivo**: API y base deben resistir acceso directo con clave pública y JWT. Probar como `anon`/`authenticated`, no propietario de tablas, y revisar funciones que pueden eludir RLS. Fuente: [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

**Alternativas**: protección solo por Express insuficiente; SQL directo de runtime introduciría credenciales/método todavía pendientes. Storage/imágenes y administración de miembros son posteriores o preparación manual autorizada, no nuevas funciones para facilitar la demo.

## R4. Reintentos y decisión única

**Decisión**: UUID de intento generado una vez por acción de solicitud y conservado al reintentar; unicidad `(buyer_id,idempotency_key)`. Primero autenticar y validar identidad/habilitación y forma de entrada; buscar por comprador real y clave bajo su JWT. Si existe, comparar producto y devolver registro existente sin INSERT ni comprobar disponibilidad, también tras ocultarse el producto; otro producto devuelve conflicto. Solo para intento nuevo comprobar disponibilidad/autocompra e insertar. Ante colisión o respuesta incierta, releer primero el intento propio; un fallo de lectura no equivale a ausencia ni habilita escribir. No usar upsert que reescriba solicitud. Decisión por actualización condicional desde pendiente; releer autorizadamente ante cero filas: misma decisión devuelve estado existente, distinta devuelve conflicto. No se reabre ni borra.

**Motivo**: restricción evita duplicados pero no resuelve sola la respuesta de ACC-12. PostgreSQL reevalúa condiciones de actualización tras esperar una modificación concurrente. Debe verificarse con concurrencia real. Fuentes: [restricciones PostgreSQL 17](https://www.postgresql.org/docs/17/ddl-constraints.html), [aislamiento y concurrencia](https://www.postgresql.org/docs/17/transaction-iso.html).

**Alternativas**: bloqueo solo del botón o memoria local no resiste reintentos concurrentes; unicidad comprador/producto añadiría una prohibición comercial no definida. Se permiten distintos intentos: no se inventa caducidad ni exclusividad de interés.

## R5. UI, contratos y pruebas

**Decisión**: negocio por API Express; navegador usa Supabase directamente solo para Auth. Reutilizar proxy Vite local `/api/v1` ya configurado para un origen. Tres áreas mínimas: acceso, catálogo/creación/detalle, solicitudes enviadas/recibidas. Sin router/librería visual adicional obligatoria; conservar estilos granate/dorado y tarjetas. Las solicitudes históricas no dependen de un join legible a un producto ya oculto: mostrar referencia y estado sin ampliar permisos.

**Motivo**: reduce superficies sin perder persistencia ni ambos desenlaces. Proponer Playwright para contextos aislados A/B/C, vista estrecha y teclado; node:test/PGlite existentes para reglas/SQL. Se revisarán versión y configuración antes de instalar. Fuente de capacidades del E2E: [aislamiento de Playwright](https://playwright.dev/docs/browser-contexts).

**Alternativas**: acceso comercial directo desde UI perdería coordinación de casos de uso; imágenes, correo y búsqueda permanecen en backlog. ADR-11 autoriza T05 como caché de aplicación del catálogo autenticado; no abre acceso público. No añadir k6 para afirmar metas globales con tres usuarios: carga queda como verificación posterior, no prueba aprobada.

**Precisiones E1/U1/I1**: cada entrada inválida de producto exige mensaje y cero escrituras, con comparación autorizada antes/después en integración real. Los contratos HTTP se preparan antes de los routers y se verifican con routers reales y puertos dobles mediante el montaje aislado de `contracts/http.md`, antes de T027. Para acceso, T008 prepara fixtures/matriz/aserciones; T014–T016 implementan M01 y T066 realiza la verificación HTTP completa, sin que T008 deba probar reglas todavía inexistentes. T017/T027 exigen T066; T020/T026 verifican los contratos preparados por T009/T010. CI y verificación offline T040/T041 preceden T034 sin depender de pruebas remotas; después del E2E T042 repite la comprobación local final. Se conservan las puertas previas de preview/revisión.

## R6. Preview y bloqueos operativos

**Decisión**: conservar `scripts/preview-mvp.mjs`: CLI v3, copia temporal de configuración/candidato, variables operativas solo del proceso, marcador de desarrollo y salida sanitizada. Estado actualizado: T005 completa por resultado manual filtrado, T006 completa como revisión de políticas; no aplicación SQL ni RLS remoto acreditados. Las menciones previas a CLI ausente son históricas; acceso/variables de otro intento no se presuponen. Resolver mediante operador autorizado, sin leer archivos privados: habilitar CLI compatible e inyectar privadamente nombres indicados en plan/quickstart, confirmar destino dedicado y repetir solo preview. Aplicación requiere permiso distinto.

**Motivo**: `db push --dry-run --remote` enumera migraciones sin aplicarlas; no valida ejecución de SQL/RLS ni sustituye pruebas Auth/PostgREST. Fuente oficial: [proyectos locales y hospedados / CLI v3](https://supabase.com/docs/guides/local-development/local-and-hosted-projects).

**Alternativas**: usar una instancia de otro curso, producción, aplicar para probar o reutilizar claves públicas como credenciales SQL queda descartado. No se ejecuta preview en esta planificación ni se agregan secretos operativos a ejemplos.

## Cierre de investigación

No quedan alternativas técnicas abiertas que impidan redactar el diseño. Las elecciones anteriores son propuestas revisables, no políticas comerciales aprobadas. La versión remota, accesos, disponibilidad y propietario de funciones son verificaciones operativas previas a ejecutar. B1/B2 permanecen explícitamente sin resolver. Las políticas generales pendientes de spec/backlog siguen pendientes, sin valores inventados. Las discrepancias de T05/README se registran en plan.md sin sobrescribir fuentes.

## R7. Resolución posterior S2-D01 — Cloudflare

Por decisión expresa, CI GitHub verifica y Pages publica solo el artefacto verde; CDN cachea estáticos/públicos aprobados, con API autenticada excluida. Caché de aplicación compartida entre habilitados requiere JWT/habilitación antes de lookup y revalidación por RLS; invalidación y TTL breve no autorizan stale sensible. Alternativa descartada: abrir catálogo anónimo o cachear toda la API para cumplir la rúbrica. Workers se estudia por T062 antes de aprobar destino; su soporte Express documentado no acredita servidor/dependencias de UniMarket. La memoria de isolate no prueba coherencia distribuida. Fuentes, opciones y validaciones en [ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md); no se instaló ni conectó nada.

## Decisión vigente de destino — 2026-11-26

Por instrucción expresa del solicitante: frontend React/Vite en Cloudflare
Pages/CDN, API única Express/TypeScript en Cloudflare Workers y CI/CD con
GitHub Actions. Esta elección reemplaza las menciones previas a Workers como
candidato o destino aún no aprobado; no equivale a aceptación técnica de T062,
configuración real ni permiso para desplegar. Monolito modular de ocho módulos,
cuatro capas y Supabase/PostgreSQL conservados; modo local continúa disponible.
T062 mantiene verificaciones y bloqueos según su evidencia actualizada. CDN
solo para estáticos versionados/públicos aprobados, API autenticada no-store/bypass.
Las verificaciones de caché de aplicación siguen separadas de CDN; sesiones,
solicitudes, pagos, comprobantes y enlaces privados quedan excluidos de caché.
DNS personalizado sigue pendiente de dominio y configuración; no se despliega aquí.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF se conservan. T005/T006/T034
no se omiten; no se autorizan migraciones ni conexión Supabase. Ver ADR-11 y
docs/testing/evidencias/sprint2-workers-viabilidad.md para estado técnico real.


### Orden vigente de verificación de reglas — lote local 2026-11-26

Antes de T017, por instrucción expresa, se separa preparación de cierre de reglas:
T066 → T017 → T018 → T011 (verificación final, fixtures ya preparados).
T017 usa preparación documentada T011 y T009, sin exigir su propia verificación
antes de crear el dominio. Para solicitudes: T020/T010 → T021 → T022 → T023 →
T024 → T012 (verificación final, fixtures ya preparados). Los 61/31 casos y las
trazas originales se conservan; no marcar T011/T012 antes de ejecutarlos contra
reglas/casos de uso reales. Las menciones de orden anteriores son históricas.
T013/SQL y entorno remoto no autorizados; T027 sigue bloqueada por T013.
