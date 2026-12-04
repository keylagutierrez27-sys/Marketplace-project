**Incremento Inicio/productos API — 04/12/2026:** [INI-01–08 y límites](../../docs/sdd/08-inicio-productos-api.md). Inicio real consulta API sin ejemplos; búsqueda/filtros en proveedor; lectura y edición propias con campos cerrados. La parte de RF-09 adelantada no cancela backlog ni acredita aceptación remota. T034/historial intactos.

**Enmienda aprobada 04/12/2026:** se incorpora registro público, correo confirmado, recuperación, sesión persistente e imágenes Storage. [PUB-A01–05/PUB-I01–03 y mapeo RF/HU/CA](../../docs/sdd/07-registro-publico-storage.md) son los criterios incrementales. Sustituyen los supuestos anteriores de correo institucional/cuentas solo de prueba y registro fuera de alcance; no eliminan los 21 ACC ni las 47 filas históricas del backlog. Integración real/T034 pendientes.

# Feature Specification: UniMarket — primera entrega y continuidad del proyecto

**Delimitación temporal aprobada por la usuaria, 2026-12-02:** Sprint 2 conserva
Cloudflare en preparación/verificación local: Pages para React/Vite, Worker para
la API Express, protocolo Supabase con dobles, CORS y política de caché. Despliegue
real, dominio, tokens y GitHub Secrets se ejecutarán en Sprint 3. Los ACC-S2 que
exigen CI/proveedor/CDN reales siguen pendientes; no se eliminan o dan por
satisfechos mediante pruebas locales. T034 y la seguridad RLS real continúan
pendientes, sin debilitar los 21 ACC o alterar 54 RF/29 HU/54 CA y backlog 47 RF.
La CI real T055 requiere repositorio Sprint 2 autorizado, nunca Marketplace-project.
[Guía de cierre local y límites](../../docs/sdd/06-cierre-sprint2-local.md).

**Feature Branch**: Sin rama nueva; no hay hook de creación de rama configurado.

**Created**: 2026-11-25

**Status**: Draft — fase 1 especificada; implementación y aceptación funcional pendientes.

**Input**: Definir la primera entrega: catálogo público de solo lectura, sesión de prueba,
crear productos, solicitar compra y decisión del propietario. La consulta del catálogo no
requiere cuenta; publicar, solicitar y decidir requieren sesión y membresía habilitada.
El proyecto conserva sus 54 RF: los otros 47 permanecen pendientes y trazados por fases
posteriores. Revisar esfuerzo y disponibilidad sin imponer un límite de día y medio. No
aplicar migraciones.

Esta revisión sucede a [001-product-purchase-flow](../001-product-purchase-flow/spec.md),
que se conserva como antecedente. La instrucción actual sustituye su supuesto de
plazo restringido; no sustituye los requisitos originales ni cancela el proyecto completo.
El backlog se mantiene en [backlog.md](backlog.md).

**Enmienda de alcance (2026-11-26)**: la primera entrega incluye lectura pública y
solo lectura de `GET /products` y `GET /products/:id`. Las acciones de negocio y los
datos de solicitudes siguen protegidos por sesión y membresía habilitada. Esta enmienda
sustituye las restricciones previas de acceso anónimo al catálogo; conserva 54 RF,
29 HU y 54 CA, sin registro público ni escrituras anónimas. La meta de plataforma es
10 000 cuentas registradas, no 10 000 conexiones simultáneas; esta fase no certifica
por sí sola ese volumen ni la escalabilidad futura.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tramitar interés en un producto entre usuarios de prueba (Priority: P1)

Como visitante quiero consultar el catálogo y el detalle de productos disponibles sin
crear una cuenta; como participante habilitado, quiero acceder a mi cuenta, publicar o
solicitar un producto y consultar la respuesta del propietario, para saber si ambas partes
pueden continuar una operación fuera de esta funcionalidad.

**Why this priority**: Un visitante puede descubrir productos antes de registrarse;
para publicar o iniciar una compra se requiere una cuenta de prueba previamente
preparada y habilitada. El flujo produce un resultado persistente y verificable sin
añadir acuerdos, pagos ni otros servicios. La creación de cuentas no forma parte
de esta entrega.

