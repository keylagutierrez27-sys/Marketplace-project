# Caché local — T053 completa; T054 parcial

**Estado vigente 2026-11-27:** T054 parcial, 23 pruebas locales correctas. Cierre integrado bloqueado por T036. Conteo global 50/69; T034 pendiente. La continuación final sustituye los límites históricos de composición y pruebas de los apartados iniciales.

Fecha: 2026-11-26. Implementación inyectable en M02, sin proveedor nuevo o esquema.
T053 depende de T052/T018 completas. La instancia local comparte solo proyección
común; no certifica Workers, CDN o coherencia entre procesos. Sin composición T027.

## T053

Puerto en aplicación y adaptador de memoria en infraestructura. Namespace técnico
validado y keys limitadas a list/detail UUID; no JWT/usuario como key. DTO de nueve
campos disponibles, sin sesión, solicitudes, pagos, comprobantes, imágenes o URLs
privadas. Verifica identidad/habilitación antes del lookup y relee fuente autorizada
con JWT del solicitante antes de cada hit. No captura errores de fuente para servir
stale; fallo de caché vuelve a fuente autorizada. Sin claves privilegiadas.

Creación confirmada invalida antes del éxito. Hook inyectable de invalidación para
edición/ocultación/cambio de oferente futuro, sin endpoints RF-09; cambios externos
se detectan por proyección actual RLS. Generación impide publicar fill obsoleto y
obliga a releer fuente; dos invalidaciones durante revalidación producen error seguro.
TTL fijo máximo 15 s, sin extensión por hit; 100 entradas/10 MiB serializados UTF-8,
evicción y rechazo de entrada excesiva, reinicio sin persistencia. No promete techo
de heap. El ListingReader de compra evita la caché por completo.

## Pruebas locales T054

Nueve pruebas Jest sobre implementación real y puertos externos dobles:

1. A/B comparten proyección solo tras autorización y fuente con JWT propio.
2. ListingReader autoritativo sin lookup de caché.
3. JWT inválido/deshabilitado con caché caliente: cero lookups nuevos.
4. Fuente caída sin stale; caché caída con bypass autorizado.
5. Crear invalida; modificación/ocultación externa revalida y detalle oculto 404.
6. TTL exacto, copia aislada y reinicio sin datos persistidos.
7. Claves/proyección rechazan sesiones, solicitudes, datos privados y ocultos.
8. Capacidad de 100 entradas y rechazo de snapshot mayor de 10 MiB.
9. Fill concurrente invalidado no repuebla generación vieja y relee fuente.

Se registró un candidato reutilizable entre A/B y dos lecturas de fuente; no se
promete reducción de consultas. No se midió mejora integrada de latencia/CPU ni
se ejecutó revalidación contra RLS remoto. Casos con oferente externo deshabilitado
usan la proyección de fuente doble, no alteraciones reales de membresía.

T054 permanece sin marcar: requiere T036 para integración; ACC-S2-04 (bypass CDN)
es todavía parcial, ACC-S2-05–08 tienen solo prueba local. La implementación T053
no cierra los diez ACC-S2 ni demuestra despliegue. No se ejecutan suites remotas.

Verificación final del lote: npm run test:jest, 648/648 correctas, once suites,
cero TODO. npm run typecheck web/API y npm run check:architecture correctos
(ocho módulos, 32 capas, 30 archivos TS). Solo dobles y HTTP técnico de loopback.
Sin archivos privados, SQL, CLI, proveedores externos o instalación de paquetes.


## Avance local T054 tras cierre de T062 — 2026-11-27

Se revisaron tareas/dependencias, ACC-S2-04–08, contrato cache.md y ADR-11.
Se aplica speckit-implement solo al alcance local explícitamente permitido por
T054; checklist de requisitos 16/16, sin extensiones/hooks. No se repiten
T056/T057/T062 ni sus verificaciones.

### Dependencias recalculadas y elección

Se revisaron 69 entradas y sus referencias explícitas en Depende; no se detectan
ciclos en ese grafo. Las condiciones externas se evalúan por separado: tener
los IDs previos completos no satisface autorizaciones, cuentas o disponibilidad.

| Tarea/rama | Dependencias o condiciones aún faltantes | Posibilidad local actual |
|---|---|---|
| T034 | Preflight funcional RLS con identidades/fixtures autorizados; aplicación y metadatos no bastan | No ejecutar aquí; plan externo ya preparado |
| T035 → T036 → T037 → T038 → T039 | T034, integración, RLS, concurrencia y E2E en ese orden | No hay nueva pantalla habilitada ni cierre integrado offline |
| T051 | T034/T035/T036, motor y consultas autorizados | SQL excluido de esta intervención |
| **T054** | T053/T069 completas; T036 pendiente para cierre integrado | **Elegida: preparación/pruebas locales autorizadas expresamente por la propia tarea** |
| T055 | IDs T041/T046/T050 completos; falta ejecución real GitHub/repositorio/permisos | No se sustituye por ejecutar de nuevo CI local |
| T057–T060 | T057 parcial; tooling/capacidad/autorización y luego integración/E2E/carga | Excluidas por la instrucción de no repetir T057 ni ejecutar k6 |
| T063 | T040/T052 completas; preparación local previa realizada, configuración HTTPS/orígenes y controles reales pendientes | No hay valores operativos nuevos para resolver ese límite |
| T064/T065 | T063/T055 y contexto cloud; T065 además T054 | El cierre de T062 no habilita publicar ni acreditar CDN |
| T042/T043/T061 | T039 y aceptación; T061 también T060 | Aceptación/rúbrica pendientes |

