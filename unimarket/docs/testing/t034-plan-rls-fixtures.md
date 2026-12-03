# T034 — plan mínimo de validación funcional de RLS y fixtures

## Incidencia F03 y propuesta incremental — 2026-11-30

La corrida conservada sigue blocked, F03 failed; F01/F02 observed, F04–F11 not_run.
No repetir ni reiniciar sus casos automáticamente. El laboratorio aislado midió
POST/PATCH/DELETE: 500/55000 sin trigger, 401/42501 con trigger, sin modificaciones
ni grants DML. En anon la función no entró: el rechazo fue de permisos con vista
marcada modificable. Control postgres confirmó el observador. Detalles/límites:
[seis resultados](evidencias/034-f03-postgrest-local.md).

La [candidata incremental](../../supabase/candidates/20261130000100_public_catalog_readonly_guard.sql)
añade ese mecanismo. El archivo exacto pasó validación en PostgreSQL 17.12 y
PostgREST 12.2.3 locales, incluidas autoridad, colisiones y tres denegaciones anon
sin efectos; no se aplicó ni aprobó para Supabase.
Conservar proyección/filtros/ACL/RLS, no conceder escritura para hacer pasar F03.
Antes de ejecutarlo: revisar migrador y autoridad de trigger/función, defaults y
colisiones; revisión y autorización por hash separadas para dry-run/aplicación.
Después harían falta metadatos y validación funcional autorizada en la versión
real del proveedor, sin usar BYPASSRLS para los casos. El plan de una futura
ejecución/reconciliación debe revisar los fixtures existentes, sin duplicarlos
ni ampliar limpieza. Esta propuesta no autoriza acciones sobre la corrida actual.
Se mantienen F03 y sus trazas ACC-02/20, ACC-S2-06, RF-06/HU-03/CA-06 y
RF-32/HU-17/CA-32; sin nuevos requisitos, cancelaciones o tareas completadas.

**Revisión estática posterior, 2026-11-28:** procedimiento vigente en
[t034-revision-estatica-fases.md](t034-revision-estatica-fases.md). La pausa técnica
captura y retiene el JWT anterior de D con un proceso vivo antes del SQL Editor;
perder esa sesión impide afirmar ese escenario. Se documentan conteos exactos
en las tres pausas. Contrato remoto false; T034 pendiente, 50/69.

**Actualización 2026-11-28:** flujo por fases implementado con verificación local,
sin ejecución remota ni nueva corrida. El inventario y F01–F11 de este plan se
conservan; el [procedimiento vigente](t034-flujo-por-fases.md) sustituye las entradas
históricas. Nuevo checkpoint, pausa antes de membresías, SQL Editor para altas/
cambios técnicos/limpieza y Auth-only final. T034 pendiente, 50/69; revisión de
la implementación antes de habilitar el contrato remoto, actualmente false.

**Actualización vigente, 2026-11-27:** la corrida que falló en members_prepare
quedó aborted_clean tras limpieza manual comercial y Auth-only; cinco ausencias
registradas y lock liberado. F01–F11 siguen sin ejecutar. Nuevos arranques están
bloqueados por sql_editor_plan_pending hasta revisar e implementar la
[ruta por SQL Editor](t034-ruta-sql-editor.md), incluidas pausas, continuidad y
limpieza. El resto del documento conserva alcance/autorización e historial;
no ejecutar los comandos históricos para recrear cuentas de la corrida cerrada.

2026-11-27. **Autorización expresa recibida para F01–F11, preparación sintética y limpieza acotada al manifiesto; ejecución aún no iniciada.** La autorización corresponde a la instrucción posterior del solicitante, no a la aplicación previa de la migración. El ejecutor dedicado ya está implementado y probado solo con dobles; no se inicia ninguna ejecución real en esta etapa. Los apartados que solicitan aprobación se conservan como antecedentes; el alcance autorizado vigente se precisa a continuación.
Fuentes: tasks.md T034–T039; spec.md ACC-01–20 y ACC-S2-05/06; contratos HTTP/UI;
candidata de hash `1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4`.
Los estados antiguos de los documentos de diseño son históricos frente al
resultado de aplicación y metadatos reportados en el expediente T034.

## Autorización vigente y bloqueo de ejecución

