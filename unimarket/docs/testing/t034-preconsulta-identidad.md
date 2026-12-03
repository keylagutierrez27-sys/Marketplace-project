# T034 — preconsulta independiente de identidad y autoridad

Fecha: 2026-12-02. **Preparada y probada offline; no ejecutada en Supabase.**
La aplicación remota continúa deshabilitada. F03 failed, corrida blocked,
T034 pendiente y conteo 50/69 conservados.

## Hallazgos de la revisión estática del diff anterior

El diagnóstico de laboratorio del helper anterior compartía un despachador con
la aplicación y verificaba una copia SQL incluso en modo diagnóstico. Su puente
Node también importaba la fachada que selecciona el comando. Aunque las guardas
impedían aplicar en ese modo, no era una ruta independiente de código de aplicación.

La nueva preconsulta usa esta cadena cerrada:

| Pieza | Responsabilidad y dependencias |
| --- | --- |
| [prequery-identity-manual.ps1](../../scripts/prequery-identity-manual.ps1) | CheckOnly por defecto; para ejecución futura exige terminal humana, confirmación de destino y PRECONSULTA. Importa solo identity-prequery.psm1. |
| [identity-prequery.psm1](../../scripts/identity-prequery.psm1) | Solo admite el diagnóstico; valida el comando completo, destino/TLS, hash del SELECT, CLI y CA. Importa el transporte neutral, nunca el helper de aplicación. |
| [explicit-process.psm1](../../scripts/explicit-process.psm1) | Transporte compartido que limpia entorno y captura salida en memoria. No selecciona comandos ni importa código de aplicación. |
| [prepare-identity-plan.mjs](../../tools/explicit-db-channel/prepare-identity-plan.mjs) | Solo recibe perfil público y workspace por stdin; no acepta modo, SQL o argumentos. |
| [identity-plan.mjs](../../tools/explicit-db-channel/identity-plan.mjs) | Construye exclusivamente db query con --read-only y el SELECT fijo. |
| [connection-profile.mjs](../../tools/explicit-db-channel/connection-profile.mjs) | Constructor común de destino, usuario, puerto, base, CA y verify-full. Lo reutiliza también el canal anterior; no sabe elegir operaciones. |
| [identity-query.mjs](../../tools/explicit-db-channel/identity-query.mjs) | Única definición del SELECT, extraída sin cambiar su texto. |

La ruta no importa `channel.mjs`, `prepare-plan.mjs`, `explicit-db-channel.psm1`
ni `apply-mvp-manual.ps1`. No copia ni lee migraciones ni acepta un modo de
aplicación. Antes de iniciar la CLI verifica ocho argumentos exactos, comando
`db query`, `--read-only`, URL sin contraseña y sin destinos/opciones alternativos,
entorno permitido y hash del SELECT. Rechaza cualquier cambio antes de la CLI.
Esta garantía se refiere a la ruta y artefactos revisados, no a un operador que
edite código/binarios o ejecute otros comandos por separado.

## Consulta y transacción

SELECT fijo SHA-256:
`3f02a987e34247039fe91c6eb7585aed3f6c347670a7d84fa4111d3fbe50b7aa`.

Devuelve current_user, session_user, versión, superusuario y permisos efectivos
TRIGGER sobre la vista, CREATE/USAGE sobre el esquema privado. No lee filas de
productos, solicitudes, membresías o Auth. Los objetos ausentes dan NULL para
sus permisos: **ausente; pendiente**, no una aprobación ni un falso resultado negativo.
La palabra CREATE es el nombre de un privilegio consultado, no una sentencia DDL.

La CLI Windows 3.4.0 se fija por SHA-256
`8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa`.
Se verificó estáticamente su wrapper de --read-only: BEGIN READ ONLY, SET LOCAL
lock_timeout y cierre con ROLLBACK. No se envía SQL libre ni un bloque de
transacción que pueda sustituir el SELECT. El driver puede realizar lecturas de
control propias (por ejemplo SELECT 1) y abrir más de una conexión; **una
preconsulta significa una invocación de CLI y un SELECT de metadatos fijo**, no
una promesa de un único paquete o conexión TCP. El lanzador no reintenta.

