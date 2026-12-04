# T034 â€” puerta externa pendiente, sin conexiÃ³n

**Estado vigente — 2026-12-02:** preconsulta de hook reportada por la operadora, salida 0; sin entrada en los ámbitos de catálogo examinados. Configuración efectiva/función/ACL de PostgREST pendientes. `applicationEnabled=false`; F03 `failed`, corrida `blocked`, T034 pendiente, 50/69. No se repitió la consulta. Los estados previos se conservan como históricos.

**Estado vigente â€” 2026-11-27: corrida conservada reconciliada localmente como aborted_prewrite tras verificar todas las condiciones autorizadas. Copia original Ã­ntegra verificada; solo su lock asociado liberado. No se iniciÃ³ otra corrida ni se consultÃ³ Supabase. T034 pendiente, 50/69 completas.** Los apartados anteriores conservan resultados e intentos histÃ³ricos; no se repiten aplicaciÃ³n ni consultas.

2026-11-26. PreparaciÃ³n documental local de T034, no aprobaciÃ³n de candidata ni
preparaciÃ³n del proyecto remoto. **T034 pendiente; estado conservado 48/69**.
Codex no consultÃ³ proyecto, tablas o usuarios remotos. Los resultados manuales
del Dashboard aportados por la operadora se registran por separado abajo.
No hay decisiÃ³n humana
de aprobaciÃ³n registrada para esta candidata.

Dependencias locales: T006 completa como polÃ­ticas; T049/T050/T040/T041 completas
con documentaciÃ³n/cÃ³digo/pruebas locales. La descarga npm de Swagger UI fue
autorizada por separado. [Control final T041](002-verificacion.md): salida 0,
perfil offline-no-sql. Esa cadena ya no bloquea por herramientas locales, pero
no concede permisos ni evidencia del destino. T069 estÃ¡ completa en alcance
local; T034 sigue pendiente por la revisiÃ³n y los insumos externos siguientes.

## IdentificaciÃ³n y hallazgos locales confirmados

Candidata: [20261125000100_product_purchase_requests.sql](../../../supabase/migrations/20261125000100_product_purchase_requests.sql).
SHA-256 histÃ³rico de la versiÃ³n previa, calculado localmente y comparado entonces
con [evidencia T069](069-catalogo-publico.md), que se conserva sin modificar:

```text
c1e4de8dd09fffcbe2fcb0a0bed259339ee1773949210f5de1bcaf0058ddf77a
```

**La versiÃ³n previa coincidÃ­a, sin discrepancia.** Ese hash ya no identifica la
candidata actual. Es identificaciÃ³n de archivo, no validaciÃ³n de sintaxis/ejecuciÃ³n
o aprobaciÃ³n de sus permisos. data-model.md describe la vista incluida; no se
actualizÃ³ en este cambio y sus referencias al hash previo son histÃ³ricas.

### Ajuste local de membresÃ­a temporal y ACL â€” 2026-11-26

SHA-256 de la candidata actual, calculado localmente despuÃ©s de aplicar Ãºnicamente
el diff revisado de membresÃ­a temporal y permisos de service_role:

```text
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4
```

Cambio **local, no ejecutado y no aprobado para aplicaciÃ³n remota**:

- El GRANT temporal al migrador declara INHERIT TRUE y SET TRUE para transferir
  la vista y mantener autoridad sobre su ACL y comentario sin depender de las
  opciones omitidas de createrole_self_grant.
- El REVOKE de esa concesiÃ³n temporal se mueve despuÃ©s del COMMENT de la vista.
  No demuestra eliminaciÃ³n de toda membresÃ­a: puede permanecer la concesiÃ³n
  administrativa automÃ¡tica del superusuario inicial.
- Los REVOKE ALL de las tres tablas base y de la vista incluyen service_role,
  sin reconcesiÃ³n a ese rol ni cambios en privilegios predeterminados globales.
  Esto no demuestra ausencia de permisos efectivos por otras membresÃ­as o vÃ­as.

Solo se editÃ³ el archivo SQL como texto y este expediente; se calculÃ³ su hash.
No se ejecutaron SQL, pruebas, conexiones, HTTP, dry-run, escrituras de datos ni
limpieza; no se leyeron archivos .env ni secretos. La evidencia histÃ³rica T069
y tasks.md no se modificaron. **T034 permanece pendiente; conteo 48/69**.
Siguen pendientes la identidad/capacidades del migrador real de la CLI, sus
opciones de sesiÃ³n, permisos efectivos, historial/colisiones, roles/RLS y
exposiciÃ³n Data API. Los resultados previos no validan esta nueva candidata.

### Contraste directo con el SQL del repositorio

Se leyÃ³ el archivo completo antes de registrar esta revisiÃ³n. Las referencias
siguientes son evidencia histÃ³rica y corresponden exclusivamente a la versiÃ³n
previa con SHA-256 c1e4de8dd09fffcbe2fcb0a0bed259339ee1773949210f5de1bcaf0058ddf77a;
sus nÃºmeros de lÃ­nea no se trasladan a la candidata ajustada:

| Hallazgo | UbicaciÃ³n en SQL | Alcance de la confirmaciÃ³n |
|---|---|---|
| Siete campos pÃºblicos | LÃ­neas 215â€“218: id, title, description, category, price_amount, condition_description, created_at | Son las Ãºnicas expresiones proyectadas por la vista; no se usa SELECT *. No confirma la respuesta del proyecto remoto. |
| Productos disponibles y propietarios habilitados | LÃ­neas 219â€“221: JOIN por owner_id/user_id y WHERE p.is_available AND m.enabled | El filtro estÃ¡ escrito en la definiciÃ³n; falta probar su comportamiento en motor y destino. |
| Rol lector limitado | LÃ­neas 200â€“201: NOLOGIN, NOINHERIT, NOBYPASSRLS, NOSUPERUSER y demÃ¡s restricciones | Atributos declarados, no atributos efectivos consultados a PostgreSQL. |
| Propiedad separada | Tablas creadas en lÃ­neas 9, 14 y 57; rol lector nuevo en 200; ALTER VIEW OWNER en 225 | El SQL asigna solo la vista al lector; no hay ALTER TABLE OWNER ni FORCE RLS. Bajo su ejecuciÃ³n prevista, las tablas conservan al creador. Confirmar propietarios reales antes de habilitar. |
| Opciones de seguridad | LÃ­nea 216: security_invoker=false y security_barrier=true | El acceso subyacente de la vista se diseÃ±a con permisos del dueÃ±o. Las opciones no demuestran RLS ni privilegios efectivos correctos. |
| RLS y acceso interno del lector | LÃ­neas 80â€“82 y 203â€“214: RLS en tres tablas, SELECT por columnas y polÃ­ticas del lector | El lector dispone internamente de owner_id/is_available y user_id/enabled para filtrar; esos campos no pasan a la proyecciÃ³n pÃºblica. No equivale a concedÃ©rselos a anon. |
| Acceso anÃ³nimo declarado | LÃ­neas 157â€“158 y 228â€“229: revocaciones directas de bases y vista, luego SELECT de vista a anon/authenticated | No aparece concesiÃ³n directa de SELECT de tablas base a anon. El texto no prueba ausencia de acceso efectivo por otros caminos. |
| Privilegios temporales | LÃ­neas 202 y 224â€“227: CREATE de esquema y membresÃ­a para transferencia, seguidos de REVOKE | Deben comprobarse capacidad del migrador y privilegios efectivos finales. No se ensayÃ³ la transferencia ni se ejecutÃ³ la candidata. |

**LÃ­mite expreso de la revisiÃ³n:** un REVOKE directo no demuestra por sÃ­ solo
ausencia de privilegios efectivos. Deben revisarse PUBLIC, membresÃ­as, grants de
tabla/columna/esquema/funciÃ³n y privilegios predeterminados. NOLOGIN impide login
directo, pero no sustituye revisar quiÃ©n podrÃ­a asumir el rol; NOINHERIT tampoco
elimina permisos concedidos a PUBLIC. La candidata no modifica ACL de PUBLIC
del esquema public para neutralizar posibles concesiones preexistentes.

La creaciÃ³n del rol es CREATE ROLE, sin reutilizaciÃ³n tolerante de un rol ya
existente. El inventario manual posterior no encontrÃ³ los nombres consultados;
no equivale a demostrar ausencia de toda colisiÃ³n ni un historial vacÃ­o. No se cambia
la conclusiÃ³n a Â«aprobadaÂ» por coincidir el hash o por inspeccionar estas lÃ­neas.

- La definiciÃ³n de unimarket_public_products proyecta exactamente id, title,
  description, category, price_amount, condition_description y created_at.
  El JOIN/filtro exige producto disponible y propietario habilitado; no proyecta
  owner_id, imÃ¡genes, membresÃ­as, solicitudes ni datos de Auth.
- La candidata habilita RLS en las tres tablas base, revoca privilegios directos
  de PUBLIC/anon/authenticated y repone los mÃ­nimos autenticados. Declara SELECT
  anÃ³nimo sobre la vista, sin concederlo directamente a las tablas base.
- El dueÃ±o previsto de vista es unimarket_public_reader, nuevo y distinto del
  dueÃ±o de tablas, NOLOGIN/NOINHERIT/NOBYPASSRLS y sin superusuario. Recibe SELECT
  por columnas necesarias y polÃ­ticas RLS propias. La vista declara
  security_barrier=true y security_invoker=false: su dueÃ±o debe estar sujeto a
  RLS; la barrera por sÃ­ sola no demuestra seguridad ni reemplaza permisos.
- CREATE en esquema y membresÃ­a al migrador se conceden temporalmente para
  transferir la vista nueva, y se revocan en el texto. No se cambian propietarios
  de tablas ni se aÃ±ade FORCE RLS. Los efectos reales no se han verificado.

Las pruebas locales API/UI documentadas en T069 usaron fuentes sustituidas. Sus
pruebas SQL nuevas estÃ¡n preparadas, **no ejecutadas**. T067/T068 solo acreditan
PGlite de otra revisiÃ³n. T005 corresponde a otro hash y salida filtrada: no
confirma detalle de operaciones, historial ni disponibilidad de esta vista.

## Resultados de inspecciÃ³n manual de metadatos en Dashboard â€” 2026-11-26

Fuente: resultados comunicados por la operadora de su inspecciÃ³n manual en el
Dashboard de Supabase del proyecto de desarrollo. No son consultas ejecutadas
por Codex ni una nueva verificaciÃ³n independiente de esas observaciones.

| ComprobaciÃ³n | Resultado manual reportado | LÃ­mite y pendiente |
|---|---|---|
| VersiÃ³n y dependencias | PostgreSQL 17.12; existen auth.users, auth.uid() y gen_random_uuid(). | La existencia no acredita ejecuciÃ³n de la candidata ni comportamiento de sus funciones. No se registran filas de Auth. |
| Historial de migraciones | supabase_migrations.schema_migrations no existe. | Ausente; pendiente. No equivale a historial vacÃ­o ni demuestra que nunca se hayan realizado cambios. No se creÃ³ el historial. |
| Inventario de nombres | La consulta del inventario no encontrÃ³ objetos con los nombres de UniMarket consultados. | Resultado limitado a los nombres y alcance consultados; no confirma ausencia de toda posible colisiÃ³n. Las comprobaciones que requieran objetos aÃºn ausentes permanecen pendientes. |
| SesiÃ³n y capacidades | La sesiÃ³n del SQL Editor es postgres; puede crear esquemas y referenciar auth.users.id, segÃºn la inspecciÃ³n de metadatos reportada. | No se ensayaron operaciones en esta actualizaciÃ³n. No demuestra todas las capacidades necesarias para la candidata; la identidad efectiva y capacidades de la CLI siguen sin confirmarse. |
| ConfiguraciÃ³n Data API | Habilitada; expone public y graphql_public; no hay tablas disponibles; public.rls_auto_enable no estÃ¡ expuesta; exposiciÃ³n automÃ¡tica de tablas nuevas desactivada. | ObservaciÃ³n de configuraciÃ³n, no prueba HTTP ni demostraciÃ³n del acceso futuro a la vista o de permisos efectivos sobre tablas base. |

La candidata vigente conserva el SHA-256
`1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4`.
El hash previo se mantiene Ãºnicamente como evidencia histÃ³rica de otra versiÃ³n.
Estos resultados **no demuestran ejecuciÃ³n de la candidata, permisos efectivos
posteriores ni comportamiento de RLS**, y no aprueban su aplicaciÃ³n remota.

Pendientes: identidad real del migrador de la CLI y sus opciones/capacidades;
comprobaciones dependientes de objetos aÃºn ausentes, incluidos propietarios,
membresÃ­as, ACL efectivas, polÃ­ticas/RLS y accesibilidad prevista de Data API;
revisiÃ³n del historial ausente y del alcance de colisiones; cualquier nuevo
dry-run o aplicaciÃ³n. Las pruebas HTTP requieren autorizaciÃ³n posterior y
alcance definido. **T034 sigue pendiente; conteo conservado 48/69**.

Esta incorporaciÃ³n solo documenta evidencia manual recibida. No autoriza
consultas adicionales, SQL, pruebas, conexiones, HTTP, dry-run ni aplicaciÃ³n.

## Acceso CLI y verificaciÃ³n del destino â€” resultado reportado 2026-11-26

Registro anterior, conservado como histÃ³rico y superado por la confirmaciÃ³n
posterior siguiente: la operadora informÃ³ que `supabase projects list` respondiÃ³, pero **UniMarket
Desarrollo no apareciÃ³ entre los proyectos accesibles**. Se registra como
resultado aportado por la operadora, sin conservar la lista, referencias, IDs
ni credenciales. No sustituye el resultado del Ãºltimo intento de Codex, que
fallÃ³ y no permitiÃ³ determinar si el proyecto aparecÃ­a; no se presenta como
una comprobaciÃ³n exitosa realizada por Codex.

**Estado de aquel registro: verificaciÃ³n del destino pendiente.** Aquel resultado no permitÃ­a confirmar
acceso al proyecto dedicado ni la identidad efectiva del migrador de la CLI;
tampoco demuestra que el proyecto no exista. Debe aclararse el acceso antes de
considerar operaciones sobre la candidata. No se ejecutÃ³ `supabase link`,
dry-run, SQL ni ninguna otra operaciÃ³n remota en esta actualizaciÃ³n documental.
**T034 permanece pendiente; conteo conservado 48/69.** No hay aprobaciÃ³n del
destino, del dry-run ni de la aplicaciÃ³n remota en aquel registro.

### ConfirmaciÃ³n manual posterior del proyecto dedicado â€” 2026-11-26

La operadora confirma que `supabase projects list` **muestra UniMarket
Desarrollo** y que comparÃ³ en privado su referencia con el Dashboard,
confirmando que corresponde al proyecto dedicado exclusivamente a desarrollo.
**Destino confirmado manualmente por la operadora.** Este resultado actualiza
el estado pendiente del registro anterior; no es una verificaciÃ³n independiente
ejecutada por Codex. No se guardan referencias, IDs, listas ni credenciales.

La confirmaciÃ³n del proyecto no demuestra la identidad efectiva ni todos los
permisos del migrador de la CLI, ni ejecuciÃ³n de la candidata o comportamiento
de RLS. La candidata vigente conserva el hash registrado en este expediente.
**El dry-run requiere autorizaciÃ³n expresa separada; no estÃ¡ autorizado por
esta confirmaciÃ³n.** Tampoco se autoriza aplicaciÃ³n remota.

Solo se actualizÃ³ este expediente. No se ejecutaron `supabase link`, consultas
remotas, dry-run ni SQL. **T034 permanece pendiente; conteo conservado 48/69.**

## Dry-run de la candidata actual â€” resultado sanitizado reportado 2026-11-26

Fuente: resultado comunicado por la operadora para la candidata
`20261125000100_product_purchase_requests.sql`, SHA-256:

```text
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4
```

Resultado sanitizado recibido:

```text
categorÃ­a=preview_completed
salida=0
destino_coincide=true
argumento_destino_coincide=true
```

**No se aplicÃ³ SQL; el dry-run no acredita RLS.** Este resultado no demuestra
ejecuciÃ³n de la migraciÃ³n, permisos efectivos posteriores, filtrado de la vista
ni comportamiento de la aplicaciÃ³n. Se conserva Ãºnicamente el resumen recibido,
sin referencias, IDs, tokens, contraseÃ±as ni logs completos; el detalle de las
operaciones no se puede confirmar a partir de esta salida sanitizada.

El resultado posterior no borra ni reinterpreta los intentos previos ni convierte
el dry-run de T005, correspondiente a otra versiÃ³n, en evidencia de esta candidata.
Las anotaciones anteriores de dry-run pendiente o no ejecutado describen el
estado en el momento de cada registro; este apartado incorpora el resultado
posterior reportado. No es una nueva ejecuciÃ³n realizada por Codex.

**T034 permanece pendiente; conteo conservado 48/69.** Quedan pendientes la
revisiÃ³n humana de este resultado y de la candidata, las comprobaciones aÃºn no
acreditadas y cualquier autorizaciÃ³n de aplicaciÃ³n. Un dry-run satisfactorio
no autoriza aplicar SQL. En esta actualizaciÃ³n solo se editÃ³ este expediente;
no se modificÃ³ la migraciÃ³n ni se ejecutaron nuevas operaciones remotas.

## AplicaciÃ³n autorizada, procedimiento preparado, sin ejecutar â€” 2026-11-26

La operadora autorizÃ³ expresamente aplicar Ãºnicamente la candidata vigente de
hash `1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4`
al proyecto dedicado de desarrollo ya confirmado. Esta autorizaciÃ³n posterior
no borra los registros histÃ³ricos de aprobaciÃ³n pendiente ni significa que se
haya aplicado o validado la migraciÃ³n.

En el proceso de Codex faltan SUPABASE_PROJECT_ID, UNIMARKET_TARGET,
SUPABASE_ACCESS_TOKEN y SUPABASE_DB_PASSWORD segÃºn la comprobaciÃ³n local previa;
no se intentÃ³ suplirlas leyendo archivos privados ni se solicitÃ³ enviarlas por
chat. Se preparÃ³ [procedimiento PowerShell separado](../t034-aplicacion.md) y
`scripts/apply-mvp-manual.ps1`, sin usar el helper de preview para aplicar.
El procedimiento requiere entrada oculta, comparaciÃ³n privada del destino,
verificaciÃ³n del hash y copia temporal con una sola migraciÃ³n. Hace un Ãºnico
intento, captura salida en memoria y no responde automÃ¡ticamente a consentimiento.

Solo se comprobÃ³ estÃ¡ticamente la sintaxis PowerShell: cero errores. **No se
ejecutÃ³ la aplicaciÃ³n ni nuevas operaciones remotas; no hay resultado de
aplicaciÃ³n ni inspecciones posteriores que registrar todavÃ­a.** Tras recibir
el resultado se registrarÃ¡ su procedencia y se revisarÃ¡n metadatos, sin filas
de negocio/Auth ni creaciÃ³n de fixtures. Fixtures, permisos de pruebas y otras
comprobaciones faltantes conservan **T034 pendiente; 48/69**.

## AplicaciÃ³n â€” resultado sanitizado reportado 2026-11-27

Fuente: resultado comunicado por la operadora tras ejecutar el procedimiento
PowerShell separado para la candidata actual. Codex no ejecutÃ³ la aplicaciÃ³n.
Hash del archivo local comprobado en esta actualizaciÃ³n:

```text
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4
```

La operadora reporta que el intento de aplicaciÃ³n terminÃ³ con **salida 0,
destino coincidente y argumento de destino correcto**. No se conservan
referencias, IDs de proyecto, credenciales ni logs completos.

Antecedente conservado: la operadora habÃ­a comunicado un intento detenido por
consentimiento, salida 1, sin aplicaciÃ³n. DespuÃ©s autorizÃ³ aÃ±adir `--yes` solo
tras validar hash/destino/migraciÃ³n Ãºnica y escribir APLICAR. El resultado de
salida 0 es posterior; las anotaciones anteriores de aplicaciÃ³n no ejecutada
describen el estado de aquellos registros, no el resultado actual reportado.

**VerificaciÃ³n de metadatos pendiente.** La salida 0 es evidencia reportada del
comando, no comprobaciÃ³n independiente de objetos, historial, ACL, rol lector,
vista, funciones, triggers o RLS, ni prueba funcional de su comportamiento.
Se preparÃ³ [una sola consulta de inspecciÃ³n](../t034-inspeccion-metadatos.sql),
sin ejecutarla: un WITH/SELECT sobre catÃ¡logos y la versiÃ³n objetivo del historial
del migrador. No lee filas de negocio/Auth ni invoca funciones de UniMarket.
El acceso condicional al historial devuelve solo existencia de la versiÃ³n;
no consulta cuerpos de sentencias. Un registro de versiÃ³n no acredita el SHA-256.

La consulta distingue objetos/roles ausentes y permisos pendientes. Devuelve
definiciones de vista/polÃ­ticas/triggers y huellas de funciones, no cuerpos de
funciones ni configuraciones privadas. La configuraciÃ³n efectiva de Data API y
la conducta de RLS con actores reales siguen sin quedar acreditadas por metadatos.
No se ejecutaron SQL, consultas remotas, HTTP, pruebas con escrituras, preparaciÃ³n
de cuentas/fixtures ni limpieza en esta actualizaciÃ³n. MigraciÃ³n y tasks.md sin
cambios. **T034 permanece pendiente; conteo conservado 48/69.**

## RecepciÃ³n del reporte de metadatos â€” registro histÃ³rico, 2026-11-27

El estado de recepciÃ³n pendiente descrito a continuaciÃ³n corresponde a aquella
revisiÃ³n; queda actualizado por el resumen de resultados aportado posteriormente
por la operadora, registrado en el apartado siguiente.

La operadora solicita incorporar el reporte de la inspecciÃ³n y comunica que los
privilegios predeterminados de `public` siguen vigentes para objetos futuros.
Se registra esta indicaciÃ³n como informaciÃ³n aportada por la operadora: las
revocaciones de la candidata sobre objetos concretos no modifican por sÃ­ mismas
los privilegios predeterminados para objetos que se creen despuÃ©s. Esto no
demuestra que las tablas y la vista actuales conserven esas concesiones.

El reporte mencionado no estÃ¡ accesible entre los adjuntos disponibles ni en
`docs/testing` al preparar esta actualizaciÃ³n. Por ello **no se registran como
confirmados** sus supuestos resultados de historial, tablas, RLS, polÃ­ticas,
restricciones, triggers, funciones, rol lector, vista o permisos efectivos.
Queda pendiente recibir el reporte y contrastar esos apartados sin incluir
referencias, IDs de proyecto, credenciales ni logs completos. No se sustituye
el reporte por la definiciÃ³n de la candidata ni por la salida 0 de aplicaciÃ³n.

Se revisÃ³ la continuidad de interfaz: T029â€“T033 y T069 ya estÃ¡n completas en
alcance local. T038 necesita T037, que depende de T036/T035 y de la puerta T034;
T039 depende de T038. No hay otra tarea de pantallas pendiente habilitada sin
esa cadena. T063 conserva su preparaciÃ³n local parcial; los pendientes reales
HTTPS/orÃ­genes y controles externos no se suplen inventando configuraciÃ³n.
No se repitiÃ³ T069 ni se cerraron tareas bloqueadas.

**T034 permanece pendiente hasta completar las comprobaciones y las pruebas
funcionales de RLS con fixtures autorizados; conteo conservado 48/69.** No se
modificÃ³ la migraciÃ³n, la consulta preparada ni tasks.md; no se ejecutaron SQL,
conexiones, pruebas remotas, creaciÃ³n de fixtures ni limpieza en esta revisiÃ³n.

## Resultados del reporte de metadatos comunicados por la operadora â€” 2026-11-27

Fuente: resumen explÃ­cito del reporte aportado por la operadora. Codex no ejecutÃ³
la consulta ni realizÃ³ una nueva inspecciÃ³n remota. Este registro actualiza los
pendientes histÃ³ricos de recepciÃ³n del reporte; no conserva referencias, IDs de
proyecto, credenciales ni logs completos.