El solicitante autoriza exclusivamente UniMarket Desarrollo: cinco cuentas
sintéticas, cuatro membresías, cuatro productos y tres solicitudes iniciales,
los cambios estrictamente requeridos por F01–F11 (incluidos P_N/R_N dentro del
máximo previsto por este plan) y limpieza final únicamente por claves del
manifiesto. Se debe confirmar el destino antes de cada fase de escritura.
Discrepancia, conteo inesperado o fallo de limpieza obliga a detenerse; si la
limpieza queda parcial, conservar el manifiesto. No se autoriza carga,
concurrencia ni E2E, ni modificar otros objetos o usar datos reales.

La instrucción actual pide limpiar al final de esta corrida. Sustituye la
propuesta de conservar estos fixtures para T035–T039: tras una limpieza completa
no quedarían disponibles, por lo que esas suites requerirán preparación y
presupuesto propios. No afirmar disponibilidad de fixtures ni cerrar T034 solo
por tener resultados históricos satisfactorios después de eliminarlos.

Implementación local vigente: scripts/t034-rls-preflight.mjs y sus módulos,
conectados al lanzador PowerShell 7. Requiere tres entradas: SUPABASE_URL,
SUPABASE_PUBLISHABLE_KEY y SUPABASE_ACCESS_TOKEN; además se coteja en privado la
referencia ya confirmada en Dashboard. No requiere contraseña SQL ni referencia
como SUPABASE_PROJECT_ID, ni leer credenciales de archivos. El PAT queda limitado
a controles administrativos de destino/preparación/limpieza; los casos usan solo
clave publicable y JWT de actores sintéticos. Clave Admin Auth existente obtenida
en memoria, exclusivamente para las cinco cuentas, sin usarla para RLS de negocio.

[Procedimiento y comando exacto](t034-ejecucion-manual.md). -CheckOnly reconoce el
ejecutor sin pedir entradas ni conectar. 21 tests Node y 23 controles PowerShell
locales correctos, salida 0; no prueban RLS remoto. Ejecución real F01–F11 pendiente,
sin cuentas, datos o manifiesto de corrida remota creados. La autorización sigue
vigente; no se solicita de nuevo y no se salta la puerta T034 del runner general.

El ejecutor comprueba T006/T041/T069, hash de candidata, nombre/ref/estado activo
por fase, tablas vacías y presupuestos exactos. El manifiesto privado excluye
correos/secretos y un lock local evita reiniciar sobre una corrida incompleta.
Una discrepancia conserva ese estado y detiene; no compensa ni limpia al fallar.

## 1. Estado y puertas

La aplicación con salida 0 y los metadatos están reportados; no se repiten.
Falta demostrar permisos con identidades reales de prueba, datos visibles y
ocultos, intentos denegados y comprobación de ausencia de efectos.

T034 requiere una **comprobación previa acotada por un operador autorizado**,
como parte de la preparación externa del entorno. No exige cerrar T036 antes
de poder abrir T035: hacerlo crearía el ciclo semántico T034→T035→T036→T034.
La matriz completa de integración T036 mantiene sus dependencias y su alcance;
el preflight siguiente no la marca completa ni permite saltar las guardas del
runner remoto. No marcar T034 para habilitar artificialmente ese runner.
Este plan no ejecuta ni implementa una suite o procedimiento de aprovisionamiento.

Antes de ejecutar se debe aprobar expresamente: proyecto dedicado, operador,
cinco cuentas nuevas, cuatro membresías, preparación/cambios de fixtures,
lecturas de esas filas, escrituras positivas y negativas de los casos de este
plan, exclusividad de la ventana y limpieza delimitada. Las credenciales se
introducirán de forma oculta; nunca `.env`, logs, Git ni evidencia compartida.
La exposición efectiva de Data API debe permitir el recorrido de prueba previsto;
si falla por configuración, detenerse sin ampliar permisos como arreglo automático.

**Límite obligatorio de destino:** toda futura escritura, incluidos Auth,
membresías, cambios técnicos, negativos y limpieza, se limita al proyecto
dedicado UniMarket Desarrollo ya confirmado. Antes de cada fase, comparar
privadamente el destino aprobado con el proyecto seleccionado en Dashboard y
con las URL/configuraciones del cliente Auth/Data API y del backend usado.
Usar modo process y UNIMARKET_TARGET=development cuando corresponda. Ese marcador
no sustituye la comparación: la etiqueta production del proveedor tampoco define
el uso del proyecto. Destino ausente, diferente o no verificable implica parar
**antes de escribir**, sin fallback a otro proyecto ni vinculación automática.

