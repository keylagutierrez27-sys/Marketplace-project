**Decisión resuelta por la usuaria 04/12/2026:** cualquier correo válido puede registrarse y una cuenta nueva confirmada puede comprar/publicar. La habilitación se provisiona en servidor y no por metadata cliente. [Criterios, límites y decisiones aún abiertas](07-registro-publico-storage.md); aplicación SQL, SMTP y aceptación remota pendientes.

# Políticas y decisiones pendientes

## Decisión y pendientes vigentes — 2026-12-01

Se ratifica Pages para React/Vite, Workers para la API Express reutilizando el
adaptador T062 y Supabase Auth/PostgreSQL/RLS/Storage; sin D1 por ahora. El destino
está decidido; su integración real y operación no están acreditadas. T062 cerró
viabilidad local, no Supabase real ni despliegue. Se mantienen ocho módulos y
arquitectura limpia. Ver [registro y matriz de los 16 puntos](05-arquitectura-evaluacion.md),
con procedencia de la lista y evidencia faltante; no equivale a cerrar criterios.

Queda para revisión el [diseño de conexión determinista](../architecture/04-conexion-migraciones-diagnostico.md):
ruta directa sin fallback, usuario explícito, TLS/CA y canal seguro de contraseña.
La compatibilidad de ese canal con la CLI y la identidad efectiva del migrador
siguen pendientes; no se implementa ni autoriza ejecutar el diseño. No se
resuelven permisos reales mediante CREATEROLE o membresía sin USAGE/SET.
F03 failed, corrida blocked, T034 pendiente y conteo 50/69 conservados.

Fecha: 24 de noviembre de 2026. Fuente: [Propuesta v4.1.1](../../UniMarket_Propuesta_v4_1_1.pdf), principalmente anexo A, p. 34; §§4.4-4.8, 5.6, 6.1 y 8. Estado de todas las decisiones abiertas de este registro: **pendiente**, sin fecha, responsable decisor ni aprobación acreditados por las referencias.

Los códigos DP son etiquetas de seguimiento de este SDD, no requisitos nuevos ni sustitutos de RF/HU/CA. No se asignan plazos, dominios, penalizaciones, proveedores contratados ni valores técnicos sin acuerdo.

## Registro de asuntos abiertos en la propuesta

| Código local | Tema y fuente | Definición que falta | Impacto y conducta mientras siga pendiente |
| --- | --- | --- | --- |
| DP-01 | Dominio institucional; anexo A.1, RC-10, §4.1.1 | Confirmar dominio o dominios admitidos. | RF-01, RF-02, CA-01 y CA-02: no fijar una dirección como validada. Verificar correo acredita acceso a esa dirección, no matrícula. |
| DP-02 | Bloqueo de horarios; anexo A.1, §6.1.1 | Cuándo se bloquea una franja pendiente y cuánto dura. | RF-15 a RF-18: no inventar bloqueo ni plazo; solicitudes pendientes no garantizan asignación. Se mantiene prohibición de confirmaciones superpuestas. |
| DP-03 | Falta de pago o demora en revisión; anexo A.1, RN-14 | Vencimientos, liberación de horario y tratamiento de comprobantes pendientes. | RF-17, RF-18, RF-35 a RF-39: no automatizar vencimientos; conservar evidencia y señalar pendiente de revisión. |
| DP-04 | Cancelaciones e inasistencias; anexo A.1 | Quién resuelve, condiciones y registro del desacuerdo. | RF-31/CA-31, HU-18 y reservas: no inventar multas, sanciones ni cancelación automática; no borrar historial ni inferir devolución. |
| DP-05 | Reembolsos externos; anexo A.1 | Evidencia de conformidad, desacuerdo y cierre del seguimiento. | RF-40/CA-40: UniMarket registra seguimiento, nunca ejecuta la devolución; solicitud no equivale a reembolsado. |
| DP-06 | Reprogramación con cambio económico; anexo A.1, §6.1.2 | Condiciones para diferencias de precio o pagos adicionales. | RF-21, RF-24 a RF-26 y RF-35 a RF-40: cambio económico exige nueva versión; no automatizar cobros adicionales. Horario anterior permanece hasta aceptación y validación. |
| DP-07 | Conservación de información; anexo A.1, §5.6 | Retención, respaldo y eliminación de evidencias y auditoría. | RF-36, RF-39, RF-43 a RF-45, RF-53: no fijar períodos ni purgas; preservar privacidad e historial exigidos. |
| DP-08 | Archivos y sesiones; anexo A.1 | Tamaños, tipos admitidos y duración de enlaces autorizados. | RF-07, RF-19, RF-20, RF-36, RF-45: validar archivos y autorizar por contexto; límites y expiraciones concretos quedan sin definir. El enlace externo de reunión no habilita acceso público. |
| DP-09 | Canales de correo; anexo A.1, ADR-09, §7.8 | Proveedor y selección de eventos enviados por correo además del aviso interno. | RF-02, RF-04, RF-46 a RF-48: no atribuir proveedor contratado; el aviso persiste y el fallo de correo requiere reintento sin deshacer el negocio. |
| DP-10 | Despliegue y metas; anexo A.1, RC-08, AC-06 a AC-08 | Viabilidad de dominio .PE, despliegue, Cloudflare DNS/CDN, proveedores, costos, concurrencia, disponibilidad y recuperación reales. | DNS/CDN: **documentado; configuración real pendiente de dominio y despliegue**. ESC-04, ESC-07 y ESC-08: medir/cotizar antes de declarar cumplimiento o contratar. Vercel/Render/Supabase/Cloudflare son topología prevista. No afirmar gratuidad permanente. |

