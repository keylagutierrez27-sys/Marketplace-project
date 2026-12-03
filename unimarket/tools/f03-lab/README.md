# Laboratorio aislado F03 — comparación y validación de candidata

## Revisión acotada y cadena previa — 2026-12-02

La candidata db-pre-request ahora solo deniega anon + POST/PATCH/DELETE + ruta
exacta del catálogo. GET/HEAD, RPC POST, otros roles/rutas pasan a sus controles
anteriores. El ensayo usa un hook previo sintético activo en la línea base y
una cadena que lo llama primero, sin alterar su definición, denegaciones o
search_path. **20 casos HTTP y 15 contextos SQL locales correctos**; 10 pruebas
offline correctas. [Resultados, hash y límites](../../docs/testing/evidencias/034-f03-prerequest-acotado.md).

`compose_prerequest.render_chain` solo genera SQL revisable tras recibir el nombre
calificado revisado del hook existente; no lo adivina, no activa configuración y
no hace conexiones. El hook real debe identificarse antes de configurar una
cadena en Supabase. La candidata de trigger y migración activa siguen intactas;
F03 failed y corrida blocked. La sección amplia siguiente es histórica.

## Alternativa db-pre-request — local, 2026-12-02

`validate_prerequest_alternative.py` valida exclusivamente una **candidata nueva**
en PostgreSQL 17.12/PostgREST 12.2.3, sin instalar la candidata de trigger. La
función pre-request devuelve 42501 para métodos anónimos no lectores antes del
SQL de la vista: POST/PATCH/DELETE canónicos dieron 401, sin cambios de datos,
ACL/RLS, propietarios existentes, membresías o TRIGGER=false del migrador.

No equivale a instalar solo SQL: requiere activar db-pre-request en configuración
de PostgREST. La política alcanza todos los métodos anónimos de Data API y sigue
pendiente de aprobación, configuración efectiva y autoridad del proveedor.
[Candidata y resultados](../../docs/testing/evidencias/034-f03-alternativa-prerequest.md).
Las secciones anteriores/siguientes de trigger siguen siendo evidencia histórica
separada; la candidata de trigger y migración activa no se reemplazan.

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/f03-lab -p test_prerequest_alternative.py
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/f03-lab/validate_prerequest_alternative.py
```

El segundo comando ejecuta SQL/HTTP solo de laboratorio con fixtures sintéticos
y retira contenedores/red propios. Sin descarga de imágenes, credenciales reales,
Supabase o corrida conservada. F03 failed, corrida blocked y T034 pendiente.

## Ciclo temporal de autoridad — ejecutado localmente, 2026-11-30

validate_permission_cycle.py usa solo PostgreSQL 17.12 efímero. Inicializa con
un administrador propio y crea postgres como rol ordinario: NO SUPERUSER,
CREATEROLE, miembro del dueño lector con INHERIT/SET false y sin TRIGGER.
El esquema privado pertenece a postgres, con CREATE/USAGE preexistentes.

Comprueba hash y conexión current_user=session_user=postgres. Verifica 42501 sin
concesión; el dueño de la vista concede solo TRIGGER, sin grant option, la
candidata pasa y se retira la concesión. Otro ciclo provoca colisión 42710 y
verifica también retirada. ACL/membresías y datos anteriores quedan restaurados;
los objetos instalados permanecen. Sin DML anónimo, HTTP o acceso a Supabase.

Comando utilizado:

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/f03-lab/validate_permission_cycle.py
```

Resultado ya obtenido: passed_local, salida 0, recursos retirados;
results/um-f03-a67a936d6e2e4333-permission-cycle.json. No hace falta repetirlo.
El primer montaje falló con 0A000 al intentar deshabilitar el bootstrap postgres,
antes de ejecutar la candidata; se corrigió el ejecutor, no el SQL candidato.
El administrador local no acredita un otorgante accesible en Supabase. No se
garantiza retirada ante caídas ni atomicidad del ciclo completo. Evidencia:
[ciclo de permisos](../../docs/testing/evidencias/034-f03-postgrest-local.md).
F03 failed y corrida blocked intactos.

