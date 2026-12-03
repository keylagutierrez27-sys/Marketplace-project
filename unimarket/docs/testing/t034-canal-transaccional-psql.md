# T034 — corrección local del canal de instalación, pendiente de revisión

2026-12-02. Diff para revisión, **ejecución deshabilitada**. No cliente, SQL,
conexión, instalación, activación, recarga o F03 ejecutados durante esta tarea.
Candidata y hash permanecen:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.

## Sustitución propuesta

El nuevo `psql-installation.mjs` usa psql 17.12, ruta absoluta y SHA-256 de binario
aprobados. No busca un cliente por PATH, no lo descarga ni usa Supabase CLI
para instalar. No se encontró psql en PATH o las ubicaciones locales comprobadas;
localizar/provisionar y validar su distribución y hash sigue pendiente.

Contrato del proceso: `psql --no-psqlrc --no-password --quiet`, URI explícita sin
contraseña, `ON_ERROR_STOP=1`, `ON_ERROR_ROLLBACK=off`, diagnóstico SQLSTATE sin
contexto/echo y `--file=-`. La entrada es un Buffer con **todos los bytes exactos**
del archivo aprobado. Una sola invocación/sesión consume la transacción explícita
del archivo. No se envía con -c, no se divide por ';', no se transforma a DO y no
se añade --single-transaction: el archivo ya contiene BEGIN y COMMIT.

Base documental: [psql 17](https://www.postgresql.org/docs/17/app-psql.html),
opciones -f/-X/-w, ON_ERROR_STOP y limitaciones de --single-transaction.
La semántica real de abortar/rollback depende del cliente y servidor; los tests
offline verifican el contrato, no son una ejecución SQL que la demuestre.

## TLS, contraseña y rechazo de fallback

Reutiliza buildExplicitConnection: destino, usuario postgres, base postgres y
puerto explícitos, verify-full y CA aprobada. Antes del proceso se valida la CA
con el núcleo compartido y el hash del binario, sin ejecutar --version.
La contraseña solo se añade al entorno efímero del hijo como PGPASSWORD; nunca
en URI, argumentos, stdin, SQL, archivos o resultado. El stdin contiene solo SQL.

Entorno construido desde cero salvo rutas mínimas del sistema. No hereda
PGHOST/PGSERVICE/PGOPTIONS, proxies, NODE_OPTIONS, tokens o claves privilegiadas.
URI y entorno fijan passfile a un nombre controlado que debe **no existir**;
si existe, se detiene sin leerlo. No crea pgpass. -w impide solicitar contraseña
alternativa; -X desactiva psqlrc de sistema y usuario. HOME/AppData/TEMP aislados,
historial desviado al dispositivo nulo y client_encoding UTF8. No hay retry,
protocolo alternativo o degradación de TLS.

La política libpq verify-full incluye CA y hostname:
[documentación oficial](https://www.postgresql.org/docs/17/libpq-ssl.html).
No se realizó handshake ni prueba con psql/libpq real en esta tarea; su validación
de integración local queda pendiente después de revisar el diff y fijar cliente.

## Fallo seguro y diagnóstico

La instancia admite un único intento de proceso, incluso tras error. Un error
de CA, hash, destino, manifiesto, cliente ausente o passfile detiene antes de
arrancar. Fallo de script, conexión, timeout, proceso o chequeo posterior no
dispara otra instalación, COMMIT, reparación, limpieza o fallback.

Solo salen categoría, exitCode, processCode, SQLSTATE permitido y señal conocida.
No salen stdout/stderr o mensajes del proveedor. Un error de conexión/proceso
puede dejar el commit incierto: no declarar rollback confirmado por un código
de salida. Tras éxito del cliente siguen siendo obligatorios metadatos/ACL.
La verificación posterior del directorio cliente evita conservar secretos en
archivos; la memoria del sistema no se presenta como borrada criptográficamente.

## Integración local y límites

`run.mjs` deriva exclusivamente install al adaptador psql. El transporte de
Supabase CLI rechaza ahora cualquier intento mutante, antes del proceso, y se
usa solo para SELECT. Activación y reversión se rechazan explícitamente como
activation_channel_unreviewed. F03 no queda alcanzable a través de esa fase.

TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false mantiene el lanzador completo
bloqueado antes de los prompts. CheckOnly devuelve
transactional_installation_review_pending, remoteAttempted=false. Los nuevos
prompts de ruta/huella del cliente están preparados pero no se han ejecutado.
No se cambia automáticamente esta puerta porque pasen pruebas offline.
El lector independiente de reconciliación conserva su funcionamiento de lectura.

Una siguiente fase, tras revisión, tendrá que localizar/fijar el cliente y probar
la integración en PostgreSQL efímero con credenciales/certificados sintéticos.
Este cambio no autoriza ni realiza esa ejecución ni operaciones del proyecto.

## Pruebas locales

138 pruebas Node offline y 8 comprobaciones PowerShell, salida 0. Incluyen bytes
exactos, una sesión/proceso y transacción propia, falta de envoltorio adicional,
guardas, entorno sin fallback, salida sin secretos, error a mitad representado
por exit 3, timeout/pérdida de conexión, intento único y diagnóstico saneado.
Los dobles no ejecutan psql o SQL y **no prueban rollback en un servidor real**.
No se instalaron herramientas/paquetes ni se alteró la candidata.

La [evidencia T034](evidencias/002-entorno-remoto.md) conserva resultados históricos.
Checkpoint, manifiesto, lock y tasks.md intactos. T034 pendiente, 50/69;
F03 histórico failed, corrida blocked y aplicación sin habilitar.

## Actualización: integración local autorizada, 2026-12-02

Se encontró psql 17.12 en la imagen PostgreSQL ya almacenada, sin cliente nativo
Windows/WSL. La [integración efímera](evidencias/034-psql-integracion-local.md)
pasó con archivo exacto por stdin, transacción única observada, rollback tras
error inducido y rechazo de CA/hostname incorrectos. Contenedor y material
sintético retirados. No hubo descarga ni conexión Supabase.

El resultado valida el cliente Linux y el plan compartido; no valida el proceso
psql nativo de Windows ni autoriza la operación remota. La puerta sigue cerrada,
T034 pendiente y los estados históricos no cambian. Los pendientes anteriores
sobre integración se acotan ahora a esos límites; se conserva su texto histórico.