**Independent Test**: Un visitante sin sesión consulta listado y detalle de un producto
disponible sin recibir datos privados y no puede publicar, solicitar ni consultar solicitudes.
Con A como propietario y B como interesado, ambos sintéticos y habilitados, A publica,
B solicita y A acepta o rechaza; B conserva el resultado al refrescar o volver a entrar.
C puede consultar el catálogo público, pero no las solicitudes entre A y B.
No se crean otras historias P2/P3 dentro de esta especificación.

**Acceptance Scenarios**:

Los identificadores ACC son locales a esta especificación. No reemplazan los CA
originales ni crean nuevos RF. Cada escenario figura en la matriz de trazabilidad.

1. **ACC-01 — Given** una cuenta de prueba válida y habilitada, **When** inicia
   sesión, **Then** accede al recorrido; al cerrar sesión, las acciones privadas
   desde la interfaz requieren iniciar sesión nuevamente. No se promete una
   política adicional de expiración o revocación no definida.
2. **ACC-02 — Given** ausencia de sesión o credenciales/sesión inválidas,
   **When** se consulta el catálogo público, **Then** solo se devuelve la proyección
   pública de productos disponibles; al intentar cualquier acción privada o transaccional
   no se entregan datos privados ni se crea o modifica ningún registro comercial.
3. **ACC-03 — Given** una cuenta no habilitada o deshabilitada para la demo,
   **When** consulta el catálogo, **Then** recibe únicamente la proyección pública;
   al publicar, solicitar o consultar datos privados se deniega el acceso y no puede
   habilitarse a sí misma.
4. **ACC-04 — Given** A habilitado y los campos requeridos completos,
   **When** publica un producto, **Then** se conserva título, descripción,
   categoría, precio y conservación, asociado a A, y queda disponible para consulta.
5. **ACC-05 — Given** un campo obligatorio vacío o un precio negativo,
   **When** se intenta publicar, **Then** se indica el campo inválido sin crear el
   producto. Por cada entrada inválida de la matriz de prueba se comprobarán
   el mensaje y la ausencia de registros nuevos persistidos; el mensaje por sí
   solo no acredita este criterio. No se incluyen credenciales ni datos privados.
6. **ACC-06 — Given** A publica y el cliente intenta atribuir el producto a B,
   **When** se procesa la acción, **Then** no se permite crear un producto a nombre
   de B. La identidad válida procede de quien inició sesión.
7. **ACC-07 — Given** productos disponibles de oferentes habilitados,
   **When** una persona sin sesión consulta el listado o detalle, **Then** recibe
   únicamente título, descripción, categoría, precio, conservación e identificador del
   producto, sin owner_id, datos de membresía, sesión, pago ni solicitudes ajenas.
8. **ACC-08 — Given** un producto no disponible o un oferente deshabilitado,
   **When** un visitante consulta el listado o pide su detalle por identificador,
   **Then** el producto no aparece y el detalle devuelve 404; no se revela si existe
   ni se permite solicitarlo.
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
    sustituye silenciosamente el producto original. Primero se autentica y valida
    identidad/habilitación; después se busca por comprador real y clave y se
    compara el producto. Un intento propio existente se devuelve sin INSERT ni
    comprobar disponibilidad, incluso si el producto se ocultó después del envío.
    Solo un intento nuevo requiere comprobar disponibilidad.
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
- Reintento tras ocultar el producto: comprador aún habilitado y misma clave/producto
  recuperan la solicitud propia; una clave nueva no permite contratarlo. Misma
  clave/otro producto informa conflicto sin revelar ese producto. ACC-08/12/18.
- Dos decisiones incompatibles: como máximo una produce la transición definitiva;
  la otra conserva el resultado vigente o informa conflicto: ACC-16.
- Cualquier visitante puede ver el catálogo disponible mediante la proyección pública;
  no puede leer solicitudes ni ejecutar operaciones. ACC-02/07/17.
- Solo se disponen de dos participantes para actuar en el flujo; se conserva un
  tercero de prueba para comprobar privacidad. No se usan personas reales.
- No se asume un plazo de cancelación, una penalización, borrado automático,
  retención ni reembolso. Estas políticas no se definen en esta funcionalidad.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir inicio y cierre de sesión de las cuentas de
  prueba existentes, rechazar acciones privadas sin acceso válido y permitir sin sesión
  únicamente la lectura pública del catálogo. ACC-01/02/07.
- **FR-002**: El sistema DEBE limitar publicación, solicitudes, decisiones y lecturas
  privadas a participantes habilitados; derivar su identidad del acceso verificado y
  prohibir auto-habilitación. La lectura pública del catálogo no es una acción comercial.
  ACC-03/06/11/15/17.