| Apartado | Resultado reportado | Alcance y lÃ­mite |
|---|---|---|
| Historial | La versiÃ³n de migraciÃ³n figura en el historial. | El historial no registra el hash; su presencia no confirma el SHA-256 del SQL aplicado. |
| Tablas y RLS | Existen unimarket_demo_members, unimarket_products y unimarket_purchase_requests, con RLS habilitado y no forzado. | Confirma configuraciÃ³n reportada, no comportamiento por actor; la propiedad y BYPASSRLS siguen siendo relevantes. |
| PolÃ­ticas, restricciones y triggers | Ocho polÃ­ticas, 17 restricciones validadas y tres triggers activos. | Estado de metadatos reportado; no acredita que se hayan ejercitado las reglas, rechazos o transiciones. |
| Vista pÃºblica | unimarket_public_products pertenece a unimarket_public_reader; expone id, title, description, category, price_amount, condition_description y created_at. Su definiciÃ³n filtra productos disponibles de miembros habilitados. Opciones: security_barrier=true y security_invoker=false. | DefiniciÃ³n y propiedad reportadas; no prueba filtrado real con fixtures, acceso HTTP ni exposiciÃ³n efectiva mediante Data API. |
| Rol lector | NOLOGIN, sin superusuario ni BYPASSRLS. | Atributos reportados; no equivalen a una prueba funcional de RLS. |
| Permisos efectivos | anon solo tiene SELECT efectivo sobre la vista; authenticated tiene los permisos previstos para las tablas. service_role no tiene permisos efectivos sobre estos objetos, aunque BYPASSRLS=true. | Resultado reportado para los objetos inspeccionados y ese momento. BYPASSRLS no concede por sÃ­ solo los privilegios de acceso al objeto; no se usa una clave privilegiada para acreditar el recorrido. |
| Funciones | Las cinco funciones pertenecen a postgres y usan search_path vacÃ­o; muestran el modo de seguridad esperado. guard_product_values es SECURITY INVOKER; is_demo_member, product_owner_is_enabled, guard_request_insert y guard_request_decision son SECURITY DEFINER. Solo is_demo_member y product_owner_is_enabled tienen ejecuciÃ³n concedida a authenticated. | El resumen confirma los atributos esperados, no la ejecuciÃ³n de los cuerpos. No se interpreta como ausencia de derechos administrativos de sus propietarios. |
| Privilegios predeterminados | Los de public continÃºan aplicÃ¡ndose a objetos futuros. | No equivalen a permisos adicionales sobre los objetos actuales ni quedan modificados por sus revocaciones concretas. Revisarlos al crear objetos futuros. |

La candidata local permanece identificada por el SHA-256 ya registrado:
`1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4`.
**La consulta verifica metadatos: no acredita el hash del historial ni el
comportamiento funcional de RLS.** No se infiere equivalencia byte a byte entre
el SQL aplicado y el archivo local por la versiÃ³n del historial.

**T034 permanece pendiente; conteo conservado 48/69**, hasta completar las
pruebas funcionales autorizadas con fixtures sintÃ©ticos. Siguen sin acreditarse
mediante estos metadatos los accesos permitidos/denegados por actor, el filtrado
de productos ocultos o miembros deshabilitados, el aislamiento de solicitudes
y los demÃ¡s casos funcionales previstos. No se prepararon cuentas ni fixtures.

Esta actualizaciÃ³n modifica Ãºnicamente este expediente. MigraciÃ³n, consulta
preparada y tasks.md sin cambios. No se ejecutaron mÃ¡s SQL, conexiones,
operaciones remotas, HTTP, pruebas con escrituras ni limpieza.

## Plan de fixtures/RLS y bloqueo preciso de interfaz â€” 2026-11-27

Trabajo local completado: revisiÃ³n de tasks.md, especificaciÃ³n, contratos UI/HTTP,
modelo y candidata; preparaciÃ³n del [plan mÃ­nimo de cuentas, fixtures, casos y
limpieza](../t034-plan-rls-fixtures.md). **Documento listo para revisiÃ³n, no
aprobaciÃ³n ni ejecuciÃ³n de pruebas.** No se repitieron aplicaciÃ³n o consultas.

El plan propone cinco cuentas nuevas A/B/C/D/E, cuatro membresÃ­as, cuatro
productos y tres solicitudes iniciales; como mÃ¡ximo un producto y una solicitud
adicionales para el preflight. D se deshabilita tras preparar su producto; E no
tiene membresÃ­a. R_H se crea antes de ocultar P_H. Las pruebas usan clave
publicable/JWT reales por actor; la administraciÃ³n de fixtures queda separada.
Incluye permisos/denegaciones por API y Data API, snapshots autorizados antes y
despuÃ©s de negativos y conservaciÃ³n de fixtures para la cadena posterior.

Limpieza propuesta, nunca automÃ¡tica ni ejecutada: claves exactas del manifiesto
de corrida, solicitudesâ†’productosâ†’membresÃ­asâ†’cuentas Auth, con revisiÃ³n de
dependencias/conteos; ninguna eliminaciÃ³n global, CASCADE o cambio de permisos.
No hay claves, datos reales, referencias de proyecto o identificadores de cuentas
en el documento. Faltan aprobaciÃ³n del operador, alcance y ventana de lecturas/
escrituras/limpieza y resultados reales. Las aprobaciones anteriores de aplicaciÃ³n
no autorizan esas operaciones de datos por extensiÃ³n.

Dependencias revisadas:

| Tarea | Estado y criterio concreto aÃºn pendiente |
|---|---|
| T034 | AplicaciÃ³n salida 0 y metadatos reportados; faltan fixtures disponibles, autorizaciÃ³n de pruebas/limpieza revisada y validaciÃ³n funcional previa con actores reales. El plan documental no satisface esa validaciÃ³n. |
| T035 | Depende de T034/T027: falta integraciÃ³n Authâ†’APIâ†’PostgREST, persistencia/ambos desenlaces y cada invÃ¡lido con mensaje mÃ¡s cero registros nuevos. |
| T036 | Depende de T034/T035/T069: falta matriz completa RLS contrastada con API, permisos/denegaciones reales, ocultos/deshabilitados y privacidad. |
| T037 | Depende de T036: faltan tres envÃ­os simultÃ¡neos del mismo intento con una fila, misma clave/otro producto sin sustituciÃ³n, decisiones incompatibles con una transiciÃ³n y reintento histÃ³rico tras ocultar. |
| T038 | T033/T069 completas; bloqueada por T037. Falta la consistencia remota anterior al recorrido E2E con ambos desenlaces, reentradas y aislamiento. |
| T039 | Bloqueada por T038. Falta recorrido real previo; invalidaciÃ³n con cero persistencia, teclado y tamaÃ±os del contrato con evidencia, no solo mocks locales. |

No queda otra tarea de pantallas independiente habilitada: T027â€“T033/T069 ya
estÃ¡n completas localmente; T063 conserva preparaciÃ³n parcial y dependencias
externas reales. No se inventaron pantallas, se repitiÃ³ T069 o se cerraron tareas.

Para no crear el ciclo T034â†’T035â†’T036â†’T034, el plan distingue un **preflight RLS
acotado realizado por operador autorizado como preparaciÃ³n externa de T034** de
la matriz completa T036, que sigue despuÃ©s de T035. No se saltan las guardas del
runner ni se exige cerrar T036 para preparar el entorno. Ninguna fase se ejecutÃ³.

tasks.md solo actualiza el estado reportado y estos bloqueos; conserva todos los
IDs, dependencias y checkboxes. **T034 pendiente; conteo conservado 48/69.** No
se crearon cuentas, membresÃ­as o fixtures, no se escribieron/borraron datos y no
se ejecutaron SQL, HTTP, pruebas ni operaciones remotas. MigraciÃ³n intacta.

## RevisiÃ³n estÃ¡tica del plan RLS/fixtures â€” 2026-11-27

Se contrastÃ³ [el plan](../t034-plan-rls-fixtures.md) con el SQL local de la
candidata cuya aplicaciÃ³n fue reportada, spec.md, contrato HTTP y T034â€“T039.
No se reconsultÃ³ el proyecto ni se dedujo de esta revisiÃ³n una comprobaciÃ³n
independiente del SQL remoto o de su hash en el historial.

Confirmaciones de diseÃ±o: cada cuenta A/B/C/D/E y actor V/I tiene una funciÃ³n
y casos de permiso/denegaciÃ³n; cada producto/solicitud estÃ¡ asociado a casos.
Se cubren catÃ¡logo pÃºblico, membresÃ­a propia/habilitada/deshabilitada/ausente,
autoactivaciÃ³n denegada, acceso por participante, autocompra y decisiones del
vendedor. Se conserva la diferencia entre vista pÃºblica y lectura base propia
de P_H, y la secuencia crear R_H antes de ocultar P_H.

Correcciones limitadas al plan:

- ComparaciÃ³n privada del destino antes de cada futura fase de escritura,
  incluidos Auth y limpieza; solo UniMarket Desarrollo, sin fallback. Alcance
  de lectura sintÃ©tica acotado tambiÃ©n para el listado pÃºblico.
- Tabla de propÃ³sitos/casos por actor y fixture; negativos de decisiÃ³n ajena
  mientras R_A/R_R siguen pending, antes de aceptar/rechazar. DespuÃ©s probar
  repeticiÃ³n compatible sin reescribir fecha y conflicto incompatible.
- F11 distingue reintento secuencial sobre R_N disponible y R_H oculto, nuevo
  intento denegado y clave/otro producto en conflicto. No se confunde con la
  unicidad de INSERT ni con una prueba concurrente.
- Limpieza por IDs conforme a FK RESTRICT: solicitudesâ†’productosâ†’membresÃ­as
  en transacciÃ³n controlada y luego cuentas Auth fuera de ella. Discrepancia,
  fallo de FK/permisos/conteo o resultado incierto obliga a detenerse; no borrar
  mÃ¡s, reintentar ni compensar automÃ¡ticamente. Un fallo de Auth deja estado
  parcial registrado y manifiesto conservado, no una limpieza completa ficticia.
- Se precisan los lÃ­mites de la muestra de validaciÃ³n, el canal de cada prueba
  y las autorizaciones de preparaciÃ³n, lectura/escritura y limpieza por separado.

Casos no cubiertos por este preflight: tres envÃ­os simultÃ¡neos, carrera de dos
decisiones incompatibles (T037), respuesta perdida despuÃ©s de persistir,
participante D de una solicitud propia que luego se deshabilita, matriz completa
de invÃ¡lidos de T035, refrescos/reingresos/logout y E2E/usabilidad de T038/T039.
R_A/R_R quedan resueltas: nuevos pendientes de suites posteriores requieren
otro presupuesto aprobado; no se reabren ni reinician esos estados.

Resultado: **plan documental corregido y listo para revisiÃ³n; sin ejecuciÃ³n ni
aprobaciÃ³n operativa**. No demuestra comportamiento RLS. Solo se modificaron el
plan y este expediente, no tasks.md, migraciÃ³n o consulta preparada. No hubo SQL,
consultas remotas, cuentas/datos nuevos, pruebas, limpieza ni lectura de secretos.
**T034 permanece pendiente; conteo conservado 48/69.**

## Procedimiento propuesto de inspecciÃ³n de T034 â€” solo metadatos

**Referencia vigente para el incremento 20261130000100:**
[procedimiento especÃ­fico de candidata](../t034-inspeccion-candidata.md), hash
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
El procedimiento inferior se conserva como histÃ³rico de la lÃ­nea base; sus
referencias a primera aplicaciÃ³n y 48/69 no sustituyen el estado actual:
F03 failed, corrida blocked y T034 pendiente, 50/69.

**Propuesta para revisiÃ³n, no autorizaciÃ³n de ejecuciÃ³n.** Se limita a metadatos,
definiciones, configuraciÃ³n y permisos. No incluye peticiones HTTP ni lectura
de filas de productos, membresÃ­as, solicitudes o datos de Auth. No autoriza
consultas remotas, dry-run ni aplicaciÃ³n de la candidata. No incluye preparaciÃ³n
de cuentas/fixtures, pruebas con escrituras ni limpieza.

**T034 permanece pendiente y el conteo sigue en 48/69.** Ninguna inspecciÃ³n de
este procedimiento fue ejecutada por Codex en esta actualizaciÃ³n documental;
las observaciones manuales recibidas se distinguen en el apartado anterior.

### 1. Inventario y colisiones

Inspecciones propuestas de catÃ¡logos: esquema y rol lector; tablas, vista e
Ã­ndices; funciones; triggers (distinguiendo internos); restricciones y polÃ­ticas
identificadas junto con su tabla. Revisar Ãºnicamente versiones del historial de
migraciÃ³n, sin consultar cuerpos de sentencias ni filas de negocio.

**Requisitos:** acceso autorizado a catÃ¡logos. Antes de consultar versiones,
confirmar que existen la tabla de historial y su columna version.

**Aceptable:** inventario e historial compatibles con una primera aplicaciÃ³n.

**Detenerse y revisar:** objetos que colisionen con los que pretende crear la
candidata, versiÃ³n ya aplicada o diferencias entre historial e inventario. Una
versiÃ³n registrada no confirma el hash del archivo. Compartir nombre en otra
tabla no implica por sÃ­ solo colisiÃ³n de una restricciÃ³n, polÃ­tica o trigger.

Los objetos nuevos que no existan se registran como **Â«ausente; pendienteÂ»**,
sin crearlos. La ausencia no demuestra cÃ³mo quedarÃ­an despuÃ©s de una aplicaciÃ³n.

### 2. Roles, membresÃ­as y privilegios efectivos

Revisar atributos de unimarket_public_reader; membresÃ­as directas y rutas
indirectas; permisos efectivos por esquema, tabla, columna y funciÃ³n; concesiones
a PUBLIC y privilegios predeterminados del creador, globales y por esquema.
Incluir dueÃ±o/search_path/EXECUTE de las cuatro funciones DEFINER y un INVOKER.

Distinguir pertenencia (MEMBER), privilegios inmediatamente disponibles (USAGE)
y capacidad de asumir el rol (SET). Elegir la consulta compatible con la versiÃ³n:
no usar el argumento SET en versiones que no lo admitan. Las opciones de herencia
y SET por membresÃ­a ausentes en una versiÃ³n no deben interpretarse como false.
Si una capacidad se deduce de reglas de versiÃ³n, identificarla como derivada,
no ensayada; dejar pendiente cualquier contexto de sesiÃ³n no confirmado.

**Requisitos:** versiÃ³n conocida y existencia de los roles, esquemas y relaciones
de cada combinaciÃ³n. Si faltan, registrar **Â«ausente; pendienteÂ»**.

**Aceptable:** atributos limitados, permisos previstos y ninguna vÃ­a no autorizada
para heredar o asumir el lector. Distinguir las capacidades de administradores
de las concedidas a roles de aplicaciÃ³n.

**Detenerse y revisar:** privilegios/membresÃ­as inesperados, acceso anÃ³nimo a
columnas base o CREATE efectivo no previsto. Un SELECT de tabla en false no
descarta SELECT por columna; USAGE=false no implica SET=false. Un REVOKE directo,
NOLOGIN o NOINHERIT no demuestra ausencia de privilegios efectivos. Revisar
expresamente posibles permisos de PUBLIC y privilegios predeterminados; la
ausencia de filas de configuraciÃ³n predeterminada no elimina los valores
predeterminados incorporados de PostgreSQL.

### 3. Data API: configuraciÃ³n y permisos, sin peticiones HTTP

**Objetivo:** comprobar Ãºnicamente si configuraciÃ³n y permisos declarados son
compatibles con la exposiciÃ³n prevista. Revisar en la configuraciÃ³n del proyecto
los esquemas expuestos y, mediante metadatos autorizados, lo siguiente:

- Data API habilitada segÃºn el diseÃ±o; esquema de la vista expuesto y
  unimarket_private fuera de los esquemas expuestos.
- Existencia y tipo de unimarket_public_products, sus siete columnas, propietario,
  opciones de seguridad y definiciÃ³n.
- USAGE del esquema y SELECT efectivo de anon sobre la vista.
- Ausencia de SELECT efectivo, incluso por columnas, sobre productos, membresÃ­as
  y solicitudes; ausencia de permisos anÃ³nimos de escritura.
- Configuraciones adicionales que puedan alterar el acceso esperado. No asumir
  que el TOML local o la configuraciÃ³n de la sesiÃ³n SQL describe el servicio real.

**Requisitos:** proyecto identificado y acceso autorizado a su configuraciÃ³n;
existencia del rol y objeto de cada comprobaciÃ³n. Si no se puede revisar la
configuraciÃ³n, registrar Â«configuraciÃ³n pendienteÂ». Si falta un objeto, registrar
**Â«ausente; pendienteÂ»**, no permiso denegado confirmado.

**Aceptable:** configuraciÃ³n y permisos compatibles con la candidata.

**Detenerse y revisar:** esquema privado expuesto, columnas adicionales, dueÃ±o
inesperado, acceso anÃ³nimo a bases o configuraciÃ³n desconocida.

**LÃ­mite:** exponer public no basta para afirmar accesibilidad. Estas inspecciones
no prueban accesibilidad HTTP, comportamiento de Data API ni filtrado de filas.

**Retirado el anterior apartado 3.3 de peticiones HTTP.** Las pruebas HTTP de
Data API requieren autorizaciÃ³n posterior y un alcance definido: entorno,
identidades, datos permitidos, solicitudes concretas y evidencia que podrÃ¡
conservarse. No forman parte de esta propuesta; no se incluyen rutas GET ni
pasos de autenticaciÃ³n o lectura de claves.

### 4. Propietarios, RLS y polÃ­ticas

Inspeccionar metadatos de propietarios, RLS y polÃ­ticas, y la definiciÃ³n y
columnas de la vista, sin consultar sus filas.

**Requisitos:** existencia de las relaciones. Si aÃºn no existen, registrar
**Â«ausente; pendienteÂ»**; no crearlas para completar la revisiÃ³n.

**Aceptable como definiciÃ³n:** RLS activa en las bases; dueÃ±o de vista distinto
de sus dueÃ±os; siete campos exactos; filtros de disponibilidad y propietario
habilitado; opciones security_invoker=false y security_barrier=true previstas.

**Detenerse y revisar:** dueÃ±o que pueda omitir RLS, filtros incompletos, campos
privados o polÃ­ticas inesperadas. Objeto con el nombre de la vista pero otro
tipo es una colisiÃ³n. Tabla existente sin polÃ­ticas requiere contraste con la
candidata. Una barrera de seguridad no sustituye permisos efectivos ni demuestra
que el filtrado funcione con identidades reales.

### 5. Condiciones comunes y registro

- Confirmar primero proyecto dedicado, versiÃ³n PostgreSQL e identidad real del
  migrador. El rol de SQL Editor puede diferir del migrador previsto.
- Revisar por metadatos su capacidad autorizada para los pasos de la candidata,
  incluida la transferencia de la vista y retirada de privilegios temporales.
  No intentar operaciones para demostrar capacidad ni sustituir el dueÃ±o por
  otro que omita RLS. Falta de capacidad o identidad dudosa obliga a revisar.
- No consultar filas de negocio, datos de Auth ni cuerpos de historial; no leer
  archivos .env, claves u otros secretos.
- No crear objetos para inspeccionarlos ni tratar resultados vacÃ­os como prueba
  de ausencia de permisos. No confundir ACL nula con Â«ningÃºn permisoÂ».
- Registrar cada comprobaciÃ³n como confirmada en metadatos, ausente, discrepante
  o pendiente, sin datos privados ni respuestas completas innecesarias.
- La disponibilidad del esquema requiere evidencia externa de la revisiÃ³n exacta;
  no se infiere de SQL en Git o de un dry-run anterior. Este procedimiento no
  aplica SQL ni acredita persistencia real.
- No interpretar esta propuesta o sus futuros resultados como aprobaciÃ³n del
  dry-run, de la aplicaciÃ³n o de T034.

Los fixtures y pruebas del apartado siguiente permanecen fuera del alcance de
esta propuesta y requieren sus autorizaciones separadas.

## Fixtures y condiciones de futuras pruebas

Pendientes de preparaciÃ³n por operador autorizado y de evidencia recibida:

- Cuentas sintÃ©ticas A/B/C y membresÃ­as habilitadas; actores sin habilitaciÃ³n y
  deshabilitados para negativos. No reutilizar informaciÃ³n personal real.
- Productos disponibles, ocultos y de oferente deshabilitado; solicitudes con
  ambos desenlaces para comprobar privacidad y estados persistidos.
- Solicitud propia creada **antes** de ocultar su producto, evidencia de ese
  orden y clave de intento disponible privadamente al comprador habilitado.
- Aislamiento sin escrituras concurrentes para comparar snapshots, permiso
  explÃ­cito de escrituras de prueba y procedimiento de limpieza revisado.

No se crearon cuentas/membresÃ­as/fixtures, escribieron datos ni limpiÃ³ nada en
este turno. ContraseÃ±as, JWT y referencias privadas quedan fuera del expediente.

## DecisiÃ³n humana y autorizaciones pendientes

Revisor y decisiÃ³n sobre este hash: **pendientes, sin nombre/firma inventados**.
La revisiÃ³n debe aceptar, rechazar o pedir correcciones de la vista/roles/RLS/ACL,
su compatibilidad y el plan de prueba, registrando lÃ­mites y faltantes.

Se requieren autorizaciones separadas para:

1. Inspecciones remotas necesarias y nuevo dry-run del hash exacto. No autorizados
   ni ejecutados por esta preparaciÃ³n documental.
2. EjecuciÃ³n de pruebas SQL de la candidata, incluso PGlite local si se solicita;
   una prueba local no sustituye la verificaciÃ³n del destino.
3. Cualquier aplicaciÃ³n remota o preparaciÃ³n de cuentas/membresÃ­as/fixtures por
   operador, y las posteriores escrituras de pruebas/limpieza. Revisar esquema y
   resultados antes de aplicar; dry-run no concede permiso de aplicaciÃ³n.

T006 aprobÃ³ polÃ­ticas, no esta aplicaciÃ³n ni los permisos efectivos del destino.
El proyecto base dedicado puede mostrar etiqueta production en Supabase sin
cambiar su dedicaciÃ³n a desarrollo ni UNIMARKET_TARGET=development. Confirmar
privadamente el destino; no usar otra instancia ni imprimir identificadores.

## Estado de la puerta

Se realizaron lecturas y hash locales y se actualizÃ³ este expediente; el ajuste
local posterior de membresÃ­a/ACL de la candidata se registra arriba.
Sin lectura de .env/!.env.example, CLI, conexiones, dry-run, ejecuciÃ³n SQL,
pruebas con escrituras o limpieza. Candidata editada solo como texto, no ejecutada;
tasks.md y la evidencia histÃ³rica T069 conservados intactos.
T034 queda pendiente; no se desbloquean suites remotas por esta documentaciÃ³n.

T035â€“T039, T051/T054, carga y entrega conservan sus dependencias y permisos.
Contratos sustituidos no acreditan persistencia real.


## AutorizaciÃ³n F01â€“F11 y comprobaciÃ³n previa local â€” 2026-11-27

InstrucciÃ³n expresa del solicitante: ejecutar Ãºnicamente el plan funcional
F01â€“F11 en UniMarket Desarrollo, con cinco cuentas sintÃ©ticas, cuatro membresÃ­as,
cuatro productos y tres solicitudes iniciales, cambios estrictamente necesarios
para los casos y limpieza final por el manifiesto respetando dependencias.
P_N/R_N se limitan al presupuesto mÃ¡ximo del plan; no amplÃ­a pruebas de carga,
concurrencia, E2E ni otros objetos. Confirmar el destino antes de cada fase con
escrituras, detener ante discrepancias/conteos inesperados/fallo de limpieza y
conservar el manifiesto si queda limpieza parcial. AutorizaciÃ³n recibida no
significa ejecuciÃ³n ni Ã©xito de los casos.

