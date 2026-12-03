# Canal explícito integrado al helper — Windows PowerShell 7

Fecha: 2026-12-02. Alcance autorizado: integración y pruebas **locales**, sin
Supabase ni SQL de UniMarket. **T034 pendiente, 50/69; F03 failed, corrida blocked.**

## Cambios revisables

- [Helper](../../../scripts/apply-mvp-manual.ps1): ambas operaciones remotas
  bloqueadas antes de prompts, copias o CLI. Solo admite ejecutar el perfil de
  laboratorio loopback; no hay bandera para habilitar Supabase.
- [Constructor compartido](../../../tools/explicit-db-channel/channel.mjs):
  `buildPasswordFreePlan` es la única construcción de destino/TLS/argumentos para
  diagnóstico y aplicación; también la usa la clase offline anterior.
- [Puente](../../../tools/explicit-db-channel/prepare-plan.mjs): recibe únicamente
  configuración pública por stdin y devuelve plan sin contraseña.
- [Módulo PowerShell](../../../scripts/explicit-db-channel.psm1): valida CLI Windows
  por hash exacto y la CA por hash; limpia entorno del hijo, agrega PGPASSWORD y
  sanea respuesta. No hereda tokens, SUPABASE_DB_PASSWORD, PGSERVICE o passfile.
- La copia temporal sigue teniendo una sola migración, verificada por hash antes
  y después de copiar y por el despachador. En este modo solo se admite el SQL
  mínimo de laboratorio de hash fijo. El archivo activo de UniMarket solo se
  comprueba por hash; **no se copia ni se ejecuta**. Seed deshabilitado, skip-vault
  obligatorio y --yes añadido exclusivamente tras copia/hash y confirmación APLICAR.
- Entrada oculta conservada mediante Read-Host -AsSecureString; BSTR liberado,
  entorno del proceso descartado al terminar. No se promete borrar todas las
  copias de cadenas administradas ni ocultar memoria a administradores.
- Diagnóstico: solo el SELECT fijo de metadatos por stdin, con --read-only;
  no acepta SQL arbitrario. URL y entorno fijan verify-full y la misma CA,
  sin hosts alternativos, pooler, passfile o degradación de TLS.

La ruta remota anterior del helper queda cerrada. Esta integración no conserva
un camino oculto de aplicación por referencia ni autoriza reaplicar la base o
aplicar la candidata incremental. La revisión futura del perfil real y sus
guardas sigue siendo necesaria.

## Pruebas ejecutadas

| Verificación | Resultado observado |
| --- | --- |
| Constructor compartido, perfiles y dobles | **38 pruebas Node, 0 fallos, salida 0**. Incluye igualdad de destino/TLS, rechazo de fallback/overrides y secreto fuera de resultados. |
| Regresión del harness TLS sintético | **7 pruebas, salida 0**, tras permitir hostname localhost en el generador; su valor predeterminado anterior se conserva. |
| Guardas offline del fixture Python | **10 pruebas, salida 0**. |
| PowerShell Windows, modo OfflineOnly | **Salida 0**, bloqueo remoto, perfil/hash/override/consentimiento y propagación a un hijo real Node correctos. |
| PowerShell Windows + CLI Windows 3.4.0 + PostgreSQL 17.12 | **10 casos de integración pasaron, salida 0**. [Reporte sanitizado](034-helper-powershell-explicito.json). |

Comandos utilizados:

```powershell
node --test --test-reporter=spec tools/explicit-db-channel/channel.test.mjs
node --test --test-reporter=dot tools/tls-policy-lab/policy.test.mjs
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/explicit-db-channel -p test_integration_local.py
pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/windows-helper.test.ps1 -OfflineOnly
pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/windows-helper.test.ps1
```

La última prueba ejecuta el **helper real** desde Windows PowerShell **7.7.0**, el
constructor Node real y el **ejecutable Windows** de CLI 3.4.0 con hash
`8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa`.
No se infiere ese resultado del ensayo Linux anterior.

