# Feature Specification: UniMarket — productos y solicitudes de compra

**Feature Branch**: Sin rama nueva; no hay hook de creación de rama configurado.

**Created**: 2026-11-25

**Status**: Draft — especificación revisable; recorrido comercial no implementado.

**Input**: Especificar una única funcionalidad: iniciar sesión con usuarios de prueba,
crear/consultar productos, enviar una solicitud y permitir que el propietario acepte
continuar o rechace. Conservar trazabilidad, privacidad y 47 RF diferidos; evaluar
capacidad para una persona durante aproximadamente un día y medio.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tramitar interés en un producto entre usuarios de prueba (Priority: P1)

Como participante habilitado de la demostración, quiero acceder a mi cuenta,
publicar o encontrar un producto, solicitar su compra y consultar la respuesta de su
propietario, para saber si ambas partes pueden continuar una operación fuera de
esta funcionalidad.

**Why this priority**: Es el único recorrido solicitado. Produce un resultado
persistente y verificable sin añadir acuerdos, pagos ni otros servicios.
La creación de una cuenta no forma parte del recorrido: se utilizan cuentas de
prueba previamente preparadas y habilitadas.

**Independent Test**: Con A como propietario, B como interesado y C como tercero,
todos sintéticos, A publica y B consulta/solicita. A resuelve y B vuelve a consultar
el resultado después de refrescar o volver a entrar. Se repite con otra solicitud
para comprobar la alternativa de rechazo. C puede consultar los productos disponibles,
pero no las solicitudes entre A y B. La historia entrega valor por sí misma;
no se crean otras historias P2/P3 dentro de esta especificación.

**Acceptance Scenarios**:

Los identificadores ACC son locales a esta especificación. No reemplazan los CA
originales ni crean nuevos RF. Cada escenario figura en la matriz de trazabilidad.

1. **ACC-01 — Given** una cuenta de prueba válida y habilitada, **When** inicia
   sesión, **Then** accede al recorrido; al cerrar sesión, las acciones privadas
   desde la interfaz requieren iniciar sesión nuevamente. No se promete una
   política adicional de expiración o revocación no definida.
2. **ACC-02 — Given** ausencia de sesión o credenciales/sesión inválidas,
   **When** se intenta una acción privada, **Then** no se entregan datos privados
   ni se crea o modifica ningún registro comercial.
3. **ACC-03 — Given** una cuenta no habilitada o deshabilitada para la demo,
   **When** intenta consultar productos o tramitar solicitudes, **Then** se deniega
   el acceso comercial; tampoco puede habilitarse a sí misma.
4. **ACC-04 — Given** A habilitado y los campos requeridos completos,
   **When** publica un producto, **Then** se conserva título, descripción,
   categoría, precio y conservación, asociado a A, y queda disponible para consulta.
5. **ACC-05 — Given** un campo obligatorio vacío o un precio negativo,
   **When** se intenta publicar, **Then** se indica el campo inválido sin crear el
   producto. El mensaje no incluye credenciales ni datos privados.
6. **ACC-06 — Given** A publica y el cliente intenta atribuir el producto a B,
   **When** se procesa la acción, **Then** no se permite crear un producto a nombre
   de B. La identidad válida procede de quien inició sesión.
7. **ACC-07 — Given** productos disponibles de oferentes habilitados,
   **When** B consulta el listado y el detalle, **Then** encuentra los datos
   comerciales de esos productos sin información de sesión, pago ni solicitudes ajenas.
8. **ACC-08 — Given** un producto no disponible o un oferente deshabilitado,
   **When** otro usuario lo busca por un identificador conocido o intenta
   solicitarlo, **Then** no se ofrece como contratable y no se crea la solicitud.
9. **ACC-09 — Given** B y un producto disponible de A,
   **When** B solicita comprarlo, **Then** queda una solicitud pendiente vinculada
   al producto, B como interesado y A como propietario, sin abrir una conversación.
10. **ACC-10 — Given** A es propietario de un producto,
    **When** intenta solicitar su propio producto, **Then** la solicitud se rechaza
    y no se registra una operación consigo mismo.
11. **ACC-11 — Given** B envía una solicitud intentando indicar otro comprador,
    otro vendedor o un estado inicial ya aceptado, **When** se procesa,
    **Then** no se permite una identidad o decisión falsa; toda nueva solicitud
    válida pertenece a B, al propietario real y permanece pendiente.
