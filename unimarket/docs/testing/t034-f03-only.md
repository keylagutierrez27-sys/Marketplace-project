# T034 — ejecutor independiente F03-only del catálogo

2026-12-03. Preparación local; **no ejecutado contra Supabase**. T034 pendiente,
52/69 sin cambios. La corrida histórica conserva F03 failed y estado blocked.
Este resultado futuro se interpreta como comprobación aislada del catálogo,
no como repetición/aprobación de todo F03 ni continuación de F04–F11.

## Alcance cerrado

- Consulta de identidad/TLS, visibilidad de inventario y configuración de catálogo
  del hook exacto en authenticator/base postgres. No invoca la función desde SQL.
- Inventario inicial privado de las cuatro membresías, cuatro productos y tres
  solicitudes ligados a los UUID del checkpoint conservado. Busca también filas
  adicionales asociadas a esos usuarios/productos; exige identidades sintéticas,
  relaciones, enabled/disponibilidad y solicitudes pending según el plan.
- **Cinco peticiones HTTP máximas**, en orden: GET, HEAD, POST, PATCH, DELETE.
  Todas usan únicamente la vista unimarket_public_products y clave publicable,
  sin JWT de cuenta, Authorization, service_role ni clave secreta.
- GET/HEAD restringidos a los cuatro UUID de producto: solo P_A/P_B visibles;
  P_H/P_D ausentes. GET exige los siete campos y valores previstos. HEAD exige
  respuesta 200 sin cuerpo y Content-Range 0-1/2 usando count=exact.
- Los tres intentos de escritura son exactamente los cuerpos del caso ya
  preparado: POST de producto sintético; PATCH de título de P_A; DELETE de P_A.
  PATCH/DELETE filtran por UUID exacto. Exigen 401/403, SQLSTATE 42501 y el marcador
  UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY. No se aceptan 400/404/500 ni un 401 genérico.
- Después de **cada intento HTTP**, incluso si falla, vuelve a leer los fixtures
  y compara el inventario completo en memoria. Un error de lectura deja
  dataUnchanged=null; una diferencia lo deja false y detiene el flujo.

El inventario usa la conexión administrativa exclusivamente en SELECT read-only;
esas lecturas no acreditan RLS. El acceso funcional HTTP es anónimo. No consulta
filas de Auth. No detecta recursos ajenos al alcance de UUID/relaciones de la
corrida, ni pretende demostrar todas las propiedades de la base.

## Aislamiento y detenciones

tools/f03-only no importa ejecutores de instalación, activación, reversión,
F01–F11, aprovisionamiento o limpieza. Solo admite dos SELECT fijos y la secuencia
HTTP anterior. No hay SQL/URL/ruta libre, push, reintento, redirect o fallback.
Una discrepancia detiene las llamadas posteriores; no revierte el hook ni limpia
recursos. Debe detenerse también si existe otro controlador activo.

La corrida esperada es unimarket-t034-woQ13f bajo el directorio temporal del
usuario. En una futura ejecución se leen checkpoint.json, origin.json y su lock;
se verifica correspondencia de corrida/destino/UUID/estados y se conservan bytes
para detectar cambios antes de cada operación. **Nunca se escriben esos archivos,
ni se libera el lock**. Los identificadores se usan solo en memoria y consultas.

Se reutiliza el perfil explícito aprobado: postgres/base postgres, conexión
directa, verify-full/CA verificada, CLI 3.4.0 y binario fijado por hash. Contraseña
solo en PGPASSWORD del proceso hijo. La clave publicable solo llega al proceso
HTTP. El lanzador crea un workspace nuevo sin migraciones/seed ni credenciales;
al terminar retira únicamente ese workspace de cliente. No es limpieza de fixtures.
No lee .env ni carga credenciales heredadas. No almacena respuestas o logs.

La candidata local debe conservar SHA-256
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.
Antes de la ejecución futura, la operadora debe haber confirmado instalación,
definición/propietario/ACL, esquema no expuesto y activación/recarga por el flujo
autorizado. El preflight observa el catálogo, no prueba por sí solo runtime;
el marcador HTTP será la evidencia del hook en los tres intentos.

## Comandos, para fases separadas

Comprobación local sin prompts ni ejecución de CLI/HTTP:

```powershell
Set-Location E:\UniMarket
pwsh -NoProfile -File .\scripts\f03-only-manual.ps1 -CheckOnly
```

Solo después de la activación revisada y bajo autorización vigente para esos
tres intentos, desde PowerShell 7 independiente; **no ejecutado al prepararlo**:

```powershell
Set-Location E:\UniMarket
pwsh -NoProfile -File .\scripts\f03-only-manual.ps1 -ExecuteF03Only
```

Solicita localmente con entrada oculta: referencia y cotejo privado de Dashboard,
nombre UniMarket Desarrollo, ruta/huella de CA aprobada, confirmación
SOLO_F03_CATALOGO sin otros ejecutores, contraseña PostgreSQL de Database Settings
y clave publicable de API Keys del mismo proyecto. No requiere PAT, service_role,
credenciales de cuentas, psql o contraseña en URL/argumentos/archivos. No compartir
esas entradas por chat. Se usa solo el entorno del hijo y se vacían las variables
del lanzador al terminar; no se modifica el entorno de la terminal padre.

Compartir únicamente el JSON final sanitizado: category, stage, número de intentos,
checks por método/status/SQLSTATE permitido, denialsPassed, dataUnchanged y
artifactsUnchanged. Un éxito emite F03_catalog_only_completed, cinco checks y tres
denegaciones; conserva F03Historical=failed, applicationEnabled=false y
T034Complete=false. El último flag no declara cerradas las otras verificaciones.
Un fallo no autoriza reintentar, limpiar, reanudar o modificar el checkpoint.

## Evidencia local

Ver [verificaciones offline y límites](evidencias/034-f03-only.md).
No se actualizan checkboxes ni se reemplazan resultados históricos.
