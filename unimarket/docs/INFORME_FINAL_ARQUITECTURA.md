# Informe final de arquitectura — estado verificable de UniMarket

Actualización: 06/12/2026. Rama `development/completitud-local-20261205`, base `6fa45090f33991d7e92f6382afd2c4183f3ec44f`. El estado vigente es el de esta sección; el anexo conserva el informe anterior como historial, no como descripción actual.

## Resultado de los ocho módulos

| Módulo | Implementación conectada actual | Comprobación y límite concreto |
| --- | --- | --- |
| M01 users | Auth existente, membresía, perfil/avatar; MFA reutiliza el mismo cliente | Login/sesión/perfil reales en fixtures confirmados. No acredita entrega de correo/recuperación en buzón real ni toda la aceptación de avatar |
| M02 catalog | Catálogo, producto propio, edición, imágenes y disponibilidad existentes | API real creó producto/solicitudes de fixture; no se amplía a todas las imágenes de publicación. Caché existente preservada |
| M03 tutoring | Disponibilidad, reserva ligada al acuerdo, pago confirmado, anti-solapamiento, lugar/enlace privado, reprogramación y replay seguro | SQL aplicado y API real concurrente: un ganador/un conflicto, ambos pagos conservados; reprogramación fallida conserva reserva. **Parcial como módulo integral:** falta alta/catálogo/solicitudes nativas de ofertas de servicio/tutoría |
| M04 agreements | Versiones, doble aceptación vigente, cumplimiento/recepción, cancelación e historial existentes | Comprador/vendedor reales en fixtures; OpenAPI consolidado. No se altera el SQL previo de operaciones |
| M05 payments | Datos privados y comprobantes privados, reporte/observación/aclaración, confirmación manual y seguimiento externo existentes | Upload y permisos de comprador/vendedor/tercero reales comprobados. **Parcial:** QR del receptor/reporte estructurado completo pendientes. No procesa ni verifica dinero bancario |
| M06 trust | Valoración única por participante de operación completada, promedio público; incidencias/evidencias/seguimiento privados | Vertical implementada y comprobada localmente y contra Desarrollo; terceros denegados. Promedios de fixture eliminados, no estadísticas de usuarios reales |
| M07 notifications | Avisos de solicitudes propios y leído existentes | Regresión local; eventos de acuerdos/pagos/reservas y correo aún no completan todo el alcance |
| M08 administration | Categorías con archivo lógico; moderación de publicaciones/cuentas; seguimiento de incidencias, AuditEntry, métricas por estado y Excel | Rol protegido + MFA real de fixture; CRUD lógico/moderación/denegación/auditoría/Excel verificados. No se asignó administrador operativo real; listados/exportación acotados a 100 filas por sección |

**No se certifican ocho módulos completamente aceptados.** Marcarlo así ocultaría los pendientes de M03/M05/M07 y aceptación general. T315/T316/T319 tienen implementación y aceptación de Desarrollo; las otras tareas mantienen los límites descritos en `specs/003-complete-marketplace/tasks.md`.

## Alto y bajo nivel

Monolito modular Express con ocho módulos y capas dominio/aplicación/infraestructura/presentación; React/Vite usa la API, Auth y Storage existentes. Puertos `ReviewRepository`, `IncidentRepository`, `TutoringRepository` y `AdministrationRepository`; adaptadores Supabase por JWT, composición inyectada y DTO permitidos. Se conserva inversión de dependencias, autorización en servidor/RPC y RLS. Las rutas no son la fuente de verdad de estados económicos.

```mermaid
flowchart LR
  UI[React / Vite] --> API[Express / api/v1]
  UI --> Auth[Supabase Auth + MFA]
  UI --> Files[Storage privado + JWT]
  API --> Cases[Casos de uso / puertos]
  Cases --> Adapter[Adaptadores Supabase]
  Adapter --> SQL[RPC SECURITY DEFINER / transacciones]
  SQL --> RLS[Tablas privadas + RLS / grants mínimos]
```

Reservas: operación bloqueada y advisory lock por tutor antes de comprobar rangos `[inicio,fin)`. La recepción del pago no se modifica al fallar la reserva. Reprogramación propuesta no cambia el horario; la contraparte acepta y se vuelve a comprobar conflicto. El lugar solo se proyecta mientras acuerdo/versión/pago/reserva mantienen autorización. Una actualización separada evita que el replay idempotente devuelva un enlace o confirmación obsoletos.