Las lecturas se limitan a datos sintéticos autorizados. Para Data API usar filtros
por los IDs exactos de fixtures; para detalle API, sus referencias privadas.
Antes de probar el listado sin filtro comercial, confirmar que el contenido que
puede devolver también está autorizado y es sintético. Si comparte datos fuera
de ese alcance, dejar esa parte pendiente; no añadir filtros comerciales ni leer
otras páginas para buscar fixtures sin permiso.

## 2. Identidades sintéticas mínimas

| Alias | Preparación propuesta | Función / casos |
|---|---|---|
| V | Sin cuenta, sin JWT; clave publicable en acceso directo a Data API. | F02/F03: catálogo público permitido; bases y escrituras denegadas. |
| A | Cuenta nueva y membresía enabled=true. | F01/F04/F05/F06/F07/F09/F10: dueño, publicación, lectura propia y vendedor que acepta/rechaza. |
| B | Cuenta nueva y membresía enabled=true. | F01/F04/F05/F08/F09/F10/F11: comprador, dueño de P_B, autocompra denegada, lectura participante y decisión ajena denegada. |
| C | Cuenta nueva y membresía enabled=true. | F01/F04/F05/F09/F10: miembro habilitado y tercero sin acceso a solicitudes A/B ni derecho a resolverlas. |
| D | Cuenta nueva; habilitada únicamente durante la preparación y después enabled=false. | F01/F02/F04/F05/F06/F08/F10: catálogo público permitido, producto P_D excluido y operaciones privadas denegadas. Conservar JWT anterior al cambio para comprobar habilitación vigente. |
| E | Cuenta nueva de Auth, sin fila de membresía. | F01/F02/F04/F05/F06/F08/F10: catálogo público permitido; sin autoalta ni negocio habilitado. No equivale a sesión inválida. |
| I | Sesión ausente/credencial inválida de prueba, sin usar tokens ajenos. | F01: rechazo privado; no requiere una sexta cuenta. |

No reutilizar usuarios existentes. Usar correos y nombres completamente ficticios
en un espacio de prueba acordado; el operador podrá confirmar las cuentas de
prueba por Auth sin enviar correo a personas reales. No cambiar la política de
registro ni añadir una pantalla de alta. A/B/C/D suman cuatro membresías; E no
debe poder autoinscribirse ni habilitarse.

Para acreditar RLS, todas las acciones comerciales usan **clave publicable y
JWT del actor**, o V sin JWT. No usar postgres, service_role, el propietario de
tablas ni SET ROLE/suplantación para aparentar permisos de usuario. El operador
administrativo queda separado: solo crea cuentas/membresías, realiza los dos
cambios técnicos del apartado siguiente y, tras aprobación, la limpieza.

## 3. Datos, secuencia y manifiesto privado

Preparación propuesta: **cuatro productos y tres solicitudes iniciales**.

| Alias | Propietario / partes | Estado y casos |
|---|---|---|
| P_A | A | Disponible; F02/F05 lectura permitida, F08 solicitud ajena válida/autocompra de A denegada y F10 resolución de sus solicitudes. |
| P_B | B | Disponible; F02 lectura, F08 autocompra de B denegada y F11 conflicto de clave/otro producto. |
| P_H | A | Oculto solo después de R_H; F02/F05 exclusión pública y lectura propia, F08 nuevo intento denegado y F09/F11 historia/reintento. |
| P_D | D | Disponible con dueño deshabilitado; F02/F05 excluido y F08 solicitud nueva denegada. |
| R_A | B compra P_A de A | pending; F09 privacidad y F10 denegación ajena antes de aceptación por A. |
| R_R | B compra P_A de A, otra clave | pending; F09 privacidad y F10 denegación ajena antes de rechazo por A. |
| R_H | B compra P_H de A | pending, creada antes de ocultación; F09 lectura histórica y F11 reintento sin duplicación. |

Orden necesario, sin omitir ni desactivar triggers:

1. Crear cinco cuentas nuevas y las cuatro membresías mediante operador autorizado.
2. Obtener sesiones A/B/C/D/E sin imprimir credenciales. Crear P_A/P_H con A,
   P_B con B y P_D con D, mediante API o Data API con sus JWT reales y solo las
   cinco columnas insertables. No insertar solicitudes como administrador: sus
   triggers dependen de auth.uid() y membresía válida.
