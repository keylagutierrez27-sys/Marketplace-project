<!--
Sync Impact Report histórico 1.1.0 — enmienda anterior a speckit-analyze.
Estado actual 1.2.0: decisión de destino del 2026-11-26 registrada al final.
Version: 1.0.0 -> 1.1.0 (MINOR: ampliación de obligaciones CI/CD y caché).
Autoridad: instrucción del solicitante del 2026-11-25, resolución de S2-D01.
Regla anterior: T05 diferida y Cloudflare solo DNS/CDN futuro.
Regla actual: CI GitHub, Pages tras CI, viabilidad de API Workers pendiente,
CDN de estáticos/públicos aprobados y caché de aplicación autenticada con RLS.
Sin cambios a 54 RF/29 HU/54 CA, 47 RF posteriores, ocho módulos o capas.
Impacto: spec/plan/tasks/contratos, arquitectura y notas SDD sincronizados.
Templates genéricos no modificados; las reglas se leen desde esta constitución.
Ratificación original sigue TODO; esta enmienda no inventa aprobación docente.
-->

# UniMarket Constitution

## Core Principles

### I. SDD, trazabilidad y alcance verificable

Todo cambio funcional DEBE partir de una especificación y un alcance autorizado.
La planificación DEBE vincular requisitos RF, historias HU y criterios CA originales,
sin renumerarlos para ocultar cobertura faltante. Los escenarios de calidad conservan
su identidad y requieren evidencia cuando se ejecuten.

El equipo DEBE distinguir preparado, implementado, probado, parcial, diferido y bloqueado.
Una función NO DEBE declararse terminada por tener documentación, un esqueleto, SQL
candidato o pruebas simuladas. Los requisitos diferidos permanecen en la línea base;
no se eliminan ni se presentan como cumplidos.

El MVP vigente prioriza RF-03, RF-06, RF-07, RF-10, RF-22, RF-23 y RF-32, varios
parcialmente. El resto del alcance queda diferido según su especificación vigente.
Un cambio de prioridad DEBE registrarse explícitamente, conservando el alcance original.
Esta disciplina mantiene revisable la diferencia entre lo previsto y lo demostrado.

### II. Monolito modular con arquitectura limpia

UniMarket DEBE conservar React, TypeScript y Vite para el frontend, y Node.js,
Express y TypeScript para una sola API. Supabase Auth, PostgreSQL y Storage constituyen
la infraestructura prevista; utilizar servicios externos NO convierte los módulos
del backend en microservicios.

El backend DEBE mantener ocho módulos funcionales: Usuarios y acceso; Publicaciones
y catálogo; Servicios y tutorías; Acuerdos y operaciones; Pagos P2P; Reputación e
incidencias; Notificaciones; Administración. Comparten aplicación y despliegue backend,
con propiedad lógica de datos por módulo.

Cada módulo DEBE separar presentación, aplicación, dominio e infraestructura.
Presentación consume casos de uso y DTO de aplicación; aplicación coordina dominio
y puertos; infraestructura implementa esos puertos. El dominio NO DEBE depender de
Express, Supabase, clientes SQL ni otros SDK de infraestructura. La composición conecta
implementaciones sin introducir reglas comerciales.

Los módulos DEBEN colaborar mediante contratos públicos y eventos internos.
NO DEBEN compartir repositorios internos ni modificar datos de otro módulo sin
coordinación explícita. Compartir PostgreSQL no elimina esos límites. Esta separación
permite probar reglas sin proveedores y mantener una única aplicación coherente.

### III. Autorización por usuario, RLS y protección de secretos

Las operaciones privadas DEBEN validar sesión, cuenta habilitada, propiedad,
participación y estado en la API. El actor DEBE derivarse de la sesión verificada,
nunca de un identificador o rol que el cliente pueda sustituir.

Las tablas de negocio expuestas DEBEN tener RLS habilitada y políticas explícitas,
junto con privilegios mínimos de tabla y columna. RLS NO sustituye la autorización
de aplicación. Las operaciones comerciales NO DEBEN saltarse sus controles mediante
una clave privilegiada. Las funciones privilegiadas requieren revisión de propietario,
permisos de ejecución y search_path.

Los datos de pago, comprobantes, evidencias y accesos de tutoría DEBEN conservar sus
permisos contextuales; NO DEBEN publicarse ni incluirse en caché compartida.
Sesiones y respuestas personalizadas NO DEBEN almacenarse en la CDN o caché pública.
La caché de aplicación del catálogo común para miembros habilitados puede compartirse
solo tras verificar identidad y habilitación en cada petición y revalidar la fuente
bajo JWT/RLS del solicitante. NO DEBE mezclar filas propias ocultas o datos personales.
Debe invalidar tras cambios de publicaciones/visibilidad, con TTL breve de respaldo;
NO DEBE usar claves privilegiadas ni servir datos sin autorización vigente.
Conocer un identificador o una URL NO acredita autorización.