## Detalles de diseño y validación que tampoco están cerrados

Estos puntos derivan del estado de diseño de la propuesta; no amplían las diez políticas de A.1 ni son requisitos inventados.

| Asunto | Base documental | Validación pendiente |
| --- | --- | --- |
| Estados concretos de reserva | §6.1.1, p. 22 | La propia propuesta los llama propuesta técnica. Revisar su representación sin alterar confirmación por pago ni inventar expiración. |
| Segundo factor administrativo | AC-03, §5.6 y contratos administrativos | Se exige conservarlo; mecanismo y configuración operativa no se acreditan. No rebajarlo por falta de un RF exclusivo. |
| Transacciones e idempotencia | §§6.1.3 y 6.4; AC-02 | Concretar controles que impidan duplicados y solapamientos por tutor entre publicaciones, conservando el pago real en conflicto. La propuesta describe obligaciones y alternativas técnicas, no una implementación verificada. |
| Respaldo y recuperación | AC-07, ESC-07 y §8.4.2 | Validar procedimientos y capacidad en entorno real. Meta de 2 minutos y 99.5% mensual no son resultados. |
| Escala y presupuesto | §2.3, AC-06, AC-08 | 15 000 es comunidad potencial, no padrón ni concurrencia comprobada. Medir 500 concurrentes, p95 menor de 300 ms y cotizar hasta S/ 100 con impuestos, dominio y límites. |
| Revisión y aprobación | §§8.3 y 8.4.3 | Registrar revisión de equipo, docente, políticas y evidencias cuando ocurran. La consolidación documental no las acredita. |

## Decisiones ya fijadas que no se reabren

Conforme a ADR-01/ADR-02 y la aclaración obligatoria del solicitante, UniMarket será un monolito modular con arquitectura limpia: una aplicación Node.js + Express + TypeScript con ocho módulos M01-M08 y las capas presentación, aplicación, dominio e infraestructura. El dominio no depende de Express ni de Supabase; puertos en aplicación, adaptadores en infraestructura. React + TypeScript + Vite y Supabase Auth/PostgreSQL/Storage se conservan. Los módulos comparten backend, despliegue y base de datos; no son microservicios. Véase [arquitectura](../architecture/00-arquitectura.md).

También están fijados los pagos externos P2P, confirmación manual por receptor, acuerdo versionado aceptado por ambos, estados independientes, reserva confirmada después del pago y de validar disponibilidad, y lugar/enlace privado. El administrador no sustituye confirmaciones bancarias ni de los participantes. No hay IA, chat, salas ni creación automática de videollamadas.

## Propuestas nuevas del SDD pendientes de aprobación

La instrucción del 25 de noviembre de 2026 sustituye el recorte de tres días por
sesión con usuarios de prueba, productos, solicitudes y decisión del propietario.
La prioridad de ese recorrido y preparar una migración/vista previa están
autorizados; la estimación de 24 horas-persona depende de disponibilidad real.
**La aplicación remota no está autorizada.** Siete RF quedan en el núcleo, con
coberturas parciales; los otros 47 se difieren según el alcance vigente.
Las menciones siguientes a P1/P2/P3 son antecedentes del plan reemplazado.

Decisiones de seguridad a revisar antes de aplicar: proyecto dedicado correcto,
operador de habilitación de cuentas sintéticas, catálogo restringido a miembros
de demo, permisos por columna y propietario de funciones SECURITY DEFINER.
Imágenes, registro público y políticas DP-01 a DP-10 siguen pendientes. El acceso
SQL directo para la aplicación no se incorpora: se propone Data API por JWT del
usuario para este recorte. La credencial administrativa de CLI para dry-run es
operativa y no debe añadirse al frontend ni imprimirse ni leerse desde .env aquí.