## Validación del incremento exacto — ejecutada localmente, 2026-11-30

validate_candidate.py verifica el SHA-256 revisado, usa las imágenes por digest
sin pull y prepara candidate-setup.sql en un laboratorio efímero nuevo. No lee
manifiestos ni usa Supabase. No instala trigger.sql: envía el contenido exacto de
la candidata, precedido solo por SET ROLE. El rol migrador local no es superusuario
y recibe solo la autoridad de instalación necesaria, nunca DML para anon.

Comando utilizado, sin sudo interactivo ni modificación de permisos del host:

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/f03-lab/validate_candidate.py
```

Resultado ya obtenido: passed_local, salida 0, recursos retirados; informe
results/um-f03-ebdc8b6520e64a20-candidate.json. No hace falta repetirlo. Cubrió
migrador no autorizado, colisión de función, colisión de trigger, migrador no
superusuario autorizado, metadatos/ACL/defaults y datos antes/después, POST/PATCH/
DELETE y lectura pública. La función exacta no lleva marcador LOG: no se atribuye
una medición de entrada de anon a esta ejecución. La medición negativa de entrada
pertenece al experimento anterior, conservado.

No equivale a permisos o comportamiento de Supabase y no modifica F03 failed,
corrida blocked o T034 pendiente. Evidencia:
[archivo exacto](../../docs/testing/evidencias/034-f03-postgrest-local.md).
Las secciones inferiores conservan instrucciones y límites del experimento base.

PostgreSQL **17.12**, PostgREST **12.2.3**, Python 3 sin paquetes adicionales y
Docker Engine en Linux/WSL. Este directorio no es una migración ni importa el
ejecutor T034. No usa archivos .env, referencias, tokens, credenciales ni UUID de
la corrida real. F03 sigue failed, la corrida blocked y T034 pendiente, 50/69.

## Límites

La combinación propuesta **no prueba equivalencia con Supabase**. No incluye
gateway de claves publicables, Auth, configuración remota o versión confirmada de
PostgREST del proveedor. Las peticiones locales van directamente a PostgREST,
sin apikey/JWT y usan su db-anon-role=anon. El esquema reducido reproduce el JOIN,
las siete columnas, filtros, RLS del lector, dueño mínimo y ACL anónimas de la
vista; no toda la lógica comercial/defaults/triggers del proyecto. No usar sus
resultados como prueba de toda la migración aplicada ni aprobación remota.

schema.sql crea exclusivamente cuatro miembros, cuatro productos (dos visibles,
uno oculto y otro de propietario deshabilitado) y tres solicitudes sintéticas.
anon tiene SELECT de la vista y ningún privilegio de escritura ni lectura base.
La variante trigger no modifica esas concesiones. El rol lector tampoco escribe.

## Archivos

- schema.sql: laboratorio fresco y fixtures sintéticos; nunca se aplica al proyecto.
- trigger.sql: variante experimental con trigger INSTEAD OF y función INVOKER;
  search_path vacío, LOG fijo y excepción 42501, sin escrituras auxiliares.
- lab.py: pin local de digests y ejecutor de las seis combinaciones.
- test_lab.py: verificaciones con dobles, sin Docker, SQL o conexiones HTTP.
- images.lock.json: contiene los dos digests proporcionados por la operadora,
  source=operator_reported y versionsVerifiedAtRegistration=false. Se fijan las
  referencias, pero aquí no se comprobó su disponibilidad o versión real. run
  verifica ambos binarios antes de crear el laboratorio y se detiene si no
  corresponden a 17.12 / 12.2.3. No sobrescribir el lock ni ejecutar pin sobre él.
- results/: JSON de cada ejecución; ignorados por Git, sin filas o credenciales.

## Comprobaciones que no ejecutan el laboratorio

### Diagnóstico del arranque fallido

Actualización 2026-11-30: schema_setup/sql_schema terminó con salida 2 y sin
SQLSTATE en el informe de la operadora. psql usa salida 2 para problemas de
conexión en modo no interactivo; salida 3 corresponde a errores de script con
ON_ERROR_STOP. El informe histórico no permite identificar el mensaje ni la
sentencia alcanzada. No se cambia schema.sql basándose en una causa supuesta.

Se amplía la extracción en memoria de SQLSTATE y la clasificación de conexión
perdida/no disponible, arranque del servidor, autenticación y base/rol ausente.
Si no hay código, se conserva sqlstate=null; salida 2 sin otro patrón se etiqueta
psql_connection_exit. Nunca se guarda el texto de SQL, stderr/stdout o credenciales.
Se conserva etapa/operación/salida como contexto seguro.

La espera anterior usaba el socket por defecto, que puede aceptar conexiones
durante una fase temporal de inicialización. Ahora pg_isready comprueba TCP
127.0.0.1:5432 dentro del contenedor para esperar al servidor final. psql usa
explícitamente el socket local /var/run/postgresql, puerto 5432, -w para no
solicitar contraseñas y PGCONNECT_TIMEOUT=5. No se añaden reintentos de schema.sql
ni permisos. Esto corrige una posible señal prematura, pero no confirma que fuera
la causa histórica. Treinta y seis pruebas locales con dobles correctas; sin
Docker, SQL, HTTP, startup-check o run ejecutados durante esta corrección.

Actualización del transporte: la operadora obtuvo binding_null; no había puerto
publicado en el host. La preparación combinaba red --internal con -p, y no se
puede asumir que esa publicación esté disponible. Se elimina -p; no se cambia
la red por una con salida externa ni se conecta a bridge/default o host.

La nueva preparación mantiene una sola red bridge --internal por laboratorio,
sin puertos Docker publicados para PostgreSQL o PostgREST. Comprueba por inspect
que PostgREST siga Running (si no, informa container_not_running y su exit code),
etiquetas propias, identidad y pertenencia exclusiva a esa red, IP IPv4 privada
dentro de su subred, sin puertos publicados o redes adicionales. La falta de IP
produce container_ip_missing y detiene antes de crear el puente o intentar GET.

Después crea un puente TCP Python limitado a 127.0.0.1 y puerto efímero. Su único
destino es la IP validada de PostgREST, puerto 3000; no acepta destinos del cliente
ni resuelve DNS. El cliente HTTP continúa usando solo loopback. PostgREST escucha
en 0.0.0.0:3000 **dentro de la red aislada**, nunca en una interfaz pública del
host. Al reiniciar PostgREST se revalida su IP y se reemplaza el puente; al retirar
el laboratorio se cierra el puente antes de sus contenedores/red.

Esto requiere Docker Engine local en Linux/WSL con acceso desde el host a su
bridge interno; no se presume compatible con un daemon de Docker Desktop en otra
VM. Si la ruta interna no es alcanzable, debe fallar la lectura local, sin abrir
la red ni usar un host remoto. No se ejecutó Docker o tráfico al preparar este
cambio. Treinta y tres pruebas con dobles correctas, incluido binding esperado,
IP ausente, contenedor detenido y rechazo de red/puertos no aislados. Esta es una
corrección local de preparación; aún requiere startup-check manual posterior.

La operadora inspeccionó la imagen fijada: Entrypoint=null,
Cmd=["/bin/postgrest"], OS=linux y Arch=amd64. La comprobación de versión usaba
solo --version, reemplazando el CMD y tratando de ejecutar esa opción como un
programa. Se corrigió a <digest> /bin/postgrest --version. Se conserva la imagen,
el digest y el resto de opciones. La corrección de argumentos pasó pruebas con
dobles; todavía no se ejecutó Docker para confirmar la versión real aquí.

El informe histórico um-f03-71f31a0d12fd400c.json solo conservó
docker_local_command_failed, cases=[] y labResourcesRemoved=true. No tiene etapa,
comando, salida o SQLSTATE recuperables: no atribuirlo a versión, permisos,
schema.sql o red sin evidencia. versions contiene objetivos configurados, no
prueba de que ambos binarios se comprobaran. cases=[] tampoco garantiza que no
se enviara el primer POST: el caso se añadía después de logs/snapshot posteriores.

Ahora los fallos guardan diagnostic.stage, operation (etiqueta fija del comando),
exitCode, category y sqlstate cuando psql lo aporta con VERBOSITY=sqlstate. Se
clasifican en memoria imagen ausente, arquitectura, socket/daemon, puerto, red y
errores SQL. Nunca se conservan argumentos, stdin, stdout/stderr completos,
contraseñas o rutas privadas. verifiedVersions solo incluye comprobaciones ya
superadas; activeCase distingue preparación, envío HTTP, respuesta y snapshots.
Un fallo de retirada guarda cleanupDiagnostic sin reemplazar la causa original.
No se modifica el informe histórico ni el lock de imágenes.

Verificar después, en Ubuntu/WSL y sin repetir la matriz:

```bash
cd /mnt/e/UniMarket/tools/f03-lab
python3 -B lab.py check
python3 -B -m unittest discover -s . -p test_lab.py
sudo python3 -B lab.py preflight
```

preflight solo comprueba los dos binarios fijados con contenedores temporales,
--network none y --pull=never. No crea base, esquema, fixtures, red o servidor
HTTP. Si falla, compartir solo category/diagnostic y detener. No cambiar digests
o descargar automáticamente. Un daemon inactivo requiere iniciar Docker local;
un error del socket requiere autoridad local (ejecución sudo). image_missing
requiere disponer del digest exacto; version_mismatch exige revisar la asociación
digest/versión, no cambiar la expectativa para hacer pasar el control.

Si preflight pasa, comprobar solo arranque/preparación, sin los seis intentos:

```bash
sudo python3 -B lab.py startup-check
```

Este segundo comando **sí crea fixtures SQL exclusivamente en un laboratorio
efímero nuevo** y hace GET local de lectura para verificar el catálogo; no ejecuta
POST/PATCH/DELETE, probes SQL ni trigger/control positivo. Retira solo sus propios
recursos al terminar y registra un informe nuevo. Éxito: status=startup_verified,
category=local_startup_verified, cases=[] y labResourcesRemoved=true. Un fallo
SQL aporta etapa/operación/SQLSTATE: revisar la sentencia correspondiente en el
esquema de laboratorio, sin tocar la migración aplicada o ampliar permisos anon.
No se ha ejecutado preflight, startup-check o run durante esta corrección.

Estos diagnósticos no demuestran el trigger ni resuelven F03. No repetir run hasta
revisar la nueva evidencia. La causa histórica sigue no determinada mientras
no se obtenga evidencia adicional.

Desde la raíz del repositorio:

```powershell
python -B tools/f03-lab/lab.py check
python -B -m unittest discover -s tools/f03-lab -p test_lab.py
```

check no necesita Docker ni solicita secretos. Debe indicar prepared_not_run y,
con el lock registrado, imagesPinned=true (presencia del archivo, no comprobación
de imágenes instaladas ni binarios). Las pruebas con dobles no prueban PostgreSQL
o PostgREST y no rellenan la matriz como si estuviera ejecutada.

## Ejecución futura en Ubuntu/WSL

No se ha instalado ni descargado nada al preparar estos archivos. Una vez que
Docker esté disponible y se autoricen/realicen las descargas por separado:

```bash
cd /mnt/e/UniMarket/tools/f03-lab
# Solo estos dos comandos descargan imágenes; no los ejecuta lab.py.
sudo docker --host=unix:///var/run/docker.sock pull postgres:17.12
sudo docker --host=unix:///var/run/docker.sock pull postgrest/postgrest:v12.2.3