- **FR-003**: El participante DEBE poder crear productos con título, descripción,
  categoría, precio no negativo y conservación; los datos obligatorios inválidos
  NO DEBEN registrarse. No incluye imágenes. ACC-04/05/06.
- **FR-004**: Cualquier visitante DEBE poder consultar listado y detalle de productos
  disponibles de oferentes habilitados, sin iniciar sesión y mediante una proyección que
  omita owner_id y datos privados. No incluye búsquedas/filtros, edición ni borrado.
  ACC-07/08.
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
  información de las fases posteriores al mostrar resultados o errores. ACC-20.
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

### Límite de fase 1 y cobertura parcial obligatoria

Fase 1 referencia RF-03, RF-06, RF-07, RF-10, RF-22, RF-23 y RF-32.
Los otros **47 RF permanecen en el backlog activo de fases posteriores**:
RF-01, RF-02, RF-04, RF-05, RF-08, RF-09, RF-11 a RF-21, RF-24 a RF-31 y
RF-33 a RF-54. No se eliminan, cancelan ni se declaran cumplidos.

Registro, recuperación, perfiles, gestión completa de ofertas, búsqueda/filtros,
servicios/tutorías, acuerdos, seguimiento de pagos P2P externos, entrega/cierre,
reputación/incidencias, avisos, administración y reportes mantienen sus RF/HU/CA
originales en [backlog.md](backlog.md), con fase y dependencias propuestas.
Estas fases no se implementan ni reciben especificaciones funcionales adicionales
en esta invocación: se organiza el backlog de un único proyecto.

Las partes pendientes de RF-06, RF-07, RF-10, RF-23 y RF-32 también permanecen
trazadas. En particular, imágenes, avisos automáticos, catálogo completo,
roles administrativos e historial completo no se dan por terminados al aprobar
fase 1. RF-03/RF-22 también requieren evidencia de cobertura antes de declarar cierre.
Mostrar el estado de una solicitud no se denomina notificación.

Chat y pasarela de pago continúan fuera del alcance general conforme a la
constitución. Esto es diferente de diferir requisitos incluidos: los pagos P2P
externos sí pertenecen al proyecto original y permanecen en fases posteriores.

### Seguridad, pruebas y evidencia exigida

Todos los ACC/SC son criterios por comprobar, no resultados alcanzados.
Las acciones privadas deben verificar identidad, habilitación, propietario y
participación, y mantener protección también en persistencia conforme a la
constitución. Un usuario no obtiene derechos por cambiar identificadores.

La aceptación de fase 1 requiere:
- Pruebas de reglas: campos, propietario auténtico, autocompra rechazada,
  decisión única y reintento sin duplicación.
- Pruebas de integración con identidad y persistencia reales del entorno de
  desarrollo autorizado: cuentas A/B/C, anónimo, no habilitado y deshabilitado.
  Una simulación o prueba de datos aislada no sustituye ese resultado.
- Ensayo completo de los dos desenlaces, conservación tras refresco, escritorio,
  vista estrecha y teclado; cubrir los 21 ACC de esta especificación.
- Evidencia de los casos negativos, sin datos ajenos expuestos ni suplantación,
  y resultados vinculados a los CA originales con su cobertura parcial explícita.

Las pruebas usan solo datos sintéticos. La revisión/aplicación de cambios de
datos conserva su autorización separada; una lista documental aprobada no
autoriza migraciones ni acredita pruebas funcionales.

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
- **SC-002**: El visitante sin sesión puede leer solo listado/detalle públicos;
  el 100% de intentos anónimos a datos privados u operaciones y de intentos negativos
  de cuenta no habilitada/deshabilitada, comprador que decide o tercero sin participación
  se rechazan, con cero registros ajenos expuestos o modificados. ACC-02/03/07/08/10/11/15/17/19/20.
- **SC-003**: Después de al menos dos refrescos o nuevos accesos por participante,
  se conserva la misma identidad y resultado de cada solicitud del ensayo,
  sin pérdida de los productos que siguen disponibles. ACC-04/07/09/13/14/18.
- **SC-004**: Tres reenvíos del mismo intento producen exactamente una solicitud;
  ante dos decisiones incompatibles, como máximo una cambia el estado y el
  resultado final no se sobrescribe. ACC-12/16.