3. Crear R_A/R_R/R_H con B y claves de intento distintas. Registrar privadamente
   los IDs devueltos, partes y estado inicial; una respuesta incierta no habilita
   repetir con otra clave ni suponer que no hubo efecto.
4. El operador cambia **solo** P_H.is_available de true a false y **solo** la
   membresía D.enabled de true a false, identificándolos por sus claves exactas.
   Confirmar los valores anteriores y una fila afectada por cambio; si difieren,
   detenerse. No añadir endpoints de edición/habilitación ni tocar otras filas.
5. Registrar el orden crear R_H→ocultar P_H y conservar la clave de R_H para B.
   Congelar el resto de fixtures; no admitir escrituras concurrentes externas.

Valores propuestos: textos ficticios no vacíos, categoría libre de prueba y
precio `1.23`, dentro de los límites 160/5000/80/200 y recorte U+0020 aprobados.
No inferir moneda ni usar datos/publicaciones del prototipo como realidad.

El manifiesto de la ejecución asocia un alias de corrida con los cinco usuarios,
cuatro membresías, productos, solicitudes y claves de intento exactas, indicando
cuáles se crearon en esta corrida. Se mantiene privadamente por el operador;
la evidencia compartida contiene solo alias, estados, conteos y resultados.
No guardar JWT, contraseñas, claves de acceso/API ni referencias de proyecto en
el manifiesto. Las claves de intento son UUID técnicos distintos de credenciales;
su asociación a B se mantiene privada para ejecutar F11, nunca como permiso.

El preflight permite como máximo **un producto adicional P_N y una solicitud
adicional R_N**; registrar sus IDs inmediatamente. P_N acredita F06/F07 y R_N
acredita F08 y el reintento secuencial de F11. Total previsto máximo: cinco
productos y cuatro solicitudes. Los intentos denegados no deben aumentar ese
conjunto. Si aparecen filas inesperadas, registrarlas privadamente, parar y
revisar; no ampliar el presupuesto ni borrar la evidencia de un fallo.

## 4. Matriz mínima previa a T034

Ejecutar primero lecturas, después escrituras acotadas. Contrastar Data API directa
para RLS y la API única para autorización/contrato: una denegación en Express
no prueba por sí sola RLS. La creación del fixture tampoco sustituye aserciones.

