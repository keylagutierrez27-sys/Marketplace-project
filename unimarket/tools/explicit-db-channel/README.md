# Canal explícito — preparación offline para revisión

## Preconsulta independiente de identidad

La ruta nueva es `scripts/prequery-identity-manual.ps1` → `identity-prequery.psm1`
→ transporte neutral y `prepare-identity-plan.mjs`. Su grafo Node importa solo
`identity-plan.mjs`, `identity-query.mjs` y el constructor compartido de conexión
`connection-profile.mjs`. No importa la fachada ni el despachador de aplicación,
no copia SQL y no admite modo de aplicación o SQL libre. La aplicación remota
del helper anterior permanece bloqueada.

CheckOnly por defecto no pide secretos ni ejecuta CLI. Una futura ejecución de
la preconsulta requiere autorización expresa, PowerShell humana independiente,
switch ExecuteReadOnly, confirmación de destino y PRECONSULTA; nunca APLICAR.
No se ha ejecutado. [Comando, alcance y autorización](../../docs/testing/t034-preconsulta-identidad.md),
[evidencia offline](../../docs/testing/evidencias/034-preconsulta-identidad-independiente.md).
Los apartados siguientes conservan el recorrido del helper de laboratorio.

El constructor `buildPasswordFreePlan` de `channel.mjs` se reutiliza ahora desde
`scripts/apply-mvp-manual.ps1` mediante `prepare-plan.mjs` y el módulo PowerShell
`scripts/explicit-db-channel.psm1`. Node recibe solo configuración pública por
stdin; **nunca recibe la contraseña**. El constructor no inicia procesos ni lee
configuración de usuario o entorno. El helper sí puede iniciar la CLI, pero
**exclusivamente para el perfil local de laboratorio** descrito abajo.

La operación remota está deshabilitada para ambos modos: sin `-LocalLab`, el
helper devuelve `remote_operation_disabled` antes de pedir credenciales, copiar
SQL o ejecutar CLI. No existe un interruptor para habilitar Supabase. El módulo
despachador también rechaza referencias de proyecto o hosts distintos de
localhost/127.0.0.1. La clase histórica de pruebas offline conserva sus métodos
reales deshabilitados; PowerShell usa el constructor público, no el callback de dobles.

## Soporte estático confirmado

En el artefacto instalado de CLI 3.4.0, `UMn` (`db push`) y `Y2n` (`db query`)
registran `Qa({subject:"database",dbUrl:true})`. Ese registro incluye `--db-url`
(alias obsoleto, todavía admitido) y `--remote=<db-url>`. `Target.resolve` mapea
DbUrl a `kind:"db-url"`; ambos comandos pueden usar el resolver PostgreSQL
explícito. La pieza prepara la forma `--remote=<db-url>` para ambos.
No se ejecutó la CLI para verificarlo y no se presume equivalencia de ejecución.

## Contrato de la pieza

`prepareOfflineChannel` recibe exclusivamente un perfil y confirmación en memoria,
una contraseña y un workspace absoluto. No recibe URLs ni argumentos libres.
El perfil exige destino `development`, comparación local de referencia y nombre
UniMarket Desarrollo; host directo derivado de esa referencia, puerto 5432,
usuario/base `postgres`, `verify-full`, ruta local absoluta de CA y huella SHA-256.
La coincidencia local no prueba por sí sola la identidad del servidor o proyecto.

El único constructor compartido prepara para los dobles:

- URL PostgreSQL **sin contraseña**, un único host y CA/`verify-full` explícitos;
  passfile vacío, sin destino alternativo.
- Entorno nuevo con `PGPASSWORD`, `PGSSLMODE=verify-full`, `PGSSLROOTCERT`,
  telemetría desactivada y guarda de desarrollo. No hereda entorno, token de API,
  contraseña Supabase ni variables PG adicionales.
- Diagnóstico: solo el SELECT fijo de metadatos por stdin y `--read-only`.
- Aplicación: solo descriptor simulado de `db push`, sin stdin y con `--skip-vault`.
  No prepara ni inspecciona migraciones, no incorpora `--yes` y no aprueba aplicar.

Las operaciones `runDiagnostic` y `runApplication` rechazan siempre con
`real_execution_disabled`. No aceptan una bandera para habilitarlas.
`simulateWithDouble` es una costura explícita para **dobles de prueba confiables**;
no debe conectarse a spawn/exec ni a callbacks que realicen operaciones reales.
El módulo nunca inicia un proceso por sí mismo.

La contraseña solo se entrega al doble en el entorno efímero del hijo. No se
incluye en URL, argv, stdin, descripciones públicas o resultados. Los errores y
stdout/stderr del doble no se devuelven. Se limpia el entorno entregado al terminar
y `dispose` descarta la referencia retenida. No se promete borrado criptográfico
de memoria ni invisibilidad ante procesos con autoridad suficiente. Un doble
confiable puede observar la contraseña para comprobar el contrato; no constituye
un sandbox ni una garantía sobre el comportamiento de la CLI.

## Helper PowerShell y prueba Windows

En el modo local, PowerShell valida hash del ejecutable Windows 3.4.0, hash del
archivo CA y destino loopback. Mantiene la entrada oculta `Read-Host -AsSecureString`.
`PGPASSWORD` se agrega únicamente a `ProcessStartInfo.Environment` después de
limpiar el entorno del hijo; no se modifica el entorno del usuario ni se entrega
la contraseña al constructor Node. No se heredan tokens, SUPABASE_DB_PASSWORD,
PGSERVICE, PGPASSFILE u opciones PG alternativas. Solo se permiten variables del
sistema necesarias, directorios aislados y las variables de conexión del plan.