T062 cerró la revisión local de viabilidad, sin resolver T034/T036 ni sustituir
permisos cloud. No se eliminan dependencias para avanzar. No existe otra tarea
pendiente completamente cerrable ahora con todas sus condiciones satisfechas;
T054 permite avance local independiente aunque su cierre permanezca bloqueado.

### Trabajo realizado: pruebas puras, sin HTTP ni SQL

Se amplía exclusivamente tests/authenticated-catalog-cache.test.mjs, consumiendo
los dobles y datos unitarios existentes. No se agregan archivos de fixtures,
cuentas, seeds o datos persistidos. No cambia código de producción ni contratos.
Se ejercitan casos de uso y adaptador de memoria reales; no se monta un listener
HTTP, no se importa SDK de conexión ni se llama a Supabase.

Nueve pruebas anteriores conservadas más catorce casos nuevos: **23 en total**.

| Criterio | Nueva comprobación local | Lo que NO demuestra |
|---|---|---|
| ACC-S2-05 | Traza exacta autorizar B → lookup → fuente con identificador de B. Fallo del servicio de acceso con caché caliente: cero lookups y cero lecturas de fuente | Auth/habilitación actuales en Supabase; los identificadores de acceso son dobles |
| ACC-S2-06 | Fuente propia de B vacía/ausente nunca devuelve filas calentadas por A; list vacío y detalle not_found. Se conserva JWT del solicitante en cada llamada al puerto | Políticas RLS o ACL reales |
| ACC-S2-07 | Seis campos cambiados conservando id (título, descripción, categoría, precio, estado textual y fecha) impiden entregar DTO anterior. Dos invalidaciones continuas producen error seguro; fill asíncrono invalidado descarta respuesta vieja y relee antes de publicar | Cambios externos reales ni invalidación distribuida |
| ACC-S2-08 | Fallo de set devuelve fuente vigente aunque siga existiendo candidato viejo; hit revalidado a 14999 ms no extiende TTL y a 15000 ms se observa miss. Fuente se consulta en las tres lecturas | Reducción de consultas, mejora de rendimiento o comportamiento de proveedor remoto |
| Separación pública/autenticada de T069 | Con caché autenticada caliente, casos públicos list/detail devuelven solo siete campos, sin invocar generation/get/set/invalidate | Selección del router HTTP, filtro SQL de vista o bypass CDN; esas pruebas no se ejecutan aquí |

También pasan las nueve comprobaciones anteriores de capacidad 100 entradas/
10 MiB, proyección estricta, invalidación tras crear, denegaciones, ausencia de
stale, TTL/copia/reinicio y lectura autoritativa de solicitudes. No se presenta
como nueva evidencia de T062 ni como capacidad productiva.

### Comandos y resultados observados

1. node node_modules/typescript/bin/tsc -p apps/api/tsconfig.json:
   salida 0; compilación local para ejecutar implementación vigente en dist ignorado.
2. node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --runTestsByPath tests/authenticated-catalog-cache.test.mjs --coverage=false:
   **salida 0; 1 suite, 23 pruebas correctas, 0 fallidas**. Solo esa suite.
   Aviso estándar de Node por VM Modules experimental, sin fallo de verificación.
3. node --check tests/authenticated-catalog-cache.test.mjs:
   salida 0. No se ejecuta verify/Jest global para evitar listeners o SQL.

Sin nuevas dependencias ni cambios en manifiestos. El entorno offline de Jest
sustituye configuración por valores de prueba y no lee archivos privados.

### Estado y siguiente bloqueo concreto

**T054 continúa sin marcar; global 50/69.** La aceptación local se amplía, pero
faltan T036 y la integración opt-in bajo identidades reales autorizadas: fuente
revalidada bajo cada JWT, permisos/denegaciones efectivas, ocultación y oferente
deshabilitado. Comparar esos casos con API en suites remotas tras T034/T035;
no usar un mock o PGlite para aprobarlos. Las reglas/CDN efectivas corresponden
a T065. No hay medición de beneficio integrado de la caché.

Siguiente paso para resolver el bloqueo: revisión/autorización del plan existente
docs/testing/t034-plan-rls-fixtures.md y ejecución externa controlada de su
preflight funcional, antes de T035/T036. Aquí solo se deja identificada la secuencia;
no se preparan cuentas/datos, no se ejecutan pruebas ni limpieza remotas.

No se modifican la migración, RF/HU/CA, backlog ni otras tareas. No se ejecutan
SQL, dry-run, conexiones, k6, operaciones remotas, cuentas/fixtures ni limpieza;
no se leen archivos privados de entorno. Hash de la candidata reconfirmado:
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

Cierre documental: git diff --check acotado salida 0; sin espacios finales en los tres archivos modificados; dist de API ignorado por Git. Conteo confirmado 50/69, T054/T034 sin marcar y T062 conserva su cierre previo. Hash de candidata idéntico al anterior.