Se conserva conexión directa: host derivado de la referencia confirmada, puerto
5432, usuario/base postgres y CA/hostname verificados con verify-full. No hay
fallback a pooler, login temporal, Management API u otro usuario. Ante falta de
IPv6/conectividad directa se detiene; no cambia la red ni los permisos.

## Comandos

Comprobación local sin prompts ni CLI:

```powershell
pwsh -NoLogo -NoProfile -File E:\UniMarket\scripts\prequery-identity-manual.ps1 -CheckOnly
```

**Solo después de autorización expresa**, en PowerShell 7 independiente, fuera de
Codex/CI, sin depuración ni transcripción de sesión:

```powershell
pwsh -NoLogo -NoProfile -File E:\UniMarket\scripts\prequery-identity-manual.ps1 -ExecuteReadOnly
```

No se ha ejecutado el segundo comando. No utilizar el helper de aplicación para
esta preconsulta. No añadir SQL, --yes, modo de aplicación o parámetros de CLI;
se rechazan argumentos no admitidos.

Entradas solicitadas localmente, sin valores en el comando o historial:

1. Referencia del proyecto dedicado UniMarket Desarrollo y repetición comprobada
   independientemente en Dashboard; ambas con entrada oculta. La comparación es
   una guarda local, no una consulta del nombre al proveedor. El uso de desarrollo
   no se confunde con la etiqueta production del proyecto base en Supabase.
2. Ruta absoluta de CA **pública** y SHA-256 aprobado de fuente independiente,
   también ocultos. No usar un archivo de clave privada. Se comprueba el hash
   antes de conectar; no se descarga ni se inventa la CA.
3. Texto PRECONSULTA para confirmar una sola inspección de metadatos en desarrollo.
4. Contraseña PostgreSQL del login postgres, mediante Read-Host -AsSecureString.
   Obtenerla del acceso administrativo autorizado a la base dedicada, no de .env
   ni de claves publishable/service_role o token de Management API. No enviarla
   por el chat ni incluirla en argumentos.

La contraseña se añade solo al entorno limpio del hijo como PGPASSWORD. El
constructor Node no la recibe. CA y verify-full coinciden en URL y entorno;
PGSERVICE/passfile y variables ajenas no se heredan. HOME/configuración quedan en
workspace temporal sin archivos SQL, fuera del repositorio. Salida limitada a
roles, versión, booleanos/NULL y categoría/código sanitizados; no referencias,
URLs, contraseña o logs completos. El workspace propio se retira al finalizar.
No se promete invisibilidad de memoria/entorno frente a administradores.

## Autorización concreta que falta

La autorización necesaria es **una sola invocación remota de db query**, contra
el proyecto dedicado UniMarket Desarrollo confirmado privadamente, por conexión
PostgreSQL directa como postgres, con CA y verify-full aprobados, para el SELECT
fijo de hash anterior dentro de la transacción de solo lectura y sus lecturas de
control propias de CLI. Permite únicamente inspeccionar esos metadatos y retirar
el workspace local propio; sin lectura de filas de negocio/Auth.

No autoriza db push, dry-run, migraciones, cambios de permisos/roles, fixtures,
escrituras o limpieza remota, ni reanudar F03. Ante error se detiene y se comparte
solo resultado sanitizado. Si identidad no coincide o autoridad es insuficiente,
se revisa el resultado: no se asumen privilegios por CREATEROLE ni se conceden.

La aprobación debe darse antes de ejecutar; el switch y la confirmación humana
son guardas operativas y no sustituyen esa autorización. Ninguna autorización
anterior para aplicar SQL se reutiliza implícitamente en esta ruta.

## Evidencia local

[Resultados y cobertura](evidencias/034-preconsulta-identidad-independiente.md).
No se ejecutaron CLI Supabase, consultas ni conexiones en esta revisión. No se
cambiaron permisos ni el estado de tareas, la candidata, la migración activa,
manifiesto, checkpoint o lock.
