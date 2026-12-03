# T034 — psql 17.12: integración exclusivamente local

2026-12-02. Validación autorizada con datos, CA y contraseña sintéticos. T034
permanece pendiente, 50/69; F03 histórico `failed`, corrida `blocked`.

## Disponibilidad y comandos

No se encontró psql nativo en Windows ni en PATH de WSL. Sí está disponible
psql 17.12 en la imagen PostgreSQL previamente almacenada:
`postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9`.
Se ejecutó `psql --version` mediante contenedor descartable, `--pull=never`,
`--network=none` y raíz de solo lectura. No se descargaron imágenes ni paquetes.

Desde PowerShell 7, en la raíz del repositorio:

```powershell
pwsh -NoProfile -File .\scripts\test-psql-installation-local.ps1 -CheckOnly
pwsh -NoProfile -File .\scripts\test-psql-installation-local.ps1 -Run
node --test --test-reporter=dot tools/f03-activation/psql-installation.test.mjs
```

Resultados: comprobación salida 0, `client_available`, versión 17.12;
integración salida 0, `passed_local`; 27 pruebas offline pasaron, salida 0.

## Integración observada

El exportador puro reutiliza `buildPsqlInstallationPlan`; no acepta contraseñas.
El laboratorio entrega el archivo aprobado completo por stdin a psql real,
con `--file=-`, `ON_ERROR_STOP=1`, `ON_ERROR_ROLLBACK=off`, sin envoltorio adicional.
CA y hostname se validan con `verify-full`. Contraseña sintética solo en el
entorno hijo; no en URI, argumentos, SQL de entrada, archivos o salida.

| Caso local | Salida psql | Resultado observado |
|---|---:|---|
| Fallo inducido en CREATE FUNCTION después de DDL previo | 3 | SQLSTATE 42501; esquema/función ausentes; auditoría transaccional vacía; baseline sin cambios |
| CA incorrecta | 2 | Conexión rechazada; ningún objeto de candidata; baseline sin cambios; sin fallback |
| Hostname incorrecto | 2 | Conexión rechazada; ningún objeto de candidata; baseline sin cambios; sin fallback |
| Archivo exacto, sin fallo inducido | 0 | Función instalada; DDL observado en un único ID de transacción; baseline sin cambios; hook sin configurar |

El fallo inducido se genera mediante un event trigger exclusivo del laboratorio,
sin cambiar un byte de la candidata. La observación de baseline compara datos
sintéticos y metadatos/ACL/RLS de tablas y vista existentes; no muestra filas.
Los identificadores de transacción y stdout/stderr completos no se registran.

SHA-256 de la candidata antes/después, coincidente:
`85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.

## Aislamiento y límites

PostgreSQL 17.12 en contenedor sin red externa, sin puertos publicados y datos
en tmpfs; socket local solo dentro del contenedor. Docker utiliza socket local
explícito y configuración vacía temporal. No se heredan credenciales del proyecto.
Se retiraron y verificaron el contenedor y el directorio temporal con certificados
y claves sintéticos. No se retiró ningún recurso de la corrida real.

Esto prueba psql/libpq Linux real y el plan compartido exportado desde Windows;
**no prueba un binario psql nativo Windows ni el adaptador de ejecución Windows
completo**, los permisos de Supabase, ni equivalencia con Supabase CLI. El cliente
Windows y su distribución/hash aún deben aprobarse para ese destino. No se probó
certificado vencido en esta integración. No habilita instalación o activación:
`TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false` permanece sin cambios.

No se ejecutaron Supabase CLI, conexiones remotas, SQL remoto, dry-run, hook,
recarga, HTTP o F03. No se leyeron .env, credenciales reales, checkpoint,
manifiesto, copia original o lock; esos archivos y las candidatas/migración
protegidas permanecen intactos. tasks.md no se modificó.