- **SC-005**: En el ensayo, todos los campos obligatorios omitidos y los precios
  negativos se rechazan sin registrar productos inválidos; por cada caso se
  compara el conjunto autorizado de registros antes/después, además del mensaje,
  en un fixture aislado sin escrituras concurrentes. Ninguna acción permite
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

La decisión expresa del 2026-11-25 y ADR-11 resuelven la discrepancia de caché
S2-D01: catálogo autenticado con caché de aplicación autorizada, separado de CDN
estática. La conectividad comercial sigue sin acreditarse. Tampoco se modifica su
fecha de ratificación pendiente ni se inventa aprobación docente.

### Dependencias y decisiones que no se inventan

- A, B y C son cuentas sintéticas ya preparadas/habilitadas para el ensayo. Su
  creación y administración no son nuevas funciones del MVP ni acciones de esta tarea.
- La infraestructura de identidad y persistencia dedicada de desarrollo debe estar
  disponible y autorizada. Salud de identidad no acredita sesión comercial real.
- La migración candidata no está aplicada. Revisión, vista previa y autorización
  separada preceden cualquier aplicación remota. No se ejecutan aquí.
- La lista habilitada y las transiciones de negocio se heredan del alcance/modelo.
  El catálogo público muestra solo productos disponibles cuyo oferente esté habilitado;
  no se añade registro público ni mecanismo nuevo para modificar habilitación.
- No se define retención, dominio institucional, bloqueo, vencimiento, penalización,
  cancelación, reembolso, precio de sesión o política de moneda/cotización. Los
  asuntos pendientes del alcance general quedan fuera y no bloquean definir este flujo.
- Se asume conectividad de red durante el ensayo. La pérdida de red se informa
  sin simular persistencia ni éxito.
- La protección de acceso y la persistencia real no son recortables por plazo.

### Estimación revisada y disponibilidad

No existe una fecha de entrega ni un límite de día y medio impuesto por esta
especificación. La instrucción actual reemplaza ese supuesto de la revisión anterior.
El esfuerzo debe estimarse para completar el recorrido, no para hacerlo caber
en un plazo arbitrario ni descartando requisitos del proyecto.

Base provisional: **una persona implementadora**. No se presupone una segunda por
la portada del proyecto, ni jornadas de ocho horas netas, ni disponibilidad de
revisores u operadores. El equipo debe confirmar dedicación productiva diaria,
interrupciones y quién revisa/aprueba los cambios antes de comprometer calendario.

La siguiente aproximación es de esfuerzo restante, no de días transcurridos ni
de horas ya invertidas. Reutiliza el esqueleto y SQL candidato existentes, pero
no los trata como sesión o recorrido comercial ya implementados.

| Resultado por preparar | Rango propuesto de horas-persona | Supuesto principal |
| --- | ---: | --- |
| Entorno y revisión previa | 2–4 | Accesos/cuentas y autorización se pueden preparar; no se cuenta espera externa como trabajo productivo. |
| Sesión de prueba y permisos | 4–7 | Identidad existente y tres cuentas sintéticas disponibles. |
| Crear/consultar productos | 5–8 | Solo datos mínimos y presentación sencilla de fase 1. |
| Solicitudes y decisión del propietario | 5–9 | Incluye ambos desenlaces, privacidad y reintentos. |
| Pruebas del recorrido y correcciones | 6–10 | Casos positivos/negativos, persistencia real y revisión de acceso. |
| Evidencia y ensayo de entrega | 2–4 | Registrar alcance real y corregir obstáculos del ensayo. |
| Total preliminar | **24–42** | Rango sujeto a reestimación técnica, sin compromiso de fecha. |

Los 24 horas-persona del plan anterior eran una estimación puntual de esfuerzo
para dos personas, no una garantía de tiempo transcurrido. Aquí constituyen solo
el extremo optimista del rango. Si accesos, revisión, cambios de datos o pruebas
fallan, se reestima; el extremo superior no es una garantía de máximo.

Para una persona, sin descontar tiempos de espera externos:
- A cuatro horas netas por jornada: 6 a 10,5 jornadas equivalentes.
- A seis horas netas: 4 a 7 jornadas equivalentes.
- A ocho horas netas: 3 a 5,25 jornadas equivalentes.

Son conversiones de capacidad, no fechas prometidas. Si se incorpora otra persona,
el siguiente plan debe modelar dependencias y coordinación; no dividir automáticamente
el esfuerzo entre dos. Las fases posteriores no tienen esfuerzo ni fechas comprometidos.

