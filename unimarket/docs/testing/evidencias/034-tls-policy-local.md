# T034 — política TLS: laboratorio independiente e inspección estática

Fecha: 2026-12-01. Alcance autorizado: pruebas locales con certificados sintéticos
y lectura estática de CLI 3.4.0. **No es ejecución del helper ni aceptación de la
conexión de migraciones.** F03 failed, corrida blocked, T034 pendiente, 50/69.

## Resultados locales comprobados

Comando ejecutado: `node --test --test-reporter=spec tools/tls-policy-lab/policy.test.mjs`.
Resultado final: **salida 0; 7 pasaron, 0 fallaron**. También pasó una ejecución
anterior antes de limitar explícitamente el entorno del generador y simplificar
el control de un solo intento; el resultado citado corresponde al archivo final.

| Prueba | Observado |
| --- | --- |
| Certificado sintético válido, CA y hostname correctos | TLS autorizado. |
| CA ajena | TLS rechazado por validación de cadena. |
| Certificado vencido | TLS rechazado, `CERT_HAS_EXPIRED`. |
| Hostname incorrecto con CA confiable | TLS rechazado, `ERR_TLS_CERT_ALTNAME_INVALID`. |
| Endpoint local de texto plano | TLS rechazado; no se intentó conexión posterior sin TLS. |
| Control CA-only, CA confiable y hostname incorrecto | TLS autorizado: la comprobación del nombre estaba desactivada explícitamente solo en este control. |
| Control CA-only con CA ajena | TLS rechazado. |

En los rechazos se comprobó un intento y una conexión observada por el servidor,
sin fallback. No se enviaron datos de aplicación, contraseñas, HTTP ni SQL.
Certificados y claves **sintéticos** se generaron temporalmente mediante .NET;
no se instaló ninguna CA ni se usaron certificados o secretos del proyecto.
Conexiones únicamente a loopback; no se resolvieron destinos remotos.

## CLI instalada: comprobación distinta, solo estática

Artefacto: paquete `supabase` 3.4.0 y binario Windows x64 instalado.
SHA-256 del binario:
`8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa`.

Comando de inspección: `python tools/tls-policy-lab/inspect_cli_static.py`.
Resultado final: **salida 0; 11 patrones encontrados**. Un primer control devolvió
1 por un patrón del inspector que buscaba `A.get` en lugar de
`f.searchParams.get`; se corrigió únicamente el inspector, sin alterar la CLI.

| Fragmento real del binario | Conclusión limitada de la lectura |
| --- | --- |
| `Ltt`, offset 134931246 | `verify-ca` exige autorización pero desactiva `checkServerIdentity`; `verify-full` exige autorización sin desactivar ese chequeo. |
| `NCo`, offset 134931678 | `require` con CA se transforma en `verify-ca`; los modos estrictos producen una configuración TLS. Otros modos sí contienen alternativas menos estrictas y no se aceptan como política propuesta. |
| `lP`, offset 135433693 | En perfiles reconocidos, inyecta `require`/CA cuando falta `sslmode`; si el modo es explícito lo conserva. No equivale a fijar `verify-full` en el helper actual. |
| `NIo`, parser de URL; `IIo` | Reconoce los seis modos disable/allow/prefer/require/verify-ca/verify-full; acepta `sslmode`, `sslrootcert`, `PGSSLMODE` y `PGSSLROOTCERT`. No son todos flags de primer nivel de `db push`: son opciones de conexión. |
| `M_n` y `NIo` | Si no hay contraseña explícita, el parser consulta `PGPASSWORD` antes del mecanismo de passfile. Es evidencia estática de una posible entrada por entorno, no prueba de confidencialidad de extremo a extremo. |
| Resolver de `DbConfig.resolveConnection` | El destino de tipo `db-url` pasa por el parser explícito; el destino por referencia usa otro camino de resolución. |
| `DMn` (`db.push`), offset 138242901 | Utiliza el resolver de conexión. Esto no demuestra que una invocación concreta seleccione el destino `db-url`, respete todos los parámetros o mantenga el secreto fuera de errores/logs. |

La revisión no ejecutó `--help`, `--version`, `db push` ni ningún otro comando
Supabase. Encontrar `PGPASSWORD` en este parser es distinto de encontrarlo en
scripts de restauración incluidos en el mismo binario; estos últimos no se usan
como prueba de soporte para migraciones.

## ¿Puede compartir exactamente la política con el helper?

**No está demostrado.** El helper existente selecciona una referencia remota y
pasa `SUPABASE_DB_PASSWORD`; no fija una conexión explícita con `verify-full` y CA
concreta, y no se ha cambiado. El soporte estático de parser/driver hace plausible
una ruta explícita con TLS estricto y contraseña fuera de argv, pero no acredita
que el helper actual la use. No se afirma equivalencia con el harness Node TLS.

Falta revisar y aprobar el cambio de contrato `verify-ca` → CA + hostname,
la selección de endpoint/usuario y CA, y demostrar con el cliente fijado que:

1. Diagnóstico y helper reciben exactamente el mismo perfil efectivo, sin
   pooler/fallback/login temporal inesperados ni overrides de configuración.
2. Certificados inválidos y texto plano se rechazan antes de autenticación, con
   un solo destino aprobado y sin bajar seguridad. Los siete tests aquí no
   ejecutan el protocolo PostgreSQL ni el driver incluido en la CLI.
3. La contraseña sintética entra por un canal admitido —la lectura sugiere
   `PGPASSWORD` para conexión explícita— y no aparece en argv, archivos, historial,
   stdout/stderr, trazas, errores, telemetría o procesos descendientes no previstos,
   incluyendo cancelación/timeout. No se ha realizado esta prueba con la CLI;
   el entorno tampoco es invisible frente a procesos con autoridad suficiente.
4. Se conservan guardas de hash/destino y la separación entre diagnóstico y
   aplicación, sin sustituir artesanalmente el motor de migraciones.

**Diseño pendiente.** No hay canal seguro de contraseña ni configuración común
aprobados por estos resultados. Identidad/autoridad reales en Supabase siguen
pendientes y no se deducen de SQL Editor o Management API.

Archivos del laboratorio: [README](../../../tools/tls-policy-lab/README.md),
[pruebas](../../../tools/tls-policy-lab/policy.test.mjs),
[generador](../../../tools/tls-policy-lab/New-SyntheticCertificates.ps1),
[inspector estático](../../../tools/tls-policy-lab/inspect_cli_static.py).
No se modificaron helper, candidata incremental, migración activa, tasks.md,
checkpoint, manifiesto o lock. No se ejecutaron CLI Supabase, SQL, conexiones
remotas, dry-run, aplicación, HTTP, fixtures ni limpieza de la corrida.
