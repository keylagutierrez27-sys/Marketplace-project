# Diseño propuesto: conexión determinista de migraciones y diagnóstico

Inicio: 2026-12-01; actualización 2026-12-02. **Aplicación remota deshabilitada; perfil real pendiente de revisión.** Existe una preconsulta independiente preparada y aún no ejecutada ni autorizada, con switch/confirmación exclusivos de lectura. El helper de aplicación solo admite laboratorio local. No constituye autorización de conexión, dry-run o aplicación en Supabase. No cambia la candidata incremental ni la migración activa.

## Problema y evidencia estática

`scripts/apply-mvp-manual.ps1` aísla una migración y pasa referencia explícita a Supabase CLI 3.4.0. No fija por sí solo host PostgreSQL, usuario de conexión ni política TLS. La revisión estática previa de la CLI identificó resolución directa/pooler, caminos con login temporal si no se resuelve contraseña y ajustes de rol según el usuario. Entregar una variable no demuestra qué credencial o rol utiliza finalmente el resolver.

`db query --remote` mediante Management API no demuestra identidad de `db push`. SQL Editor como `postgres` tampoco la acredita. El canal de inventario observado usa `supabase_read_only_user`; no debe usarse para afirmar autoridad del migrador. La identidad real de la CLI sigue **pendiente**.

El helper actual está fijado a la migración base y su hash. No sirve automáticamente para aplicar la candidata incremental; ese cambio requeriría revisión independiente del archivo exacto y autorización vigente.

## Contrato compartido propuesto

| Aspecto | Regla propuesta para ambos procesos |
| --- | --- |
| Destino | Perfil operativo aprobado del proyecto dedicado UniMarket Desarrollo. Comparar en memoria referencia ingresada y referencia confirmada independientemente en Dashboard; `UNIMARKET_TARGET=development` es una guarda local, no prueba del destino. Derivar y contrastar host, puerto y base con los datos de conexión de ese proyecto, sin publicarlos. |
| Ruta preferida | Conexión PostgreSQL directa, puerto 5432 y base `postgres`, con host exacto aprobado. No probar otras rutas ni resolver un pooler silenciosamente. Si la ruta directa no es alcanzable, detenerse. No cambiar red para eludir el bloqueo. |
| Alternativa separada | Pooler en **modo sesión**, solo mediante revisión del endpoint/puerto/usuario que muestra el proyecto y nueva elección explícita. No usar modo transacción para este procedimiento. No asumir que el sufijo de usuario del pooler equivale a `session_user`; verificar ambos en el canal real. |
| Usuario | Login con contraseña resuelta para `postgres` en ruta directa; esperar `current_user=session_user=postgres`. Cualquier resultado distinto detiene el procedimiento. No crear login temporal, no asumir superusuario, no inferir autoridad de CREATEROLE o de MEMBER. Si se aprueba pooler, documentar por separado el login de transporte y las identidades PostgreSQL esperadas. |
| TLS y CA | Proponer verificación de cadena **y nombre del host** (`verify-full` o equivalente demostrado del driver), CA confiable específica y versionada por huella/fecha, sin saltar validación. La CA pública no es una contraseña. Verificar vigencia y rotación antes de uso; nunca degradar a plaintext/SSL sin validación. Esto es un contrato futuro: no afirmar que equivale al `require` con CA/`verify-ca` identificado en la CLI actual. |
| Contraseña | Solicitarla localmente con entrada oculta en PowerShell independiente. Solo memoria y canal privado al proceso hijo; nunca argumento, URL con contraseña, archivo, historial, transcripción o log. No leer `.env`. Entorno hijo mínimo; desactivar telemetría y debug. Limpiar referencias y entorno temporal al terminar, incluso ante fallo; no prometer borrado criptográfico de cadenas administradas en memoria. |
| Reutilización | Un único perfil y resolución de conexión compartidos; el diagnóstico y la aplicación deben consumir la misma ruta, credencial, usuario y TLS efectivos. Ninguno puede cambiar de canal a Management API para verificar autoridad. Sin fallback, búsqueda de roles o ampliación automática de permisos. |

## Diferencia de TLS y decisión pendiente

La revisión estática previa identificó un camino de la CLI en el que `require`
con una CA se interpreta como **`verify-ca`**: comprueba la cadena del certificado
contra la CA, pero ese modo no acredita comprobación del nombre del host. No es
una medición de la conexión real del helper; la resolución de ruta y las opciones
efectivas siguen pendientes de comprobar. Tampoco debe interpretarse `require`
aislado como garantía de validación de CA.