| Caso | Acción futura y resultado esperado | Traza |
|---|---|---|
| F01 — identidad | Login de A/B/C permite comprobar identidad propia; D está deshabilitado y E sin membresía. Sesión inválida/ausente no entra a rutas privadas. D/E siguen pudiendo consultar el catálogo público. | ACC-01/02/03; RF-03→HU-02→CA-03, RF-06→HU-03→CA-06. |
| F02 — vista pública | V y los autenticados consultan vista/listado/detalle: solo P_A/P_B de los fixtures iniciales; P_H/P_D ausentes. Exactamente siete campos públicos; sin owner_id, disponibilidad interna, imágenes, miembros o solicitudes. | ACC-07/08/20, ACC-S2-05/06; RF-10→HU-06→CA-10, RF-06→HU-03→CA-06. |
| F03 — bases anónimas | V intenta lectura de las tres tablas base, incluso selección por columna conocida, y escritura. Todo denegado; ningún dato base expuesto ni efecto. La escritura de la vista también se deniega. | ACC-02/20, ACC-S2-06; RF-06→HU-03→CA-06, RF-32→HU-17→CA-32. |
| F04 — membresía | Cada autenticado ve solo su fila de membresía; E no ve ninguna. Intentar alta propia, cambiar enabled o leer membresía ajena no concede acceso ni modifica datos. D puede leer su propia fila disabled; eso no habilita negocio. | ACC-03/20; RF-06→HU-03→CA-06. |
| F05 — lectura de productos | A/B/C ven los disponibles de oferentes habilitados. A puede leer su propio P_H directamente bajo la política prevista; B/C no. La vista y GET público ocultan P_H incluso a A. D/E no leen productos base; ver catálogo público no los habilita. | ACC-03/07/08, ACC-S2-06; RF-06→HU-03→CA-06, RF-10→HU-06→CA-10. |
| F06 — creación y columnas | A crea P_N con los cinco campos permitidos; confirmar propietario A, disponibilidad/fechas derivadas. D/E no crean. Intentos de owner_id, id, is_available o fechas falsificados, y UPDATE/DELETE de productos, no producen efectos. API rechaza cuerpos protegidos; acceso directo también respeta ACL/RLS. | ACC-04/06/19; RF-07→HU-04→CA-07, RF-06→HU-03→CA-06. |
| F07 — validaciones | Entradas de prueba `1.23` y `1.230` representan el mismo precio válido. `1.231`, negativo, vacío y solo espacios se rechazan, con mensaje y cero registros nuevos. Usar P_N como única creación positiva y probar la equivalencia de lectura/validación sin crear otro producto. Esta muestra no sustituye toda la matriz T009/T011/T035 de límites/formatos. | ACC-05/18; RF-07→HU-04→CA-07. |
| F08 — solicitud | B crea R_N sobre P_A con nueva clave: una fila pending, buyer B y seller A. A no solicita su producto; B no solicita P_B. P_H/P_D no admiten nuevos intentos. D/E y partes/estado/fechas falsificados no crean ni alteran solicitudes. | ACC-08/09/10/11/19; RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. |
| F09 — privacidad histórica | A/B leen R_A/R_R/R_H; C/D/E no acceden a esas solicitudes. A/B conservan R_H sin exigir detalle del producto oculto. En Data API, un SELECT filtrado por RLS puede devolver cero filas; API responde 404 uniforme a ajeno/inexistente. | ACC-17/18/20; RF-32→HU-17→CA-32, RF-06→HU-03→CA-06. |
| F10 — resolución | Primero, con R_A/R_R aún pending, B/C/D/E intentan decidir y A/B confirman cero cambios. Después solo A acepta R_A y rechaza R_R: decided_at no nulo y partes/fechas iniciales intactas. Repetir por API la misma decisión devuelve el resultado vigente sin reescribir decided_at; decisión incompatible conserva conflicto. Reabrir, cambiar columnas protegidas o borrar se deniega; un UPDATE directo denegado puede afectar cero filas. | ACC-13/14/15/16/19; RF-23→HU-14→CA-23, RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. |
| F11 — idempotencia secuencial e histórica | API con B repite clave/producto de R_N disponible y de R_H oculto: 200 con mismo id/estado/fechas, sin fila nueva. Clave nueva para P_H no crea; clave de R_H con P_B devuelve 409 sin sustituir R_H. No intentar INSERT repetido como sustituto de la idempotencia API: DB impone unicidad, mientras sus triggers pueden rechazar primero por disponibilidad. Conservar R_H para T037. | ACC-08/12/18/19; RF-22→HU-13→CA-22, RF-06→HU-03→CA-06. |

En F07 la única creación P_N debe elegirse con `1.230` y releerse como `1.23`;
la aceptación de entrada `1.23` ya se observa en los cuatro productos iniciales
creados con actores reales. Si se exige una segunda creación positiva como caso
independiente, ajustar el presupuesto antes de ejecutarlo, no durante la corrida.
Registrar el canal usado en cada creación positiva; no contar una única creación
como dos pruebas independientes de API y Data API. Los negativos se contrastan
en ambos canales sin aumentar filas; un rechazo previo en Express no acredita
por sí mismo la validación de precio/texto en la base.

Para cada denegación tomar antes/después un snapshot autorizado de IDs y campos
relevantes de las filas de los actores nuevos/fixture; filtrar por esos actores
o IDs exactos. Ante propietario falsificado comprobar también con el JWT de ese
propietario sintético. Exigir cero inserciones/cambios/borrados inesperados,
no solo error HTTP o mensaje. No usar lectura administrativa como prueba de RLS.
No confundir cero filas con un error de red o autenticación. Ante timeout o
resultado incierto detenerse y resolverlo por lectura autorizada, sin repetir
escrituras a ciegas ni anunciar cero efectos.

La evidencia futura debe distinguir esperado/observado, actor, canal API/Data API,
alias del fixture, conteos y antes/después sanitizados. Sin cuerpos completos de
Auth, tokens, referencias de proyecto o datos ajenos. No usar cuotas altas ni k6.