Secretos y datos privados NO DEBEN incluirse en Git, frontend, pruebas, capturas,
terminal compartida ni evidencias. Los errores de configuración DEBEN identificar
nombres faltantes o inválidos sin mostrar valores. Solo la configuración pública
expresamente permitida puede llegar al navegador. El agente NO DEBE inspeccionar
archivos privados de entorno sin autorización específica; una comprobación técnica
autorizada DEBE usar el cargador previsto y mantener su salida libre de valores.
La plantilla registrable solo puede contener nombres y valores vacíos o ilustrativos
inequívocamente no reales.

### IV. Pruebas significativas y datos sintéticos

Las reglas de negocio y permisos DEBEN contar con pruebas adecuadas al riesgo:
unitarias para invariantes, integración para contratos y persistencia, y E2E para
el recorrido que se pretenda demostrar. Las modificaciones de SQL/RLS DEBEN probar
actores autorizados y no autorizados, campos protegidos, transiciones y reintentos
cuando correspondan.

Las pruebas y demostraciones de desarrollo DEBEN utilizar usuarios y datos sintéticos.
NO DEBEN reutilizar datos personales reales, producción ni proyectos de otro curso.
Las pruebas locales y CI DEBEN utilizar configuración sintética o un entorno de prueba
expresamente autorizado, sin acceder accidentalmente al entorno privado.

La evidencia DEBE indicar entorno, actor sintético, datos iniciales, acción, resultado
esperado y observado, y versión revisada. Un mock no acredita integración remota;
PostgreSQL efímero no acredita JWT/PostgREST reales; salud Auth no acredita login,
PostgreSQL, Storage ni RLS del proyecto.

La revisión DEBE ejecutar los checks pertinentes al cambio y conservar sus resultados.
Los fallos y verificaciones no ejecutadas DEBEN quedar explícitos. Las metas de carga,
disponibilidad, recuperación y costo NO DEBEN declararse logradas sin medición o
cotización pertinente. No se exigen pruebas de negocio a una edición solo documental.

### V. Migraciones revisadas y cambios remotos autorizados

Toda migración DEBE existir como SQL versionado y revisable antes de su aplicación.
La revisión DEBE comprobar alcance, destino dedicado de desarrollo, restricciones,
RLS, privilegios, funciones y evidencia de pruebas pertinentes.

Una vista previa o dry-run NO autoriza aplicar cambios y NO demuestra que el SQL
o sus políticas funcionen en el destino. Su resultado DEBE distinguir éxito,
bloqueo y ejecución pendiente. La aplicación remota requiere autorización expresa
posterior a la revisión; NO DEBE realizarse como alternativa a un dry-run bloqueado.

Las credenciales operativas de migración NO DEBEN incorporarse al frontend ni
confundirse con la configuración pública de la aplicación. Los comandos DEBEN
identificar explícitamente el destino autorizado y proteger sus valores en la salida.
La ausencia de CLI, credenciales o permisos DEBE registrarse; NO DEBE suplirse con
otro proyecto ni con escrituras no autorizadas.

No se crearán cuentas, semillas ni datos remotos por el mero hecho de preparar una
migración. Toda intervención remota DEBE quedar dentro de la acción autorizada.
Esta regla impide convertir una revisión técnica en una modificación de datos implícita.

## Restricciones y alcance

Durante el plazo inicial, frontend y API se ejecutan en la laptop; Auth, PostgreSQL
y Storage utilizan el proyecto Supabase dedicado de desarrollo en la nube.
La dependencia de red DEBE declararse. NO se utiliza producción ni la instancia
de otro curso. Storage forma parte de la arquitectura, aunque imágenes y cargas
estén diferidas en el MVP actual.

El recorrido vigente es sesión con usuarios de prueba, creación/consulta de productos,
solicitud de compra y aceptación para continuar o rechazo por el propietario.
Aceptar una solicitud NO significa acuerdo aceptado, venta completada ni pago recibido.
La consulta de solicitudes DEBE limitarse a participantes habilitados. Las partes
no incluidas de un RF siguen parciales, aunque la demostración reducida funcione.

Se excluyen chat y mensajería interna, pasarela de pago, custodia o transferencia
de dinero y verificación bancaria automática. Tampoco se incorporan IA, reservas
de salas, videoconferencia propia ni creación automática de reuniones. Microservicios,
Next.js, aplicaciones nativas y PWA no son obligaciones de la entrega.
Los pagos P2P externos del alcance general NO equivalen a una pasarela; permanecen
diferidos en el MVP actual.