12. **ACC-12 — Given** una acción de solicitud ya enviada,
    **When** B reintenta esa misma acción por doble pulsación o respuesta de red
    incierta, **Then** no se crea una segunda solicitud para el mismo intento.
    Si reutiliza la misma referencia de intento para otro producto, no se
    sustituye silenciosamente el producto original.
13. **ACC-13 — Given** una solicitud pendiente dirigida a A,
    **When** A acepta continuar, **Then** se conserva la decisión y su fecha,
    y A/B pueden consultar el estado aceptado. No se crea un acuerdo, pago ni venta.
14. **ACC-14 — Given** otra solicitud pendiente dirigida a A,
    **When** A rechaza, **Then** se conserva la decisión y su fecha,
    y A/B pueden consultar el estado rechazado.
15. **ACC-15 — Given** una solicitud dirigida a A,
    **When** B o C intentan resolverla, **Then** no cambia su estado ni decisión.
16. **ACC-16 — Given** una solicitud resuelta,
    **When** se repite o intenta cambiar la decisión, incluso mediante acciones
    incompatibles próximas entre sí, **Then** no se sobrescribe el primer resultado
    válido. Se informa el estado vigente o un conflicto, sin otro efecto comercial.
17. **ACC-17 — Given** C no participa en una solicitud entre A y B,
    **When** intenta consultarla o modificarla por su identificador,
    **Then** no obtiene contenido privado ni cambia sus datos.
18. **ACC-18 — Given** productos y solicitudes ya registrados,
    **When** un participante habilitado refresca la página o vuelve a entrar,
    **Then** conserva los productos consultables y sus solicitudes con el estado
    guardado. Si un producto se oculta después, sus participantes habilitados
    todavía pueden consultar la solicitud histórica.
19. **ACC-19 — Given** una solicitud existente,
    **When** se intenta cambiar sus participantes, producto o creación, o borrar
    registros comerciales desde el recorrido, **Then** no se altera ni elimina
    lo registrado. Edición, borrado y reapertura no se ofrecen en esta funcionalidad.
20. **ACC-20 — Given** una consulta o un intento de acceso fallido,
    **When** se muestra el resultado, **Then** no aparecen claves, valores privados
    de configuración, comprobantes, datos de pago ni enlaces privados de tutoría.
21. **ACC-21 — Given** una cuenta válida y el recorrido disponible,
    **When** se completa en escritorio o una vista estrecha usando teclado,
    **Then** las acciones esenciales siguen accesibles, con campos identificables
    y estados comprensibles. No se requiere un diseño móvil distinto ni pulido adicional.

### Edge Cases

- Producto inexistente o no disponible antes de registrar la solicitud: ACC-08;
  un identificador conocido no obliga a exponer información ni habilita compra.
- Pérdida de conectividad o respuesta incierta: no se comunica éxito hasta contar
  con resultado confirmado. Reintento del mismo envío: ACC-12; nueva consulta
  recupera el estado persistido: ACC-18.
- Cuenta deshabilitada tras un acceso anterior: las acciones posteriores de negocio
  quedan denegadas, sin inventar una política de vigencia: ACC-03.
- Dos decisiones incompatibles: como máximo una produce la transición definitiva;
  la otra conserva el resultado vigente o informa conflicto: ACC-16.
- Un tercero habilitado puede ver catálogo disponible, pero no solicitudes ajenas:
  ACC-07 y ACC-17. No se confunde producto consultable con operación privada.
- Solo se disponen de dos participantes para actuar en el flujo; se conserva un
  tercero de prueba para comprobar privacidad. No se usan personas reales.
- No se asume un plazo de cancelación, una penalización, borrado automático,
  retención ni reembolso. Estas políticas no se definen en esta funcionalidad.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir inicio y cierre de sesión de las cuentas de
  prueba existentes y rechazar acciones privadas sin acceso válido. ACC-01/02.
- **FR-002**: El sistema DEBE limitar las acciones comerciales a participantes
  habilitados y derivar su identidad del acceso verificado, sin auto-habilitación.
  ACC-03/06/11/15/17.
- **FR-003**: El participante DEBE poder crear productos con título, descripción,
  categoría, precio no negativo y conservación; los datos obligatorios inválidos
  NO DEBEN registrarse. No incluye imágenes. ACC-04/05/06.
