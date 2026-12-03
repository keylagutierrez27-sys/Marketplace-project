# Guía de validación futura — primera entrega

**Estado vigente, 2026-12-02:** código y verificaciones locales implementados;
aceptación remota pendiente. Usar la [guía local Sprint 2](../../docs/sdd/06-cierre-sprint2-local.md)
y su [evidencia](../../docs/testing/evidencias/sprint2-cierre-local.md). Cloudflare
local sigue en Sprint 2; despliegue/dominio/tokens/Secrets pasan a Sprint 3.
T034 pendiente: las instrucciones históricas inferiores no autorizan repetir
preview, aplicar SQL, preparar cuentas o reanudar F03. No mezclar con el
repositorio Marketplace-project. La nota de planificación original se conserva
abajo como histórica, no como estado actual de implementación.

Fecha: 2026-11-25. **La funcionalidad aún no está implementada.** Esta guía describe cómo validarla después; no es un reporte de éxito. No ejecutar migraciones como parte de esta planificación. Referencias: [plan](plan.md), [datos](data-model.md), [HTTP](contracts/http.md), [UI](contracts/ui.md), [ACC/SC](spec.md).

## 1. Prerrequisitos y límites

- Una persona implementadora con Node 24/npm 11, dependencias compatibles y herramientas de prueba revisadas. La preparación/instalación de SDK y E2E pertenece a una tarea posterior autorizada.
- Laptop con frontend/API locales y acceso de red al proyecto Supabase dedicado de desarrollo; no producción ni proyecto de otro curso.
- Cuentas sintéticas A/B/C y cuentas no habilitadas/deshabilitadas, preparadas y habilitadas mediante procedimiento autorizado. No registro público ni datos personales reales. No guardar contraseñas en fixtures, historial, reportes o repositorio.
- SQL revisado, preview remoto completado y aplicación explícitamente autorizada en otra tarea antes de las pruebas reales. No asumir que las tablas ya existen ni que un health de Auth demuestra RLS.
- Variables públicas configuradas por el operador en el proceso para ejecutar sin lectura de archivos privados: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Deben pertenecer al mismo proyecto dedicado. No imprimir valores ni agregar secretos SQL. Fijar `UNIMARKET_ENV_SOURCE=process` al usar el cargador existente para evitar lectura de archivos privados.

## 2. Resolver los bloqueos del preview, en tarea autorizada

Estado vigente: T005 completada por resultado manual filtrado (salida 0 y argumento coincidente), sin SQL aplicado; T006 completa como revisión de políticas. No consta detalle íntegro del plan/historial remoto. El procedimiento siguiente es referencia para una futura revisión autorizada, no una instrucción de repetir ni aplicar ahora. Operador habilita CLI v3 compatible y revisa su ayuda; después inyecta privadamente `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` y marcador `UNIMARKET_TARGET=development`. Estos nombres son operativos, distintos de las cuatro variables públicas de aplicación; no añadir valores ni credenciales operativas al ejemplo público.

Comando de preview existente, para ese contexto y autorización posterior:

```text
npm run preview:mvp
```

Resultado esperado: resumen seguro de vista previa completada con --dry-run, sin aplicación ni valores. Si persiste error CLI/variables/destino/red, registrar solo el error seguro y mantener bloqueo. El helper usa copia temporal y evita descubrir archivos privados del repositorio. No ejecutar directamente una alternativa que pierda esas guardas. Un preview exitoso no ejecuta SQL, no prueba políticas y no autoriza aplicación. Revisar diff/candidato y solicitar permiso explícito separado; esta guía no proporciona un comando de aplicación ni lo incluye en pruebas/CI.

## 3. Verificación offline y arranque local posteriores

Los comandos siguientes existen; deben ejecutarse solo cuando corresponda y sin volcar variables. `verify` utiliza configuración sintética; puede pasar antes de tener funciones comerciales, por lo que no acredita esta entrega:

```text
npm run verify
```

Esperado: arquitectura, configuración offline, tipos, pruebas existentes y build correctos. Las pruebas comerciales que se añadan deberán incorporarse al registro de ejecución. El antecedente de 27 pruebas está en la evidencia SDD anterior; no se reejecutó aquí ni acredita login/REST/RLS remoto.

Orden de tareas con IDs conservados: T007 prepara el montaje aislado de routers; T008 prepara contratos/fixtures de acceso sin router; T014–T016 implementan M01 tras esa preparación y T066 ejecuta íntegramente los contratos con router/guard reales y puertos dobles antes de T017/T027. T009/T010 preparan los demás contratos y T020/T026 los ejecutan con sus routers reales. Preparación no acredita denegaciones HTTP; T008 y T066 se cierran con evidencias diferentes. T040 integra CI offline desde T027; T041 ejecuta checks locales tras T033/T040, sin depender de las suites remotas T034–T039. T034 requiere ese control local y preparación remota externa autorizada. Después del E2E, T042 repite `npm run verify` como control final. Este orden no omite la parada de preview/revisión T005/T006.

Con variables públicas inyectadas privadamente y modo process, iniciar en terminales separadas:

```text
npm run dev:api
```

```text
npm run dev:web
```

API local 127.0.0.1:3000 y web 127.0.0.1:5173 según esqueleto. Vite ya redirige `/api/v1` a Express. `/api/v1/health` solo prueba servicio técnico. No usar `check:supabase` en modo predeterminado para esta revisión porque carga el archivo local; no es necesario para validar las funciones futuras ni sustituye sus pruebas. Este documento no ejecutó ninguno de esos comandos.