La primera entrega mantiene presentación mínima, sin imágenes ni pantallas de
perfil/historial completo; esto limita fase 1, no elimina obligaciones futuras.
No se recortan autorización, persistencia, aceptar/rechazar ni pruebas para
satisfacer una fecha. Si el calendario que se acuerde no alcanza, se propone
reprogramación o un hito parcial explícito; ese hito no se declara fase 1 completa.

### Continuidad del alcance y dependencias

El backlog registra individualmente 47 RF pendientes con sus HU/CA originales,
agrupados en fases F2-F5. Las fases son una propuesta de orden, sujeta a decisiones
abiertas y planificación posterior; no son cancelaciones ni nuevos números de RF.
Las partes pendientes de los siete RF de fase 1 se registran aparte, sin contarlas
como requisitos nuevos ni perder su identificador.

Se conserva el alcance completo de 54 RF, 29 HU y 54 CA. Los nueve escenarios
de calidad permanecen en la fuente; no se afirma que esta fase pruebe todas las
metas del proyecto. Los asuntos de retención, dominio institucional, cancelación,
reembolsos y plazos no se resuelven por asignar una fase.

### Preparación para la siguiente fase

Lista para planificación de fase 1, con rango de esfuerzo y disponibilidad sin
confirmar. El siguiente plan deberá concretar tareas, dependencias, verificación,
capacidad real y puerta de autorización remota. No se ejecuta aquí ese plan.
Esta revisión no autoriza código, cambios de datos, nuevas fases implementadas
ni modificación de la constitución, fuentes SDD o migración candidata.

## Aceptación técnica adicional de Sprint 2 — Cloudflare y caché

Decisión de caché aprobada el 2026-11-25; implementación pendiente. [ADR-11](../../docs/architecture/03-cloudflare-ci-cache.md)
define la caché autenticada. La enmienda del 2026-11-26 permite lectura pública
solo en listado/detalle y no altera las rutas de escritura/solicitudes. Se conservan
los 21 ACC, 54 RF/29 HU/54 CA y 47 RF posteriores. Los ACC-S2 son técnicos.