- **FR-004**: El participante habilitado DEBE poder consultar listado y detalle de
  productos disponibles de oferentes habilitados. No incluye búsquedas/filtros,
  edición, borrado ni acceso anónimo. ACC-07/08.
- **FR-005**: El interesado DEBE poder solicitar un producto disponible de otro
  participante, con un estado pendiente y referencias auténticas a las partes.
  El mismo intento repetido NO DEBE duplicar su efecto. ACC-09/10/11/12.
- **FR-006**: Solo el propietario DEBE poder aceptar continuar o rechazar una
  solicitud pendiente. La decisión válida es definitiva en este recorte y NO DEBE
  cambiar participantes ni equivaler a acuerdo aceptado, venta o pago.
  ACC-13/14/15/16/19.
- **FR-007**: Cada participante habilitado DEBE poder consultar únicamente las
  solicitudes en las que participa, incluidas las recibidas o enviadas y su
  resultado persistido, también al volver a entrar. ACC-17/18.
- **FR-008**: El sistema NO DEBE revelar valores privados de configuración ni
  información de las fases excluidas al mostrar resultados o errores. ACC-20.
- **FR-009**: Las acciones esenciales DEBEN ser utilizables en escritorio y vista
  estrecha, con teclado, campos identificables y estados comprensibles. ACC-21.

### Trazabilidad de aceptación al alcance original

Todos los ACC permanecen **pendientes de ejecución funcional**. La relación
«parcial» identifica una parte verificable del requisito original; aprobarla no
declara cumplido todo el CA. FR/ACC/SC son etiquetas locales, no renumeraciones.

| Criterio local | RF original | HU original | CA original | Cobertura |
| --- | --- | --- | --- | --- |
| ACC-01 | RF-03 | HU-02 | CA-03 | Inicio/cierre; el rechazo privado se completa con ACC-02. No incluye recuperación de HU-02. |
| ACC-02 | RF-03, RF-06 | HU-02, HU-03 | CA-03, CA-06 | Sesión inválida y permisos; parte pertinente a demo. |
| ACC-03 | RF-06 | HU-03 | CA-06 | Cuenta habilitada, sin privilegios administrativos. |
| ACC-04 | RF-07 | HU-04 | CA-07 | Creación de producto parcial: imágenes diferidas. |
| ACC-05 | RF-07 | HU-04 | CA-07 | Rechazo de publicación inválida, dentro del recorte. |
| ACC-06 | RF-07, RF-06 | HU-04, HU-03 | CA-07, CA-06 | Propietario auténtico; no gestión completa de HU-04. |
| ACC-07 | RF-10, RF-06 | HU-06, HU-03 | CA-10, CA-06 | Consulta de productos y privacidad, sin servicios/búsqueda/filtros. |
| ACC-08 | RF-10, RF-22, RF-06 | HU-06, HU-13, HU-03 | CA-10, CA-22, CA-06 | Disponibilidad y autorización antes de solicitar. |
| ACC-09 | RF-22 | HU-13 | CA-22 | Solicitud estructurada, sin conversación. |
| ACC-10 | RF-22, RF-06 | HU-13, HU-03 | CA-22, CA-06 | Invariante de solicitud a otra persona, presente en datos candidatos. |
| ACC-11 | RF-22, RF-06 | HU-13, HU-03 | CA-22, CA-06 | Participantes/estado inicial no falsificables. |
| ACC-12 | RF-22 | HU-13 | CA-22 | Reintentos consistentes; sin nueva política comercial sobre futuras solicitudes. |
| ACC-13 | RF-23 | HU-14 | CA-23 | Resolución persistida; notificación automática diferida. |
| ACC-14 | RF-23 | HU-14 | CA-23 | Rechazo persistido; notificación automática diferida. |
| ACC-15 | RF-23, RF-06 | HU-14, HU-03 | CA-23, CA-06 | Decisión solo por propietario. |
| ACC-16 | RF-23 | HU-14 | CA-23 | Decisión consistente ante repetición/concurrencia. |
| ACC-17 | RF-32, RF-06 | HU-17, HU-03 | CA-32, CA-06 | Historial parcial: solicitudes autorizadas, no acuerdos/reservas. |
| ACC-18 | RF-07, RF-10, RF-22, RF-23, RF-32 | HU-04, HU-06, HU-13, HU-14, HU-17 | CA-07, CA-10, CA-22, CA-23, CA-32 | Persistencia observable de las partes incluidas. |
| ACC-19 | RF-22, RF-23, RF-06 | HU-13, HU-14, HU-03 | CA-22, CA-23, CA-06 | Integridad y acceso al recorrido; sin añadir gestión RF-09. |
| ACC-20 | RF-06, RF-10, RF-32 | HU-03, HU-06, HU-17 | CA-06, CA-10, CA-32 | Privacidad transversal al acceso/consulta; no implementa pagos o tutorías. |
| ACC-21 | RF-03, RF-07, RF-10, RF-22, RF-23, RF-32 | HU-02, HU-04, HU-06, HU-13, HU-14, HU-17 | CA-03, CA-07, CA-10, CA-22, CA-23, CA-32 | Usabilidad transversal; complementa AC-05/ESC-09/CQ-09 originales. |