La prioridad P1/P2/P3, el recorte de la demo y el calendario de tres días en [01-alcance-mvp.md](01-alcance-mvp.md) siguen siendo propuestas pendientes de aprobación general. La topología del entorno inicial ya fue decidida expresamente por el solicitante y se registra a continuación; no se mantiene como una alternativa abierta entre Supabase local y remoto. La paleta granate/dorada y los patrones observados en [03-sistema-visual.md](03-sistema-visual.md) quedan registrados como referencia de diseño solicitada; códigos de color aproximados, tipografía exacta y comportamiento adaptable requieren validación visual posterior. No se atribuyen datos reales a los ejemplos de la imagen.

## Decisión registrada: entorno inicial de desarrollo

Autoridad: instrucción expresa del solicitante en esta conversación. Fecha de registro: 24 de noviembre de 2026. Estado: **decidido para el plazo inicial; preparación y conexión no verificadas**. No se asigna una fecha de finalización no acordada ni se renumeran los ADR originales.

- Frontend React/TypeScript/Vite y API única Node.js/Express/TypeScript se ejecutarán localmente en la laptop, conservando los ocho módulos y la arquitectura limpia.
- Auth, PostgreSQL y Storage utilizarán un proyecto Supabase remoto dedicado al desarrollo de UniMarket. No se usará la instancia de producción ni la de otro curso.
- Las migraciones se revisarán antes de aplicarse al proyecto remoto de desarrollo, comprobando el destino dedicado y el alcance autorizado. La decisión no autoriza su ejecución ni aprueba automáticamente P1.
- No se modificarán claves ni se leerán o imprimirán valores de `.env` para registrar la decisión. Secretos fuera de documentación, Git y evidencias.

Queda pendiente comprobar la identificación no secreta, disponibilidad y aislamiento del proyecto dedicado y revisar las migraciones correspondientes. El entorno requiere red; no es una demo completamente autónoma ni prueba de despliegue productivo. DP-10 queda resuelto solo respecto de esta elección de topología inicial: dominio, despliegue de frontend/API, presupuesto y metas siguen abiertos. DP-01 a DP-09 conservan sus asuntos pendientes. Cloudflare DNS/CDN continúa **documentado; configuración real pendiente de dominio y despliegue**.

## Cloudflare: propuesta registrada y configuración pendiente

La solicitud posterior autoriza preparar únicamente las cuatro variables de URL
y clave publicable de frontend/backend, su carga y validación. Esa preparación
usa una plantilla `.env.example` vacía y pruebas sintéticas; no lee ni modifica
`.env` ni el archivo literal `!.env.example` durante el trabajo. No acredita
conexión ni identificación efectiva del proyecto dedicado. DATABASE_URL, método
SQL, migraciones, SDK y funciones comerciales permanecen fuera de este alcance.
Las políticas DP-01 a DP-10 conservan sus pendientes; no se amplía P1.

Cloudflare se propone para DNS y CDN cuando exista un dominio y un despliegue. Estado DNS/CDN: **documentado; configuración real pendiente de dominio y despliegue**. La propuesta de uso queda registrada por instrucción del solicitante; no acredita compra de dominio, contratación, configuración ni aprobación de costos.

La aplicación local conserva React + TypeScript + Vite, una API única Node.js + Express + TypeScript con ocho módulos y arquitectura limpia, y Supabase/PostgreSQL. Cloudflare no reemplaza el backend ni la base de datos. La CDN es distinta de la caché de aplicación T05; no se debe cachear información de sesión, pagos, comprobantes ni enlaces privados en ninguna de ellas. Estas exclusiones no dependen de una futura elección de plan comercial.

| Asunto separado | Qué falta decidir o verificar | Efecto sobre el plan |
| --- | --- | --- |
| Dominio y despliegue, dentro de DP-10 | Dominio disponible, orígenes desplegados, registros DNS, uso del proxy/CDN, HTTPS, costos y límites. | Permanece documentado; sin configurar servicios ni ampliar P1. El dominio público del sitio no resuelve el dominio institucional admitido para registro de DP-01. |
| Reglas CDN y exclusiones | Recursos públicos elegibles, invalidación, tratamiento de API y pruebas de no almacenamiento de información sensible. | E05 de T05 solo prueba caché de aplicación. Configurar CDN y verificar sus reglas exige entorno desplegado; no se declara cumplido con E05. |
| Tunnel para compartir demo local | Si se usará, cómo se prepararán acceso, rutas frontend/API, orígenes y autenticación, y cuándo se cerrará la sesión compartida. | Opción separada, sin obligación ni horas nuevas en las 48 horas-persona P1. No se habilita ahora. |
| Quick Tunnels | Validar que su uso temporal sea suficiente para la sesión de pruebas y declarar sus límites. | No cuentan como despliegue productivo ni como DNS/CDN configurados para UniMarket. |