# El lock ya contiene los digests reportados; no ejecutar pin ni reemplazarlo.
sudo python3 -B lab.py run
```

La disponibilidad de etiquetas no se verificó remotamente. Si falla una descarga
o la versión no coincide, detener; no usar latest ni otra versión silenciosamente.
pin inspecciona las imágenes existentes y comprueba los binarios con --network
none y --pull=never; crea el lock con exclusividad, nunca lo reemplaza. run exige
ese lock y verifica de nuevo versiones. Utiliza únicamente digests y --pull=never.

El ejecutor solo admite Linux/WSL y el socket Unix /var/run/docker.sock; construye
un entorno mínimo y configuración Docker temporal vacía para no heredar un
contexto remoto. No llama a Supabase ni a ningún registro. Red Docker --internal,
PostgreSQL sin puerto publicado, datos en tmpfs y PostgREST en puerto aleatorio
ligado exclusivamente a 127.0.0.1. Sin volúmenes, montajes del repositorio o de
manifiestos. Las contraseñas literales son sintéticas y solo del laboratorio.

Al terminar se retiran solo contenedores/red de esa invocación, con nombre y
etiqueta propios comprobados. Nunca se hace prune ni se manipula la corrida T034.
Un fallo de retirada queda registrado y no se oculta como ejecución correcta.

## Qué se mide

1. Verificar versiones, ACL efectivas (incluidas por columna), lectura pública
   exacta de dos productos/siete campos y filtros de oculto/deshabilitado.
2. Sin trigger: POST, PATCH y DELETE anónimos directos a la vista. POST reproduce
   campos sintéticos del caso F03; PATCH/DELETE filtran un único UUID del laboratorio.
3. Antes y después de cada petición: conteos administrativos completos de las tres
   tablas y comparación interna de huella de todas sus filas. Solo se guardan
   conteos y booleano unchanged; no filas ni la huella.
4. Tras cada HTTP: ejecutar operación SQL equivalente como anon en transacción
   que siempre se revierte, capturando :SQLSTATE con psql. Este código se registra
   por separado del código de la respuesta HTTP. El rollback no demuestra
   denegación: SQLSTATE 00000 sigue siendo fallo y detiene.
5. Instalar solo la variante experimental, sin GRANT de escritura, y comprobar un
   control positivo como postgres: el trigger debe emitir el marcador LOG, lanzar
   42501 y no alterar datos. **No es una prueba como anon**: valida el observador.
   Una auditoría en tabla sería insuficiente porque la excepción la revertiría.
6. Reiniciar PostgREST para cargar metadata nueva y repetir los tres métodos como
   anon. Registrar por separado triggerEnteredHttp y triggerEnteredSql. Si la ACL
   deniega antes, ambos pueden ser false aunque se observe 42501: no afirmar que
   se ejecutó la función. La ausencia de marcador requiere control positivo válido.
7. Verificar ACL y lectura después de cada caso. Parar ante 2xx inesperado,
   cambios de datos, fallo de ACL, observador o infraestructura. No repetir la
   operación fallida. No ampliar permisos para completarla.

## Informe

results/um-f03-<laboratorio>.json contiene imágenes/versiones, seis casos (o solo
los alcanzados antes de detenerse), HTTP, providerCode, httpSqlstate si es un
SQLSTATE reconocido, sqlstate del probe SQL, marcadores, conteos y unchanged.
La comparación de filas es interna; no se guardan cuerpos/respuestas/filas/logs
completos ni contraseñas. Los campos son mediciones, no resultados previstos.

solutionDemonstratedInLocalCombination solo puede ser true si se reprodujo algún
500 en la variante original y los tres métodos con trigger devuelven 401/403 y
42501, SQL equivalente 42501 y cero efectos. Un 500 en la variante con trigger
sigue sin demostrar la solución. status=completed significa que se midió la
matriz, no necesariamente que el trigger resolvió el problema. Revisar siempre
solutionDemonstratedInLocalCombination y supabaseEquivalence=false.

Antes de nuevas migraciones: revisión SDD del contrato Data API frente a Express,
cobertura F03, autoridad/propiedad de instalación y evidencia de la comparación.
Ni siquiera un resultado local favorable modifica/aprueba la migración aplicada,
el fallo histórico, checkpoint, manifiesto o lock. No se genera una candidata
automáticamente. Ante limitaciones/versiones diferentes, mantener la hipótesis.