Orden de aserciones: F01–F05 antes de crear P_N; F06/F07 comparten la única
creación P_N; F08 crea como máximo R_N; F09 conserva las solicitudes pendientes;
F10 ejecuta negativos antes de resolver y luego prueba repeticiones/conflictos;
F11 usa R_N/R_H sin resolver R_H. Tras cada acción comprobar el resultado antes
de continuar. R_A/R_R quedan resueltas: tareas posteriores que necesiten nuevos
pendientes deben aprobar otros fixtures/presupuesto, no reabrir estas filas.

## 5. Limpieza exacta propuesta, separada de las pruebas

**Limpieza final autorizada para una corrida real F01–F11 satisfactoria; no ejecutarla en esta implementación local ni automáticamente al fallar una prueba.** Se respeta el momento al final indicado por el solicitante. No conservar fixtures para T035–T039 contra esa instrucción: tras eliminarlos esas suites no dispondrán de ellos y requieren preparación/presupuesto propios. Un fallo o incertidumbre conserva el manifiesto y detiene también las eliminaciones posteriores.

El orden responde a las FK ON DELETE RESTRICT de la candidata:
solicitudes.product_id→productos.id; solicitudes.buyer_id/seller_id→membresías.user_id;
productos.owner_id→membresías.user_id; membresías.user_id→auth.users.id.
Por eso las referencias hijas deben retirarse antes que sus padres.

1. Detener las pruebas y cerrar sesiones/contextos; fijar el manifiesto final.
   Antes de borrar, comprobar privadamente proyecto dedicado, identidad del
   operador y que todas las claves son de cuentas/filas nuevas de esta corrida.
   Comparar conteos y dependencias; si hay una referencia externa, fila no
   inventariada o resultado incierto, detenerse para revisión.
2. El operador de base de datos autorizado elimina **solo solicitudes con ID en
   el manifiesto**, product_id en los productos del manifiesto y ambas partes
   entre A/B/C/D de esta corrida. Esperado inicial: R_A/R_R/R_H y, si fue creada,
   R_N. No incluir solicitudes de otra corrida. Verificar cero IDs residuales
   de ese conjunto antes de continuar.
3. Elimina **solo productos con ID en el manifiesto y owner_id entre sus actores
   nuevos**: P_A/P_B/P_H/P_D y P_N si fue creado. No eliminar un producto que
   tenga solicitudes fuera del conjunto aprobado; no ampliar borrado por FK.
4. Elimina **solo las cuatro membresías creadas** de A/B/C/D, por user_id exacto,
   tras comprobar que no conservan referencias de productos/solicitudes. E no
   tiene membresía prevista; una fila inesperada requiere revisión.
5. Mediante administración de Auth/Dashboard, elimina **solo las cinco cuentas
   nuevas del manifiesto**, por identificador exacto y después de retirar sus
   referencias de negocio. No borrar directamente filas internas de Auth con
   SQL ni seleccionar usuarios por coincidencia amplia de correo.
6. Verificar ausencia de los IDs aprobados y que ningún objeto de esquema o fila
   fuera del conjunto fue alterado. Registrar únicamente alias/conteos/resultados;
   descartar las sesiones y el manifiesto privado cuando ya no sean necesarios.

**Parada y fallo de limpieza:** los pasos 2–4 se propondrán al operador como una
única transacción de base de datos, con comprobación del conjunto y conteo exactos
antes de confirmar. Un error de FK, permiso, conteo o fila inesperada obliga a
cancelar esa transacción y detenerse; no seguir con Auth ni ampliar el borrado.
Si hay timeout o resultado incierto, no afirmar rollback ni repetir: resolver
primero el estado mediante una lectura autorizada del conjunto inventariado.
La eliminación de Auth no forma parte de esa transacción. Si falla cualquier
cuenta del paso 5, detener las eliminaciones restantes, registrar limpieza
parcial por alias y conservar el manifiesto para revisión. No recrear filas,
compensar, reintentar o borrar otros objetos automáticamente. Solo descartar el
manifiesto tras confirmar la limpieza completa o acordar su custodia pendiente.

El borrado comercial está denegado por diseño: no cambiar grants/RLS ni usar
service_role como atajo de limpieza. El operador autorizado usa el canal
administrativo de base de datos y Auth correspondiente, separado del cliente de
negocio. No DROP, TRUNCATE, CASCADE, borrado por prefijo ni reseteo global. No
eliminar la migración, el historial, las políticas, funciones, rol lector o vista.
Si se pierde el manifiesto, no reconstruir un borrado automático por nombres:
revisar inventario de la corrida y obtener aprobación de las claves exactas.