No se agregan RF ni se renumeran DP-01 a DP-10. Las fuentes oficiales y el detalle técnico de DNS/CDN y Quick Tunnels están en [diseño técnico](../architecture/01-diseno-tecnico.md#cloudflare-dnscdn-y-tunnel). Las prioridades originales siguen pendientes de aprobación; esta actualización documental no autoriza configurar infraestructura.

## Control de resolución

Comprobación técnica autorizada el 25 de noviembre de 2026: se incorpora consulta
de salud Auth con clave publicable y sin escrituras. Su ejecución inicial se
detuvo por ausencia de SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en el proceso;
no se leyó ningún archivo privado ni se consultó un destino remoto. Sigue
pendiente confirmar conectividad e identidad del proyecto dedicado. El equipo
deberá inyectar privadamente las variables en la terminal y repetir el comando,
sin compartir valores ni cambiar claves. No se considera RF-03/RF-06 implementado.
Véase [evidencia](../testing/evidencias/conectividad-supabase.md).

Actualización del 25 de noviembre de 2026: se corrigió el comprobador para
reutilizar el cargador del `.env` raíz, respetando la precedencia de terminal.
La ejecución posterior de `npm run check:supabase` obtuvo éxito de salud Auth
y aceptación de clave publicable, sin mostrar valores ni escribir datos.
Queda superado el impedimento inicial de variables ausentes. PostgreSQL,
Storage, RLS e identificación del proyecto dedicado no quedan acreditados por
esa consulta; migraciones y políticas abiertas continúan pendientes. No se
implementan RF-03/RF-06 por comprobar conectividad.

Cada decisión deberá registrar texto acordado, autoridad que aprueba, fecha real, evidencia, RF/HU/CA afectados y versión documental. Después se revisarán reglas, criterios y pruebas. Los CA que dependen de políticas no se marcarán cumplidos antes de aprobarlas (§8.1). Este registro no concede permiso para automatizar comportamientos pendientes.

## Resolución de S2-D01 — 2026-11-25

**Resuelto como decisión de diseño por instrucción expresa del solicitante.** CI en GitHub Actions; frontend Vite en Pages condicionado a CI; destino de la única API Express en Workers aprobado el 2026-11-26, con verificación técnica T062 pendiente. CDN para estáticos versionados/públicos aprobados, con API autenticada excluida. T05 ahora se planifica para catálogo común autenticado/habilitado, con identidad y habilitación antes del lookup, JWT/RLS y revalidación, invalidación crear/editar/ocultar y TTL breve. No abre acceso anónimo, activa RF-09 ni sustituye PostgreSQL.

DP-10 se concreta parcialmente: proveedor frontend elegido como diseño y API Express en Workers elegida; permanecen pendientes cuenta/proyecto Pages, repositorio/entorno GitHub, permisos operativos, dominio personalizado, API HTTPS/CORS, viabilidad de dependencias/coherencia multiinstancia, presupuesto y evidencia de despliegue. No se crean tokens ni servicios. La aplicación de SQL sigue bajo revisión y permiso separado; CLI/variables operativas pendientes. DP-01–DP-09 no se resuelven por esta estrategia.

Las referencias anteriores a T05 diferida, catálogo exclusivamente público o topología Vercel/Render son antecedentes superados solo en ese punto por [ADR-11](../architecture/03-cloudflare-ci-cache.md). La constitución se enmienda a 1.1.0 antes de analyze; no se inventa ratificación docente. Estado de implementación: pendiente. Evidencias y tareas en [plan activo](../../specs/002-first-delivery/plan.md) y [tasks](../../specs/002-first-delivery/tasks.md).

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

## Entorno del proyecto base dedicado — precisión del 2026-11-26

Según diagnóstico comunicado por la operadora, UniMarket Desarrollo es un proyecto
base Supabase con etiqueta de proveedor production, destinado exclusivamente a
desarrollo de UniMarket. La variable local UNIMARKET_TARGET=development expresa
el uso permitido y habilita la guarda del helper; no renombra ni verifica la
etiqueta Supabase. No se deben equiparar ambos conceptos ni cambiar de proyecto
por esa etiqueta. No se confirma aquí disponibilidad/acceso por conexión nueva.
Ver evidencia T005; sigue sin aplicar SQL ni habilitar T006.