Confianza: autor/contraparte derivados, rating entero 1–5, único e inmutable por participante/acuerdo; reportes y evidencias privados con historial. Administración: rol en tabla sin grants del cliente y JWT aal2, auditoría con motivo y antes/después, claves idempotentes/CAS. El trigger de restricción impide reactivar desde el endpoint de propietario. Levantar restricción no publica automáticamente. Excel OOXML con cadenas inline, sin fórmulas ni dependencia nueva.

## Persistencia, migraciones y aceptación real

Destino CLI confirmado: **UniMarket Desarrollo**, `ogyjoclxktnhadovvlja`. Siete candidatas nuevas aplicadas secuencialmente: 20261206000200–00800. Se preservan las seis previas, el bucket de publicaciones y T034. No se ejecutó db push indiscriminado ni se cambió producción. Bases 00200/00700 no deben reejecutarse después de sus upgrades 00300/00800. Cada upgrade admite su estado final y aborta ante una definición distinta.

Auditoría: diez tablas con RLS/sin lectura directa anon/authenticated; doce RPC nuevas de incidencias/admin/reservas con SECURITY DEFINER y search_path vacío; bucket `unimarket-incidents` privado, 5 MiB JPEG/PNG. JFIF se normaliza reutilizando el validador existente. Las políticas de otros buckets no se eliminan.

El script `scripts/accept-reviews-development.mjs` prueba API compilada local contra Auth/JWT/MFA/RPC/Storage reales de Desarrollo; usa tres cuentas y tres acuerdos TEST ONLY, confirma sus correos solo como fixtures y retira exclusivamente esos datos. No prueba un buzón real ni navegador contra la nube. Credenciales/secretos TOTP solo en memoria. Ningún pago representa dinero real ni confirmación bancaria. El registro sanitizado y hashes está en `docs/qa/supabase-desarrollo-20261206.json`.

## Caché, escalabilidad, DNS/CDN

Caché HTTP/memoria previa preservada: catálogo público TTL 3 s, hasta 100 entradas/10 MiB/1 MiB por entrada, proyección pública, ETag/304 e invalidación por generación en escrituras. Moderación confirmada también invalida esa generación. Respuestas privadas y errores usan no-store; nunca caché global de sesión, membresía, pago, comprobante, incidencia o enlace privado. Redis no está implementado. No hay invalidación distribuida entre réplicas ni cifra de concurrencia acreditada por una carrera de dos reservas.

DNS/CDN/despliegue corresponden a Sprint 3 y siguen sin aceptación. No hubo push ni despliegue Railway; no se modificó CORS de producción. La URL pública no se declara actualizada. Root `/unimarket` y rama son campos diferentes.

## Contrato, pruebas y fuentes

OpenAPI principal: `specs/002-first-delivery/contracts/openapi.yaml`, **31 rutas/38 operaciones/38 schemas**, generado para Swagger por el build. Incluye acuerdos, trust, incidencias, disponibilidad/reservas y administración/Excel. Concordancia local: **163 capturas HTTP, 38 operaciones**. Se mantiene el contrato incremental anterior como historial.

La regresión vigente y sus cifras exactas se registran en `docs/qa/supabase-desarrollo-20261206.json`. `npm run verify` pasó: Jest, clientes web, comprobaciones SQL aisladas, E2E, OpenAPI y builds web/API. UI E2E usa API interceptada; aceptación real se registra por separado. Advertencia no bloqueante: bundle Vite minificado >500 kB, pendiente optimización.

Workflow existente `.github/workflows/ci.yml` en la raíz padre: lint estático/TypeScript/arquitectura, npm test, builds y verify; no se atribuye una ejecución nueva a este trabajo. Evidencia histórica Actions: main/11fdb4b, verify exitoso en 2 min 26 s, sin artefactos; consultar Actions → ejecución → verify. Cobertura local no es artefacto CI.

k6 se conserva sin ejecutar: `tests/load/unimarket-load.k6.js` y `docs/qa/k6-resultados.md`. No hay resultado válido nuevo de 2.000 VU, p95 ni error. No se sustituyen por estimaciones.

Matriz pantalla/control → acción → API/RPC → tabla/bucket → autorización → prueba: `docs/qa/modulos-transaccionales-20261206.md`. Modelo y estado SDD actualizados en `specs/003-complete-marketplace/data-model.md` y `tasks.md`.

## Continuación necesaria

Cerrar ofertas reales de servicios/tutorías y su solicitud/acuerdo nativo; QR y reporte P2P estructurado; todos los avisos/correo; aceptación integral de Auth/Storage/UI; optimización de bundle, invalidación distribuida/carga autorizada y Railway de Desarrollo confirmado. No se cambian decisiones de negocio pendientes ni se ejecuta T034 para maquillar el cierre.

## Anexo histórico — informe anterior hasta 6fa4509