## 6. Qué desbloquea y qué sigue pendiente

- Revisar y autorizar este plan no significa ejecutar ni superar F01–F11.
- T034 sigue pendiente hasta tener fixtures disponibles, permisos de pruebas y
  limpieza revisada y resultados funcionales previos satisfactorios con sus
  límites aceptados. No cerrar T035/T036 por esa comprobación externa acotada.
- T035 aún debe demostrar Auth→API→PostgREST real, ambos desenlaces/persistencia
  y **cada** entrada inválida de sus matrices con cero registros nuevos.
- T036 conserva la matriz completa y el contraste API/RLS; T037 debe probar los
  tres envíos concurrentes, misma clave/otro producto, decisiones incompatibles
  y reintento histórico. Este preflight secuencial no demuestra concurrencia.
- T038 está bloqueada por T037 (además de T033/T069, ya completas): falta esa
  consistencia remota probada antes del recorrido E2E. T039 espera T038; falta
  recorrido real previo y demostrar invalidación/cero persistencia con ambos
  desenlaces, teclado y tamaños del contrato. No se inventan pantallas ni se
  reabre/repite T069.

No crear tareas nuevas, cambiar RF/HU/CA o marcar checkboxes con este plan.
Los permisos de preparación/prueba/limpieza y presupuestos adicionales de
T035–T039 deben quedar expresos antes de ejecutarlos; no están implícitos aquí.

## 7. Cobertura limitada y permisos de la corrida

El plan cubre propósitos y permisos de todas sus identidades/fixtures. Conserva
catálogo público, diferencia entre membresía deshabilitada y ausente, privacidad
de solicitudes, decisiones del vendedor e idempotencia **secuencial**. No cubre:

- T037: tres envíos simultáneos de una clave ni dos decisiones incompatibles en
  carrera; F10/F11 son secuenciales y no acreditan atomicidad bajo concurrencia.
- ACC-12 ante una respuesta de escritura perdida: no se induce aquí un fallo de
  red después de persistir. El reintento histórico no demuestra ese escenario.
- Una solicitud cuyo vendedor o comprador fuese D y luego quedase deshabilitado.
  D es dueño de P_D y pierde acceso a sus productos base, pero no participa en
  R_A/R_R/R_H. Su denegación para decidir solicitudes ajenas no aísla por sí sola
  la revocación de derechos de un participante deshabilitado. Ese fixture extra
  y su presupuesto requieren revisión para la matriz completa T036.
- Toda la matriz de límites, Unicode, NaN/Infinity, rangos, omitidos y campos de
  T009/T011/T035; F07 es solo una muestra. Tampoco dos refrescos/reingresos por
  participante, logout, E2E, teclado o tamaños de T038/T039, caché, CDN o carga.
- Ejecución directa de funciones privadas, evaluación exhaustiva de sus cuerpos
  o gestión futura de miembros; no se amplía Data API para probarlas.

Los siguientes alcances F01–F11 ya están expresamente autorizados por la instrucción vigente; no volver a pedirlos. Las ampliaciones indicadas para tareas posteriores permanecen fuera de esa autorización:

1. Operador, ventana exclusiva y destinos exactos de desarrollo para Auth,
   Data API y backend; lecturas HTTP de las filas sintéticas incluidas.
2. Creación administrativa de cinco cuentas y cuatro membresías, sesiones
   ocultas y creación comercial de los cuatro productos/tres solicitudes iniciales.
3. Los dos cambios técnicos, únicamente P_H.is_available y D.enabled.
4. F01–F11: lecturas y escrituras positivas/negativas con máximo cinco productos
   y cuatro solicitudes; snapshots autorizados sin filas ajenas. No autoriza
   implícitamente la matriz completa T035–T039 ni presupuestos adicionales.
5. Momento y operador de limpieza, conjuntos exactos por manifiesto, transacción
   de negocio y eliminación posterior de las cinco cuentas por Auth. Revisar
   separadamente cualquier limpieza parcial o de resultado incierto.

La implementación y las pruebas con dobles no ejecutan esos alcances en Supabase. Mantener T034 pendiente hasta revisar resultados reales y disponibilidad del entorno; la autorización existente no se vuelve a solicitar.
