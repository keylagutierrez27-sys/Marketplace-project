# T034 â€” inspecciÃ³n propuesta del hook de PostgREST

Precisión posterior, 2026-12-02: el [plan actualizado](t034-plan-activacion-hook.md)
contrasta la consulta con la guía oficial de Supabase alojado. Para la base
examinada, cubre tanto el default global de authenticator como el de esa base;
la ausencia del parámetro permite concluir ausencia de hook configurado mediante
el método oficial, sin afirmar observación del runtime. La cautela genérica sobre
archivo/entorno de PostgREST que figura abajo no impone una inspección inaccesible
adicional como bloqueo del proyecto alojado; la guía distingue self-hosting.

Estado: preparada localmente; consulta remota **no ejecutada**. Requiere autorizaciÃ³n separada para una sola ejecuciÃ³n. No aprueba configuraciÃ³n ni candidata. F03 sigue `failed`, corrida `blocked`, T034 pendiente (50/69). No cambia manifiesto, checkpoint ni lock.

## Canal y comando pendiente de autorizaciÃ³n

En PowerShell 7 independiente, desde `E:\UniMarket`, Ãºnicamente despuÃ©s de autorizaciÃ³n:

```powershell
pwsh -NoProfile -File .\scripts\prequery-hook-manual.ps1 -ExecuteReadOnly
```

El lanzador solicita ocultamente la referencia de desarrollo y su confirmaciÃ³n independiente en Dashboard, ruta y SHA-256 de la CA aprobada, y contraseÃ±a PostgreSQL. ConfirmaciÃ³n literal: `INSPECCION_HOOK`. No pide token de Management API ni clave Supabase. No leer `.env`, no usar transcripciÃ³n ni capturar la consola completa.

Usa el mismo constructor de conexiÃ³n explÃ­cita y transporte de la preconsulta probada: conexiÃ³n directa, `postgres`, base `postgres`, puerto 5432, TLS `verify-full` y CA validada por hash; CLI 3.4.0 comprobada por SHA-256. ContraseÃ±a solo en `PGPASSWORD` del proceso hijo; no en URL, argumentos, archivos ni salida. Entorno aislado sin fallback, telemetrÃ­a desactivada. Solicita una sola ejecuciÃ³n de `db query --read-only`; SQL por stdin, resultado en memoria y salida reconstruida mediante lista permitida. El transporte usa la transacciÃ³n de solo lectura y rollback de la CLI fijada. No carga el mÃ³dulo de aplicaciÃ³n ni tiene argumentos de SQL libre.

ComprobaciÃ³n local, sin contraseÃ±a ni CLI:

```powershell
pwsh -NoProfile -File .\scripts\prequery-hook-manual.ps1 -CheckOnly
```

## Consulta fija y alcance

Fuente revisable: `tools/explicit-db-channel/hook-query.mjs`. SHA-256 exacto del SELECT: `05a0da0fb74f1a85cffcdf8d3f97588bfb75f95a033d7d6d9d4bcd801bdd009b`.

Lee exclusivamente `pg_roles`, `pg_db_role_setting`, `pg_database`, `pg_auth_members` y `pg_settings`. No llama al hook ni lee filas de negocio, Auth, archivos o secretos. No ejecuta ALTER, NOTIFY, migraciones ni cambios de permisos.

Busca **solo** `pgrst.db_pre_request` en los defaults globales, de la base actual, de `authenticator` y de `authenticator` en esta base. Informa todos los valores encontrados con Ã¡mbito; precedencia de login: role_database > role > database > global. Un valor vacÃ­o explÃ­cito se conserva como desactivaciÃ³n en ese Ã¡mbito, no se ignora. No emite nombre de base, referencia, URL ni configuraciÃ³n ajena.

`hook_function` muestra Ãºnicamente identificadores simples, opcionalmente cualificados por esquema. Un valor no interpretable se oculta (`null`, `value_understood=false`): detener cualquier configuraciÃ³n y revisar por un canal autorizado; nunca sustituirlo a ciegas. No ejecuta ni certifica la existencia/resoluciÃ³n de esa funciÃ³n.

La ausencia de defaults no demuestra ausencia de un hook en el servicio: configuraciÃ³n externa de PostgREST, opciones de base de datos y su recarga efectiva requieren revisiÃ³n adicional. `registered_parameter_context=null` tampoco demuestra que el parÃ¡metro no exista en PostgREST: esta es una sesiÃ³n PostgreSQL directa, no su sesiÃ³n activa.

## Interpretar la autoridad sin modificar nada

`catalog_role_setting_authority` evalÃºa la autoridad sobre los defaults de **authenticator** segÃºn PostgreSQL 17: superusuario; el propio rol; o CREATEROLE junto con ADMIN OPTION directo sobre un authenticator no superusuario. No deduce ADMIN, SET ni autoridad de una membresÃ­a ordinaria o de CREATEROLE aislado. Si falta authenticator, devuelve `null`.

Esto es una comprobaciÃ³n de requisitos de catÃ¡logo para ALTER ROLE SET, **no** una ejecuciÃ³n ni una garantÃ­a de que Supabase admita una configuraciÃ³n concreta. El contexto registrado del parÃ¡metro se informa aparte: si impone restricciones adicionales o no estÃ¡ disponible, la autoridad para ese parÃ¡metro concreto sigue pendiente de revisiÃ³n. No interpretar el booleano como autorizaciÃ³n para cambiarlo. Referencia de la regla: [PostgreSQL 17 â€” ALTER ROLE](https://www.postgresql.org/docs/17/sql-alterrole.html).

Si ya hay hook: conservarlo. Cualquier futura activaciÃ³n deberÃ¡ revisar composiciÃ³n con la funciÃ³n real, orden y contexto; esta inspecciÃ³n no compone, reemplaza, activa ni recarga nada. Si no hay autoridad de catÃ¡logo, detenerse sin ampliar permisos.

## Salida sanitizada

La salida de `-CheckOnly` observada localmente informa `category=hook_prequery_prepared`, `cliHashMatches=true`, `remoteExecuted=false`, `applicationEnabled=false`. **No existe todavÃ­a resultado remoto de esta inspecciÃ³n.**

Tras ejecuciÃ³n autorizada, el JSON puede contener Ãºnicamente: categorÃ­a/cÃ³digo de salida, current_user/session_user, booleanos de superusuario/CREATEROLE/existencia/ADMIN/autoridad de catÃ¡logo, contexto del parÃ¡metro, Ã¡mbitos y nombres sanitizados de hook; ademÃ¡s de `authorityConfirmation=catalog_only_no_change_attempted`, `runtimeHookConfirmation=pending_postgrest_configuration_review`, `hookPreserved=true`, `applicationEnabled=false`. No compartir stdout/stderr originales.

## VerificaciÃ³n local de preparaciÃ³n

- Pruebas Node offline del plan fijo, aislamiento, SHA-256 de CLI y alcance de lectura.
- Pruebas PowerShell con CLI simulada: secreto solo en entorno hijo; ninguna ruta de aplicaciÃ³n; rechazo de alteraciÃ³n de SQL, destino, opciones o salida no permitida; hook existente conservado en el reporte; defaults vacÃ­os/no interpretables; CheckOnly sin solicitudes de credenciales.
- No se ejecutÃ³ Supabase CLI ni ninguna consulta o conexiÃ³n. No se cambiÃ³ configuraciÃ³n, candidata, migraciÃ³n o estado de la corrida.