En filas con varias referencias, cada RF conserva su HU/CA de la matriz original;
la agrupación no crea asociaciones nuevas entre pares diferentes.

### Exclusiones y cobertura parcial obligatoria

El núcleo solo referencia RF-03, RF-06, RF-07, RF-10, RF-22, RF-23 y RF-32.
Permanecen fuera **47 RF**: RF-01, RF-02, RF-04, RF-05, RF-08, RF-09,
RF-11 a RF-21, RF-24 a RF-31 y RF-33 a RF-54.

No se añaden registro, recuperación, perfil público, edición de productos,
búsqueda/filtros, servicios/tutorías, acuerdos versionados, pagos/comprobantes,
entrega/cierre, reputación/incidencias, avisos/correo, administración, reportes ni Excel.
Tampoco chat, pasarela de pago, nuevas integraciones ni despliegue.

Las imágenes de RF-07, el aviso automático de CA-23, el catálogo general de RF-10,
la administración de RF-06 y el historial completo de RF-32 continúan diferidos.
Mostrar el resultado al abrir la solicitud no se denomina notificación.
El acceso con una cuenta de prueba no completa todas las historias asociadas.

### Key Entities *(include if feature involves data)*

- **Participante de prueba**: cuenta ya preparada, identidad y habilitación vigente;
  actúa como propietario o interesado según cada operación.
- **Producto**: identidad, propietario, título, descripción, categoría, precio,
  conservación, disponibilidad y momento de creación. No incluye carga de imágenes.
- **Solicitud de compra**: identidad, producto, interesado y propietario, referencia
  del intento, estado pendiente/aceptado para continuar/rechazado, creación y decisión.
  No representa un acuerdo, un pago ni una venta finalizada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

Son objetivos de aceptación, **no resultados obtenidos ni promesas de plazo**.
Cada SC remite a los ACC y, por ellos, a RF/HU/CA existentes.

- **SC-001**: Los dos desenlaces del recorrido se demuestran completos con A/B:
  una solicitud aceptada para continuar y otra rechazada. En ambos, la persona
  interesada consulta el resultado sin intervención de mantenimiento durante el
  recorrido. ACC-01/04/07/09/13/14/18.
- **SC-002**: El 100% de los intentos negativos definidos para anónimo, cuenta no
  habilitada/deshabilitada, comprador que decide y tercero sin participación se
  rechazan, con cero registros ajenos expuestos o modificados. ACC-02/03/10/11/15/17/19/20.
- **SC-003**: Después de al menos dos refrescos o nuevos accesos por participante,
  se conserva la misma identidad y resultado de cada solicitud del ensayo,
  sin pérdida de los productos que siguen disponibles. ACC-04/07/09/13/14/18.
- **SC-004**: Tres reenvíos del mismo intento producen exactamente una solicitud;
  ante dos decisiones incompatibles, como máximo una cambia el estado y el
  resultado final no se sobrescribe. ACC-12/16.
- **SC-005**: En el ensayo, todos los campos obligatorios omitidos y los precios
  negativos se rechazan sin registrar productos inválidos; ninguna acción permite
  suplantar propietario o participantes. ACC-05/06/11.
- **SC-006**: Una persona de prueba completa los dos desenlaces en escritorio y
  vista estrecha, con teclado y estados comprensibles, sin depender de pasos
  comerciales diferidos. El ensayo registra obstáculos observados. ACC-21 y
  ACC-01/04/07/09/13/14/18.

## Assumptions

### Fuentes y precedencia de alcance