La propuesta de validar **CA y hostname** añade la comprobación de que el
certificado corresponde al host esperado (`verify-full` o comportamiento
equivalente demostrado en el cliente elegido). Es un cambio de contrato respecto
del camino `verify-ca` identificado: podría rechazar una conexión que antes se
aceptaba. No se afirma equivalencia ni compatibilidad ya verificada.

Falta decidir entre conservar explícitamente el contrato `verify-ca` como línea
base —registrando que no valida hostname— o aprobar el fortalecimiento a CA y
hostname para **ambos** modos. La recomendación de este diseño es el segundo.
Mientras no se apruebe y demuestre cómo aplicarlo también al helper de
migraciones, un diagnóstico con TLS más estricto no acredita que haya probado la
misma configuración del helper actual. No se modifica el diseño para aceptar
certificados inválidos ni se permite fallback de seguridad ante un fallo.

Antes de implementar faltan pruebas en laboratorio aislado con certificados y
credenciales sintéticos: certificado válido para el host previsto; CA no confiable;
certificado caducado; y certificado con cadena confiable pero nombre incorrecto.
Este último caso debe distinguir los contratos: validar solo CA no demuestra que
se rechace por hostname; el contrato propuesto debe rechazarlo antes de enviar la
contraseña. Comprobar además rechazo sin TLS, ausencia de fallback y selección
real de la misma CA/host/política en los dos modos. Revisar versiones del cliente,
soporte de opciones, nombre del certificado y CA vigente; un nombre de opción no
sustituye observar el comportamiento. La [evidencia posterior](../testing/evidencias/034-tls-policy-local.md)
registra estos casos en un harness TLS independiente; siguen **sin ejecutarse con
la CLI/driver PostgreSQL reales** y no prueban identidad ni permisos en Supabase.

## Bloqueo de implementación: canal seguro de contraseña

**Actualización de evidencia local, 2026-12-01:** el [laboratorio TLS independiente](../testing/evidencias/034-tls-policy-local.md)
pasó siete pruebas sintéticas; no ejecutó CLI ni protocolo PostgreSQL. La lectura
estática del binario 3.4.0 sí identificó `verify-full`, CA configurable y uso de
`PGPASSWORD` en el parser de conexiones explícitas. Esto precisa el pendiente:
hay soporte estático de una posible ruta, pero no demostración del canal seguro
de extremo a extremo ni de que el helper por referencia use esa misma ruta y
política. No se implementa el diseño ni se afirma equivalencia con el harness.

Antes de aprobar código hay que demostrar localmente que la versión fijada de la CLI acepta una conexión completamente explícita **y** una contraseña por canal protegido sin modificar la ruta/rol ni ponerla en argumentos. Aunque se identificó soporte estático de `PGPASSWORD` en el parser explícito, no se ha demostrado que satisfaga el contrato completo de confidencialidad y resolución efectiva en `db push`; stdin u otras entradas tampoco están verificadas. Una URL sin contraseña no demuestra por sí sola que el resolver use la contraseña deseada. El helper actual permanece intacto.

Si la CLI no ofrece ese canal verificable, detener la implementación del lanzador. Presentar para revisión una alternativa de driver/conexión y las implicaciones para historial, transacciones y semántica de migraciones; no sustituir silenciosamente el motor de la CLI por ejecución SQL artesanal. No crear `.pgpass`, ficheros de claves ni puentes temporales que expongan el secreto para evitar este bloqueo. Un token de Management API no resuelve la identidad de conexión PostgreSQL.

La entrada oculta evita el eco, pero no garantiza por sí sola el resto del flujo.
El lanzador futuro no admitirá contraseñas como parámetros, asignaciones escritas
en la consola ni interpolación en comandos/URLs. Construirá argumentos sin el
secreto y evitará shells intermedios que puedan expandirlo. No solicitará entradas
si hay transcripción, depuración o captura de sesión incompatibles con estas
garantías; si no puede garantizar el canal de captura, deberá detenerse.

Si se demuestra un canal mediante entorno, se creará solo en el hijo, sin
modificar el entorno persistente del usuario o del sistema ni el entorno general
de la sesión. Ese canal no se considera invisible: procesos con autoridad
suficiente pueden inspeccionar entorno o memoria. Esta limitación y la alternativa
de transporte deberán revisarse antes de aprobarlo. Tampoco se presupone que stdin
sea seguro o soportado: requiere un protocolo comprobado, sin prompts automáticos
ni copia a argumentos, archivos o salida.