### Capacidades e insumos realmente comprobados

Solo inspecciÃ³n de archivos del plan/helpers y existencia de herramientas:

- No hay herramienta conectada de Supabase expuesta en esta sesiÃ³n.
- Los launchers locales de Supabase existen; el ejecutable del paquete
  @supabase/cli-windows-x64 estÃ¡ presente, versiÃ³n de paquete 3.4.0. No se ejecutÃ³
  la CLI, ni siquiera para verificar sesiÃ³n; su acceso remoto no se deduce de
  que el binario exista. No hay comando global en PATH.
- La comprobaciÃ³n inicial de una ruta antigua node_modules/supabase/bin no
  encontrÃ³ binario; eso **no** significa que falte la CLI. Se revisÃ³ la resoluciÃ³n
  del helper y se confirmÃ³ su ruta empaquetada correcta sin ejecutarlo.
- En el proceso actual no estÃ¡n disponibles SUPABASE_PROJECT_ID,
  UNIMARKET_TARGET, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD, SUPABASE_URL ni
  SUPABASE_PUBLISHABLE_KEY. Se comprobaron Ãºnicamente presencia/ausencia; no se
  muestran ni guardan valores. No se leyÃ³ .env ni el literal protegido.
- No existe tests/integration en el repositorio actual; no hay allÃ­ una suite
  F01â€“F11 ejecutable que permita suplir el acceso faltante. No se usa el helper
  de aplicaciÃ³n o dry-run para preparar datos ni se salta el runner de T034.
- SHA-256 local de la candidata intacta:
  1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

**Bloqueo previo de destino/acceso:** con estos insumos no es posible comparar
privadamente el proyecto aprobado con el destino de Auth/Data API/backend ni
establecer el canal administrativo separado que prepara membresÃ­as/cuentas y
limpia. No se intenta inferir credenciales de una sesiÃ³n de Dashboard, leer
archivos privados ni reutilizar valores de otras sesiones. La autorizaciÃ³n estÃ¡
otorgada; falta habilitar el acceso seguro del proceso que ejecutarÃ¡ la corrida.

### Resultados reales de esta intervenciÃ³n

| Fase/casos | Estado observado |
|---|---|
| ConfirmaciÃ³n de destino en el proceso | Bloqueada: configuraciÃ³n operativa ausente, sin consulta remota |
| PreparaciÃ³n de cuentas/membresÃ­as/productos/solicitudes | No iniciada; cero objetos/datos creados por esta intervenciÃ³n |
| F01â€“F11 | **No ejecutados**, sin resultados de permiso/denegaciÃ³n que registrar |
| Manifiesto de ejecuciÃ³n | No creado; ninguna escritura iniciada ni IDs de corrida obtenidos |
| Limpieza | No iniciada, no corresponde a esta intervenciÃ³n sin escrituras |

No se ejecutaron conexiones, peticiones HTTP, SQL, dry-run, aplicaciÃ³n,
creaciÃ³n de cuentas/fixtures, carga, concurrencia, E2E ni limpieza. No hay logs
remotos, referencias, IDs, datos personales o credenciales en esta evidencia.

### Paso necesario para continuar y efecto de la limpieza autorizada

Se necesita un proceso de ejecuciÃ³n con variables operativas temporales y acceso
administrativo seguro al proyecto confirmado; los secretos se introducen mediante
solicitudes ocultas en ese proceso, sin archivos, historial o logs y se eliminan
al terminar. No pegarlos en el chat ni suponer que los introducidos en otra
PowerShell se heredan automÃ¡ticamente en Codex. Antes de escribir debe ser
posible comparar destino de cada canal y mantener el manifiesto privado de IDs
sin secretos, con operaciones verificadas una a una y sin reintentos ciegos.
No hace falta reiterar la autorizaciÃ³n ya otorgada para el alcance F01â€“F11.

La limpieza final solicitada sustituye la propuesta inicial de conservar R_H y
el resto para T035â€“T039. Si se ejecutan y eliminan todos los fixtures, faltarÃ¡ de
nuevo su disponibilidad para esas suites: se requerirÃ¡ otra preparaciÃ³n acotada,
no reutilizar un entorno vacÃ­o como si estuviera listo. Este lÃ­mite se registra
sin ampliar cuentas, presupuesto ni retener datos contra la instrucciÃ³n actual.

**T034 continÃºa pendiente; 50/69 completas.** Solo se registra autorizaciÃ³n y
bloqueo previo; ningÃºn caso ni tarea se marca superado por preparaciÃ³n documental.


## RevisiÃ³n del ejecutor y lanzador temporal â€” 2026-11-27

Se conserva la autorizaciÃ³n existente de F01â€“F11/preparaciÃ³n/limpieza por IDs,
sin solicitarla otra vez. La revisiÃ³n de package.json, run-tests.mjs,
test-environment.mjs y archivos ejecutables locales confirma que **no existe
un ejecutor dedicado F01â€“F11**. Solo hay plan documental, suites unitarias y un
runner general integration-remote que busca tests/integration inexistente y
exige T034 completa. No ejecutarlo ni alterar checkboxes para forzarlo.

Se corrige el diagnÃ³stico anterior: la presencia/ausencia de las seis variables
no determina los requisitos de un ejecutor inexistente. El runner general
valida UNIMARKET_ALLOW_REMOTE_TESTS, UNIMARKET_TARGET y UNIMARKET_E2E_BASE_URL;
transfiere configuraciÃ³n pÃºblica y entradas de prueba. No exige PROJECT_ID,
ACCESS_TOKEN y DB_PASSWORD como aquel listado sugerÃ­a. Estos Ãºltimos son de
helpers CLI/migraciÃ³n y no se trasladan automÃ¡ticamente al preflight funcional.
El canal administrativo y las entradas exactas F01â€“F11 quedan por implementar y
revisar; no se inventa una clave privilegiada ni se pide por el chat.

Trabajo local: scripts/t034-manual.ps1 y tests/t034-launcher.test.ps1, mÃ¡s
[procedimiento de ejecuciÃ³n/bloqueo](../t034-ejecucion-manual.md) y actualizaciÃ³n
del plan. El lanzador necesita ejecutor exclusivo y contrato local revisado con
hash, scope F01â€“F11, guardas de destino y lista efectiva de variables. Ninguno
se crea ficticiamente como si fuera una suite funcional. Antes de existir,
para sin prompts, procesos de prueba o acceso remoto. Cuando exista, pide solo
las entradas declaradas mediante Read-Host -AsSecureString, compara en privado
URL/ref confirmado y opcional PROJECT_ID, y pasa valores al hijo con entorno
mÃ­nimo, modo process/development y telemetrÃ­a desactivada. Esto no sustituye la
verificaciÃ³n de destino por cada fase que debe implementar el ejecutor.

No escribe credenciales en archivos, argumentos o entorno padre; vacÃ­a entradas
y entorno hijo en finally. Captura streams en memoria y muestra solo campos
sanitizados, sin reintentos automÃ¡ticos. No inicia ningÃºn helper SQL/dry-run ni
lanzador genÃ©rico de otras tareas. No se agregan dependencias ni se usa .env.

Resultados locales reales:

| Comando | Resultado |
|---|---|
| pwsh -NoProfile -File tests/t034-launcher.test.ps1 | Salida 0, 20 comprobaciones con procesos/datos ficticios locales; sin SDK, SQL o red |
| pwsh -NoProfile -File scripts/t034-manual.ps1 -CheckOnly | **Salida 2**, etapa=local_preflight, categoria=executor_missing; no pidiÃ³ entradas |

Una invocaciÃ³n inicial mediante & desde un shell envolvente mostrÃ³ el diagnÃ³stico
interno salida=2 y el wrapper reportÃ³ 1; la invocaciÃ³n independiente -File y
propagaciÃ³n explÃ­cita de LASTEXITCODE confirmaron el cÃ³digo 2 indicado arriba.
No se interpreta ese wrapper como intento remoto fallido.

Las pruebas locales verifican contrato/hash, Ã¡mbito, nombres permitidos, destino
inconsistente, aislamiento y retirada de variables, salida privada descartada,
fallo de proceso y limpieza parcial **simulados**. No aprueban F01â€“F11, RLS ni
limpieza remota. Archivos temporales unitarios retirados solo del directorio
local Ãºnico de esos tests; ningÃºn manifiesto/dato/cuenta remotos tocados.

Siguiente paso local concreto: implementar el ejecutor dedicado a partir del
plan, con administraciÃ³n separada del actor comercial, presupuestos/manifiesto,
aserciones/snapshots y limpieza por claves exactas. DespuÃ©s se determinarÃ¡n las
credenciales necesarias y su obtenciÃ³n segura; no instalar CLI de nuevo ni
repetir migraciÃ³n. Se mantiene la limpieza final autorizada y el lÃ­mite de no
suponer fixtures disponibles despuÃ©s para T035â€“T039.

F01â€“F11 no ejecutados, sin confirmaciÃ³n nueva de destino/sesiÃ³n ni conexiones,
SQL, dry-run, aprovisionamiento o limpieza remota. Sin valores, referencias,
IDs o credenciales guardados. **T034 pendiente, 50/69; ningÃºn checkbox cambia.**


## ImplementaciÃ³n completa del ejecutor local F01â€“F11 â€” 2026-11-27

Alcance: implementar y verificar localmente, **sin ejecutar F01â€“F11 en Supabase**.
La autorizaciÃ³n de preparaciÃ³n/pruebas/limpieza ya existe y no se vuelve a pedir.
Se revisaron la candidata Ã­ntegra, el plan, composiciÃ³n y rutas/casos reales de
usuarios, catÃ¡logo y solicitudes. No se aplicÃ³ ni modificÃ³ la candidata.

### Artefactos entregados

- scripts/t034-rls-preflight.mjs: orquestaciÃ³n exclusiva F01â€“F11, fases y paradas.
- scripts/t034/transport.mjs: canales administrativo, Auth, Data API y API Ãºnica;
  empaquetado de composiciÃ³n real con configuraciÃ³n en memoria y puerto loopback
  efÃ­mero para la corrida futura. No se usÃ³ su listener en estas verificaciones.
- scripts/t034/sql.mjs: Ãºnicamente SQL fijo de preparaciÃ³n/cambios/inspecciÃ³n
  acotada y limpieza por UUID; generado/revisado como texto, no ejecutado.
- scripts/t034/journal.mjs: manifiesto privado, proyecciÃ³n sin secretos/datos
  personales, intenciÃ³n antes de escribir, estados/IDs/canales, lock por hash de
  proyecto y conservaciÃ³n tras fallos. No existe manifiesto de una corrida real.
- scripts/t034-rls-preflight.contract.json: revisiÃ³n tÃ©cnica local y hashes del
  ejecutor mÃ¡s 41 archivos relacionados; no equivale a aprobaciÃ³n humana de RLS.
- scripts/t034-manual.ps1: entradas ocultas mÃ­nimas, verificaciÃ³n/hash y entorno
  del hijo aislado. El flag fijo --execute-f01-f11 limita la entrada CLI dedicada;
  no se invocan otras suites, migraciones o helpers de aplicaciÃ³n/dry-run.
- tests/t034-preflight.test.mjs y tests/t034-launcher.test.ps1: dobles y pruebas
  locales, sin credenciales reales ni red. Procedimiento actualizado en
  [t034-ejecucion-manual.md](../t034-ejecucion-manual.md).

### Entradas realmente consumidas

Solo se solicitan SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY y SUPABASE_ACCESS_TOKEN,
ademÃ¡s de la referencia confirmada privadamente contra Dashboard. Esta Ãºltima
se transfiere como UNIMARKET_CONFIRMED_PROJECT_REF; el lanzador fija marcadores
de development/process y telemetrÃ­a desactivada solo en el hijo. No usa CLI,
SUPABASE_DB_PASSWORD, DATABASE_URL, SUPABASE_PROJECT_ID ni un backend ya iniciado.
No lee .env/!.env.example, ni sesiÃ³n CLI, ni pide valores por el chat.

El PAT consulta el proyecto por ref explÃ­cito y administra solo preparaciÃ³n y
limpieza. Obtiene una clave administrativa existente en memoria para Admin Auth,
exclusivamente para las cinco cuentas; no la usa en Data API comercial, no crea
ni rota claves y no la guarda. Hace falta permiso de Project Settings Read,
Database Read-write, API Keys Read y API Key Secrets Read del proyecto dedicado;
si falta, el cÃ³digo se detiene sin fallback ni cambios de permisos.

Credenciales comerciales: clave publicable sin JWT para V y JWT propios para
A/B/C/D/E; I usa una credencial invÃ¡lida de prueba. La instancia de API recibe
Ãºnicamente configuraciÃ³n pÃºblica y transporte SDK limitado al origen confirmado,
con cachÃ© de aplicaciÃ³n desactivada para estas comprobaciones. Dominio/capas,
ocho mÃ³dulos y backend del proyecto se conservan; no se implementan pantallas.

### Cobertura implementada y lÃ­mites

| Caso | Aserciones implementadas, pendientes de ejecuciÃ³n real |
|---|---|
| F01 | Identidad Auth, sesiÃ³n habilitada/no habilitada, D con JWT anterior al cambio y E sin membresÃ­a; ausencia/JWT invÃ¡lido y denegaciÃ³n de rutas privadas |
| F02 | V/A/B/C/D/E: vista con siete campos, P_A/P_B presentes, P_H/P_D ausentes; HEAD sin filas y conjunto permitido antes de listado/detalle API |
| F03 | V no lee bases ni columnas conocidas; POST/PATCH/DELETE de bases y vista denegados, con snapshots pertinentes antes/despuÃ©s |
| F04 | MembresÃ­a propia y ausencia de E; lectura ajena vacÃ­a y alta/autoactivaciÃ³n/cambio enabled rechazados |
| F05 | Productos disponibles de habilitados, P_H base solo para A; D/E sin lectura base, vista pÃºblica separada |
| F06 | P_N positivo por Data API, metadatos derivados; D/E y columnas protegidas (incluye image_paths) denegados por ambos canales; no UPDATE/DELETE de producto |
| F07 | 1.23 en fixtures iniciales; P_N con 1.230 normalizado a 1.23. Negativos 1.231, negativos y blancos/vacÃ­os de los cuatro textos por ambos canales, error/campo y ausencia de efectos |
| F08 | R_N pending por B; autocompra, oculto/deshabilitado, D/E, partes/IDs/estado/fechas falsificados denegados |
| F09 | Detalle histÃ³rico R_A/R_R/R_H, privacidad de tercero/D/E y listas enviadas/recibidas; 404 uniforme de ajeno/inexistente para C |
| F10 | Negativos antes de resolver; A acepta/rechaza, repite sin reescribir fechas/partes, conflicto incompatible; no reapertura/cambios protegidos/borrado |
| F11 | Reintentos secuenciales R_N/R_H con mismo resultado, cero filas nuevas; clave nueva sobre oculto denegada y misma clave/otro producto en conflicto |

La preparaciÃ³n limita a cinco usuarios nuevos, cuatro membresÃ­as, cuatro
productos/tres solicitudes iniciales y como mÃ¡ximo P_N/R_N. Exige tablas de
negocio vacÃ­as (solo conteos), vista pÃºblica accesible/vacÃ­a y cinco IDs Auth
preasignados ausentes antes de crear. Verifica destino activo/nombre/ref antes
de cada fase; se detiene ante cualquier conteo/estado/resultado incierto.
No reutiliza datos ni limpia un entorno previo para que pase la guarda.

La identidad real de los casos se evalÃºa con sus JWT/anon. Snapshots de negativos
se leen por los actores de prueba. El inventario administrativo solo se usa en
preparaciÃ³n y como guarda de limpieza, nunca como prueba RLS: comprueba tambiÃ©n
filas invisibles a actores deshabilitados. Los casos permanecen observed hasta
superar esa Ãºltima comprobaciÃ³n de efectos y conjuntos; no se declaran passed
antes. Una transacciÃ³n con conteos/FK/conjuntos exactos elimina solo solicitudes,
productos y membresÃ­as del manifiesto. DespuÃ©s, cada cuenta se elimina por ID
mediante Admin Auth y se confirma 404. Si falla una, no continÃºa con las demÃ¡s.

No hay limpieza automÃ¡tica tras fallo de preparaciÃ³n/prueba ni reintentos de
escritura a ciegas. Un fallo o resultado incierto conserva pending/IDs/intentos
y lock local; pending_manifest bloquea una nueva corrida sobre ese estado.
El lock solo se libera despuÃ©s de guardar limpieza completa verificada.

El procedimiento incluye las limitaciones reales: endpoint Management de SQL
experimental aÃºn sin comprobar en este proyecto; ventana exclusiva y listado
pÃºblico condicionados a datos sintÃ©ticos; sin prueba de concurrencia global,
capacidad, carga, E2E ni matriz completa T035/T036. La limpieza final elimina
la disponibilidad posterior de esos fixtures; T034 no se cierra automÃ¡ticamente.

### Verificaciones ejecutadas y resultados reales

| Comando / revisiÃ³n | Resultado local |
|---|---|
| node --test --test-reporter=spec tests/t034-preflight.test.mjs | **21 tests correctos, 0 fallos, salida 0**; fetch global bloqueado, dobles independientes, SDK Admin con respuestas simuladas, SQL solo texto |
| pwsh -NoProfile -File tests/t034-launcher.test.ps1 | **23 controles correctos, salida 0**; procesos y temporales exclusivamente de prueba local |
| pwsh -NoProfile -NonInteractive -File scripts/t034-manual.ps1 -CheckOnly | **ready_for_inputs, salida 0**, sin prompts, sin proceso funcional ni conexiones |

Hubo un fallo inicial exclusivamente local: al probar un mÃ©todo administrativo
fuera de fase, el constructor SQL validaba antes el manifiesto incompleto y daba
manifest_invalid en lugar de execution_failed. Se adelantÃ³ adminOnly a esos
mÃ©todos; la repeticiÃ³n pasÃ³. No fue un fallo SQL remoto ni se ejecutÃ³ SQL.
Las ampliaciones posteriores y el contrato final superaron las verificaciones
anteriores. El test de empaquetado no inicia Express ni llama a Supabase.

