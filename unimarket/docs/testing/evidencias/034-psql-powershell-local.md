# T034 — transporte PowerShell 7 de extremo a extremo, laboratorio sintético

2026-12-02. Se ejecuta únicamente SQL de laboratorio. Candidata real y migración
activa sin modificar/ejecutar. No se leen .env o credenciales reales ni los
archivos de la corrida conservada. T034 pendiente, 50/69; F03 histórico failed,
corrida blocked; puerta de aplicación false.

## Comando y resultado

Desde PowerShell 7, en la raíz de UniMarket:

```powershell
pwsh -NoProfile -File .\scripts\test-psql-powershell-local.ps1
```

Resultado final: salida **0**, `status=passed_local`, PostgreSQL/psql **17.12**.
Seis casos completados. Utiliza exclusivamente la imagen ya almacenada:
`postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9`.
Sin instalaciones ni descargas; `--pull=never`, Docker de socket local explícito,
configuración temporal vacía, contenedor sin red externa ni puertos publicados,
PGDATA en tmpfs y logging Docker desactivado.

| Caso | Salida de psql | Comprobación |
|---|---:|---|
| Error después de CREATE TABLE y dos INSERT sintéticos | 3 | SQLSTATE 42501; tabla ausente tras desconexión; rollback de DDL/datos confirmado |
| CA incorrecta | 2 | certificate_verification_failed; sin cambios |
| Hostname incorrecto | 2 | hostname_mismatch; sin cambios |
| Contraseña sintética incorrecta | 2 | password_rejected; sin cambios |
| Certificado sintético vencido | 2 | certificate_verification_failed; vencimiento confirmado por OpenSSL; sin cambios |
| Archivo sintético completo | 0 | Dos filas sintéticas en una transacción; Unicode y bytes CRLF conservados; baseline sin cambios |

Todos registran `stdinHashMatches=true`, `onePsqlProcess=true`,
`fallbackAttempted=false`, `parentOverridesRejected=true`, `powerShell7Used=true`,
`productionPowerShellTransportUsed=true` y ausencia de secreto en argumentos/salida.
El cliente no informó SQLSTATE para los fallos de conexión; no se inventa uno.

## Qué se ejecutó realmente

El proceso Windows PowerShell 7 usa el **módulo existente sin modificar**
`scripts/explicit-process.psm1`, función `Invoke-ExplicitChild`. Entrega el texto
del archivo sintético por stdin, sin eco. Un puente local WSL verifica SHA-256 de
los bytes recibidos y los entrega sin transformar a un único psql real en Docker,
con `--file=-`, ON_ERROR_STOP=1, ON_ERROR_ROLLBACK=off, verify-full y CA explícita.
El SQL contiene su propio BEGIN/COMMIT; no se añade otra envoltura transaccional.

El constructor compartido de instalación aporta solamente opciones y entorno;
sus bytes de candidata se descartan y **nunca se envían**. El puente exige el
marcador de archivo sintético y rechaza el hash de la candidata real. Solo acepta
localhost/127.0.0.1, roles/base de laboratorio y un contenedor con etiqueta y
aislamiento esperados. No hay comandos Supabase ni ruta a activación/F03.

La contraseña sintética se genera aleatoriamente en memoria de PowerShell. Solo
se propaga en entornos hijos mediante WSLENV y PGPASSWORD; Docker recibe el nombre
de la variable, nunca su valor como argumento. El protocolo de orquestación no
incluye la contraseña. Se comprueban argumentos y salida capturada en memoria y
se escanean los archivos temporales para detectar el secreto. No hay contraseña
en SQL de entrada, archivo, URI, historial o evidencia. Las variables PGHOST,
PGSERVICE y PGSSLMODE del proceso PowerShell se contaminan deliberadamente durante
la prueba y el transporte no las propaga; el plan impone verify-full.

Se confirma rechazo sin retry o degradación, un solo psql por caso y ausencia de
cambios tras fallos. La prueba de contraseña incorrecta y el éxito posterior
comprueban propagación efectiva del entorno, no solo su construcción.

## Iteraciones locales y pruebas adicionales

El primer intento se detuvo al intentar iniciar desde Linux el ejecutable
PowerShell protegido de WindowsApps. Se corrigió la orquestación para mantener
PowerShell en Windows como adaptador real, sin descargar otro ejecutable.
Dos intentos posteriores se detuvieron por clasificación demasiado estricta de
rechazos de contraseña/certificado: libpq no expuso SQLSTATE ni razón de expiración
detallada. Se corrigió solo el diagnóstico/prueba y se confirmó vencimiento aparte.
Todos esos intentos retiraron el contenedor y materiales temporales. El resultado
final anterior corresponde a una ejecución completa posterior, salida 0.

Pruebas offline adicionales, salida 0, **6 pasaron**:

```powershell
wsl -d Ubuntu -u root --exec python3 /mnt/e/UniMarket/tools/f03-activation/test_psql_windows_lab_bridge.py -q
```

Dobles comprueban stdin exacto, entorno efímero y limpieza de sus valores,
destino remoto rechazado, TLS inferior rechazado, ON_ERROR_STOP obligatorio,
bytes alterados rechazados y salida con secreto rechazada. No ejecutan Docker/SQL.

## Límites y estado protegido

Valida **PowerShell Windows → transporte compartido → WSL/Docker → psql Linux**
con un archivo sintético. No valida un binario psql nativo Windows ni ejecuta el
lanzador de producción de instalación/activación o su candidata. Tampoco prueba
permisos/objetos Supabase ni runtime PostgREST. La revisión de instalación remota
no queda habilitada por este resultado.

Contenedor y directorio temporal (incluidos certificados/claves sintéticos)
retirados y ausencia verificada: `labResourcesRemoved=true`,
`temporaryMaterialRemoved=true`. Sin contacto Supabase, SQL remoto, CLI Supabase,
dry-run, HTTP/F03, hook, recarga PostgREST o limpieza de la corrida real.

Hash de candidata antes/después coincidente:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
Checkpoint, manifiesto, copia histórica, lock y tasks.md intactos; no se inicia ni
reanuda la corrida. `TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false` confirmado.