La copia temporal contiene una sola migración de laboratorio con contenido/hash
fijos; se verifica antes y después de copiar y también en el despachador. La
migración activa de UniMarket solo se comprueba por hash, **no se copia ni ejecuta**.
La aplicación requiere escribir APLICAR después de verificar hash y copia; solo
entonces se añade --yes. El diagnóstico recibe únicamente el SELECT fijo por
stdin con --read-only. Seed está deshabilitado y push usa --skip-vault.

La prueba Windows sustituye el lector oculto y la respuesta de consentimiento por
dobles que manejan un secreto sintético en memoria. El constructor Node, el módulo
PowerShell, ProcessStartInfo y el ejecutable Windows de la CLI sí son reales.
Una sonda Node adicional verifica la propagación del entorno sin imprimir valores
o hashes del secreto. El PostgreSQL WSL usa network=none; un puente loopback
transporta tráfico opaco al contador PG SSLRequest. El proceso Windows no comparte
el namespace Linux: no se presenta este montaje como aislamiento de red del
cliente Windows. El cliente solo recibe destino loopback, configuración aislada,
sin token y con telemetría desactivada; no se solicitan endpoints Supabase.

```powershell
pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/windows-helper.test.ps1 -OfflineOnly
pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/windows-helper.test.ps1
```

El segundo comando sí ejecuta CLI y SQL **de laboratorio local**; no debe usarse
para el proyecto remoto. No descarga herramientas, no lee .env y retira los
fixtures y directorios temporales propios. El request.json temporal contiene
únicamente perfil público, confirmación de host/puerto y hash; no contraseñas.
[Resultados Windows y límites](../../docs/testing/evidencias/034-helper-powershell-explicito.md),
con diff del helper/constructor y reporte sanitizado.

## Verificación offline

Desde la raíz, sin servicios ni credenciales:

```powershell
node --test --test-reporter=spec tools/explicit-db-channel/channel.test.mjs
python tools/tls-policy-lab/inspect_cli_static.py
```

La primera suite solo usa datos sintéticos en memoria. No abre sockets, no
genera archivos y no llama a procesos. La segunda lee el binario y manifiesto
fijados; no los ejecuta. Esos dos comandos no inician operaciones reales.

## Integración CLI/PostgreSQL real, exclusivamente de laboratorio

`integration_local.py` es un ejecutor **separado**; no conecta el módulo ni el
helper a Supabase. Sí ejecuta CLI y SQL mínimos de laboratorio cuando se invoca.
Requiere Linux/WSL, Docker local, Python, OpenSSL y nsenter; imagen PostgreSQL
17.12 ya presente por el digest fijado. No descarga imágenes ni instala paquetes.

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/explicit-db-channel -p test_integration_local.py
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/explicit-db-channel/integration_local.py --fetch-cli
```

El último comando obtiene temporalmente el artefacto público Linux de CLI 3.4.0
con SHA-512 fijado. La ejecución de la CLI ocurre dentro de un namespace sin red,
con acceso solo a PostgreSQL efímero en loopback, CA y contraseña sintéticas. No
monta el repositorio ni usa credenciales de usuario. Su migración mínima se genera
en `/tmp`, fuera de las migraciones de UniMarket. TLS usa un proxy de protocolo
que cuenta SSLRequest y rechaza startup sin TLS; no descifra ni registra tráfico.

El caso vencido inicia otra instancia temporal con ese certificado desde el
arranque y verifica la huella realmente servida. No se supone que un reload haya
cambiado el certificado. El observador de huella omite validación únicamente para
inspeccionar material sintético, sin credenciales; la CLI conserva verify-full.
Se retiran únicamente contenedores con etiqueta propia y se confirma su ausencia,
se termina el proxy y se elimina el directorio temporal exclusivo. No se guardan
contraseñas o logs completos en reportes.

Resultado final: **diez casos de integración pasaron**; diez guardas offline
también pasaron. [Resultados e incidencias](../../docs/testing/evidencias/034-canal-explicito-integracion-local.md).
No acredita el ejecutable Windows, el helper, el perfil Supabase o sus permisos.

## Revisión pendiente

La igualdad comprobada para `channel.mjs` es de los descriptores entregados a dobles,
no de sesiones remotas. La integración Linux anterior y el nuevo ensayo del helper
Windows prueban por separado sus clientes contra PostgreSQL local. El constructor
solo valida la forma de la huella CA; el despachador PowerShell comprueba el hash
del archivo en cada operación local. No se ha aprobado ni verificado la CA del
proyecto real, vigencia/rotación o su identidad/autoridad remotas.

Una habilitación futura del proyecto exige nueva revisión del perfil, CA, identidad,
autoridad y guardas de la candidata exacta; no debe inferirse del laboratorio.
No se probó la interacción humana real de entrada oculta ni se garantiza borrado
criptográfico de cadenas en memoria o invisibilidad del entorno para administradores.
Este cambio de transporte no autoriza
reaplicar la migración base ni aplicar la candidata incremental.

[Evidencia](../../docs/testing/evidencias/034-canal-explicito-offline.md).
F03 failed, corrida blocked y T034 pendiente; ninguna tarea cambia de estado.