Los párrafos siguientes documentan el estado anterior. Las frases de ausencia de RPC, SQL o aceptación quedan sustituidas por la evidencia vigente anterior, no describen esta versión.

### Informe anterior de arquitectura y estado verificable de UniMarket

Fecha: 06/12/2026. Rama de revisión: development/completitud-local-20261205. Este informe NO certifica aplicación completa ni aceptación de producción.

### Requerimientos y SDD

La línea base conserva los requisitos, historias y criterios de specs/002-first-delivery y docs/sdd; specs/003-complete-marketplace contiene el plan incremental, tareas y trazabilidad de 54 RF. Una interfaz terminada o una prueba con dobles no completa un criterio de persistencia real. T034 y su historial permanecen intactos; no se ejecutó su corrida ni se desbloquearon artificialmente los gates remotos.

| Módulo | Código y acción disponible | Persistencia/contrato | Estado y aceptación pendiente |
| --- | --- | --- | --- |
| M01 users | Auth existente, sesión, perfil y avatar | Auth, RPC de perfil y candidata de avatar privado | Metadatos de RPC/avatar comprobados en Desarrollo; flujos con sesión real pendientes |
| M02 catalog | Catálogo público, producto propio, edición, imágenes, disponibilidad | API de productos, Storage y RPC owner/detach aplicadas en Desarrollo | No afirmar objetos remotos ausentes ni escrituras probadas |
| M03 tutoring | Interfaz y simulador identificado | Backend persistente, horarios, reservas y anti-solapamiento pendientes | No se confirma reserva ni enlace real |
| M04 agreements | API y React para versiones, aceptación vigente, cumplimiento, recepción, cancelación | Candidata 20261206000100_operations.sql; RPC con revisión y clave idempotente | Aplicada en Desarrollo; metadatos/permisos comprobados; contrato incremental no consolidado |
| M05 payments | Configuración privada vigente y reporte/observación/aclaración/confirmación manual/seguimiento externo | Referencias de comprobante y bucket privado aplicados en Desarrollo | QR y reporte estructurado completo pendientes; no procesa dinero |
| M06 trust | Vistas/simulador identificado | Reputación única y persistencia de incidencias/evidencias pendientes | No hay aceptación de RLS real ni promedio acreditado |
| M07 notifications | Avisos propios para solicitudes, filtros y leído | RPC y trigger aplicados para eventos futuros | Eventos de operaciones y aceptación remota pendientes |
| M08 administration | Vistas/simulador identificado | Categorías, moderación auditada, métricas y Excel persistentes pendientes | Rol/MFA y servidor real pendientes; no se asigna administrador por cliente |

La matriz de controles y módulos está en docs/testing/evidencias/2026-12-05-cobertura-integral/inventario.md; la traza individual está en specs/003-complete-marketplace/traceability.md. El inventario estático no demuestra que cada botón persista.

### Arquitectura de alto nivel

```mermaid
flowchart LR
  U[Navegador React y Vite] --> API[API Express: monolito modular]
  U --> Auth[Supabase Auth existente]
  U --> Storage[Storage privado con JWT y políticas]
  API --> DB[PostgreSQL: RPC, RLS y transacciones]
  API --> Auth
```

Ocho módulos con dominio, aplicación, infraestructura y presentación. La composición de dependencias está en apps/api/src/composition/app.ts. La UI real usa el cliente API y el token existente; el simulador permanece separado y etiquetado. No hay una segunda implementación de Auth comercial ni claves privilegiadas en frontend.

### Arquitectura de bajo nivel, SOLID y patrones

- ProductRepository, AccessPorts y OperationRepository expresan puertos de aplicación; los adaptadores Supabase implementan transporte/persistencia. La composición inyecta dependencias: inversión de dependencias y aislamiento del proveedor.
- Las rutas Express adaptan HTTP a casos de uso; los DTO delimitan campos editables. Las reglas de propietario se comprueban en aplicación y deben repetirse en SQL/RLS; ocultar un botón no autoriza una escritura.
- La candidata de operaciones bloquea la solicitud originaria, compara revisión, deriva participantes y conserva versiones e historial. Una clave por actor/operación permite repetir el mismo intento y rechaza su reutilización con datos distintos. No es una afirmación de event sourcing completo ni una prueba de despliegue.
- Pago, entrega y acuerdo mantienen estados separados. Solo el receptor confirma manualmente dinero; una observación conserva el reporte y la aclaración conserva lo observado. Un seguimiento de reembolso registra una acción externa, sin transferir fondos.
- La descarga de comprobantes usa JWT y Storage.download; no URL pública. La política candidata permite al vendedor solo objetos enlazados al reporte y bloquea terceros. Es imprescindible auditar políticas ajenas, porque políticas permisivas se combinan por OR.