| Criterio técnico verificable | Resultado exigido y evidencia | Tareas | RF/HU/CA de soporte |
| --- | --- | --- | --- |
| ACC-S2-01 — CI bloquea publicación | Pruebas, cobertura configurada, tipos y build correctos para SHA; una prueba/build fallida o CI cancelada impide deploy-pages. Guardar run/jobs y prueba del gate con fallo controlado. | T040, T046, T055, T063 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-07/HU-04/CA-07; RF-10/HU-06/CA-10; RF-22/HU-13/CA-22; RF-23/HU-14/CA-23; RF-32/HU-17/CA-32 |
| ACC-S2-02 — Pages publica artefacto verificado | URL/deployment ID, SHA y checksum/identidad corresponden al build de release CI aprobado, con configuración pública correcta y sin fixtures del verify; PR/fork no publica y no hay despliegue Git automático que salte el gate. | T063, T064 | RF-07/HU-04/CA-07; RF-10/HU-06/CA-10 |
| ACC-S2-03 — CDN estática | Solo assets con hash o recursos aprobados públicos resultan elegibles; HTML se revalida y nuevas versiones entregan contenido correcto. Guardar cabeceras/reglas y accesos repetidos. | T065 | RF-10/HU-06/CA-10; RF-06/HU-03/CA-06 |
| ACC-S2-04 — API excluida de CDN | Todas las rutas API, incluidas las públicas del catálogo, mantienen no-store y bypass efectivo; no hay HIT ni reutilización de respuestas privadas. Comprobar reglas/origen, no solo una cabecera. | T050, T054, T065, T069 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |
| ACC-S2-05 — Acceso antes del lookup | El anónimo puede llamar solo a GET públicos del catálogo y estos omiten la caché autenticada; JWT inválido/deshabilitado no acceden a rutas privadas ni producen lookups/hits. A/B habilitados conservan verificación vigente antes de la caché autenticada. | T008, T066, T052, T054, T069 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-10/HU-06/CA-10 |
| ACC-S2-06 — Proyección y RLS | La vista pública contiene solo campos permitidos de productos disponibles con oferente habilitado; anon no lee tablas base, membresías ni solicitudes. La caché autenticada conserva JWT/RLS y excluye filas ocultas/datos privados; no usar bypass privilegiado. | T036, T069 | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |
| ACC-S2-07 — Invalidación coherente | Crear/editar/ocultar/cambiar disponibilidad o deshabilitar oferente invalida listado/detalle después de persistir; fill concurrente no repuebla generación vieja. Tras cambio externo, fuente RLS revalidada evita datos obsoletos. Sin endpoints RF-09 nuevos; fixtures autorizados o puertos. | T053, T054 | RF-07/HU-04/CA-07; RF-10/HU-06/CA-10; RF-06/HU-03/CA-06 |
| ACC-S2-08 — TTL y fallos | Reloj controlado demuestra TTL máximo de respaldo 15 s y límites 100 entradas/10 MiB; fallo de caché usa fuente autorizada, fallo de identidad/fuente no entrega stale. Sesiones/solicitudes/comprobantes/enlaces nunca se almacenan. | T053, T054 | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |
| ACC-S2-09 — Workers condicionado | Informe versionado de servidor/dependencias/runtime/coherencia identifica compatible, condicionado o no viable; no aprobar destino sin pruebas locales pertinentes y dependencias fijadas. Una sola API/ocho módulos/cuatro capas. | T047, T062 | RF-06/HU-03/CA-06; RF-07/HU-04/CA-07; RF-22/HU-13/CA-22; RF-23/HU-14/CA-23 |
| ACC-S2-10 — Frontend remoto y API | Validar API HTTPS y orígenes/CORS/Auth aprobados; el build publicado no usa el proxy Vite ni localhost del visitante. Comprobar login/flujo cuando API esté disponible; Pages estático solo no acredita demo completa. | T028, T063, T064 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-07/HU-04/CA-07; RF-10/HU-06/CA-10; RF-22/HU-13/CA-22; RF-23/HU-14/CA-23; RF-32/HU-17/CA-32 |
| ACC-S2-11 — Capacidad de cuentas y crecimiento | Diseñar la plataforma para 10 000 cuentas registradas (no simultáneas), validar el modelo con datos sintéticos representativos y documentar mediciones/limites y ruta de escalado. No implica login/registro público en esta entrega ni permite afirmar capacidad productiva sin una prueba aprobada. La arquitectura debe permitir crecer por encima de esa base sin rehacer el monolito modular. | T057, T058, T061, T069 | RF-03/HU-02/CA-03; RF-06/HU-03/CA-06; RF-10/HU-06/CA-10 |

Son criterios pendientes de prueba, no resultados. La enmienda no habilita registro
público ni operaciones anónimas: solo lectura de la proyección pública. La vista pública
queda fuera de la caché autenticada y de CDN; mantiene no-store. Las pruebas cloud
requieren proyecto, permisos y autorización separada; esta edición no conecta servicios.
S2-D01 sigue siendo solo estrategia de caché autenticada, no implementación ni destino
Workers aprobado.

## Decisión vigente de destino — 2026-11-26

Por instrucción expresa del solicitante: frontend React/Vite en Cloudflare
Pages/CDN, API única Express/TypeScript en Cloudflare Workers y CI/CD con
GitHub Actions. Esta elección reemplaza las menciones previas a Workers como
candidato o destino aún no aprobado; no equivale a aceptación técnica de T062,
configuración real ni permiso para desplegar. Monolito modular de ocho módulos,
cuatro capas y Supabase/PostgreSQL conservados; modo local continúa disponible.
T062 mantiene verificaciones y bloqueos según su evidencia actualizada. CDN
solo para estáticos versionados/públicos aprobados; todas las rutas API, incluidas
las lecturas públicas del catálogo, mantienen no-store/bypass. La lectura anónima se
limita a la vista segura; operaciones privadas, solicitudes, pagos, comprobantes y
enlaces siguen protegidos y excluidos de caché. La meta de plataforma es 10 000
cuentas registradas, no 10 000 conexiones simultáneas; se valida con datos sintéticos
y métricas de capacidad, no se considera probada aquí. La solución debe permitir
crecer más allá de esa base mediante escalado futuro sin cambiar la arquitectura modular.
DNS personalizado sigue pendiente de dominio y configuración; no se despliega aquí.
Los 54 RF/29 HU/54 CA, 21 ACC y backlog de 47 RF se conservan. T005/T006/T034
no se omiten; no se autorizan migraciones ni conexión Supabase. Ver ADR-11 y
docs/testing/evidencias/sprint2-workers-viabilidad.md para estado técnico real.