Se revisaron las fuentes siguientes sin modificarlas. La constitución fija reglas
y el MVP actualizado define el recorte; el modelo y la migración son candidatos,
no evidencia de funcionalidad terminada.

- [Constitución](../../.specify/memory/constitution.md).
- [MVP vigente](../../docs/sdd/01-alcance-mvp.md).
- [Trazabilidad original](../../docs/sdd/00-trazabilidad.md).
- [Especificación mínima de datos](../../docs/architecture/02-datos-mvp.md).
- [Migración candidata](../../supabase/migrations/20261125000100_product_purchase_requests.sql).
- [Plan previo, solo para contrastar capacidad](../../docs/sdd/04-plan-implementacion.md).

No se resuelven mediante esta especificación las discrepancias documentales de
caché o conectividad ya señaladas en la constitución. Tampoco se modifica su
fecha de ratificación pendiente ni se inventa aprobación docente.

### Dependencias y decisiones que no se inventan

- A, B y C son cuentas sintéticas ya preparadas/habilitadas para el ensayo. Su
  creación y administración no son nuevas funciones del MVP ni acciones de esta tarea.
- La infraestructura de identidad y persistencia dedicada de desarrollo debe estar
  disponible y autorizada. Salud de identidad no acredita sesión comercial real.
- La migración candidata no está aplicada. Revisión, vista previa y autorización
  separada preceden cualquier aplicación remota. No se ejecutan aquí.
- La lista habilitada, consulta de catálogo restringida y transiciones existentes
  se heredan del alcance/modelo; no se añade un registro público ni un mecanismo
  nuevo para modificar habilitación.
- No se define retención, dominio institucional, bloqueo, vencimiento, penalización,
  cancelación, reembolso, precio de sesión o política de moneda/cotización. Los
  asuntos pendientes del alcance general quedan fuera y no bloquean definir este flujo.
- Se asume conectividad de red durante el ensayo. La pérdida de red se informa
  sin simular persistencia ni éxito.
- La protección de acceso y la persistencia real no son recortables por plazo.

### Capacidad real y recorte necesario

El plan fuente suponía dos personas por ocho horas y día durante un día y medio:
24 horas-persona. **Con una sola persona, ese mismo supuesto da 12 horas**, no 24.
La jornada diaria real y el tiempo consumido en bloqueos pueden reducirlas aún más.

Solo las etapas anteriores de sesión, productos y solicitudes sumaban 4 + 5 + 5 =
14 horas-persona, antes de seis horas de pruebas y dos de cierre. Incluso si toda
la preparación restante estuviera lista, el esfuerzo previamente estimado no cabe
de forma defendible en 12 horas. El paralelismo de dos personas tampoco se conserva.
Los 47 RF ya estaban diferidos: volver a diferirlos no recupera las 12 horas faltantes.

Para el siguiente plan se propone reducir exclusivamente la amplitud dentro del
recorrido: presentación mínima compartida para listado/detalle y formularios,
consulta del estado en el mismo recorrido, cuentas preparadas fuera del ensayo y
datos mínimos de producto. No añadir pantallas separadas de perfil/historial,
automatizaciones, acabado visual adicional, archivos, búsqueda o infraestructura.
Este recorte de presentación no establece una arquitectura ni obliga a un diseño.

NO se recortan aceptar y rechazar, control de participantes, persistencia,
reintentos, casos negativos ni pruebas del recorrido real. La planificación
siguiente debe reestimar este mínimo para una persona y reservar tiempo a revisión,
pruebas y evidencia. **No se promete que el recorrido completo quepa en 12 horas.**

Si la reestimación o los bloqueos exceden la capacidad disponible, se debe ampliar
el plazo o acordar una entrega parcial identificada como tal antes de asumir el
compromiso. Una demo solo de sesión/productos no satisface esta especificación y
no se presentará como el recorrido completo de solicitudes terminado. No se
rebajan criterios de seguridad para aparentar que el calendario se cumplió.

### Preparación para la siguiente fase

Esta especificación puede pasar a planificación, con el déficit de capacidad y
las dependencias de entorno explícitos. No requiere inventar políticas diferidas.
No autoriza implementación, aplicación de migraciones ni cambios a documentos fuente.
Todos los ACC/SC permanecen pendientes de ejecución; aprobar la calidad del
documento no equivale a aprobar la funcionalidad.