| Caso | Diagnóstico | Aplicación local | Efectos |
| --- | --- | --- | --- |
| Válido | 0, identidad postgres/postgres y versión 17.12 comprobadas | 0, tabla mínima y un registro de historial confirmados | Solo la migración de laboratorio. |
| Contraseña incorrecta | 1, password_rejected | 1, password_rejected | Presencia de tabla/historial sin cambios. |
| CA incorrecta | 1, tls_ca_or_certificate | 1, tls_ca_or_certificate | Sin cambios observados. |
| Hostname incorrecto | 1, tls_hostname | 1, tls_hostname | Sin cambios observados. |
| Certificado vencido realmente servido | 1, tls_expired | 1, tls_expired | Sin cambios observados. |

En los diez casos: **cero inicios sin TLS** en el contador PG SSLRequest. El caso
de consulta válida registró dos solicitudes SSL y los demás una. No se promete
ausencia universal de reintentos de la CLI bajo otras configuraciones.

La sonda de entorno usa el mismo Invoke-ExplicitChild y devuelve solo booleanos:
contraseña coincide con digest sintético esperado, verify-full, CA correcta,
telemetría desactivada y ausencia de entradas privilegiadas. No imprime valor ni
digest del secreto. Esto comprueba propagación en un hijo Windows real; los
rechazos de la CLI comprueban además consumo de credenciales y política TLS en
el flujo ensayado. URL y entorno duplican explícitamente la misma política; aquí
no se mide precedencia si sus valores discrepan, porque el constructor no permite
esa discrepancia.

La entrada oculta y APLICAR se sustituyen **solo en el ejecutor de pruebas** por
dobles: diez solicitudes de contraseña oculta y cinco confirmaciones positivas
de aplicación, más una confirmación rechazada en el control offline (seis prompts
de consentimiento en total). No hubo transcripción de teclado ni introducción
de credenciales reales. La contraseña sintética se genera en memoria. No se
afirma haber probado una sesión humana interactiva.

## Aislamiento y retirada

El PostgreSQL temporal WSL está en network=none, con datos/certificados en tmpfs,
sin puertos Docker publicados. Un puente que escucha solo en loopback comunica
Windows con el contador de protocolo dentro del namespace PostgreSQL mediante
nsenter/stdio; no descifra ni registra el contenido. Contraseña de bootstrap
sintética por stdin, nunca argumentos o archivos. Certificados y claves son
sintéticos y temporales; el request.json no contiene contraseña.

**El proceso Windows no comparte el namespace de red Linux.** Su destino está
limitado a loopback en dos guardas, el entorno y configuración están aislados y
no recibe token/API ni destinos Supabase. No se presenta esto como bloqueo de
egreso del sistema operativo Windows ni como captura completa de red. No se
solicitaron endpoints de Supabase ni se usaron credenciales del proyecto.

El helper escanea argumentos públicos, stdout/stderr y archivos de su workspace
para detectar el secreto antes de devolver resultados. El entorno hijo se
descarta; los temporales propios se eliminan tras comprobar el alcance absoluto
de la ruta. El fixture verifica retirada de sus contenedores por nombre/etiqueta
y de sus archivos; el ejecutor Windows verifica que desaparezca su directorio.
El reporte final confirma ambas retiradas. No se limpió la corrida Supabase.
Inventario local posterior: **0 contenedores etiquetados, 0 directorios del
fixture WSL, 0 proxies y 0 directorios temporales Windows de esta familia**.
Hashes de candidata incremental, migración activa y CLI Windows reconfirmados
idénticos; enlaces documentales revisados sin destinos ausentes.

Una primera ejecución Windows también pasó los diez casos; posteriormente se
reforzaron guardas offline y validación de copia en el despachador. La ejecución
completa posterior volvió a pasar. Después se añadió el rechazo explícito de
argumentos desconocidos, comprobado offline; no cambia las invocaciones válidas
ejercitadas en la integración. No se descartaron fallos de aceptación.

## Límites pendientes

Perfil/CA/hostname reales, rotación, identidad/autoridad efectiva del migrador,
RLS y caso F03 siguen pendientes. Timeout/cancelación con la CLI real y un
operador humano no se forzaron; los dobles previos no sustituyen esos resultados.
La revisión del SQL real, colisiones, ACL e historial de UniMarket no se resuelve
por una tabla mínima local. No se habilita ninguna operación remota.

No se leyeron .env o credenciales reales; candidata, migración activa, tasks.md,
manifiesto, checkpoint y lock conservados. [Diff del helper y constructor](034-helper-powershell-explicito.diff).