### Caché y escalabilidad: estado real

La composición crea una caché en memoria para los casos autenticados de catálogo; conserva entradas acotadas, TTL de 15 segundos, generación e invalidación tras creación/edición/disponibilidad. El código está en apps/api/src/modules/catalog/infrastructure/catalog-cache.ts y products.ts. Sus lecturas siguen comprobando la fuente autorizada.

El catálogo público usa createPublicProductCases y NO recibe esa caché autenticada. El incremento posterior añade una caché pública separada: TTL de 3 segundos, máximo 100 entradas/10 MiB totales/1 MiB por entrada, proyección pública de siete campos e invalidación por la generación que cambian las escrituras de productos. Errores y detalles inexistentes no se almacenan. HTTP público exitoso usa public, max-age=0, must-revalidate y ETag/304; el cliente solicita revalidación sin bearer. Las rutas privadas y errores conservan no-store. No es una invalidación compartida entre réplicas: cambios externos pueden tardar hasta 3 segundos en observarse. Redis no está implementado. Nunca cachear globalmente sesión, membresía, datos P2P, comprobantes, incidencias ni enlaces privados.

La memoria local no coordina invalidación entre réplicas. Antes de escalar se requiere estrategia de invalidación compartida o revalidación, límites de conexiones y medición real. El bloqueo de una operación no implementa por sí solo exclusión transaccional de horarios de tutoría: ese trabajo sigue pendiente. No hay cifra de concurrencia acreditada.

### OpenAPI y CI/CD

El contrato principal es specs/002-first-delivery/contracts/openapi.yaml; el build genera apps/api/generated/openapi.json para Swagger. El incremento de acuerdos está en specs/003-complete-marketplace/contracts/operations.openapi.yaml y aún requiere consolidación y concordancia integral. No se presenta el contrato principal como documentación completa de ocho módulos.

El workflow ejecutable por GitHub está en .github/workflows/ci.yml de la raíz del repositorio, fuera de unimarket. Se preparó para cada push y PR: npm ci --ignore-scripts, Python/OpenAPI, navegador E2E, npm run lint, npm test, build offline de ambos workspaces y npm run verify. Sin despliegue ni secretos. El lint son comprobaciones estáticas TypeScript y arquitectura, no ESLint ni un formateador.

npm test se ejecuta con el perfil sintético saneado existente. El build de CI usa npm run build:offline; no lee .env y no relaja la validación productiva de Vite. Esta preparación local no prueba una ejecución nueva de GitHub Actions. La evidencia histórica compartida de main/11fdb4b, verify, 2 min 26 s, sin artefactos, conserva ese alcance; no se atribuye a este commit.

### DNS, CDN y despliegue

Dominio, DNS/CDN y despliegue de Sprint 3 siguen pendientes de aceptación. No se verificó DNS ni un despliegue de este incremento. Branch y Root Directory son campos distintos: development/cors-local es una rama; /unimarket es la raíz esperada del monorepo. El origen local de CORS solo se habilita explícitamente en desarrollo; no se cambió producción. No se debe cachear contenido privado en CDN.

### Matriz de pruebas y evidencias

| Comprobación | Resultado disponible | Límite |
| --- | --- | --- |
| Último incremento M04/M05, commit 8d943197 | verify salida 0; Jest 744/744 en 18 suites, E2E 41/41, builds aprobados; líneas API 96,72 % | Evidencia local en docs/qa/transaccionales-en-curso.md; no integración remota |
| SQL de operaciones | Prueba PGlite aprobada: participantes, versiones, revisión, idempotencia y lectura ajena | PostgreSQL embebido, no Supabase/PostgREST/Storage real |
| Candidatas previas | Seis archivos aplicados por CLI en Desarrollo, con hashes en docs/qa/supabase-desarrollo-20261206.json | No reejecutar la candidata grande ni reparar el historial por conjetura |
| Supabase Desarrollo, revisión actual | CLI autenticado confirmó proyecto; tablas/RPC/buckets y grants auditados tras aplicación | Autenticación CLI no acredita sesión comprador/vendedor ni subida real desde el frontend; la consulta REST anterior 401 no acreditaba ausencia |
| k6 | Script progresivo 50–2.000 VUs preparado en tests/load/unimarket-load.k6.js | NO ejecutado: p95, error y 2.000 VUs pendientes, sin estimaciones |
| CI GitHub de este incremento | Workflow local preparado | Ejecución remota pendiente; sin push ni despliegue |