Por decisión expresa del 2026-11-25, GitHub Actions ejecutará CI y Cloudflare Pages
publicará frontend Vite únicamente tras CI correcto del mismo commit/artefacto.
Por decisión expresa del 2026-11-26, Workers es el destino aprobado de la única
API Express. La aceptación técnica T062 requiere verificar servidor, dependencias,
configuración y coherencia de caché; la elección no autoriza despliegue. NO reemplaza
Supabase ni permite cambiar módulos/capas para acomodar el proveedor.
Cloudflare CDN solo cacheará estáticos versionados o recursos aprobados públicos;
las rutas API autenticadas deben excluirse explícitamente y conservar no-store.
T05 pasa de diferida a planificada para catálogo autenticado, separada de CDN, con
sesión/habilitación previas y sin cachear sesiones, solicitudes, pagos, comprobantes
o enlaces privados. Implementación/configuración/despliegue siguen pendientes y
requieren contexto autorizado. DNS personalizado espera dominio; Pages puede
verificarse con su URL de servicio. Quick Tunnel no acredita despliegue productivo.

Las políticas abiertas, incluidos dominio institucional, retención, cancelaciones,
reembolsos y plazos, NO DEBEN resolverse inventando valores. Verificar correo
NO acredita matrícula vigente. Las decisiones visuales del prototipo son referencia;
sus publicaciones, personas y precios NO se convierten en datos reales ni requisitos.

## Flujo de trabajo y revisión

1. Revisar las especificaciones vigentes y registrar contradicciones antes de
   decidir sobre ellas. Conservar las fuentes originales salvo autorización de edición.
2. Definir el cambio mínimo, trazabilidad, alcance excluido y criterios observables.
   Una implementación fuera del alcance vigente requiere especificación y autorización.
3. Diseñar contratos, datos y controles respetando módulos y capas. Registrar como
   pendientes las políticas que no estén resueltas.
4. Implementar solo el cambio autorizado y ejecutar verificaciones pertinentes,
   incluidas negativas de seguridad cuando el cambio afecte permisos o datos.
5. Revisar evidencia y cobertura: no confundir documentación, mock, dry-run,
   comprobación de conectividad e implementación real.
6. Revisar el SQL antes de cualquier aplicación y obtener autorización para acciones
   remotas. Registrar impedimentos sin exponer secretos.
7. Actualizar especificación, plan y evidencia afectados cuando el alcance lo permita.
   Preparar CI/CD o artefactos NO acredita ejecución remota ni despliegue.

Para revisiones de cambios se DEBE comprobar conformidad con los cinco principios.
Las desviaciones DEBEN documentar motivo, impacto y decisión explícita; no pueden
ocultarse mediante una declaración de terminado. Reducir el plazo no elimina
controles de autorización, protección de secretos ni veracidad de la evidencia.

## Governance

Esta constitución consolida las reglas del proyecto; NO acredita implementación
ni aprobación docente. Se basa en las decisiones autorizadas y en las fuentes
enlazadas abajo. Las instrucciones expresas posteriores del solicitante deben
registrarse como cambios de alcance o enmiendas cuando afecten estas reglas.

Toda enmienda DEBE describir regla anterior/nueva, motivo, impacto en especificaciones,
contratos y datos, versión y fecha. Requiere revisión del equipo y aprobación explícita
de la autoridad del proyecto; una revisión no sustituye el permiso de aplicar SQL remoto.

La versión sigue SemVer: MAJOR para retirar o redefinir principios de forma
incompatible; MINOR para añadir principios o ampliar obligaciones; PATCH para
aclaraciones sin cambio normativo. La versión inicial 1.0.0 sustituye un scaffold
sin valores específicos ni versión ratificada previa.

La fecha original de adopción no está registrada:
TODO(RATIFICATION_DATE): confirmar la fecha de ratificación de esta constitución.
La fecha de edición no se utiliza para inventar una aprobación previa o docente.

La discrepancia histórica T05 se resuelve por la enmienda 1.1.0 y ADR-11: caché
aplicativa autenticada planificada, sin catálogo anónimo. La formulación del estado
de conectividad del README sigue como antecedente a armonizar separadamente. La prioridad vigente se
consulta en el MVP actualizado; una afirmación de estado técnico se sustenta con
evidencia específica, no con una formulación histórica ambigua.

Fuentes:
- [README](../../README.md).
- [Arquitectura base](../../docs/architecture/00-arquitectura.md).
- [Diseño técnico](../../docs/architecture/01-diseno-tecnico.md).
- [MVP vigente](../../docs/sdd/01-alcance-mvp.md).

**Version**: 1.2.0 | **Ratified**: TODO(RATIFICATION_DATE) | **Last Amended**: 2026-11-26

Enmienda 1.2.0 (MINOR), por instrucción expresa del solicitante del 2026-11-26:
Workers pasa de candidato a destino elegido para la API. Pages/CDN para frontend
y GitHub Actions CI/CD quedan ratificados. La elección no sustituye pruebas,
revisión técnica ni autorización operativa de despliegue. Fuentes SDD, ADR-11 y
artefactos de 002 se sincronizan; 54 RF/29 HU/54 CA y backlog de 47 RF intactos.
Las referencias 1.1.0 anteriores identifican la decisión histórica de caché/CI.