## 4. Ensayo funcional tras implementación y datos autorizados

1. Abrir contextos de navegador separados para A/B/C sin compartir sesión. Login válido, inválido y logout; negar datos privados sin bearer y para no habilitados/deshabilitados. Probar que no pueden activarse. ACC-01–03.
2. A crea producto sintético con cinco campos; comprobar dueño real tras respuesta y refrescos. Para cada entrada inválida de la matriz (obligatorios omitidos/blancos, límites/formatos, precio negativo/no representable y campos protegidos/desconocidos), exigir mensaje/campo y cero registros nuevos: comparar IDs de productos del actor antes/después con su JWT, en fixture aislado sin escrituras concurrentes. Hacerlo también enviando directamente a API cuando la UI impida enviar. No basta observar el mensaje ni usar una clave que omita RLS. ACC-04–06.
3. B y C consultan catálogo/detalle disponible. Con fixtures técnicos autorizados probar producto oculto, inexistente y vendedor deshabilitado: sin contratación ni filtración. No agregar UI administrativa para este paso. ACC-07–08.
4. B solicita a A y ve pending; A no puede autocomprar. Intentar buyer/seller/status falsos. Reenviar tres veces el mismo intento, también simultáneamente: una sola fila; misma clave/otro producto: conflicto sin sustitución. Verificar orden: identidad/habilitación, búsqueda por comprador/clave, devolución existente tras comparar producto, y solo para un intento nuevo comprobar disponibilidad. Con fixture autorizado que acredite solicitud creada y ocultación posterior del producto, mismo intento devuelve el mismo id/estado sin INSERT; clave nueva no crea solicitud. Un fallo de lectura no se trata como ausencia. La suite no modifica disponibilidad para preparar el caso. ACC-09–12/18.
5. A acepta para continuar, B consulta. En otra solicitud A rechaza y B consulta. B no decide y C con ID conocido no accede ni decide. Dos decisiones simultáneas incompatibles: máximo una transición final. No reabrir, borrar ni reescribir partes. ACC-13–17/19.
6. A y B refrescan/reingresan al menos dos veces: mismo resultado persistido; solicitud histórica sigue visible si producto se oculta mediante fixture autorizado. C sigue sin acceso. ACC-18.
7. Repetir verificaciones de permisos por Data API directa con JWT de cada actor y anon, sin credenciales que omitan RLS. Registrar esperados/obtenidos; no pegar tokens, cabeceras, cuerpos privados ni variables en evidencia. Revisar errores/DTO/no-store. ACC-02–03/06/08/10–11/15–20.
8. Completar ambos desenlaces con teclado en escritorio y vista estrecha, estados comprensibles y datos sintéticos; registrar obstáculos y capturas seguras. ACC-21. Aplicar tamaños propuestos en contrato UI.

No ejecutar peticiones comerciales para probar rutas que todavía no existen; esta secuencia se activa después de implementar, aplicar con permiso y preparar el entorno. Escrituras de prueba solo en desarrollo dedicado autorizado, sin datos reales; limpieza requiere procedimiento revisado, no borrado remoto automático ni reset.

## 5. Automatización y aceptación

Planificar unitarias/HTTP en node:test, SQL aislado en PGlite, integración opt-in real y E2E Playwright. Los comandos para suites nuevas se definirán al implementar; no presentar scripts inexistentes como ejecutables. Las suites deben cubrir toda la tabla ACC de plan.md, incluyendo concurrencia y lectura directa RLS. No exponer credenciales en argumentos, capturas, trazas, almacenamiento exportado o artefactos de CI. CI offline no ejecuta migraciones; las pruebas remotas precisan autorización y destino controlado.

Aceptar fase 1 solo cuando los 21 ACC y SC-001–006 tengan evidencia positiva/negativa según spec, persistencia real y fallos corregidos. Registrar revisión, entorno sin identificadores sensibles, categoría de actor, caso, resultado y vínculo RF/HU/CA. Marcar CA-07/10/23/32 y demás coberturas parciales como tales: no cerrar todo el requisito por esta entrega. Los 47 RF posteriores permanecen trazados, así como k6/metas globales pendientes. Cloudflare Pages/CI y caché autenticada se planifican por ADR-11; configuración y despliegue reales siguen pendientes, con DNS personalizado sujeto a dominio.

## 6. Validación técnica adicional de Cloudflare, futura

No ejecutar en esta revisión. T062 estudia compatibilidad Express/dependencias y entrada/configuración Workers, sin desplegar ni aplicar SQL. T063 configura gate CI→Pages y prueba negativa de publicación ante CI fallida; T064 verifica SHA/artefacto/URL/deployment reales. Sin API HTTPS/orígenes aprobados, distinguir Pages estático de flujo funcional remoto; nunca apuntar a localhost del visitante. T065 verifica CDN estática y bypass/no-store de API, con recursos versionados y pruebas entre actores.

T052–T054 preparan y prueban caché autenticada con RLS: calentar con A; B habilitado solo accede tras su verificación; anónimo/deshabilitado no provoca lookup. Comprobar proyección común, invalidación crear/editar/ocultar, fill concurrente, TTL 15 s, límites/fallos y revalidación ante cambios externos. No añadir endpoints de RF-09 ni usar claves privilegiadas; cambios externos solo por preparación autorizada. Guardar resultados de los diez ACC-S2 según spec; ninguno queda probado por esta guía. El modo local, E1/U1/U2/I1 y los 21 ACC originales siguen vigentes. Véase [ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md).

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