RevisiÃ³n tÃ©cnica basada en fuente instalada y documentaciÃ³n oficial consultada:
[Get project](https://supabase.com/docs/reference/api/v1-get-project),
[Get project API keys](https://supabase.com/docs/reference/api/v1-get-project-api-keys),
[Run a query](https://supabase.com/docs/reference/api/v1-run-a-query),
[Admin createUser](https://supabase.com/docs/reference/javascript/auth-admin-createuser),
[Admin deleteUser](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser),
[PAT y permisos](https://supabase.com/docs/guides/platform/personal-access-tokens).
Es consulta documental pÃºblica, no acceso a ningÃºn proyecto ni prueba de
compatibilidad del canal administrativo en UniMarket Desarrollo.

### Estado final de esta entrega

Ejecutor implementado; bloqueo anterior executor_missing superado localmente.
No se ejecutaron F01â€“F11 en Supabase, consultas de proyecto, SQL, dry-run,
preparaciÃ³n/limpieza remotas, carga, concurrencia o E2E. No se crearon cuentas
ni fixtures reales. Ãšnicamente se retiraron temporales propios de tests locales.
No se agregaron paquetes ni se modificaron fuentes comerciales o la migraciÃ³n.

**T034 pendiente; 50/69 completas.** No se declara aprobado RLS ni se habilitan
T035â€“T039 por pruebas con dobles. Siguiente comando posterior, Ãºnicamente cuando
la operadora decida iniciar la corrida ya autorizada:

pwsh -NoProfile -File scripts/t034-manual.ps1

La candidata conserva SHA-256:
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.


## InvestigaciÃ³n local de execution_failed â€” 2026-11-27

Solicitud: inspecciÃ³n local, sin repetir el lanzador funcional ni conectar,
consultar/escribir o limpiar en Supabase. Solo se permite -CheckOnly y pruebas
locales. No se lee .env, tokens, claves ni historial/transcripts que puedan
contenerlos; no se buscan credenciales de la sesiÃ³n operadora.

### Artefactos y hechos observados

Se localizÃ³ una corrida conservada y su lock en el temporal de la sesiÃ³n.
Se leyeron estados y estructura, sin mostrar referencias, IDs o rutas privadas.
El lock corresponde al manifiesto (alias de corrida y directorio coincidentes).
En el directorio solo estaba manifest.json: sin api.mjs, manifest.next ni logs.

| Dato del manifiesto conservado | Observado |
|---|---|
| phase / outcome | preparation / failed |
| cleanup / pending | not_started / null |
| Cuentas | Cinco planned; ninguna inflight/created |
| MembresÃ­as / productos / solicitudes registrados | 0 / 0 / 0 |
| F01â€“F11 | Todos not_run, cero checks |
| DiagnÃ³stico de paso/HTTP/red | Ausente en ese formato anterior |
| Bundle de la API | Ausente |

No se confunden esos ceros con una consulta a la base: son los contadores de la
corrida, no prueba de que el proyecto estÃ© vacÃ­o. SegÃºn el orden del ejecutor,
no se alcanzÃ³ la intenciÃ³n persistida account_A ni las escrituras de preparaciÃ³n
de cuentas/fixtures. Tampoco se registrÃ³ ejecuciÃ³n de F01â€“F11 o limpieza.
No se verificÃ³ estado remoto de manera nueva.

### Hasta dÃ³nde puede determinarse el fallo antiguo

La versiÃ³n inspeccionada ejecutaba, antes de entrar al bucle de cuentas:

1. Guardar fase preparation y verificar destino por Management API.
2. Comprobar conteos iniciales con SQL read_only, acceso pÃºblico HEAD,
   bÃºsqueda de clave Admin Auth y ausencia de los cinco IDs planificados.
3. Empaquetar, escribir e importar la API local y abrir su listener.

La ausencia de api.mjs acota el fallo a los pasos anteriores a la escritura
correcta de ese bundle (incluye red/HTTP de esas lecturas y build/escritura
local). No puede atribuirse a creaciÃ³n de usuarios ni a un caso F01â€“F11.
Una posible falla local al guardar estado tampoco se puede excluir con el
formato antiguo. La comparaciÃ³n local de entradas/hash y creaciÃ³n del manifiesto
ocurren antes de este bloque; no acreditan destino/sesiÃ³n remotos.

**No se puede recuperar el subpaso exacto ni afirmar si se invocÃ³ fetch o se
recibiÃ³ respuesta HTTP.** El manifiesto no los guardaba y los streams del hijo
se capturaban en memoria sin persistirlos. El cÃ³digo ya intentaba llamadas
remotas en este tramo; que existiera el manifiesto no demuestra que salieran,
que la conexiÃ³n se estableciera o que el proyecto respondiera. No se inventa
401/403, permisos faltantes, error TLS, conectividad o fallo esbuild concreto.

### DiagnÃ³stico corregido, sin cambiar la lÃ³gica funcional

Antes, requestJson eliminaba la causa del error y management convertÃ­a todos
los estados HTTP no satisfactorios en execution_failed. El paso y estado no
llegaban al manifiesto ni al resultado filtrado de PowerShell.

Ahora se instrumentan pasos fijos target_project, initial_counts, public_head,
admin_keys, admin_auth_probe, api_bundle, api_artifact_write, api_import y
api_listen, ademÃ¡s del resto de fases. En futuras corridas se persiste solo una
proyecciÃ³n segura diagnostic: step, category, code permitido, httpStatus numÃ©rico,
fetchCalls y responses. TambiÃ©n se incluye en el resultado filtrado del lanzador.

Se distinguen autenticaciÃ³n/HTTP 401, permisos/403, endpoint/404, cuota/429,
proveedor/5xx, DNS, conexiÃ³n, timeout, TLS, peticiÃ³n local invÃ¡lida, permisos de
proceso/archivo, build, importaciÃ³n, listen y JSON invÃ¡lido. Se conserva una causa
precisa que el SDK envolviese en otro error genÃ©rico. No se inspeccionan ni
registran mensajes libres, stack, URL, ref, headers, SQL o cuerpos de respuesta.
CÃ³digos desconocidos se descartan y se mantiene categorÃ­a genÃ©rica.

fetchCalls cuenta invocaciones instrumentadas de fetch, no prueba de conexiÃ³n
TCP o peticiÃ³n recibida por el servidor; puede fallar validaciÃ³n/TLS antes de
transmitir. responses cuenta respuestas HTTP observadas. Un paso in_progress
persistido antes de la operaciÃ³n no prueba que esta haya llegado a invocarse si
el proceso se interrumpe. En fase funcional api_request incluye loopback: no
interpretarlo como un contador global de trÃ¡fico remoto.

No se aÃ±adiÃ³ diagnÃ³stico retroactivo al manifiesto antiguo, ni se alterÃ³ su lock.
Se actualizaron Ãºnicamente cÃ³digo, contrato de hashes, tests y documentaciÃ³n de
la investigaciÃ³n. La candidata y SQL de preparaciÃ³n/limpieza siguen sin cambios.

### Comprobaciones locales efectivamente ejecutadas

| ComprobaciÃ³n | Resultado |
|---|---|
| -CheckOnly antes de cambios | ready_for_inputs, salida 0; archivos/prerrequisitos correctos, sin entradas/red |
| node --test --test-reporter=spec tests/t034-diagnostics.test.mjs | 22 pruebas correctas, salida 0; fetch real bloqueado, escenarios de error exclusivamente en memoria |
| pwsh -NoProfile -NonInteractive -File tests/t034-diagnostics.test.ps1 | 10 controles de sanitizaciÃ³n correctos, salida 0; sin procesos funcionales ni archivos de prueba |
| Dos tests seleccionados HTTP con dobles y composiciÃ³n empaquetada | 2 correctos, salida 0; empaquetado en memoria, sin listener ni persistencia |
| -CheckOnly con cÃ³digo/contrato actualizados | ready_for_inputs, salida 0; ningÃºn prompt ni ejecuciÃ³n funcional |

No se repitieron F01â€“F11 reales, suites remotas, SQL/PGlite, k6 o E2E. No se
crearon ni eliminaron cuentas, filas, manifiestos o locks de corridas. El test
que prueba limpieza de temporales no se ejecutÃ³ en esta investigaciÃ³n. Los
hashes de los dos artefactos conservados se compararon antes/despuÃ©s: idÃ©nticos.

### Antes de un prÃ³ximo intento

- El diagnÃ³stico concreto del intento anterior es irrecuperable con lo guardado;
  no cambiar credenciales, ACL, exposiciÃ³n o TLS basÃ¡ndose en una suposiciÃ³n.
- -CheckOnly confirma integridad local, no acceso del token o conectividad en la
  sesiÃ³n operadora. El build pasÃ³ en este proceso; no prueba permisos de aquella
  sesiÃ³n ni elimina las demÃ¡s causas posibles.
- Conservar el manifiesto y lock actuales. Un nuevo lanzamiento encontrarÃ¡
  pending_manifest antes de conectar. Resolver ese bloqueo requiere revisar la
  corrida y decidir explÃ­citamente su tratamiento local; no se retira ni limpia
  nada bajo la instrucciÃ³n actual. No omitir la guarda para intentar otra vez.
- Si posteriormente se permite un Ãºnico nuevo intento tras resolver ese estado,
  usar el cÃ³digo actualizado y la salida segura: target_project+authentication/
  permissions dirige a acceso/Project Settings del PAT; initial_counts+permissions
  a Database; admin_keys+permissions a API Keys/API Key Secrets; public_head a
  exposiciÃ³n/ACL; tls/dns/connectivity a la red/certificados de Node; api_bundle+
  local_permissions/build_failure a esbuild/permisos locales. Son pasos de
  resoluciÃ³n condicionales, no causas demostradas ahora. No desactivar TLS ni
  ampliar permisos automÃ¡ticamente.

**T034 pendiente, 50/69.** La autorizaciÃ³n funcional existente no se vuelve a
pedir ni se usa en esta investigaciÃ³n para ejecutar operaciones remotas.


## ReconciliaciÃ³n local autorizada: aborted_prewrite â€” 2026-11-27

El solicitante autorizÃ³ expresamente reconciliar la corrida conservada solo si
se cumplen todas sus condiciones, guardar copia Ã­ntegra original y liberar solo
su lock. No se autorizaron consultas, escrituras o limpieza remotas ni inicio
automÃ¡tico de una nueva corrida.

### Verificaciones anteriores a cualquier modificaciÃ³n

Todas correctas: el lock referencia el mismo run/directorio del manifiesto;
fase preparation, outcome failed y cleanup not_started; exactamente A/B/C/D/E
presentes y planned, ninguna inflight/created; cero membresÃ­as/productos/
solicitudes, cero intentos y recursos inesperados; F01â€“F11 not_run, cero checks
y pending=null. No existÃ­an backup ni archivo de reconciliaciÃ³n previo.

Se confirmÃ³ en el cÃ³digo que account.state pasa a inflight y se guarda antes de
llamar d.createAccount. El helper intent tambiÃ©n guarda account_A antes de
invocar la operaciÃ³n; journal.save espera writeFile y rename antes de retornar.
Se repitiÃ³ la comprobaciÃ³n del lÃ­mite y de los bytes de ambos artefactos justo
antes de modificarlos. Rutas resueltas dentro del temporal y directorio exactos;
no operaciones por prefijo, sobre otros locks o por bÃºsqueda amplia.

### Cambios locales realizados y comprobados

1. Guardar manifest.original.json con los bytes exactos del manifiesto anterior,
   sin sobrescribir archivos preexistentes. SHA-256 de copia igual al original:
   8fca0410abbe86f0cbeaa6bf3249be17311c679c9d23b7836cfcf6af82a0d2a7.
2. Registrar outcome=aborted_prewrite y reconciliaciÃ³n local en manifest.json,
   conservando estados planned, contadores cero, pending=null y todos los casos
   not_run. Se aÃ±aden hash de original/cÃ³digo, condiciones verificadas y alcance
   del cierre. Es un cierre administrativo local, no un resultado funcional passed.
3. Registrar que pudo haber ocurrido una lectura remota, sin confirmarla, y que
   no se iniciÃ³ escritura de cuentas/fixtures segÃºn el lÃ­mite de control verificado.
   No se rellenan retrospectivamente contadores HTTP ni se certifica estado global
   de la base, que no se consultÃ³.
4. Revalidar copia, nuevo manifiesto y bytes del lock; retirar mediante unlink
   Ãºnicamente el lock asociado ya verificado. Comprobar su ausencia despuÃ©s.

La copia permanece en el mismo directorio privado de la corrida. No se guardan
IDs, referencia o rutas privadas en este expediente; el manifiesto privado
conserva Ãºnicamente los identificadores tÃ©cnicos previstos, sin credenciales.
No se marca cleanup=complete ni ningÃºn caso passed. El ejecutor y sus guardas
no se modificaron para permitir el cierre ni se omiten en la corrida siguiente.

### Resultado final

- Manifiesto actual: aborted_prewrite, cinco planned, 0/0/0 recursos y F01â€“F11 not_run.
- Copia original: Ã­ntegra, hash coincidente.
- Lock: solo el asociado liberado; no quedaron otras operaciones de retirada.
- Integridad local del ejecutor/41 archivos relacionados: hashes correctos.
- T034 continÃºa pendiente; 50/69 completas. NingÃºn checkbox cambia.
- Candidata sin cambios: 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

No se ejecutÃ³ el lanzador, F01â€“F11, consultas o conexiones remotas, SQL, preparaciÃ³n
o limpieza de recursos de Supabase. Las Ãºnicas escrituras fueron los artefactos
locales de reconciliaciÃ³n y esta documentaciÃ³n. No se iniciÃ³ otra corrida.

La operadora puede iniciar posteriormente una corrida nueva con el lanzador
interactivo documentado; generarÃ¡ un manifiesto nuevo y repetirÃ¡ controles de
destino/conteos. La causa original de execution_failed sigue sin confirmarse;
el cierre anterior elimina Ãºnicamente el bloqueo local asociado a esa corrida.

## 2026-11-27 â€” preparaciÃ³n de reconciliaciÃ³n de otra corrida parcial

La corrida activa es distinta de la cerrada como aborted_prewrite. Su manifiesto
registra Aâ€“E created, pending=members y fallo HTTP_400 en members_prepare; cero
membresÃ­as registradas, cero productos y cero solicitudes. F01â€“F11 continÃºan
not_run. El lock corresponde a este manifiesto. El contador local de membresÃ­as
no demuestra que la escritura administrativa no haya tenido efectos remotos.

Se implementaron scripts/t034-reconcile.mjs y el lanzador PowerShell 7 separado
scripts/t034-reconcile-manual.ps1. Alcance y comando en
[t034-reconciliacion.md](../t034-reconciliacion.md). No invocan el ejecutor
F01â€“F11 ni reutilizan su limpieza diseÃ±ada para un inventario completo.

La reconciliaciÃ³n verifica destino y las cinco identidades por sus UUID exactos,
correo sintÃ©tico derivado del run e identidades email antes de escribir. Lee las
membresÃ­as previstas y conteos acotados a las cuentas. Cualquier producto o
solicitud encontrado obliga a detenerse porque no hay IDs correspondientes
registrados para borrarlos. Las Ãºnicas eliminaciones posibles son membresÃ­as
verificadas Aâ€“D y las cinco cuentas verificadas; revalida destino, dependencias
y ausencia posterior. Conserva copia Ã­ntegra antes de mutar y progreso si falla.
Solo despuÃ©s de ausencia final confirmada registra aborted_clean y libera el
lock exacto. No cambia el estado funcional de T034.

Resultados reales exclusivamente locales:

- node --test --test-reporter=tap tests/t034-reconcile.test.mjs: 17 correctas,
  0 fallidas, salida 0, usando dobles sin SQL ni conexiones.
- pwsh -NoProfile -File scripts/t034-reconcile-manual.ps1 -CheckOnly:
  ready_for_inputs, salida 0; sin solicitudes de secretos ni peticiones remotas.
- Hash de candidata conservado:
  1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

No se ejecutÃ³ la reconciliaciÃ³n remota: las entradas operativas no estÃ¡n
disponibles en el proceso y se requieren solicitudes ocultas en PowerShell.
No se borraron recursos ni se liberÃ³ el lock activo. No se declara aborted_clean
ni se afirma la ausencia remota de membresÃ­as. T034 pendiente; 50/69 sin cambios.

HTTP 400 histÃ³rico: causa especÃ­fica desconocida, respuesta descartada. No se
repite members_prepare para diagnosticarla. El nuevo modo solo conserva cÃ³digos
estructurados de una lista cerrada en caso de error de reconciliaciÃ³n; no guarda
cuerpos, mensajes, referencias, credenciales ni logs. Un cÃ³digo de una peticiÃ³n
posterior no acredita retrospectivamente la causa del fallo original.

## 2026-11-27 â€” ResumeCleanupOnly implementado; sin ejecuciÃ³n remota

La inspecciÃ³n local posterior encontrÃ³ la copia original Ã­ntegra, el mismo lock,
el manifiesto todavÃ­a failed/not_started con cinco cuentas created y el progreso
histÃ³rico in_progress/members_deleting. No habÃ­a confirmaciÃ³n members_deleted;
el cÃ³digo de proveedor guardado era null. No se dedujo ausencia de membresÃ­as
ni se atribuyÃ³ el rechazo a service_role: la peticiÃ³n SQL usa PAT en Management
API, mientras que la clave administrativa se reserva para Auth. El rol SQL
efectivo no estaba registrado.

Se aÃ±adiÃ³ ResumeCleanupOnly al lanzador y a su entrada Node, con guardas
compartidas en scripts/t034/reconcile-contract.mjs y lÃ³gica separada en
scripts/t034/resume-cleanup.mjs. La copia manifest.before-reconciliation.json y
el progreso histÃ³rico reconciliation.json son solo de lectura en este modo.
El nuevo progreso se guarda separadamente en cleanup-resume.json Ãºnicamente
cuando se ejecute una reanudaciÃ³n autorizada; una guarda local propia evita
dos reanudaciones concurrentes. No se inicia otra corrida ni F01â€“F11.

La comprobaciÃ³n de current_user y autoridad suficiente usa la misma ruta de
Management API que el inventario y la mutaciÃ³n. La identidad SQL queda en memoria;
se exige autoridad efectiva sobre las tres tablas y visibilidad no filtrada por
RLS. El inventario lleva una guarda del mismo rol y el bloque de borrado repite
rol, privilegios, conjuntos y dependencias antes de eliminar las membresÃ­as.
No se otorgan permisos a service_role ni se altera ningÃºn privilegio.

Se verifican las cinco identidades sintÃ©ticas exactas. Una ausencia solo puede
aceptarse si la eliminaciÃ³n de esa cuenta estaba registrada como iniciada o
confirmada; una ausencia inesperada o reapariciÃ³n detiene. Cualquier producto,
solicitud, ID de membresÃ­a ajeno o identidad distinta tambiÃ©n detiene.
Solo tras verificar ausencia final de membresÃ­as y de las cinco cuentas se
registra aborted_clean y se libera exclusivamente el lock asociado. Ante un
fallo, se mantienen el manifiesto original y el lock, y se conserva el progreso.
El diagnÃ³stico separado guarda Ãºnicamente etapa, categorÃ­a, HTTP y cÃ³digo
estructurado permitido; nunca cuerpos, nombres de rol SQL, referencias o secretos.

Verificaciones realizadas:

- node --test --test-reporter=dot tests/t034-reconcile.test.mjs tests/t034-resume-cleanup.test.mjs:
  40 correctas, 0 fallidas, salida 0, sin SQL ejecutado ni conexiones.
- PowerShell -ResumeCleanupOnly -CheckOnly: ready_for_inputs, salida 0,
  sin solicitudes de credenciales ni llamadas remotas. La comprobaciÃ³n inicial
  detectÃ³ un fallo de carga local; se separaron las guardas para eliminar una
  dependencia circular y se aÃ±adiÃ³ una prueba de la entrada CLI real.
- Manifiesto, lock, copia y registros conservados: hashes locales sin cambios.
- Candidata intacta:
  1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

Instrucciones vigentes en [t034-reconciliacion.md](../t034-reconciliacion.md).
No se ejecutÃ³ ResumeCleanupOnly contra Supabase, ninguna consulta SQL, operaciÃ³n
remota ni limpieza real. No se leyÃ³ .env. T034 permanece pendiente, 50/69;
tasks.md no se modifica y no se registra aborted_clean sin comprobaciÃ³n remota.

## 2026-11-27 â€” revisiÃ³n local del rechazo sql_authority

El diagnÃ³stico conservado registra sql_authority / authority_insufficient,
HTTP 201 y providerCode=null. Se verificÃ³ en cÃ³digo que AUTHORITY_SQL se envÃ­a
por Management API con read_only=true. La validaciÃ³n exige una sola fila con
execution_role no vacÃ­o y authorized===true. La fila no fue conservada: no se
puede identificar el permiso individual fallido ni descartar forma inesperada
de respuesta a partir de este registro. No se atribuye el fallo a service_role.

Se preparÃ³ un diagnÃ³stico independiente de metadatos, documentado en
[t034-diagnostico-autoridad.md](../t034-diagnostico-autoridad.md). Su consulta
fija usa Ãºnicamente catÃ¡logos y funciones pg_catalog y read_only=true. Muestra
solo current_user, session_user y las condiciones efectivas de las tres tablas;
no lee filas de negocio/Auth ni dispone de ruta para mutaciones o limpieza.
Los resultados corresponderÃ¡n a la sesiÃ³n de solo lectura; no demuestran la
identidad efectiva de una peticiÃ³n de escritura ni la del SQL Editor.

Verificaciones: 9 pruebas locales con dobles, 0 fallidas, salida 0; lanzador
CheckOnly no interactivo, ready_readonly y remoteExecuted=false, salida 0.
Manifiesto, lock, copia y diagnÃ³sticos conservados sin cambios. El proceso no
dispone de las variables operativas; no se ejecutÃ³ el diagnÃ³stico remoto ni
limpieza, SQL o cambios de permisos. No se leyÃ³ .env ni se guardaron secretos.
T034 pendiente, 50/69 sin cambios; tasks.md y candidata no se modifican.

## 2026-11-27 â€” propuesta SQL Editor para membresÃ­as; no ejecutada

La operadora informÃ³ que el diagnÃ³stico de solo lectura mostrÃ³
current_user=session_user=supabase_read_only_user, SELECT=true, DELETE=false
y owner_authority=false para las tres tablas. Es evidencia reportada de esa
modalidad de Management API; no verifica la autoridad del SQL Editor ni de una
peticiÃ³n de escritura. No se amplÃ­an privilegios.

Se leyeron localmente los UUID del manifiesto conservado y se generaron dos SQL
privados junto a Ã©l, fuera de Git: cleanup-memberships-sql-editor.sql y
verify-memberships-sql-editor.sql. El primero propone una transacciÃ³n que exige
sesiÃ³n postgres, autoridad/visibilidad suficientes, identidades sintÃ©ticas y
ausencia de productos/solicitudes; elimina exclusivamente membresÃ­as Aâ€“D por
UUID. E solo se inspecciona. Rechaza dependencias inesperadas, verifica conteos
y ausencia antes de COMMIT. No elimina Auth ni cambia permisos. El segundo es
un SELECT de flags y conteos para verificar despuÃ©s de un COMMIT confirmado.

Procedimiento y limitaciÃ³n del ejecutor actual en
[t034-sql-editor-cleanup.md](../t034-sql-editor-cleanup.md). ResumeCleanupOnly
sigue bloqueado por su exigencia de autoridad en Management API; no se recomienda
ejecutarlo para retirar Auth. Esa fase requiere una modalidad exclusivamente
Auth con inventario cero vigente, identidad sintÃ©tica y progreso por UUID,
sin SQL de borrado ni relajaciÃ³n de la visibilidad necesaria.

VerificaciÃ³n local: 5 pruebas de generaciÃ³n de texto, correctas, salida 0.
Sin SQL ejecutado, conexiones, eliminaciÃ³n de recursos ni permisos modificados.
No se altera candidata, tasks.md, manifiesto, copia ni lock; T034 pendiente,
50/69. Los archivos SQL son una propuesta revisable, no un resultado de limpieza.

## 2026-11-27 â€” SQL Editor verificado por operadora; Auth-only preparado

La operadora reporta verificaciÃ³n en SQL Editor: current_user=session_user=postgres,
visibilidad completa, cero membresÃ­as/productos/solicitudes vinculados a la corrida
y cinco cuentas Auth restantes. Se registra como resultado manual comunicado;
no es una consulta ejecutada por el agente ni prueba funcional de RLS.

Se implementÃ³ scripts/t034-auth-only.mjs y el selector -AuthOnly en el lanzador
PowerShell existente. Este modo no usa Management API para SQL ni Data API.
Permite Ãºnicamente GET de proyecto/API keys en Management API y GET/DELETE de
los cinco UUID exactos en Auth Admin, con entradas ocultas y secretos solo en
memoria. No prepara cuentas, datos ni F01â€“F11. El PAT no necesita acceso SQL para
este modo. Confirma destino antes de cada cuenta y valida las cinco identidades
sintÃ©ticas antes de la primera eliminaciÃ³n. Cualquier discrepancia detiene.

Se preparÃ³ un archivo local privado auth-only-sql-editor-confirmation.json con
la fuente manual reportada y SHA-256 del manifiesto original; solo habilita esta
corrida y no contiene credenciales. Es un archivo nuevo: no sustituye manifiesto,
lock, copia o progreso histÃ³ricos. Auth-only lo lee sin crearlo automÃ¡ticamente.

El progreso exclusivo auth-only-progress.json se guardarÃ¡ al ejecutar, antes de
cada eliminaciÃ³n, y permitirÃ¡ revisar una limpieza parcial. Solo tras comprobar
las cinco ausencias por Admin Auth registrarÃ¡ aborted_clean y liberarÃ¡ el lock
asociado; conservarÃ¡ la copia original. El journal local se separÃ³ de la lÃ³gica
SQL en scripts/t034/cleanup-journal.mjs sin cambiar el alcance anterior.

Resultados comprobados localmente:

- 16 pruebas Auth-only + 40 de regresiÃ³n: 56 correctas, 0 fallidas, salida 0.
  Incluyen identidad/destino incorrectos, ausencia inesperada, fallo parcial,
  reanudaciÃ³n explÃ­cita, confirmaciÃ³n ligada al manifiesto y rutas sin SQL.
- PowerShell -AuthOnly -CheckOnly: ready_auth_only, salida 0, sin solicitudes de
  secretos ni conexiones. No se ejecutÃ³ el modo Auth-only contra Supabase.

Instrucciones y lÃ­nea sanitizada para compartir:
[t034-auth-only.md](../t034-auth-only.md). No se registra aÃºn una eliminaciÃ³n Auth
real, no se libera el lock ni se marca aborted_clean. T034 sigue pendiente,
50/69; tasks.md y candidata no se modifican.

## 2026-11-27 â€” cierre Auth-only comunicado y confirmado en registros locales

La operadora comunicÃ³ salida aborted_clean. La revisiÃ³n exclusivamente local
confirma en manifest.json: phase=completed, outcome=aborted_clean, cleanup=complete,
pending=null; Aâ€“E deleted. ReconciliaciÃ³n mode=AuthOnly, accountsDeleted=5,
accountsAbsenceVerified=5, functionalCasesExecuted=false. El progreso Auth registra
cleanup_verified y las cinco cuentas absent. El lock asociado ya no existe.

La copia manifest.before-reconciliation.json permanece Ã­ntegra y su SHA-256
coincide con originalSha256 del cierre; conserva el estado histÃ³rico failed y las
cinco created. No se reemplazÃ³ ni modificÃ³. Se conservan manifiesto actual,
progreso y demÃ¡s artefactos de la corrida. Las cinco ausencias se confirman aquÃ­
segÃºn las lecturas Auth/404 registradas por el ejecutor, sin repetirlas remotamente.
La ausencia de negocio mantiene fuente operator_reported_sql_editor.

F01â€“F11 siguen not_run. El cierre limpio libera la corrida, no completa T034 ni
demuestra RLS funcional. 50/69 sin cambiar checkboxes.

## 2026-11-27 â€” diagnÃ³stico histÃ³rico members_prepare y ruta SQL Editor propuesta

RevisiÃ³n del cÃ³digo exacto: prepareMembers usa PAT y POST Management API
/database/query, con read_only=false y un query multisentencia BEGIN / SET LOCAL /
INSERT de cuatro UUID Aâ€“D / SELECT / COMMIT. No usa una clave service_role para
ese INSERT. El registro histÃ³rico contiene solo HTTP_400: no conserva el cuerpo
ni SQLSTATE y no permite atribuir la causa exacta a un permiso concreto.

El diagnÃ³stico comunicado de supabase_read_only_user corresponde a read_only=true.
SELECT=true, DELETE=false y owner_authority=false no determinan INSERT, que no
estaba entre los flags medidos. Tampoco demuestran quÃ© rol usa read_only=false.
INSERT del canal de escritura queda no confirmado, sin inventar false ni cambiar
permisos. Se aÃ±adiÃ³ el flag INSERT al diagnÃ³stico de metadatos preparado; no se
ejecutÃ³ ni se volviÃ³ a consultar Supabase. No se repitiÃ³ el INSERT histÃ³rico.

Ruta propuesta y bloqueos en [t034-ruta-sql-editor.md](../t034-ruta-sql-editor.md):
generador puro para SQL Editor postgres, UUID exactos de un futuro manifiesto
abierto, autoridad/identidades/dependencias, cuatro membresÃ­as habilitadas,
conteos y verificaciÃ³n posterior. No genera SQL de alta usando el manifiesto
aborted_clean. Ya cuatro correctas implica no insertar otra vez; conjunto parcial
implica parar, no un ON CONFLICT que oculte la discrepancia.

TodavÃ­a falta implementar/revisar la continuaciÃ³n por checkpoints, manejo de
sesiones en pausas, cambios tÃ©cnicos por SQL Editor y limpieza final vinculada al
manifiesto nuevo. El cÃ³digo anterior tambiÃ©n usa SQL de escritura Management en
technicalChanges y cleanupBusiness; corregir solo prepareMembers serÃ­a insuficiente.
El modo Auth-only actual estÃ¡ ligado a la corrida anterior, no se reutiliza para
eludir validaciones de otra corrida con fixtures.

Se estableciÃ³ remoteExecutionReady=false en el contrato y puerta
sql_editor_plan_pending en ambos puntos de arranque, antes de nuevas cuentas,
journal o conexiÃ³n. Se actualizaron sus hashes locales y la nota de T034 en
tasks.md sin tocar checkbox o conteo. No basta con desactivar la puerta para
aprobar la ruta. El plan conserva el alcance F01â€“F11 y los presupuestos existentes.

VerificaciÃ³n local: 37 tests Node correctos (7 generador/puertas, 9 diagnÃ³stico,
21 regresiones con dobles) y 23 controles PowerShell correctos, salida 0 de las
suites. El rechazo sql_editor_plan_pending en CheckOnly es el resultado esperado
de la puerta, no una conexiÃ³n intentada. SQL tratado solo como texto; no PGlite.
No nueva corrida real, cuentas, fixtures, SQL, conexiones, cambios remotos ni
limpieza adicional. T034 pendiente, 50/69; candidata y archivos privados
conservados sin cambios. La ruta queda pendiente de revisiÃ³n e integraciÃ³n.

## 2026-11-28 â€” flujo por fases implementado y probado exclusivamente offline

Fuentes revisadas: constituciÃ³n, spec/ACC vigentes, arquitectura de monolito
modular, plan de fixtures F01â€“F11 y t034-ruta-sql-editor.md. No cambios al alcance,
RF/HU/CA, 21 criterios, 47 RF posteriores, candidata ni puertas de T035â€“T039.

Se implementaron controlador, journal v2 y renderizadores SQL en
scripts/t034/phased-controller.mjs, phased-journal.mjs y phased-sql.mjs; entradas
scripts/t034-phased.mjs y t034-phased-manual.ps1 y contrato propio. La entrada
histÃ³rica conserva su bloqueo. El contrato nuevo fija todos sus mÃ³dulos,
dependencias de composiciÃ³n y candidata mediante SHA-256 y mantiene
remoteExecutionReady=false; localImplementationReady=true. No se iniciÃ³ una
corrida real ni se habilitÃ³ una llamada de aprovisionamiento durante esta etapa.

Secuencia implementada:

1. Nuevo manifiesto/checkpoint v2 y UUID criptogrÃ¡ficos nuevos, origen inmutable,
   lock por destino y guarda exclusiva por comando; se rechaza el historial v1
   aborted_clean y cualquier checkpoint completado.
2. Cinco cuentas sintÃ©ticas y parada members_wait antes de insertar membresÃ­as.
   Progreso inflight guardado antes de cada posible creaciÃ³n. Una cuenta existente
   solo se recupera si UUID, correo e identidad coinciden; no se crea otra.
3. SQL privado de membresÃ­as y SELECT de verificaciÃ³n, con hashes inmutables.
   Continue espera si aÃºn hay cero filas y solo avanza tras inventario vivo
   exactamente Aâ€“D habilitadas, E ausente y cero negocio. No usa un texto de
   confirmaciÃ³n como sustituto de la verificaciÃ³n.
4. Cuatro productos/tres solicitudes iniciales con registro de intenciÃ³n/IDs,
   sin repetir POST confirmados o inciertos. Pausa technical_wait para SQL Editor
   que oculta P_H y deshabilita D. Un cambio tÃ©cnico mixto detiene.
5. F01â€“F11 reutilizados desde el ejecutor real en modo functionalOnly: evita
   repetir cuentas, membresÃ­as o fixtures, deja casos observed hasta limpieza.
   Fallo a mitad de casos no habilita repeticiÃ³n automÃ¡tica y pasa a revisiÃ³n.
6. Limpieza SQL Editor solicitudes â†’ productos â†’ membresÃ­as por IDs exactos;
   comprobaciÃ³n viva de ausencia completa antes de auth_ready. AuthOnly valida
   identidad y destino antes de cada cuenta y confirma cinco ausencias y cero
   negocio antes de guardar cierre y liberar solo el lock asociado. El cierre
   serÃ¡ passed si casos observados y limpieza completa, o aborted_clean si abortÃ³;
   ninguno completa automÃ¡ticamente tasks.md/T034.

El transporte sqlEditorOnly rechaza las tres rutas administrativas de SQL de
escritura antes de construir/enviar una consulta. Management API solo recibe SQL
read_only=true, con comprobaciÃ³n de SELECT/visibilidad RLS y guarda del mismo rol
en el propio inventario. La clave administrativa sigue limitada a Auth; API y
Data API funcionales usan JWT/clave publicable. No se otorgan permisos.

Las pausas no guardan sesiones: New usa contraseÃ±as sintÃ©ticas introducidas
ocultamente y Continue solicita las mismas para login de los UUID existentes,
sin resets. El checkpoint persiste Ãºnicamente proyecciÃ³n permitida de IDs,
estados, claves de intento, hashes, checks y diagnÃ³stico seguro. No JWT, claves,
passwords, correos ni respuestas crudas. Un POST sin ID conocido obliga a
reconciliar, no a crear duplicados. Si falla la retirada del lock al final, se
restaura el checkpoint anterior y se conserva el lock para reanudar el cierre.

La revisiÃ³n de la candidata confirmÃ³ que unimarket_product_values tambiÃ©n se
ejecuta en UPDATE. La plantilla tÃ©cnica permite exactamente ese trigger/funciÃ³n/
tipo/estado y detiene otros inesperados. La primera verificaciÃ³n local detectÃ³
que una ruta prohibida renderizaba SQL antes de la guarda: se corrigiÃ³ para
rechazar antes del renderizado; las verificaciones finales son posteriores.

Resultados reales locales:

- 25 pruebas del nuevo flujo correctas, salida 0: ciclo completo con definiciones
  F01â€“F11 y doble independiente de polÃ­ticas; pausas manuales simuladas, parcial
  Auth, reapertura de checkpoints en temporales propios, ausencia final, fallos
  locales de retirada de lock, manipulaciÃ³n de SQL y prevenciÃ³n de segunda corrida.
- 120 pruebas Node de regresiÃ³n correctas, salida 0. Incluyen transporte SDK con
  respuestas simuladas, guardas anteriores y contratos de hash. NingÃºn SQL se ejecuta.
- 23 controles PowerShell del lanzador y 10 de sanitizaciÃ³n correctos, salida 0.
- CheckOnly del modo nuevo: local_ready_remote_review_required, salida 0,
  localImplementationReady=true y remoteExecutionReady=false; no entradas ni red.

Instrucciones y limitaciones actuales:
[t034-flujo-por-fases.md](../t034-flujo-por-fases.md). Falta revisiÃ³n humana de
esta implementaciÃ³n/SQL y comprobaciÃ³n funcional real del proveedor cuando se
autorice continuar. No se ejecutÃ³ SQL, PGlite, conexiones, pruebas remotas,
aprovisionamiento, limpieza ni una nueva corrida del proyecto. Candidata y diez
archivos privados del historial anterior conservados sin cambios. T034 continÃºa
pendiente; 50/69 sin cambiar checkboxes.

## 2026-11-28 â€” revisiÃ³n estÃ¡tica del flujo por fases y correcciones locales

Se contrastaron transiciones, pausas, presupuesto, recuperaciÃ³n y limpieza por
UUID con t034-ruta-sql-editor.md, plan de fixtures F01â€“F11, tasks.md y candidata
actual. No se modifica SQL de migraciÃ³n, permisos, alcance, IDs RF/HU/CA o backlog.

Hallazgos corregidos en el flujo local:

- Una respuesta perdida tras DELETE Auth de B podÃ­a perder su intenciÃ³n al
  recorrer A ya ausente. Se conserva esa intenciÃ³n hasta verificar B por UUID;
  una prueba confirma que no se vuelve a eliminar B.
- Una interrupciÃ³n durante la generaciÃ³n de archivos SQL podÃ­a dejar una pausa
  incompleta. Se completan solo archivos aÃºn no registrados y con contenido
  determinista. Los registrados que desaparecen/cambian detienen y no se reponen.
- El plan exige JWT de D anterior a deshabilitaciÃ³n. Antes se iniciaba sesiÃ³n
  despuÃ©s del SQL, lo que no acreditaba ese escenario. Ahora Continue captura
  las sesiones con D habilitado y espera en memoria. CheckTechnicalReady solo
  inspecciona una seÃ±al local ligada a proceso vivo/run/checkpoint/hash SQL;
  ConfirmTechnical solo crea un acuse local. Tras Ã©l se valida inventario y la
  identidad del JWT anterior. SesiÃ³n perdida/expirada o estado mixto impiden casos.
- Se comprueba inventario vacÃ­o tambiÃ©n durante la reanudaciÃ³n de altas y tras
  crear cinco cuentas. Se agregan seÃ±ales sanitizadas de conteo y archivos listos.
- Las verificaciones SQL tÃ©cnicas/limpieza incluyen cinco cuentas Auth; se
  aÃ±aden postcondiciones tÃ©cnicas antes de COMMIT y coherencia de decisiones/
  decided_at conforme a la candidata despuÃ©s de F10 observado.

La espera tÃ©cnica local tiene lÃ­mite de cinco minutos y no guarda JWT ni
contraseÃ±as. Si se aplicÃ³ el SQL pero el proceso anterior se perdiÃ³, no se
sustituye ese JWT por uno nuevo ni se vuelve a habilitar D automÃ¡ticamente.
Corresponde detener y reconciliar/limpiar, sin acreditar F01â€“F11.

En cada pausa se documenta lo que debe comprobar la operadora y la reacciÃ³n del
ejecutor: miembros Aâ€“D exactos habilitados y 0/0 negocio; luego 4/4/3 con P_H
oculto y D deshabilitado; finalmente 0/0/0 y cinco Auth antes de retirarlas.
Solo una ausencia final completa permite cierre/liberaciÃ³n del lock. Primera
fase e instrucciones en [t034-revision-estatica-fases.md](../t034-revision-estatica-fases.md).

VerificaciÃ³n de las correcciones: 37 pruebas del flujo y 37 regresiones pertinentes
(21 del ejecutor, 7 de preparaciÃ³n/puertas, 9 de diagnÃ³stico), 74 correctas,
salida 0. Transportes/datos en memoria y temporales propios. Se bloqueÃ³ fetch
global en la suite de fases; ningÃºn SQL se ejecutÃ³ ni se usÃ³ PGlite. CheckOnly
del modo actual devolviÃ³ local_ready_remote_review_required, salida 0,
localImplementationReady=true y remoteExecutionReady=false.

Durante toda esta revisiÃ³n ambos contratos remotos permanecen false. No se
iniciÃ³ corrida real, cuentas/fixtures, SQL, conexiÃ³n, HTTP remoto ni limpieza.
El historial anterior y la candidata se conservan. T034 pendiente, 50/69;
ningÃºn checkbox cambia y esta revisiÃ³n no acredita integraciÃ³n/RLS remota.


## 2026-11-28 â€” cierre de revisiÃ³n adicional: recuperaciÃ³n de limpieza

Se encontraron y corrigieron dos defectos locales: Cleanup rechazaba el estado
posterior al SQL tÃ©cnico si se perdÃ­a/caducaba el JWT anterior de D; y faltaba
una salida de aborto tras cinco cuentas antes de insertar membresÃ­as. Ahora se
persiste una instantÃ¡nea de limpieza separada de verified.technical. La ausencia
de sesiÃ³n nunca acredita F01â€“F11. Estados mixtos o IDs inesperados detienen.
Para inventario vacÃ­o se genera comprobaciÃ³n sin DELETE, que rechaza recursos
sobrevenidos. Repetir Cleanup conserva el SQL registrado y su hash. El cierre
sigue exigiendo cero negocio y cinco ausencias Auth; no se altera origin.json.

Resultado final: 44 pruebas de fases y 37 regresiones (21 ejecutor, 7 preparaciÃ³n,
9 autoridad), 81 correctas, 0 fallidas, salida 0. Solo dobles, SQL como texto y
temporales de pruebas; sin SQL ejecutado ni red. Una ejecuciÃ³n intermedia fallÃ³
en dos verificaciones de hashes locales desactualizados; se sincronizaron los
contratos antes de la ejecuciÃ³n final correcta. CheckOnly devolviÃ³ salida 0,
localImplementationReady=true y remoteExecutionReady=false. Al haberse detectado
defectos, se mantiene la puerta false conforme a la instrucciÃ³n recibida.

Candidata sin cambios, SHA-256
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
No se ejecutÃ³ New, SQL, PGlite, conexiones, HTTP remoto, aprovisionamiento ni
limpieza remota. T034 continÃºa pendiente, 50/69; no se cambian checkboxes.
Procedimiento y seÃ±ales sanitizadas: [revisiÃ³n de fases](../t034-revision-estatica-fases.md).

## 2026-11-28 â€” segunda revisiÃ³n estÃ¡tica: puerta conservada en false

Se revisaron pausas, reanudaciÃ³n, JWT anterior de D, aborto antes de membresÃ­as,
limpieza e integridad de estados. Las dos correcciones anteriores quedan cubiertas
con dobles; no se detectÃ³ otro defecto de transiciÃ³n en esas rutas. Se conserva
remoteExecutionReady=false por una dependencia de lectura aÃºn no demostrada.

READ_VISIBILITY_SQL en scripts/t034/transport.mjs exige SELECT y visibilidad
completa sin filtrado RLS sobre las tres tablas mediante el canal administrativo
read_only=true. La evidencia histÃ³rica de supabase_read_only_user solo reporta
SELECT=true, DELETE=false y owner_authority=false; no confirma unfiltered_rls ni
BYPASSRLS. Por tanto no permite concluir si esa guarda pasa. No se afirma un
nuevo fallo remoto. Unfiltered_select distinto de true detendrÃ­a el inventario
con inventory_visibility_unconfirmed antes de crear cuentas.

Falta comprobar por el mismo canal que las tres tablas tienen SELECT y
unfiltered_rls=true (o agregado unfiltered_select=true). Si no se cumple, harÃ¡
falta revisar una ruta de inventario SQL Editor; no ampliar permisos ni omitir
la guarda. Esa comprobaciÃ³n no se ejecutÃ³ aquÃ­. Detalle de todos los criterios
en [segunda revisiÃ³n](../t034-revision-estatica-fases.md).

Verificaciones locales repetidas: 81 pruebas correctas, 0 fallidas, salida 0;
CheckOnly salida 0, localImplementationReady=true, remoteExecutionReady=false.
Candidata conserva SHA-256
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
No se ejecutaron New, conexiones, SQL, dry-run, pruebas remotas, cuentas,
fixtures ni limpieza. No se leyeron .env ni secretos. T034 pendiente, 50/69;
sin cambios de checkboxes, contratos, migraciÃ³n, manifiestos o locks conservados.

## 2026-11-28 â€” diagnÃ³stico de visibilidad preparado, sin ejecuciÃ³n remota

Se aÃ±adieron scripts/t034-inventory-metadata.mjs y su lanzador PowerShell 7
t034-inventory-metadata-manual.ps1. DiagnÃ³stico independiente del manifiesto y
de F01â€“F11: compara privadamente URL/ref, comprueba destino mediante GET y prepara
una Ãºnica consulta fija de catÃ¡logos por el mismo endpoint Management API
/database/query con read_only:true. No se ejecutÃ³ ninguna de esas peticiones.

Salida permitida: current_user, session_user, rolbypassrls y los cuatro booleanos
relrowsecurity, relforcerowsecurity, row_security_active y select para cada una
de las tres tablas UniMarket. Sin filas de negocio, Auth, tokens, referencias o
respuestas completas. Secretos por entrada oculta y entorno hijo aislado, sin
.env ni almacenamiento de credenciales. Errores solo con categorÃ­as permitidas.

Ocho pruebas locales correctas, cero fallidas, salida 0; respuestas simuladas y
CheckOnly no interactivo ready_readonly/remoteExecuted=false. No se ejecutÃ³ SQL,
New, conexiones, limpieza ni cambios remotos. Se conserva remoteExecutionReady=false,
T034 pendiente, 50/69. Si hay row_security_active=true o select=false, no habilitar
la puerta ni ampliar permisos. La consulta no cambia ningÃºn estado automÃ¡ticamente.
Comando e instrucciones en [revisiÃ³n de fases](../t034-revision-estatica-fases.md).

## 2026-11-28 â€” visibilidad reportada y puerta por fases habilitada localmente

Resultado comunicado por la operadora del diagnÃ³stico preparado; no es una nueva
consulta ejecutada por Codex. current_user=session_user=supabase_read_only_user,
rolbypassrls=true. Para cada una de unimarket_demo_members, unimarket_products y
unimarket_purchase_requests: relrowsecurity=true, relforcerowsecurity=false,
row_security_active=false, select=true. Sin referencias, IDs ni credenciales.

La comparaciÃ³n estÃ¡tica confirma el mismo canal: ambos scripts usan
https://api.supabase.com/v1/projects/<ref>/database/query, POST con Bearer PAT,
Content-Type application/json y read_only:true, precedido por comprobaciÃ³n GET
del mismo proyecto dedicado. El diagnÃ³stico solo consulta catÃ¡logos. El inventario
usa READ_VISIBILITY_SQL y luego una lectura acotada de fixtures con la guarda del
mismo rol y visibilidad repetida en esa consulta. No se sustituyÃ³ por SQL Editor
ni por Data API. El diagnÃ³stico muestra SELECT y BYPASSRLS en las tres tablas;
por ello resuelve la duda de visibilidad de la segunda revisiÃ³n. Las guardas
vivas permanecen: un cambio posterior de destino, rol o visibilidad detiene.

Por instrucciÃ³n de la operadora se habilita remoteExecutionReady=true Ãºnicamente
en scripts/t034-phased.contract.json; localImplementationReady sigue true. El
ejecutor legado sigue deshabilitado. Esto habilita localmente el flujo revisado;
no acredita F01â€“F11, resultados funcionales RLS ni una corrida iniciada.
El BYPASSRLS reportado corresponde a inventario administrativo; los casos
funcionales siguen usando rol anÃ³nimo o JWT sintÃ©ticos, sin claves privilegiadas.

No se ejecutÃ³ New, conexiones, SQL, dry-run, escrituras ni limpieza. T034 sigue
pendiente, 50/69. Candidata, historial, manifiestos y locks sin cambios. Las notas
previas con la puerta false se conservan como evidencia histÃ³rica.

VerificaciÃ³n posterior local: 89 pruebas correctas, cero fallidas, salida 0
(44 fases, 8 metadatos y 37 regresiones). CheckOnly salida 0 con
localImplementationReady=true y remoteExecutionReady=true. Se ajustaron dos
aserciones de estado de la puerta a la habilitaciÃ³n aprobada; la prueba de
entrada ejecuta exclusivamente Check, sin iniciar New. El hash de la candidata
sigue siendo 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.

## 2026-11-28 â€” corrida por fases bloqueada en F03; verificaciÃ³n posterior reportada

La operadora reporta que la comprobaciÃ³n SELECT acotada de
verify-after-f03-readonly.sql devolviÃ³ una fila con todos los valores esperados:

| Campo | Resultado reportado |
|---|---|
| expected_session / unfiltered_visibility | true / true |
| products_count / expected_products_present | 4 / 4 |
| requests_count / expected_requests_present | 3 / 3 |
| unexpected_products_count / unexpected_requests_count | 0 / 0 |
| product_links_match / request_links_match | true / true |
| all_requests_pending / product_availability_matches | true / true |

Es evidencia comunicada por la operadora, no una consulta realizada por Codex.
Confirma el conjunto esperado y ausencia de recursos adicionales dentro del
alcance de UUID y relaciones de esta corrida en el momento de la comprobaciÃ³n;
no es un inventario global ni prueba de ausencia de efectos transitorios.

Se conserva F03=failed: anonymous_write_3_POST, peticiÃ³n anÃ³nima a la vista
unimarket_public_products, recibiÃ³ HTTP 500 en lugar de 401/403. El diagnÃ³stico
local conserva step=data_api, category=provider_error y code=HTTP_500; no el
cÃ³digo SQLSTATE/PGRST ni el mensaje del proveedor. El resultado posterior sin
recursos adicionales no convierte el fallo en una denegaciÃ³n vÃ¡lida.

La lectura local confirma state.stage=blocked, F01/F02=observed, F03=failed,
F04â€“F11=not_run, cleanup=not_started y lock correspondiente conservado. No se
modifican checkpoint/manifiesto, origen, seÃ±ales, lock, contratos ni tasks.md.
T034 sigue pendiente, 50/69. No se ejecutaron peticiones, pruebas, SQL,
reanudaciÃ³n ni limpieza durante esta actualizaciÃ³n.

Siguiente investigaciÃ³n propuesta: revisar Ãºnicamente logs ya existentes del
proyecto de desarrollo alrededor de 2026-11-28 17:45 America/Lima
(22:45 UTC). Acotar inicialmente 17:43â€“17:47 Lima / 22:43â€“22:47 UTC y buscar
POST /rest/v1/unimarket_public_products con HTTP 500. Correlacionar privadamente
el evento con logs PostgREST/Postgres existentes si hay detalle disponible.
No repetir la peticiÃ³n ni ejecutar consultas SQL para reproducir el error.
Compartir solo cÃ³digo SQLSTATE/PGRST y categorÃ­a sanitizada, nunca logs completos,
referencias, IDs de correlaciÃ³n, UUID, cuerpos, cabeceras ni credenciales. Si el
cÃ³digo no aparece, registrar no_disponible; HTTP 500 por sÃ­ solo no revela causa.

### Resultado reportado de la revisiÃ³n de logs existentes

La operadora comunicÃ³ codigo=no_disponible y categoria=no_determinada.
No se obtuvo evidencia suficiente para atribuir el HTTP 500 a permisos,
restricciones, actualizabilidad de la vista u otra causa concreta. No se
presume ninguna de ellas y no se cambian permisos ni la migraciÃ³n.
Se mantienen F03=failed, corrida blocked y T034 pendiente, 50/69.
La comprobaciÃ³n posterior del conjunto 4/3 sin adicionales sigue siendo
evidencia acotada de estado, no aprobaciÃ³n de F03. Esta anotaciÃ³n solo modifica
el expediente; no modifica manifiesto/lock ni ejecuta pruebas, peticiones,
SQL, reanudaciÃ³n o limpieza.

### Intento de preparar demostraciÃ³n local del trigger propuesto

Se inventariaron herramientas Windows y Ubuntu/WSL sin encontrar PostgreSQL 17,
PostgREST o runtime Docker/Podman utilizable. La comparaciÃ³n solicitada no pudo
ejecutarse; no hay SQLSTATE, HTTP, conteos locales ni entrada al trigger medidos.
La propuesta INSTEAD OF sigue siendo hipÃ³tesis, no correcciÃ³n demostrada. No se
prepara una migraciÃ³n candidata ni se conceden permisos. Detalle, matriz de seis
casos no ejecutados y requisitos del laboratorio en
[034-f03-postgrest-local.md](034-f03-postgrest-local.md).
Se mantienen F03=failed, corrida blocked, T034 pendiente y 50/69; sin cambios
en migraciÃ³n, checkpoint/manifiesto, origen o lock. Sin SQL, HTTP ni conexiones.

### Laboratorio F03 preparado localmente, sin ejecutar su matriz

Se aÃ±adieron los archivos independientes de tools/f03-lab: esquema reducido con
JOIN/RLS/ACL SELECT anÃ³nima, fixtures sintÃ©ticos distintos de la corrida real,
trigger experimental INVOKER/42501 con seÃ±al LOG, ejecutor Python de seis casos
HTTP/SQL y pruebas con dobles. Los informes futuros separan HTTP, cÃ³digo del
proveedor y SQLSTATE del probe SQL; comparan conteos/huellas sin mostrar filas.
No se concede escritura a anon. El observador del trigger incluye un control
positivo como postgres, sin confundirlo con la operaciÃ³n anÃ³nima.

Pin de imÃ¡genes pendiente: solo se fijan versiones propuestas 17.12 / 12.2.3;
images.lock.json se generarÃ¡ exclusivamente desde imÃ¡genes disponibles y digests
reales. Sin descargas ni instalaciones. El runner rechaza la ejecuciÃ³n sin lock,
usa --pull=never y solo Docker local/HTTP loopback. La combinaciÃ³n no acredita
equivalencia con Supabase ni corrige el resultado histÃ³rico.

Check local: prepared_not_run, imagesPinned=false, remoteExecuted=false, salida 0.
Ocho pruebas locales unittest con dobles correctas, salida 0. No se ejecutÃ³ el
laboratorio, SQL, HTTP, Supabase, F03, reanudaciÃ³n o limpieza. F03 permanece failed,
corrida blocked y T034 pendiente, 50/69; migraciÃ³n aplicada y estado conservados.
Detalle y comandos futuros en [laboratorio](../../../tools/f03-lab/README.md).

### Fallo del laboratorio: diagnÃ³stico local, sin repeticiÃ³n

El informe histÃ³rico inspeccionado contiene docker_local_command_failed y
cases=[], sin etapa/comando/cÃ³digo de salida recuperables. labResourcesRemoved=true
es el resultado registrado por ese ejecutor, no una nueva verificaciÃ³n Docker.
No se identifica una causa concreta sin evidencia adicional. La lista vacÃ­a
tampoco prueba que no se enviara el primer HTTP antes de fallar un snapshot/log.

Se ampliÃ³ el laboratorio con diagnÃ³stico sanitizado (etapa, operaciÃ³n fija,
exitCode, categorÃ­a y SQLSTATE), versiones realmente comprobadas y progreso de
cada intento, sin guardar argumentos, credenciales o stdout/stderr completos.
Se prepararon verificaciones manuales acotadas preflight y startup-check, sin
ejecutarlas. Solo se ejecutaron check y 15 pruebas unitarias con dobles, salida 0.
No se ejecutÃ³ Docker, SQL, HTTP o Supabase, ni se repitiÃ³ el laboratorio/F03.
Informe histÃ³rico, digests y estado T034 conservados; F03 failed, corrida blocked,
T034 pendiente y 50/69. Detalle en
[diagnÃ³stico del laboratorio](034-f03-postgrest-local.md).

### 2026-11-30 â€” comparaciÃ³n local completada y candidata incremental pendiente

Se inspeccionÃ³ el informe um-f03-9a88506737d1481f.json, sin repetirlo; su SHA-256
es 7b36719d021a96146548482ae99733b8bd2c31058924534421698bad2cb201cb.
PostgreSQL 17.12 y PostgREST 12.2.3 fijados por digest; seis casos anon:

| Variante | MÃ©todo | HTTP / cÃ³digo proveedor | SQLSTATE SQL directo | Conteos antes / despuÃ©s HTTP / despuÃ©s SQL (miembros, productos, solicitudes) | FunciÃ³n ejecutada HTTP / SQL |
|---|---|---|---|---|---|
| Sin trigger | POST | 500 / 55000 | 55000 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |
| Sin trigger | PATCH | 500 / 55000 | 55000 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |
| Sin trigger | DELETE | 500 / 55000 | 55000 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |
| Con trigger | POST | 401 / 42501 | 42501 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |
| Con trigger | PATCH | 401 / 42501 | 42501 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |
| Con trigger | DELETE | 401 / 42501 | 42501 | 4,4,3 / 4,4,3 / 4,4,3 | false / false |

Todas las comparaciones de huella dieron sin cambios y las ACL no se ampliaron.
GET conservÃ³ 200/dos productos/siete campos/filtros. Control postgres separado:
42501, marcador observado y sin efectos. La funciÃ³n NO se ejecutÃ³ bajo anon:
con vista marcada modificable mediante trigger, los permisos denegaron antes de
su ejecuciÃ³n y PostgREST respondiÃ³ 401. No atribuir ese HTTP a RAISE ejecutado
por anon. El informe declara supabaseEquivalence=false; no incluye gateway/Auth,
versiÃ³n remota, autenticados ni la migraciÃ³n completa. SQL directo es un probe
revertido separado. El 55000 local no confirma el cÃ³digo remoto no disponible.

Candidata incremental preparada, no ejecutada ni aprobada:
[20261130000100_public_catalog_readonly_guard.sql](../../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql),
SHA-256 4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
Solo funciÃ³n privada INVOKER/42501 y trigger de rechazo; no modifica definiciÃ³n,
filtros, dueÃ±o, RLS o permisos de vista/tablas. Revoca EXECUTE Ãºnicamente de la
funciÃ³n nueva a roles API/PUBLIC/lector. No hay GRANT de escritura. Guardas de
autoridad/colisiones requieren revisiÃ³n del migrador real y ACL por defecto.
EstÃ¡ fuera del directorio de migraciones activas; no usar el helper original para
aplicarla. Diferencias frente al experimento y revisiÃ³n pendiente en
[evidencia detallada](034-f03-postgrest-local.md).

No se ejecutaron laboratorio, SQL, dry-run, pruebas remotas o conexiones aquÃ­.
La migraciÃ³n aplicada, informes, checkpoint/manifiesto y lock no cambian.
F03 histÃ³rica failed, corrida blocked, T034 pendiente, 50/69. Las pruebas futuras
del incremento requieren revisiÃ³n/autorizaciÃ³n separadas y no autorizan replay
automÃ¡tico de la corrida bloqueada. Trazas y backlog originales conservados.

### 2026-11-30 â€” candidata exacta validada exclusivamente en laboratorio efÃ­mero

Hash verificado antes y despuÃ©s:
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.
Informe local um-f03-ebdc8b6520e64a20-candidate.json, SHA-256
b4fade797f8981c507463f79f6da01606aab211c60b0f21b1ad34ac04c6d92ce.
PostgreSQL 17.12/PostgREST 12.2.3 fijados, status=passed_local, salida 0;
recursos efÃ­meros retirados y supabaseEquivalence=false. Sin descargas o Supabase.

El archivo exacto instalÃ³ funciÃ³n/trigger con un rol local no superusuario con
TRIGGER sobre vista y CREATE/USAGE del esquema privado. Rol sin autoridad:
42501; colisiÃ³n de funciÃ³n y de trigger: 42710. Los tres negativos abortaron sin
cambios parciales, conservando objetos previos. Se comprobaron owner de funciÃ³n,
INVOKER/search_path vacÃ­o, tres eventos INSTEAD OF y EXECUTE efectivo false para
anon/authenticated/service_role/lector incluso con defaults de EXECUTE simulados.

DueÃ±os, definiciÃ³n/proyecciÃ³n/filtros de vista, opciones, RLS, polÃ­ticas, ACL de
tablas/columnas, privilegios efectivos y defaults preexistentes sin cambios.
Solo se aÃ±adieron funciÃ³n y trigger previstos. POST/PATCH/DELETE anon devolvieron
401/42501 y probes SQL 42501, con conteos 4/4/3 antes/despuÃ©s y huellas iguales.
GET mantuvo 200/dos productos/siete campos/filtros correctos. Sin DML anÃ³nimo.

El archivo exacto no se instrumentÃ³ para medir llamadas a la funciÃ³n; la
observaciÃ³n false bajo anon pertenece al experimento anterior. No confundir
401 por ACL con ejecuciÃ³n del RAISE por anon. El informe local no demuestra
identidad/autoridad real del migrador Supabase, herencias/defaults remotos,
ausencia de colisiones o traducciÃ³n en su versiÃ³n real de PostgREST/gateway.

Se aÃ±adieron Ãºnicamente fixtures y validador locales y se actualizan referencias
SDD. No cambia la candidata ni su diff, ni la migraciÃ³n activa, informes previos,
checkpoint/manifiesto o lock. No se propone un diff correctivo porque pasÃ³.
T034 pendiente, 50/69; F03 failed y corrida blocked. Sin dry-run, conexiones,
aplicaciÃ³n o limpieza Supabase. Detalle en
[validaciÃ³n exacta](034-f03-postgrest-local.md).

### 2026-11-30 â€” procedimiento incremental actualizado, no ejecutado

Se incorporÃ³ [el procedimiento de inspecciÃ³n](../t034-inspeccion-candidata.md)
con la consulta de pg_get_viewdef y columnas ordenadas/tipos: solo metadatos,
sin ejecutar la vista ni leer filas de negocio/Auth. Exige siete campos, JOIN y
filtros previstos, dueÃ±o lector y opciones de seguridad. Objetos requeridos
ausentes se registran Â«ausente; pendienteÂ»; las colisiones nuevas se distinguen
de la ausencia esperada de funciÃ³n/trigger antes de aplicar.

Se aclara que identidad SQL Editor, acceso de projects list y sesiÃ³n readonly de
Management API no acreditan la identidad SQL de la CLI. Sin evidencia desde el
contexto real del migrador, identidad y autoridad CLI permanecen pendientes.

Se explicita la combinaciÃ³n de defaults del creador efectivo: global o default
incorporado, mÃ¡s concesiones aditivas del esquema; despuÃ©s considerar REVOKE de
la candidata y herencias USAGE/capacidad SET sobrevivientes. Las entradas de ACL
y potential_api_inheritors no son una ACL efectiva final ni prueba de permisos
de una funciÃ³n aÃºn no creada. No se cambian privilegios globales ni por objeto.

RevisiÃ³n estÃ¡tica exclusivamente de las consultas de catÃ¡logo y sus requisitos,
sin SQL ejecutado, consultas remotas, dry-run, HTTP, permisos o cambios de estado.
Solo se modifican procedimiento y este expediente; candidata, diff, migraciÃ³n
activa, tasks.md, checkpoint/manifiesto y lock intactos. F03 failed, corrida
blocked y T034 pendiente, 50/69. No se registran nuevos resultados remotos.

### 2026-11-30 â€” ciclo de concesiÃ³n y retirada validado solo en laboratorio

Se reprodujo postgres no superusuario, CREATEROLE=true, MEMBER del lector=true,
USAGE=false, SET=false y TRIGGER=false, con la vista propiedad del lector.
ConexiÃ³n real como postgres para aplicar el archivo exacto, no SET ROLE desde
un superusuario. El administrador del laboratorio actuÃ³ como dueÃ±o lector para
otorgar/retirar exclusivamente TRIGGER sobre la vista, sin grant option.

Sin concesiÃ³n la candidata fallÃ³ con 42501 sin cambios. Con la concesiÃ³n se
instalÃ³; su retirada restaurÃ³ exactamente ACL/membresÃ­as y TRIGGER=false. Un
segundo ciclo fallÃ³ con colisiÃ³n 42710, preservÃ³ objetos anteriores y permitiÃ³
retirar tambiÃ©n la concesiÃ³n. CREATE/USAGE privados preexistentes no cambiaron;
sin DML anÃ³nimo ni autoridad inferida por CREATEROLE.

Informe um-f03-a67a936d6e2e4333-permission-cycle.json, SHA-256
30d8442c3eec6b0f2a58de30751ceb1f7879d09e9273b48a19771f0d170acaf9:
passed_local, salida 0, PostgreSQL 17.12 fijado, conteos 4/4/3, recursos efÃ­meros
retirados. Candidata intacta con SHA-256
4c0a32f64e000aa4b690bb5c12a438d740b0d5c836ab49204cc10b299d8c13f3.

No acredita un otorgante accesible en Supabase ni identidad CLI. Sigue pendiente
confirmar autoridad real y autorizar por separado cualquier ciclo remoto, con
retirada verificada. No es atÃ³mico ni demuestra recuperaciÃ³n tras caÃ­das.
[Detalle del ciclo y limitaciones](034-f03-postgrest-local.md).
Sin cambios en candidata/migraciÃ³n activa, diff, checkpoint/manifiesto o lock.
Sin SQL, dry-run, aplicaciÃ³n o conexiones remotas. F03 failed, corrida blocked,
T034 pendiente y 50/69 sin tareas completadas.


## 2026-12-02 â€” preconsulta de hook reportada por la operadora; sin activaciÃ³n

Procedencia: JSON sanitizado proporcionado por la usuaria en el chat. Se registra
como resultado de su preconsulta, no como una nueva conexiÃ³n ejecutada por Codex.
No se recibieron referencias, URLs, credenciales ni logs completos.

```json
{
  "applicationEnabled": false,
  "is_superuser": false,
  "runtimeHookConfirmation": "pending_postgrest_configuration_review",
  "session_user": "postgres",
  "catalog_role_setting_authority": true,
  "hookPreserved": true,
  "effective_catalog_scope": null,
  "authorityConfirmation": "catalog_only_no_change_attempted",
  "direct_admin_option": true,
  "category": "hook_prequery_completed",
  "current_user": "postgres",
  "authenticator_exists": true,
  "exitCode": 0,
  "has_createrole": true,
  "settings": [],
  "registered_parameter_context": null
}
```

### InterpretaciÃ³n contra la consulta exacta

RevisiÃ³n local de `tools/explicit-db-channel/hook-query.mjs`, SELECT con SHA-256
`05a0da0fb74f1a85cffcdf8d3f97588bfb75f95a033d7d6d9d4bcd801bdd009b`.

- `settings=[]`: en el instante de la preconsulta no hubo entradas con la clave
  exacta `pgrst.db_pre_request=` en `pg_db_role_setting` para los cuatro Ã¡mbitos
  que filtra: global (rol/base cero), base actual/todos los roles,
  authenticator/todas las bases y authenticator/base actual. No demuestra nada
  sobre otras bases/roles o el estado posterior. La consulta mantiene entradas
  con valor vacÃ­o y con nombre no interpretable; no las descarta al sanearlas.
  Por eso el array vacÃ­o no es una inferencia a partir de un nombre ocultado.
- `effective_catalog_scope=null`: no hay un Ã¡mbito ganador entre esas entradas;
  no significa que PostgREST no tenga un hook efectivo.
- No se inspeccionaron el archivo/entorno del servicio, el valor
  `PGRST_DB_PRE_REQUEST`, `db-config`, una posible funciÃ³n `db-pre-config`,
  configuraciÃ³n cargada en conexiones/proceso ya activos ni las particularidades
  del proveedor. Tampoco se ejecutÃ³ un hook o pre-config para averiguarlo.
- `registered_parameter_context=null`: `pg_settings` no mostrÃ³ esa clave en la
  sesiÃ³n directa de diagnÃ³stico. No declara invÃ¡lida una variable personalizada,
  ni prueba que el servicio la ignore o que el hook estÃ© desactivado.
- current_user=session_user=postgres, no superusuario, CREATEROLE y ADMIN OPTION
  **directo** sobre authenticator: la condiciÃ³n de catÃ¡logo del SELECT para
  administrar sus defaults se cumple. No se estÃ¡ infiriendo autoridad de una
  membresÃ­a simple o de CREATEROLE aislado. Conforme a PostgreSQL 17, son datos
  positivos sobre autoridad para defaults de un rol no superusuario; no prueban
  que la ruta concreta de configuraciÃ³n del proveedor acepte/cargue el parÃ¡metro.
  No se intentÃ³ modificarlo y no se acredita autoridad para su recarga operativa.
- No hay identidad de funciÃ³n derivable de este resultado. Esta consulta no
  lee pg_proc, pg_namespace ni ACL de funciÃ³n: nombre, existencia, propietario,
  seguridad, search_path, USAGE/EXECUTE efectivos y composiciÃ³n previa siguen
  pendientes de inspecciÃ³n especÃ­fica. No se declaran ausentes o aprobados.
- `hookPreserved=true` y `applicationEnabled=false` son invariantes que devuelve
  el lanzador. El primero expresa que no efectuÃ³ cambios, no una comparaciÃ³n
  antes/despuÃ©s del hook real; el segundo **no** describe el estado desplegado
  del sistema. La ruta de aplicaciÃ³n continÃºa deshabilitada.

### Candidata y puerta pendiente

Hash recalculado del archivo nuevo, coincide:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
El archivo crea Ãºnicamente esquema/funciÃ³n nuevos, INVOKER y search_path vacÃ­o,
con USAGE/EXECUTE explÃ­citos para anon/authenticated/service_role; no activa
PostgREST ni concede DML sobre tablas o vista. InstalaciÃ³n remota, colisiones,
ACL efectivas (incluidas herencias/defaults), no exposiciÃ³n RPC y permisos del
instalador aÃºn requieren comprobaciÃ³n. No se prueba que la funciÃ³n exista ya.

[Plan acotado de activaciÃ³n y reversiÃ³n, sin ejecuciÃ³n](../t034-plan-activacion-hook.md).
Siguiente paso: completar la revisiÃ³n de solo lectura de la fuente/configuraciÃ³n
real de PostgREST y de metadatos de la funciÃ³n identificada, preservando todo
hook previo. No sustituir un hook cuya identidad o fuente sigan desconocidas.
La autorizaciÃ³n anterior de diagnÃ³stico no autoriza instalar o activar.

En esta intervenciÃ³n no se ejecutÃ³ CLI, SQL, consulta, HTTP, laboratorio,
conexiÃ³n, migraciÃ³n, ALTER/GRANT/REVOKE/NOTIFY, escritura ni limpieza remota.
Solo documentaciÃ³n y pruebas offline locales. Candidatas y migraciÃ³n activa,
checkpoint, manifiesto, lock y tasks.md intactos. F03 failed, corrida blocked,
T034 pendiente, 50/69; `applicationEnabled=false`.

Verificaciones offline de esta revisión: `node --test tools/explicit-db-channel/hook-plan.test.mjs`
(11 pruebas), `pwsh -NoProfile -File tools/explicit-db-channel/hook-prequery.test.ps1`
(22 comprobaciones con proceso simulado), y unittest `test_prerequest_alternative.py`
(10 pruebas); todos con salida 0. Sin ejecutar CLI, SQL, Docker o laboratorio HTTP.
Hashes finales de candidata nueva, candidata anterior y migración activa coinciden
respectivamente con 85223947…95c0fd, 4c0a32f6…8c13f3 y 1d799830…b54dd4.


### 2026-12-02 — complemento de inspección preparado; sesión no iniciada

Continúa vigente la autorización de diagnóstico de solo lectura. Se comprobó
únicamente presencia (no valores) de entradas temporales del proceso: no están
disponibles destino/contraseña/perfil CA necesarios. No se inició conexión ni
se ejecutó CLI o consulta adicional; tampoco se usaron credenciales de archivos.

Se preparó [el complemento fijo](../t034-inspeccion-hook-complementaria.md),
con lanzador `scripts/prequery-hook-details-manual.ps1` para PowerShell 7 y
entradas ocultas locales. SELECT SHA-256
`4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb`.
No sustituye el SELECT previo ni modifica el resultado reportado por la usuaria.
Inspeccionaría ámbitos de catálogo y pg_settings de la sesión, coincidencias de
funciones cualificadas de cero argumentos, owner/ACL y USAGE/EXECUTE efectivos de
roles API. Separa autoridad de defaults de rol, propiedad efectiva de base,
ACL del parámetro y permiso pg_reload_conf; ninguno demuestra que PostgREST
admita o haya recargado una configuración. Runtime y autoridad de recarga del
servicio quedan «no observable» desde este diagnóstico; sin ejecución tampoco
hay nuevos resultados de metadatos.

Verificación offline final: 11 pruebas Node y 20 comprobaciones PowerShell con
CLI simulada; salida 0. CheckOnly: hash CLI coincide, aplicación deshabilitada,
no ejecución remota. Revisión léxica de paréntesis del SELECT correcta; no es
validación sintáctica de PostgreSQL ni prueba de ejecución. Se corrigió durante
la preparación una referencia antigua en un test, sin alterar consulta previa.
Hashes de candidata nueva, candidata de trigger anterior y migración activa
intactos; ningún archivo de la corrida ni tasks.md se modifica. No se hizo
ALTER/GRANT/REVOKE/NOTIFY, SQL, HTTP, migración, conexión o limpieza remota.
F03 failed, corrida blocked, T034 pendiente, 50/69; applicationEnabled=false.

### 2026-12-02 — resultado complementario reportado por la operadora

Procedencia: JSON sanitizado proporcionado por la usuaria en el chat. Se registra
el resultado reportado de `hook_details_prequery_completed`, salida 0; no es una
nueva ejecución de Codex ni se repite la consulta. Se conserva el historial de
preparación y de la preconsulta anterior. Sin referencias, IDs o credenciales.

```json
{
  "authenticator_exists": true,
  "current_user": "postgres",
  "database_default_catalog_authority": true,
  "direct_admin_option": true,
  "explicit_parameter_set_acl": null,
  "functions": [],
  "has_createrole": true,
  "is_superuser": false,
  "parameter_context": null,
  "postgres_reload_conf_execute": true,
  "role_default_catalog_authority": true,
  "server_alter_system_acl": false,
  "session_user": "postgres",
  "settings": [],
  "category": "hook_details_prequery_completed",
  "exitCode": 0,
  "applicationEnabled": false,
  "runtime_configuration": "no observable",
  "configuration_change_effective": "pending_parameter_and_provider_verification",
  "postgrest_reload_authority": "no observable",
  "hookInvoked": false,
  "hookPreserved": true
}
```

Interpretación conforme al SELECT complementario fijo, SHA-256
`4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb`:

- `settings=[]`: no se encontraron entradas de la clave exacta en los ámbitos
  examinados de `pg_db_role_setting`, ni una fila correspondiente en
  `pg_settings` de esta sesión directa. No es una inspección del archivo,
  entorno, pre-config o configuración ya cargada del proceso PostgREST.
- `functions=[]` no es un inventario de todas las funciones del proyecto.
  La consulta busca funciones a partir de los nombres cualificados encontrados
  en settings. Al no encontrar valores, no identifica ni comprueba propietario,
  ACL o USAGE/EXECUTE de un hook. No demuestra que no exista uno, ni que la
  función candidata esté instalada o activa. Esos puntos siguen pendientes.
- `current_user=session_user=postgres`, no superusuario: las condiciones de
  catálogo de defaults de rol y de base resultaron verdaderas. La segunda
  comprueba propiedad efectiva de la base o superusuario; no se deduce de
  CREATEROLE o ADMIN OPTION. Son evidencias de autoridad de catálogo, no una
  prueba de cambio aceptado o de uso de esa fuente por el proveedor.
- `explicit_parameter_set_acl=null` y `parameter_context=null` son valores no
  determinados por esta consulta; no se convierten en permiso concedido ni
  denegado. `server_alter_system_acl=false` no acredita autoridad para ALTER
  SYSTEM sobre ese parámetro. No se ejecutó ningún cambio de configuración.
- `postgres_reload_conf_execute=true` acredita el permiso de catálogo sobre
  la función PostgreSQL `pg_reload_conf()`. No acredita una recarga efectiva,
  la autoridad operativa para recargar PostgREST ni que ese mecanismo le sirva.
  No se ejecutó esa función ni se envió NOTIFY.
- `runtime_configuration` y `postgrest_reload_authority` siguen **no observable**;
  `configuration_change_effective` continúa pendiente de verificación del
  parámetro y del proveedor. No se infiere hook activo o ausencia efectiva.
- `hookInvoked=false`: el diagnóstico no invocó el hook. `hookPreserved=true`
  expresa ausencia de cambios del diagnóstico, no una comparación de runtime.
  `applicationEnabled=false` se conserva; no habilita aplicación ni activación.

El [plan de activación y reversión](../t034-plan-activacion-hook.md) continúa
bloqueado antes de cualquier cambio: falta identificar o descartar por un medio
autorizado la configuración efectiva del servicio, preservar su fuente/ámbito
y valor previo, revisar cualquier función asociada y confirmar el mecanismo
soportado de recarga. No sustituir un hook desconocido. Este resultado no
autoriza instalación, configuración, recarga o pruebas HTTP.

En esta intervención se actualiza únicamente este expediente; no se ejecutan
CLI, consultas, SQL, HTTP, pruebas, conexiones, ALTER/GRANT/REVOKE/NOTIFY,
migraciones, escrituras ni limpieza remota. No se leen .env ni secretos.
Candidatas, migración activa, helpers, tasks.md, manifiesto, checkpoint y lock
intactos. **F03 failed, corrida blocked, T034 pendiente, 50/69;
applicationEnabled=false.**


### 2026-12-02 — contraste con el método oficial de Supabase alojado

Se revisó la [guía oficial de Supabase](https://supabase.com/docs/guides/api/query-plans#production-use-with-pre-request-protection)
y la consulta exacta de prequery-hook-details, sin ejecutarla de nuevo.
La guía comprueba las entradas de authenticator en pg_db_role_setting y distingue
todas las bases de una base concreta. Nuestra consulta incluye ambas entradas
para la base fija postgres; solo excluye entradas de otras bases no aplicables.
Los ámbitos adicionales genéricos y pg_settings no reducen esa cobertura.

Precisión que actualiza las cautelas anteriores: el resultado reportado
settings=[] permite concluir **que no hay un pre-request configurado en la base
alojada examinada según el método oficial**, en el momento de la inspección.
No es una observación del runtime, ni afirma haber probado recepción de recarga.
La comprobación adicional del entorno se distingue en la guía para self-hosting;
no se mantiene como requisito inaccesible para preparar este cambio alojado.
functions=[] continúa sin probar inexistencia de funciones no configuradas.

Se completó localmente el [plan de activación y reversión](../t034-plan-activacion-hook.md):
instalación del archivo exacto con hash
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd,
verificación de función/ACL, configuración limitada a authenticator/base postgres,
y recarga documentada con NOTIFY pgrst, 'reload config'. Incluye SQL **propuesto,
no ejecutado** con guardas de línea base y reversión mediante RESET exclusivo de
esa clave/ámbito, conservando configuración ajena. Si aparece un hook previo,
se detiene antes de sustituirlo y exige composición revisada. No pg_reload_conf,
ALTER SYSTEM, RESET ALL, borrados o limpieza.

El mecanismo está documentado; no se afirma haberlo autorizado o ejecutado, ni
que haya sido recibido por el proceso PostgREST. Instalación, comprobaciones de
catálogo, recarga emitida y comportamiento HTTP se distinguen como evidencias
separadas. El plan no habilita helpers o aplicación; futuras operaciones y
pruebas HTTP necesitan autorización expresa y alcance delimitado.

Solo cambió documentación local. Sin SQL, CLI, HTTP, consultas al proyecto,
funciones, ALTER/NOTIFY, migraciones, operaciones remotas o nuevas pruebas de
laboratorio. Candidatas, migración activa, helpers, tasks.md, checkpoint,
manifiesto y lock intactos. F03 failed, corrida blocked, T034 pendiente, 50/69;
applicationEnabled=false.


### 2026-12-02 — revisión estática final del plan y candidata acotada

Se revisaron el plan de activación/reversión y la candidata con SHA-256
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd,
coincidente. No se modifican sus archivos. Solo se añade esta evidencia.

Seis comprobaciones estáticas ad hoc del texto real del plan: hash exacto;
únicos ALTER ROLE dirigidos a authenticator IN DATABASE postgres; orden de
transacción/guarda/NOTIFY/COMMIT; detección por clave literal de ajustes nuevos
en los ámbitos relevantes y reversión condicionada al valor propio exacto;
ausencia de mutaciones de otros parámetros/recursos; límites de validación
explícitos. Seis correctas, salida 0. No se ejecutó ni interpretó SQL en un
motor: estas aserciones no acreditan sintaxis aceptada, permisos o ejecución.

Además, `wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s
/mnt/e/UniMarket/tools/f03-lab -p test_prerequest_alternative.py`: diez pruebas
offline correctas, salida 0; sin Docker, HTTP ni laboratorio SQL. Cubren hash de
objetos protegidos, alcance del guard, ausencia de activación dentro de la
candidata y preservación de hook anterior en la composición local revisada.

Conclusión: revisión estática satisfactoria **bajo la ventana sin modificaciones
concurrentes exigida por el plan**. La guarda de activación rechaza cualquier
entrada visible de esta clave, incluso vacía. La de reversión exige la única
entrada propia con valor exacto; no elimina cambios ajenos. ALTER/RESET son
exclusivos de esta clave/rol/base, preservando los demás parámetros. No hay una
garantía de bloqueo atómico de otros operadores entre la comprobación y el
cambio; si no se puede asegurar esa ventana, detenerse sin activar/revertir.

Pasos futuros separados en el plan: sección 4 instala solo el archivo exacto,
seguida de verificación de metadatos/ACL; sección 5 configura/recarga mediante
su bloque completo con guardas; sección 6 distingue metadatos de pruebas HTTP;
sección 7 revierte solo la entrada propia. No ejecutar líneas ALTER/NOTIFY
sueltas omitiendo guardas. Instalación o NOTIFY no prueban runtime ni aprueban F03.

No se ejecutaron SQL, CLI, ALTER, NOTIFY, migraciones, peticiones, conexiones,
operaciones o limpieza remotas. Plan, candidatas, migración activa, helpers,
tasks.md, manifiesto, checkpoint y lock intactos. applicationEnabled=false;
F03 failed, corrida blocked, T034 pendiente, 50/69.


### 2026-12-02 — lanzador dedicado preparado para la autorización vigente

La usuaria solicitó un comando PowerShell 7 completo con entradas ocultas para
la candidata 85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd,
activación exclusiva authenticator/base postgres, NOTIFY y solo F03. Se prepara
scripts/activate-hook-f03-manual.ps1 y tools/f03-activation, sin ejecutar esa
operación. [Comandos, entradas, fases y límites](../t034-ejecutar-hook-f03.md).
No se reutiliza el helper antiguo (restringido a laboratorio) ni Continue, que
podría avanzar más allá del caso autorizado.

El runner fija hash de candidata, CLI 3.4.0 y SQL de configuración/reversión del
plan; reutiliza el constructor explícito seguro y el transporte PowerShell.
Entrada oculta y entorno hijo para contraseña/publicable; sin .env, PAT,
service_role, credenciales Auth, secretos en argumentos/archivos o logs completos.
Direct PostgreSQL verify-full/CA aprobada; sin fallback; telemetría 1. Compara
checkpoint/origen/lock de la corrida exacta, sin modificarlos, y sus UUID/estados
antes de acceder a fixtures. Solo lee datos vinculados a esos IDs y relaciones.

Orden: guardas de destino/autoridad/colisiones/configuración/datos; instalación
única del archivo íntegro por db query con stdin (no db push ni otras migraciones);
verificación de función/ACL y conservación de metadatos/datos; configuración por
base y NOTIFY con las guardas exactas del plan; 18 peticiones anónimas de F03
(seis lecturas base y doce denegaciones de escritura), con snapshots posteriores
incluso en fallo. La vista debe dar 42501 con marcador, no solo cualquier 401.
No ejecuta F04–F11, prepara fixtures/cuentas, inicia sesión o limpia recursos.

Ante fallo tras intentar activar, solo revierte la única entrada propia con valor
exacto mediante RESET+NOTIFY y verifica ausencia en catálogo; discrepancias
bloquean la reversión. Incertidumbre, cambios locales o error de rollback se
reportan sin reintento. No se borran función, schema, datos o cuentas; no se libera
el lock. La notificación enviada no se presenta como recepción/recarga probada.
El resultado futuro es independiente y no sobrescribe el F03 histórico.

Verificaciones locales completadas, salida 0:
- node --test --test-reporter=dot tools/f03-activation/flow.test.mjs
  tools/f03-activation/cli-transport.test.mjs: 30 pruebas con dobles.
- pwsh -NoProfile -File tools/f03-activation/transport-windows.test.ps1:
  8 comprobaciones reales de entorno PowerShell->Node con valores sintéticos,
  sin ejecutar CLI, SQL o red.
- pwsh -NoProfile -File scripts/activate-hook-f03-manual.ps1 -CheckOnly:
  hook_F03_launcher_ready, candidateHashMatches=true, CLI 3.4.0 fijada,
  cliExecuted=false, remoteExecuted=false; sin prompts de secretos.

La preparación corrigió una diferencia de CRLF en la comparación del Markdown;
solo se normalizan saltos del plan, nunca bytes de la candidata. No se hicieron
pruebas de integración PostgreSQL/PostgREST ni se ejecutó CLI para este nuevo
runner: los dobles no acreditan sintaxis/compatibilidad o funcionamiento real.

Hashes protegidos verificados sin cambios. Solo nuevos artefactos de lanzamiento,
pruebas offline, documentación y enlace del plan; sin cambios en candidata,
migración activa, tareas o corrida. Sin operaciones remotas, SQL, HTTP,
ALTER/NOTIFY, migraciones o limpieza remota en esta intervención. Los secretos no
se leyeron de archivos ni se solicitaron en chat. La autorización existente no se
solicita otra vez. T034 pendiente, 50/69; F03 histórico failed, corrida blocked.


### 2026-12-02 — comprobación aislada de CA y diagnóstico compartido

Se añade scripts/check-hook-ca-manual.ps1, con ruta/huella por entrada oculta
(o stdin exclusivamente para automatización local). No muestra ruta, contenido,
identidad o huella del certificado. No solicita contraseña o clave Supabase.
Comparte el núcleo tools/f03-activation/ca-validation.mjs con el lanzador y runner,
mediante scripts/hook-ca-validation.psm1; desaparece la categoría genérica
ca_invalid de esa ruta de lanzamiento, sin alterar las guardas de destino/SQL.

Distingue ruta entrecomillada, formato/ruta no local inválida, archivo no legible,
huella mal formada o distinta, PEM/DER inválido, propiedad CA inválida, fechas
inválidas, vigencia futura y certificado vencido. No quita comillas/espacios ni
elige silenciosamente el primer certificado de una cadena. Verifica bytes con
la huella aprobada antes del parseo. No incorpora fallback ni modifica verify-full.

Pruebas realizadas, salida 0:
- 58 pruebas Node (28 de CA más 30 de flujo/transporte), todas offline.
- 8 comprobaciones PowerShell de categorías y CheckOnly. Se comprobó que el
  nuevo módulo no descarga el transporte ya importado por el lanzador; esta
  regresión queda cubierta por la comprobación CheckOnly integrada.
- Certificados públicos sintéticos válidos, vencidos, futuros y no-CA para el
  parser real; claves de generación solo efímeras en memoria, nunca guardadas.
  Dobles para rutas/errores/fechas y comprobación de salida sin datos privados.

Validación aislada real del archivo público aprobado y de la huella facilitada
por la usuaria (entradas omitidas aquí):

```json
{
  "category": "ca_valid",
  "stage": "local_ca_validation",
  "exitCode": 0,
  "hashMatches": true,
  "certificateAuthority": true,
  "withinValidity": true,
  "remoteAttempted": false
}
```

Se volvió a calcular el hash después: approvedCertificateUnchanged=true.
No reproduce el ca_invalid histórico ni identifica retrospectivamente la entrada
que lo causó. Es comprobación del material de CA local, no del TLS del servidor.
[Comando y categorías](../t034-ejecutar-hook-f03.md).

No se ejecutó -Execute, CLI, SQL, HTTP, conexión, cambio de permisos, migración o
limpieza remota. No se leyó .env ni se imprimieron secretos o el certificado.
Certificado aprobado, candidatas, migración activa, tasks.md, manifiesto,
checkpoint y lock intactos. F03 histórico failed, corrida blocked, T034 pendiente,
50/69; no se activa hook ni aplicación mediante esta comprobación.


### 2026-12-02 — instalación incierta reportada; reconciliación de lectura preparada

Procedencia: campos sanitizados proporcionados por la usuaria, no una nueva
operación ejecutada por Codex. No se informaron categoría ni código de salida
del fallo en este mensaje. No se repite -Execute.

```json
{
  "stage": "installation",
  "candidateInstalled": "uncertain",
  "hookConfigured": false,
  "reloadNotified": false,
  "F03": "not_run",
  "dataUnchanged": null,
  "rollback": "not_needed",
  "remoteAttempted": true
}
```

Revisión local: el estado uncertain se asigna antes de retornar la llamada de
instalación. Esa llamada aún puede fallar en guardas locales, al iniciar CLI,
durante SQL o después al revisar salida/archivos. remoteAttempted es acumulativo
y también cuenta lecturas previas: no confirma envío ni commit del archivo.
La rama de activación/NOTIFY no se alcanzó según ese flujo; sus flags false no
son metadatos frescos ni excluyen cambios de otro actor. F03 no se inició.

La instalación usa db query con la candidata fuera de migraciones activas; ni el
archivo ni el runner insertan la versión en el historial de migraciones. Ausencia
de su versión en schema_migrations no demuestra que no esté instalada; presencia
tampoco demuestra hash o equivalencia del archivo.

[Reconciliación exclusivamente de lectura propuesta](../t034-reconciliacion-instalacion-hook.md)
y constructor puro tools/f03-activation/reconciliation-queries.mjs. Cinco SELECT
fijos sin ejecutor: identidad/TLS/metadatos del historial; conteo de versión solo
si existen tabla/columna/SELECT y visibilidad sin RLS; objetos/propietario/firma/
definición contra cuerpo del archivo exacto; ACL y USAGE/CREATE/EXECUTE efectivos;
clave del hook en ámbitos global/base/rol/rol+base. La función se busca directamente,
no solo a partir de settings, y nunca se invoca. No hay lecturas de negocio/Auth.

Hash de candidata confirmado:
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.
Hash del lote de consultas:
ff9a103a2b6c91c707c9fd95d65a3e52806c145654dad4d3d647d93044bb3a87.
Once comprobaciones estáticas correctas, salida 0. No acreditan sintaxis aceptada,
permisos o ejecución real en PostgreSQL. No hay aún resultados de reconciliación.

Se entrega primero el diagnóstico y sus límites para revisión. No se abre sesión,
no se ejecuta CLI, consulta, SQL, función hook, HTTP/F03, instalación, reversión,
activación, NOTIFY/recarga, migración o limpieza. No se lee .env ni secretos.
Código del lanzador y certificados no se modifican. Candidatas, migración activa,
checkpoint, manifiesto, origen, lock y tasks.md intactos. F03 histórico failed,
corrida blocked, T034 pendiente, 50/69; aplicación no habilitada.


### 2026-12-02 — cli_failed confirmado por reporte; lanzador de reconciliación preparado

La usuaria completó el reporte del intento histórico, sin aportar logs o secretos:

```json
{
  "category": "cli_failed",
  "stage": "installation",
  "candidateInstalled": "uncertain",
  "hookConfigured": false,
  "reloadNotified": false,
  "F03": "not_run",
  "httpChecksPassed": 0,
  "dataUnchanged": null,
  "rollback": "not_needed",
  "historicalRunUnchanged": true,
  "remoteAttempted": true
}
```

cli_failed es una categoría genérica del transporte, no SQLSTATE ni prueba de
rollback o commit. No se repite la instalación ni se fuerza una recuperación.
No se proporcionó código de salida de la CLI; no se inventa.

Se prepara scripts/reconcile-hook-readonly-manual.ps1 y tools/f03-reconciliation,
independientes de los ejecutores mutantes. Solo modos CheckOnly y ReadOnly;
SELECT fijados por hash y por nombre de consulta, ocho argumentos CLI exactos
con --read-only, SQL por stdin, contraseña oculta solo en entorno hijo,
verify-full/CA aprobada, sin fallback ni token/clave API. Se valida el destino
privadamente con la referencia confirmada y origen/checkpoint/lock conservados,
sin journal de escritura ni adquisición de locks de controlador.

[Procedimiento y comandos exactos](../t034-reconciliacion-instalacion-hook.md).
La inspección compara directamente función/definición/ACL contra la candidata
exacta aun si settings está vacío, revisa ámbitos global/por base y da contexto
al historial. No instala, activa, revierte, recarga, prueba F03/HTTP o limpia
recursos. La ausencia de historial no se interpreta como ausencia de instalación.
No contiene rama de corrección automática para un objeto discrepante.

Verificaciones locales:
- node --test --test-reporter=dot tools/f03-reconciliation/read-only-channel.test.mjs
  tools/f03-activation/reconciliation-queries.test.mjs: 38 pruebas correctas, salida 0.
- Revisión transitiva de imports: sin flow, config-sql, transporte mutante,
  controlador/journal, HTTP o rutas de provisión/limpieza.
- CLI simulada: argumentos/read-only/entorno TLS fijos, operaciones no permitidas
  rechazadas antes del proceso, secreto ausente en argumentos/salida, sin retry.
- Revisión estática del binario fijado: BEGIN READ ONLY y ROLLBACK en esa ruta.
- CheckOnly real: hook_reconciliation_ready, hash candidata/CLI/lote coincidentes,
  queryCount=5, readOnly=true, mutationAvailable=false, F03Available=false,
  dataCleanupAvailable=false, cliExecuted=false y remoteAttempted=false.

No se ejecutó ReadOnly ni -Execute, ninguna CLI/consulta/SQL/HTTP o conexión.
La primera inspección remota de esta reconciliación sigue pendiente; no hay
nuevos resultados sobre presencia de función o configuración del hook.
Los tests usaron solo datos simulados, sin acceder al checkpoint/manifiesto/lock
reales. El único borrado implementado en el wrapper afecta a su directorio
cliente temporal exclusivo, con ámbito validado; nunca datos o corrida T034.
Sin lectura de .env o secretos, sin cambio de candidatas/migración activa,
certificado, ejecutor de instalación, tareas o corrida. F03 histórico failed,
corrida blocked, T034 pendiente, 50/69; applicationEnabled=false.


### 2026-12-02 — reconciliación reportada sin objetos; defecto local del canal de lotes

Resultado sanitizado aportado por la usuaria; no se repite la consulta:

```json
{
  "installationAssessment": "objects_absent",
  "hookStillUnconfiguredInCatalog": true,
  "F03Executed": false,
  "applicationEnabled": false
}
```

Se registra ausencia de objetos según installationAssessment y hook sin configurar
en los ámbitos de catálogo inspeccionados, no una verificación del runtime ni
una prueba de qué ocurrió en el intento histórico. No se aportan conteos, ACL o
filas de historial adicionales; no se inventan. No se ejecutó F03.

Revisión local del transporte y wrapper: stdout/stderr de CLI se mantuvieron solo
en memoria y el error se redujo a cli_failed. No se adjuntaron r.status, r.error,
signal o SQLSTATE al resultado; el wrapper eliminó su directorio cliente temporal
en su cierre normal. No existe en este ejecutor un diario de diagnóstico que
conserve el error concreto. No se puede reconstruir a partir del JSON conservado;
no se inspeccionan posibles registros externos privados o secretos.

Se encontró un defecto verificable del lanzador preparado por Codex: envía la
candidata completa en una llamada db query. En el binario 3.4.0 fijado por hash,
queryRaw usa p.query({text:d,queryMode:"extended",...}); el handler db.query
reenvía el input completo a queryRaw. La candidata tiene 11 sentencias de nivel
superior y los bloques de activación/reversión 7/7. PostgreSQL no admite múltiples
sentencias en un Parse del protocolo extended. Esta incompatibilidad está
confirmada estáticamente y es consistente con objects_absent, pero no se atribuye
un SQLSTATE o código de salida al intento histórico perdido.

[Regla del protocolo, fuente primaria](https://www.postgresql.org/docs/17/protocol-flow.html#PROTOCOL-FLOW-EXT-QUERY).
[Comando diagnóstico local y bloqueo](../t034-ejecutar-hook-f03.md).
Se añade un diagnóstico puro que verifica hashes, ruta estática de queryRaw y
cuenta sentencias externas respetando comentarios, cadenas y dollar quotes;
no ejecuta ni divide el SQL para aplicarlo. historicalErrorRetained=false,
historicalSqlstate=null, historicalCliExitCode=null, retryAllowed=false.

Se incorpora una guarda local que bloquea el antiguo lanzador antes de prompts
u operaciones. No se modifica candidata, CLI binaria, SQL de activación ni
migración activa; no se cambia el resultado histórico. Una futura corrección
requiere canal de lotes transaccional compatible, diagnóstico saneado de códigos
y pruebas locales antes de habilitar; no se implementa ahora. No retirar BEGIN/
COMMIT, dividir por ';', alterar el hash o saltar guardas para reintentar.

Verificación local, salida 0: 111 pruebas Node offline (15 del diagnóstico más
las suites relevantes de flujo/CA/transportes/SELECT), 8 comprobaciones PowerShell
con fixtures públicos sintéticos y CheckOnly bloqueado como se espera. Se
actualizó ese test para exigir el bloqueo explícito, no una falsa preparación.
El diagnóstico local real informa protocolo extended, counts 11/7/7, hashes
coincidentes y cliExecuted/sqlExecuted/remoteAttempted=false. CheckOnly del
lector independiente sigue hook_reconciliation_ready, sin ejecución de CLI.

No se ejecutaron -Execute, CLI, SQL, instalación, activación, reversión, NOTIFY,
recarga, F03/HTTP, limpieza o conexión remota. No se leyeron .env o secretos.
Checkpoint, manifiesto, origen y lock no se leen/modifican en esta intervención;
tasks.md, certificado y SQL protegidos permanecen intactos. F03 histórico failed,
corrida blocked, T034 pendiente, 50/69; applicationEnabled=false.


### 2026-12-02 — adaptador psql local propuesto; ejecución cerrada para revisión

Solicitud: corregir el canal de instalación sin ejecutar cliente/SQL o conectar.
Se prepara tools/f03-activation/psql-installation.mjs con ruta absoluta y hash
explícitos del cliente psql 17.12; no descubrimiento por PATH ni descarga. No se
localizó cliente en PATH o las ubicaciones estándar comprobadas. Su distribución,
huella y prueba de integración local quedan pendientes; no se supone instalado.

El adaptador entrega un Buffer de todos los bytes exactos de la candidata a un
único proceso mediante --file=-, conserva su BEGIN/COMMIT, requiere ON_ERROR_STOP=1
y ON_ERROR_ROLLBACK=off y no añade --single-transaction, -c o fragmentos SQL.
Comparte el constructor de destino/TLS verify-full/CA y la validación de CA.
La contraseña se agrega solo al entorno del hijo; no se copia SQL a archivos ni
se guardan credenciales. -X/-w, passfile controlado inexistente, entorno mínimo
y sin configuraciones alternativas/fallback. No se ejecuta psql para validarlo:
la identificación del cliente se exige por versión declarada aprobada y hash.

El transporte db query rechaza ahora cualquier llamada mutante antes del proceso;
la integración deriva solo install a psql. Activación/reversión se rechazan como
activation_channel_unreviewed; F03 no se habilita. La puerta literal
TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false detiene el lanzador antes de
prompts y conexión con transactional_installation_review_pending. No se cambia
esta puerta por tener pruebas correctas. El lector independiente sigue ready.

Cada instancia es de intento único. Error, timeout, pérdida de conexión o estado
posterior incierto no producen otro proceso, reparación o limpieza. Se propagan
solo exitCode/processCode/SQLSTATE/señal de listas permitidas, sin mensajes o
stdout/stderr. Código 0 del cliente exige todavía verificación de metadatos.
Un fallo no se etiqueta rollback confirmado sin inspección; un error posterior
al cliente conserva su código para distinguirlo de un fallo de SQL.

Pruebas realizadas: 138 Node offline, 138 pasaron/0 fallaron, salida 0; 8
comprobaciones PowerShell, salida 0. Dobles de psql (no binario real) verifican
bytes/una sesión/transacción propia, flags, contraseña solo en entorno, rechazo
de overrides/cliente/CA/passfile, fracaso de script con exit 3, falta de cliente,
timeout, intento único y diagnóstico sin secretos. Prueban el contrato y el flujo
de fallos, no atomicidad, rollback o TLS en un servidor real. Se comprobó
CheckOnly del lector independiente sin ejecutar CLI o consultas.

[Diseño, limitaciones y evidencia local](../t034-canal-transaccional-psql.md).
[Diff de esta revisión](034-canal-transaccional-psql.diff), generado contra los
archivos anteriores a esta tarea; conserva cambios previos del repositorio.
No se modificaron manifiestos npm ni se instalaron herramientas o paquetes.
Sin CLI, SQL, cliente PostgreSQL, consultas, instalación, activación, recarga,
F03, conexiones o limpieza remotas. No se leyeron .env/secretos ni los archivos
de la corrida. Candidata, migración activa, certificado, checkpoint, manifiesto,
origen, lock y tasks.md intactos. T034 pendiente, 50/69; F03 histórico failed,
corrida blocked y aplicación sin habilitar.

### 2026-12-02 — integración real de psql, exclusivamente en laboratorio local

Comprobación: no hay psql nativo Windows/WSL; la imagen PostgreSQL previamente
almacenada contiene psql 17.12. `test-psql-installation-local.ps1 -CheckOnly`
terminó con salida 0, `client_available`. `-Run` terminó con salida 0,
`passed_local`, PostgreSQL/psql 17.12, sin descargas o contacto Supabase.

Se reutilizó el constructor compartido para suministrar la candidata exacta por
stdin con ON_ERROR_STOP=1. Éxito: salida 0 y DDL observado en una transacción.
Fallo inducido durante CREATE FUNCTION tras DDL previo: salida 3, SQLSTATE 42501,
rollback confirmado por ausencia de esquema/función y auditoría vacía. Baseline
de datos sintéticos y metadatos/ACL sin cambios. CA y hostname incorrectos:
salida 2, conexión rechazada y sin fallback. No se registraron filas, contraseña
sintética o stdout/stderr completos. 27 pruebas offline del adaptador pasaron.

Hash de candidata antes/después coincidente:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
Contenedor sin red externa y datos tmpfs; contenedor y certificados temporales
retirados y ausencia verificada. No se ejecutaron CLI Supabase, SQL remoto,
dry-run, activación, recarga, HTTP/F03 ni limpieza de recursos de la corrida.

[Detalle, comandos y límites](034-psql-integracion-local.md). Valida psql Linux
real y el plan compartido; no valida el ejecutable/adaptador Windows completo ni
permisos de Supabase. Puerta de instalación sigue false. Candidatas, migración,
checkpoint, manifiesto, original, lock y tasks.md intactos; T034 pendiente,
50/69; F03 histórico failed y corrida blocked.

### 2026-12-02 — PowerShell 7 a psql Docker: prueba local con SQL sintético

`pwsh -NoProfile -File scripts/test-psql-powershell-local.ps1`: salida 0,
`passed_local`, seis casos completados, PostgreSQL/psql 17.12 de imagen local
ya almacenada. El módulo de transporte PowerShell existente entrega stdin al
puente local y a psql Linux real; SHA-256 de bytes recibido coincide incluso con
Unicode y CRLF. Archivo sintético con BEGIN/COMMIT, ON_ERROR_STOP=1 y sin segunda
envoltura: commit y transacción única observados; fallo después de DDL/inserts,
salida 3/42501, rollback confirmado. CA/hostname/contraseña incorrectos y
certificado vencido rechazados con salida 2; sin retry o degradación TLS.

Contraseña sintética solo en entorno hijo, ausente de argumentos, salida y
archivos temporales. Overrides heredados no pasan al cliente. Seis tests offline
con dobles pasaron, salida 0. Contenedor aislado y materiales temporales retirados.
No se instaló/descargó nada, no hubo contacto Supabase ni SQL remoto, CLI Supabase,
dry-run, HTTP/F03, hook, recarga PostgREST o limpieza de recursos de la corrida.

[Detalle, iteraciones y límites](034-psql-powershell-local.md). Valida transporte
PowerShell Windows mediante WSL/Docker; no psql nativo Windows ni el lanzador de
producción completo. La candidata real no se ejecutó; hash antes/después:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
Aplicación sigue deshabilitada. Candidatas, migración, checkpoint, manifiesto,
original, lock y tasks.md intactos; T034 pendiente, 50/69; F03 failed/corrida blocked.

### 2026-12-02 — diagnóstico Buffer/texto y revisión separada de configuración

Corrección local en psql-installation.mjs: las capturas stdout/stderr pueden ser
Buffer o texto. Se decodifican en memoria para detección de secretos y extracción
del SQLSTATE permitido; no se registran mensajes completos. Salidas ausentes se
tratan como vacías y tipos inesperados se rechazan sin toString. Se conservan
solo categoría/exitCode/processCode/SQLSTATE/señal, sin alterar la candidata,
flags, transacción, intento único o canales disponibles.

70 pruebas offline pasaron, 0 fallaron, salida 0: adaptador psql, flujo y
transporte de lectura. Dobles cubren éxito/error Buffer y texto, SQLSTATE no
permitido, secretos literales/codificados en ambos streams, timeout Buffer,
salida nula y objeto inesperado, limpieza del entorno y puertas cerradas.
No ejecutan PostgreSQL, SQL, clientes o conexiones.

La nueva búsqueda de archivos/metadatos encontró seis psql.exe nativos: dos de
la instalación registrada en E:/PostGreSQL (metadatos 18.6) y cuatro en dos
directorios PostgreSQL de Descargas (metadatos 18.7). No se ejecutó ninguno ni se
instaló/descargó nada. No se encontró 17.12 en PATH, instalaciones registradas o
las ubicaciones habituales revisadas; no se afirma una búsqueda exhaustiva de
todo el equipo. Versiones de metadatos no sustituyen la validación del cliente.
El pin de producción sigue siendo 17.12; no se acepta 18.x automáticamente.

[Revisión separada y pruebas pendientes de activación/reversión](../t034-validacion-canales-configuracion.md).
Se requieren canales de bloques fijos compatibles, pruebas transaccionales y de
preservación/reversión del ámbito exacto; no basta con la instalación o con
pruebas del transporte. No se implementa/habilita ese canal en esta intervención.
TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false y activation_channel_unreviewed
se conservan. Sin -Execute, clientes PostgreSQL, Docker, SQL, consultas,
conexiones remotas, activación, recarga, F03 o limpieza. Candidata, checkpoint,
manifiesto, original, lock y tasks.md intactos; T034 pendiente, 50/69.


### 2026-12-03 — procedimiento manual SQL Editor del hook F03; solo revisión local

Se preparó [el procedimiento manual](../t034-hook-sql-editor-manual.md), sin ejecutar SQL, consultas remotas, CLI Supabase, HTTP, New, pruebas remotas ni limpieza. La candidata íntegra conserva SHA-256 `85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`; no se modifica ni incorpora a migraciones activas.

Lectura local de la corrida unimarket-t034-woQ13f: checkpoint stage=blocked, outcome=failed, cleanup=not_started y pending=null. A–E están registradas created; membresías/productos/solicitudes 4/4/3, sin IDs locales inesperados. F01/F02 observed, F03 failed, F04–F11 not_run. verified.members/technical=true, business=false. Origin, destino hash e identidades coinciden; el lock corresponde al checkpoint. Los cuatro SQL registrados conservan sus hashes. El inventario SELECT posterior a F03 corresponde a los UUID del manifiesto y sus tres claves de idempotencia; no contiene recursos ajenos.

Estos son estados locales, no un inventario remoto actual. El último resultado reportado por la operadora fue objects_absent y hookStillUnconfiguredInCatalog=true; no se volvió a comprobar. Proyecto/destino, scopes de hook, ACL, colisiones y fixtures actuales requieren la puerta manual de lectura antes de instalar. Un resultado diferente detiene el procedimiento; no se sobrescribe un hook previo ni se deduce autoridad de CREATEROLE.

La ruta documentada instala solo el archivo exacto mediante su transacción propia, verifica definición/owner/ACL y preservación de la vista, configura únicamente authenticator IN DATABASE postgres y usa NOTIFY pgrst. La reversión conserva otros ámbitos y retira solo la clave recién creada si aún coincide exactamente; deja inicialmente la función inactiva, sin DROP o limpieza. No se habilitan applicationEnabled ni los canales cerrados por escribir este plan.

Bloqueos de reanudación confirmados estáticamente: Continue rechaza blocked; el JWT de D anterior a deshabilitación solo vive en el proceso técnico, no en el checkpoint. Esta revisión no acredita que ese proceso/token siga disponible. Un F03 aislado correcto debe registrarse separado, sin borrar el fallo histórico. Si no puede demostrarse la sesión necesaria ni una reanudación revisada, reconciliar y cerrar esta corrida solo como aborted_clean después de inventario, limpieza por IDs y ausencia completa verificadas, no como T034 aprobada. No se ejecutó esa reconciliación.

Se preservaron checkpoint, origin.json, lock, señales, SQL e intentos históricos. T034 permanece pendiente; F03 histórico failed/corrida blocked; 52/69 tareas completas, sin modificar tasks.md. El procedimiento no acredita F01–F11 ni limpieza final.

### 2026-12-03 — separación de inspección antigua y hook vigente; consultas no ejecutadas

La operadora identificó que su inspección reciente correspondía a unimarket_private/reject_public_product_write, candidata de trigger 4c0a…, no a unimarket_http_guard.require_anonymous_read_only, candidata 852239…. Esa inspección no se incorpora como validación de colisiones, ACL o exposición del hook actual. Las preconsultas anteriores que sí examinaron los nombres/ámbitos correctos se conservan como antecedentes fechados, sin inferir vigencia actual.

Se preparó [la inspección específica Q1–Q6](../t034-inspeccion-hook-acotado.md) y se corrigió la referencia antigua de la puerta 5 en [el procedimiento manual](../t034-hook-sql-editor-manual.md). Consultas de contexto, colisiones exactas, defaults globales y por esquema del creador efectivo, membresías MEMBER/USAGE/SET, ACL/permisos efectivos si existen los objetos y settings de hook/esquemas. La exposición efectiva requiere además revisar Data API del proyecto en Dashboard; no se usan HTTP ni filas de negocio/Auth.

SHA-256 de la candidata vigente reconfirmado localmente: 85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd. La revisión estática confirmó que los bloques propuestos son SELECT/WITH de metadatos, sin sentencias de escritura. No es una validación de sintaxis ejecutada en PostgreSQL ni evidencia remota. Defaults de tablas de public y privilegio TRIGGER antiguo no sustituyen los requisitos de esquema/función nuevos. Un esquema ausente deja ACL efectivas pendientes, no aprobadas.

No se ejecutó SQL, conexión, CLI Supabase, instalación, activación, recarga, HTTP o prueba. No se modificaron candidatas, migración, tareas, checkpoint, manifiesto, lock o archivos de la corrida. T034 pendiente; F03 failed/corrida blocked; 52/69. Las puertas siguen cerradas.

### 2026-12-03 — revisión del cuerpo instalado: diferencia LF/CRLF reportada

La operadora reporta que el SHA-256 remoto de prosrc de
unimarket_http_guard.require_anonymous_read_only() es
e4d9acce3c5c2563b7b617d56fcf037e9a969f76ab36f63c1ae485fdc46466a8.
No se realizó una consulta remota para esta anotación. La candidata local conserva
el SHA-256 aprobado
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.

Se comprobó localmente, byte a byte, la transformación exclusiva del cuerpo
aprobado entre as $$ y $$;: por cada byte LF (0A) se insertó un único CR (0D)
inmediatamente antes. El cuerpo original no contiene CR. No hubo trim,
normalización adicional, eliminación, sustitución de contenido ni cambio de
otros bytes; se conservaron espacios, comentarios y saltos inicial/final.

| Comparación local | Resultado |
| --- | --- |
| Cuerpo original UTF-8/LF | 1.356 bytes, 29 LF; SHA-256 632621083336ac3fb5e6976bca9baf42d7918eedb0ebd28ad6d60dbcb644f6bf |
| Variante exclusiva CRLF | 1.385 bytes; 29 CR añadidos, cero otros cambios; SHA-256 e4d9acce3c5c2563b7b617d56fcf037e9a969f76ab36f63c1ae485fdc46466a8 |
| Cotejo con la huella remota aportada | Coincide exactamente con la variante exclusiva CRLF |

Se registra la discrepancia de cuerpo como diferencia de saltos de línea LF/CRLF
respaldada por esas huellas. La comparación literal body_matches contra el hash
LF seguirá dando false; no se cambia el hash esperado, la candidata, el código
de verificación ni su guarda para forzar un resultado true. Esta revisión
explica la diferencia de formato; no acredita el hash del archivo completo
ejecutado ni convierte automáticamente la instalación en aceptada.

No se aportan en este intercambio nuevos resultados de propietario, firma,
search_path, seguridad, ACL/permisos efectivos, inventario del esquema,
preservación de vista/base o exposición Data API. Las inspecciones anteriores de
la candidata de trigger no validan estos objetos. Antes de considerar la fase
posterior deben constar las verificaciones actuales de la candidata vigente:
esquema/función dueños postgres; una función sin argumentos/void/plpgsql,
SECURITY INVOKER y search_path vacío; sin objetos adicionales; USAGE/EXECUTE
previstos sin CREATE/grant option para API, sin permisos inesperados directos o
heredados; vista/base/fixtures preservados; esquema guard no expuesto y ámbitos
del hook reconfirmados según el procedimiento vigente, preservando cualquier
configuración que aparezca. No se afirma que estas comprobaciones hayan pasado.

No se habilita activación o F03 con este registro. Se conserva applicationEnabled=false,
T034 pendiente, 52/69, F03 histórico failed y corrida blocked. Solo cambió este
expediente: no se ejecutaron SQL, CLI, conexiones, instalación, activación,
recarga, HTTP/F03 o limpieza; candidata, migración y archivos de la corrida
permanecen intactos.

### 2026-12-03 — revisión estática de fase B completa y aceptación esperada de Q6

Se reconfirma el registro anterior: el archivo aprobado conserva LF y SHA-256
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.
La huella remota de prosrc aportada por la operadora coincide exactamente con
la variante del cuerpo que añade solo 29 CR antes de sus 29 LF, sin trim ni
otros cambios. No se convierte body_matches literal en true ni se modifican
candidata/verificadores; la explicación LF/CRLF queda explícita para revisión.

Se revisó el bloque íntegro BEGIN–COMMIT de la sección 5, fase futura B, de
[plan de activación](../t034-plan-activacion-hook.md). Coincide con ACTIVATE_SQL
de tools/f03-activation/config-sql.mjs tras leer el Markdown con saltos LF;
SHA-256 del bloque: e8eada7893cc231a2d6a4a2969f5808a4c436de81cc8fe6225f44893d3b11b1e.
No se ejecutó ni se modificó el bloque.

Guardas presentes: transacción completa, lock_timeout 5 s, statement_timeout
30 s; current_user=postgres y base postgres; rechazo si existe cualquier entrada
literal pgrst.db_pre_request (incluso vacía) en los cuatro ámbitos pertinentes:
global, base, authenticator global y authenticator/base. Solo configura esa clave
para authenticator IN DATABASE postgres y notifica reload config en pgrst;
COMMIT termina la transacción. No cambia db_schemas, otros parámetros, ACL,
membresías, dueños o funciones. No se ejecutan extractos de ALTER/NOTIFY sueltos.

Límites: el bloque no verifica por sí mismo destino de proyecto, session_user,
definición/propietario/ACL de función, exposición Data API, fixtures ni autoridad
efectiva para configurar. Son precondiciones externas del procedimiento. Su
consulta de baseline no garantiza exclusión frente a otro administrador que
cambie configuración entre comprobación y ALTER; se requiere la ventana sin
modificaciones concurrentes prevista. No inferir permiso por CREATEROLE/ADMIN
OPTION ni ignorar un error. La coincidencia LF/CRLF no completa esas puertas.

Q6 de [la inspección vigente](../t034-inspeccion-hook-acotado.md), antes de una
eventual activación: cero filas para la clave db_pre_request en todos los ámbitos
inspeccionados. Puede devolver filas de db_schemas: deben conservarse; no se
exige cero filas totales. Dashboard debe confirmar que unimarket_http_guard no
está expuesto. Cualquier entrada de hook previa, aun vacía, detiene la ruta.

Después de una activación autorizada futura: exactamente una fila de hook,
role_scope=authenticator, database_scope=current_database (base postgres),
parameter_name=pgrst.db_pre_request y configured_value=
unimarket_http_guard.require_anonymous_read_only. Ninguna otra fila de hook y
db_schemas sin cambios; esquema guard no expuesto. Esto solo verifica catálogo,
no recepción de NOTIFY, recarga efectiva ni funcionamiento HTTP. No hay aquí
un resultado remoto nuevo de Q6 ni aprobación para activar.

Solo se actualizó este expediente. Sin SQL, CLI, conexiones, activación, recarga
o F03. No se tocaron candidata, migración, tareas o archivos de la corrida;
applicationEnabled=false, T034 pendiente, F03 failed/corrida blocked, 52/69.

### 2026-12-03 — pendientes revisados; resultado F03-only aún no recibido

La solicitud de registrar una comprobación aislada no incluía el JSON. Se pidió
la salida sanitizada; no se inventa categoría, éxito, conteos, integridad de datos
o resultado remoto. No se registra F03-only como ejecutado/aprobado en ausencia
de ese contenido ni se sobrescribe F03 failed histórico.

Se preparó [la revisión exacta de pendientes locales y Supabase](../t034-pendientes-tras-f03-only.md)
usando el plan F01–F11, las dependencias T034–T039 y el procedimiento manual
vigente. F01/F02 permanecen observed en la evidencia histórica; F04–F11 not_run.
F03-only cubre únicamente catálogo, no las tablas base ni todos los actores.
Continue rechaza blocked; no existe una reanudación revisada que pueda
suponerse habilitada y el checkpoint no acredita el JWT técnico previo de D.

Siguiente paso propuesto: recibir/registrar el JSON real y revisar localmente
la continuidad/guardas y sesión D antes de considerar más pruebas. No repetir
F03, limpiar recursos, iniciar New ni editar el checkpoint. T034 pendiente,
52/69. No se ejecutaron SQL, CLI, HTTP, conexiones, pruebas o limpieza; archivos
de la corrida y candidatas/migración/tasks.md intactos.

### 2026-12-03 — JSON recibido: comprobación aislada F03-only del catálogo

Después de la solicitud anterior, la operadora aportó la salida real sanitizada.
Se conserva íntegra en [034-f03-only-resultado-reportado-2026-12-03.json](034-f03-only-resultado-reportado-2026-12-03.json).
La anotación anterior de JSON ausente queda como antecedente de recepción; este
nuevo registro documenta el resultado sin reejecutar ninguna comprobación.

| Campo/resultado reportado | Valor |
| --- | --- |
| category / stage / scope | F03_catalog_only_completed / completed / catalog_only |
| catalogChecks | passed |
| httpAttempted / httpChecksPassed / denialsPassed | 5 / 5 / 3 |
| GET / HEAD | 200 / 200; public_read_allowed |
| POST / PATCH / DELETE | 401 / 401 / 401; SQLSTATE 42501; anonymous_write_denied |
| dataUnchanged / artifactsUnchanged | true / true |
| remoteAttempted | true, en la ejecución reportada por la operadora |
| F03Historical / applicationEnabled / T034Complete | failed / false / false |

El alcance limitado acredita los checks de catálogo reportados y su inventario
acotado, no todo F03 ni toda RLS. No prueba por sí mismo ACL/owner de catálogo,
otros actores/rutas/RPC, F04–F11 o limpieza. El fallo F03 histórico y la corrida
blocked siguen intactos; no se marca ningún checkbox ni se reescribe el estado.

Se revisaron [los pendientes exactos](../t034-pendientes-tras-f03-only.md),
separando consolidación/diseño local de pruebas Supabase. Próximo paso seguro:
revisión local de continuidad desde blocked y del requisito del JWT previo de D,
sin editar checkpoint, repetir F03, iniciar otra corrida o limpiar recursos.
No inferir que Continue esté habilitado por el éxito aislado.

Solo documentación y JSON sanitizado. No se ejecutaron SQL, CLI, conexiones,
HTTP, pruebas, carga o limpieza para este registro; no se leyeron/modificaron
checkpoint, manifiesto, origin, lock o archivos de la corrida. T034 pendiente,
F03 histórico failed/corrida blocked; 52/69 conservado.

### 2026-12-03 — línea base de dependencias revisada; CheckOnly local correcto

Se revisó el corte de manifiestos versionado en el commit local
0dff65b21c1a91c678494aebd9737639996a9d34, no una reconstrucción del lockfile antiguo.
Antes del cambio, 49/50 entradas del contrato por fases coincidían; la quinta,
package-lock.json, era la única distinta. La nueva base conserva las otras 49
huellas y registra la procedencia y el hash antiguo como histórico.

[Revisión y resultados](034-linea-base-dependencias-2026-12-03.md):
49 pruebas offline correctas, cero fallidas/omitidas, salida 0; SQL solo como
texto y acciones/inventarios mediante dobles y temporales sintéticos propios.
CheckOnly salida 0 con localImplementationReady=true y remoteExecutionReady=false.
La nueva huella esperada del lockfile es
708e88bf291f026bc3d85fa822d5b5d365aa6a765e3ce2a69a2d26e9391d7bd0;
la anterior 4d80d800c945ea1d7a2428686a3dcec50748bf4619bb3750af8e8d10b5aa32c3
queda registrada, no borrada de la historia.

phase_hash_mismatch resuelto localmente para ese contrato; la puerta remota se
cierra explícitamente. No existe una ruta aislada revisada F04–F11: Continue
rechaza blocked y la sesión JWT previa de D se vacía en close(). No se reanuda,
crea o limpia una corrida, ni se cambian sus archivos o estados. F03 histórico
failed permanece junto al resultado aislado de catálogo, sin sobrescribirlo.

No se ejecutaron SQL, CLI Supabase, conexiones, HTTP, carga, pruebas remotas o
limpieza real. No hubo lectura de .env/secretos ni de artefactos de la corrida.
No se cambiaron tareas, candidata o migración; no hubo commit/push. T034 pendiente,
52/69. El siguiente paso manual es solo CheckOnly; la continuación requiere
diseño/revisión independiente, no otra habilitación automática por hash.

### 2026-12-03 — diseño local de suplemento F04–F11, sin ejecución

Se documentó [el diseño independiente](../t034-f04-f11-diseno.md) y su contrato
descriptivo, sin crear un ejecutor ni un expediente de corrida. Registro separado
para P_N/R_N y decisiones F10, guardas de inmutabilidad del padre, presupuesto,
intención durable, snapshots y resultado incierto sin retry/limpieza. La futura
limpieza requiere revisar IDs padre + suplemento; no usar el manifiesto antiguo
como inventario completo ni modificarlo para incorporarlos.

La sesión previa de D no es recuperable del checkpoint y un login nuevo no la
reemplaza. Perfil íntegro bloqueado antes de login/red; perfil parcial con sesiones
actuales solo propuesto, sin aprobación de cobertura o habilitación. No se
reactiva D, repite F03 ni altera F01–F11 histórico.

[Comprobación documental](034-f04-f11-diseno-local.md): JSON/enlaces coherentes,
8 casos y 16 guardas cubiertos por 26 pruebas planificadas; **cero pruebas de ese
diseño ejecutadas**. Los 50 hashes por fases siguen coincidiendo, puerta remota
false. No se repitieron las suites de línea base ni CheckOnly por no haber cambios
en su código. La copia de integración se prepara para reflejar estos documentos
y la nueva línea base, sin CI remota, commit o push.

Sin SQL, conexiones, HTTP, cuentas/fixtures, limpieza o lectura/modificación de
checkpoint, manifiesto, origen o lock. Tareas/SQL/candidatas y resultados históricos
intactos. T034 pendiente, F03 histórico failed/corrida blocked; 52/69.