El proceso futuro no imprimirá objetos de configuración, comandos reconstruidos,
excepciones completas o buffers de stdout/stderr. La clasificación de errores se
hará en memoria con categorías permitidas; salida desconocida seguirá genérica.
Sin debug, telemetría, dumps o trazas con secretos. Debe cerrar el canal y descartar
buffers/referencias en éxito, error, cancelación y timeout, sin prometer que pueda
borrar todas las copias de memoria administrada.

La aceptación local pendiente usará un secreto sintético identificable y dobles
de proceso para verificar su ausencia en argv, historial/transcripciones de
prueba, stdout/stderr y archivos generados; comprobará también fallos, timeout y
cancelación. Después debe validarse el canal real con el cliente fijado en un
laboratorio aislado. Los dobles no demuestran que la CLI no copie el secreto ni
que respete el perfil. Hasta superar ambas etapas, no hay lanzador aprobado.

## Diagnóstico futuro de solo lectura

Tras aprobar y validar el contrato, el diagnóstico utilizaría únicamente el SELECT fijo previamente revisado: `current_user`, `session_user`, versión PostgreSQL y booleanos de superusuario, TRIGGER efectivo sobre la vista, CREATE/USAGE sobre `unimarket_private`. Objetos ausentes se registran como pendientes, sin inferir privilegios. No incluye filas de negocio o Auth, definiciones libres ni consultas suministradas por argumentos.

El canal debe imponer transacción de solo lectura, timeout acotado y cierre con rollback; solo se permite ese diagnóstico. No contiene migraciones, DDL/DML ni acciones de reparación. La consulta no concede autoridad: una denegación se informa y detiene. La aplicación sería otro modo y otra autorización, sin reutilizar la capacidad de ejecutar SQL libre desde el diagnóstico.

Salida permitida: identidades PostgreSQL revisadas, versión y booleanos; ante errores, etapa/categoría/código sanitizados. No mostrar referencias, host, URL, certificados completos, contraseñas, tokens o logs. Confirmación del destino únicamente como coincidencia booleana.

## Revisión necesaria antes de implementar

1. Aprobar conexión directa y política de detenerse sin fallback; si se requiere pooler, revisar primero el perfil de sesión concreto.
2. Aprobar contrato TLS/CA y probar compatibilidad del cliente, hostname, CA incorrecta y caducada, sin desactivar validación.
3. Resolver el bloqueo del canal de contraseña/CLI mediante lectura de su implementación y pruebas en laboratorio aislado, sin secretos reales.
4. Probar que ambos modos comparten parámetros efectivos y que un usuario/destino inesperado se rechaza. La identidad real en Supabase queda pendiente hasta autorización de esa inspección concreta.
5. Verificar autoridad real del migrador. El estado conocido del SQL Editor (`TRIGGER=false`, MEMBER verdadero pero USAGE/SET falsos) no habilita instalar la candidata. El ciclo temporal de TRIGGER probado localmente no concede ese permiso en Supabase ni identifica al otorgante real.
6. Revisar de forma independiente el hash, colisiones, ACL y plan de la única candidata autorizada antes de cualquier aplicación. Nunca tratar el diagnóstico como aprobación para aplicar.

## Preparación offline aislada — pendiente de revisión

La lectura estática de los registros de comandos en CLI 3.4.0 confirmó que **db
push y db query admiten el mismo destino explícito**: el alias `--db-url` y la
forma `--remote=<db-url>`. La pieza nueva usa esta última para ambos modos; no
confunde el destino por referencia con la conexión PostgreSQL explícita.

Se preparó [un constructor aislado](../../tools/explicit-db-channel/README.md),
sin integrarlo a `apply-mvp-manual.ps1`. Comparte perfil directo, usuario, puerto,
base, CA y `verify-full`; entrega la contraseña solo en el entorno del doble.
No acepta parámetros alternativos ni fallback. **31 pruebas offline pasaron**;
las operaciones reales de diagnóstico/aplicación rechazan siempre ejecución.
No se ha validado la CA real ni el aislamiento de un workspace operativo.

La igualdad comprobada es de configuración preparada, **no de sesiones CLI**;
canal seguro extremo a extremo, TLS efectivo e identidad real siguen pendientes.
Ver [evidencia y bloqueos](../testing/evidencias/034-canal-explicito-offline.md).
Al cerrar esa fase offline no se había cambiado el helper existente. F03 permanece
**failed**, corrida **blocked**, T034 pendiente y conteo **50/69**. La decisión
Pages/Workers/Supabase y matriz de evaluación se registran en [SDD](../sdd/05-arquitectura-evaluacion.md).