Resultados de la nueva regresión de esta continuación se añaden al finalizar, sin reemplazar la evidencia histórica. docs/qa/k6-resultados.md define cómo registrar una futura carga autorizada. Se aplicó DDL auditado en Desarrollo; no se crearon cuentas ni fixtures, ni se hizo limpieza remota.

### Pendientes de cierre

Completar QR y reporte estructurado P2P; integración de ambos actores con comprobantes reales; tutorías/anti-solapamiento/enlaces/reprogramación; reputación; incidencias privadas; administración auditada/Excel; OpenAPI consolidado; invalidación compartida de caché; medición de carga y aceptación real. No se marcan estos pendientes como cumplidos por pruebas offline.

El canal CLI administrativo de Desarrollo ya quedó confirmado y permitió aplicar los seis archivos auditados; véase el registro con hashes. La ausencia de vínculo local se resolvió usando la referencia remota explícita, sin cambiar producción. Las claves públicas no habilitan DDL; no se solicitarán secretos en el chat. Primero auditar metadatos y comparar definiciones. No reejecutar la candidata grande ni la de operaciones sobre objetos existentes: esta última aborta ante colisión y aún requiere un plan de aplicación/reanudación idempotente revisado. La autorización no convierte una candidata incompleta en una migración aprobada automáticamente.

### Regresión del incremento CI 449383f

npm run lint pasó (TypeScript y reglas de arquitectura). npm test pasó con 97 pruebas técnicas. npm run build:offline pasó para frontend/API. npm run verify finalizó con salida 0 y VERIFY_PASS offline-no-sql: 744 Jest en 18 suites, 41 E2E, líneas API 96,72 % (944/976), ramas 88,84 % (621/699), funciones 94,44 % (136/144). Log local ignorado: .tools-verify-closure.log; no es evidencia de CI remota. La advertencia de tamaño del bundle sigue abierta.

La primera llamada directa a npm test detectó ausencia de la URL sintética de Vite; se corrigió el aislamiento del runner y se repitió con éxito. No se relajaron validaciones. El comando de build aislado debe invocarse mediante npm run build:offline, que proporciona el contexto npm del runner.

En aquel incremento de CI no se añadieron dependencias ni se aplicó SQL. La aplicación posterior de seis candidatas en Desarrollo se registra a continuación; no se crearon ni limpiaron fixtures remotos. El commit de esta continuación es de CI/documentación, no cierre de M03/M04/M05/M06/M08 ni despliegue. Los pendientes funcionales descritos arriba siguen abiertos.


### Última verificación: SQL existente y caché pública

Acuerdos/pagos ya estaba aplicado: se verificaron tablas, RLS, permiso de ejecución authenticated (sí) y anon (no), bucket de comprobantes privado y coincidencia de los cinco cuerpos de funciones con la candidata local. No se reaplicó ni recreó. Registro auditable de seis archivos y sus hashes: docs/qa/supabase-desarrollo-20261206.json. El smoke administrativo sin identidad devolvió listas vacías, pero no equivale a login comprador/vendedor ni subida real de objetos.

Caché pública implementada en public-catalog-cache.ts y compuesta en app.ts con la generación invalidada por escrituras de productos. El contrato principal y su validador ahora documentan exclusivamente para GET público exitoso Cache-Control public, max-age=0, must-revalidate, y 304 sin cuerpo. Todas las demás respuestas siguen exigiendo no-store. El cliente público solicita revalidación sin bearer; las llamadas privadas permanecen no-store. No hay invalidación distribuida ni medición de carga acreditada.

npm run verify (.tools-verify-public-cache-02.log) terminó con salida 0: 746 Jest/18 suites, 41 E2E, builds frontend/API y arquitectura aprobados. Líneas API 96,78 % (963/995), ramas 88,42 % (642/726), funciones 94,66 % (142/150). Las pruebas nuevas verifican proyección pública, copias aisladas, invalidación, TTL, fallos sin respuesta obsoleta y ETag/304. Se conservaron las capturas previamente modificadas antes de ejecutar la regresión. La primera corrida detectó expectativas antiguas que exigían no-store también al catálogo público; se actualizaron solo las dos lecturas públicas exitosas, manteniendo las comprobaciones privadas y de errores.

M03, M06 y M08 siguen sin implementación persistente completa ni aceptación real. No se aplicó SQL para esos módulos. QR/reporte estructurado y Swagger consolidado de todas las operaciones también continúan pendientes. El informe NO declara ocho módulos completos; el directorio de ocho módulos no demuestra ocho flujos funcionales. T034, las candidatas previas, publicaciones y k6 se conservan. Sin push ni despliegue.