## Integración Linux aislada — 2026-12-02; diseño aún pendiente

La [integración local real](../testing/evidencias/034-canal-explicito-integracion-local.md)
ejecutó CLI **3.4.0 Linux** y PostgreSQL **17.12** temporales, con conexión
explícita, `PGPASSWORD`, `PGSSLMODE=verify-full` y CA sintéticos. Consulta de
identidad/TLS y una migración mínima de laboratorio pasaron; contraseña y CA
incorrectas, hostname incorrecto y certificado vencido fueron rechazados en
**ambos** comandos. Diez casos verificados, salida 0; cero inicios sin TLS
observados. Recursos y archivos temporales retirados y verificados.

Esto supera una parte del pendiente anterior para ese **cliente Linux y ese
laboratorio**. No demuestra el ejecutable Windows del helper, el perfil de red,
CA/hostname/usuario del proyecto Supabase, permisos o RLS. Tampoco se ha integrado
el constructor offline ni se ha autorizado un modo real de diagnóstico/aplicación
del proyecto. Esas puertas permanecen deshabilitadas. No se habilita por inferencia
el helper actual ni se reaplica SQL. F03 failed, corrida blocked, T034 pendiente,
50/69; candidata incremental y migración activa intactas.

## Integración del helper Windows — 2026-12-02; remoto bloqueado

El helper PowerShell 7 reutiliza `buildPasswordFreePlan` mediante un puente Node
que solo recibe perfil público, sin contraseña. El despachador PowerShell agrega
PGPASSWORD al entorno limpio del hijo, conserva entrada oculta y guardas de hash,
una sola copia de SQL y consentimiento. Ambos modos usan la misma URL, CA y
verify-full. Solo pueden ejecutarse contra loopback con el SQL mínimo fijado de
laboratorio; sin ese perfil, el helper se detiene antes de CLI o prompts. No existe
opción que habilite la operación remota. La migración activa solo se lee por hash.

[Evidencia Windows](../testing/evidencias/034-helper-powershell-explicito.md):
PowerShell **7.7.0**, CLI **3.4.0 Windows** y PostgreSQL **17.12** efímero;
**10 casos de integración pasaron**, incluyendo denegación de contraseña, CA,
hostname y certificado vencido en diagnóstico y aplicación. Sonda de entorno de
hijo real correcta; **38 pruebas Node**, siete de TLS y diez guardas Python también
pasaron. Los prompts de contraseña/consentimiento se simulan solo en el ejecutor
de pruebas; no se acredita interacción humana real. Se retiraron los fixtures.

Esto resuelve la comprobación local del binario Windows para ese montaje, sin
extrapolar al proyecto Supabase. El cliente Windows no comparte el namespace
Linux: se limita su configuración a loopback, sin afirmar bloqueo de egreso del
sistema operativo. Perfil, CA/rotación, identidad, autoridad, SQL y RLS reales
siguen bajo revisión. F03 failed, corrida blocked y T034 pendiente, **50/69**.

## Preconsulta independiente preparada — 2026-12-02

La revisión estática encontró que la ruta de diagnóstico del helper de laboratorio
compartía despachador de aplicación y comprobaba una copia SQL. Se preparó
`scripts/prequery-identity-manual.ps1`, sin importar ese helper o despachador.
Reutiliza un constructor puro de conexión y transporte neutral. El plan solo
puede seleccionar db query --read-only con el SELECT fijo cuyo hash se valida;
la CLI fijada contiene el wrapper BEGIN READ ONLY/SET LOCAL/ROLLBACK comprobado
por lectura estática. No hay selector de aplicación, copia SQL o parámetros de
consulta libres en esta ruta.

**48 pruebas Node y 20 controles PowerShell offline correctos**; cambios de
comando a push, SQL, destino, flags o entorno fueron detenidos antes de la CLI.
CheckOnly confirma preparación y hash local, no acceso o autorización. No se
ejecutó CLI, SQL o conexión para esta revisión. La aplicación remota sigue
bloqueada y no se cambian permisos. La futura preconsulta requiere autorización
expresa distinta de una aplicación de SQL: [procedimiento](../testing/t034-preconsulta-identidad.md)
y [evidencia](../testing/evidencias/034-preconsulta-identidad-independiente.md).
F03 failed, corrida blocked, T034 pendiente y conteo **50/69** conservados.
