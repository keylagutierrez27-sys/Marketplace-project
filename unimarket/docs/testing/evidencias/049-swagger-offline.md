# T049 — bloqueo confirmado de dependencia local

**Registro histórico:** bloqueo resuelto posteriormente por autorización expresa
de descarga npm. Swagger UI 5.36.0 instalada/fijada y T049 completa; ver
[evidencia vigente](049-swagger-local.md). Las dependencias posteriores se
cerraron localmente en [T040](040-ci-offline.md) y [T041](002-verificacion.md).

Fecha: 2026-11-26. T048 y T027 completas. Alcance recibido: Swagger UI con
dependencia fijada, assets locales, sin CDN, servicios externos ni SQL.

## Comprobaciones y resultado

No se encontraron archivos Swagger/tarballs en el workspace ni entradas de npm
para swagger-ui-dist, swagger-ui, swagger-ui-express o swagger-ui-react.
Se intentó exclusivamente resolución/instalación offline:

```text
npm install swagger-ui-dist@5 --save-exact --workspace @unimarket/api --offline --ignore-scripts --no-audit --no-fund --logs-max=0
```

Resultado real: **salida 1, ENOTCACHED**. No se hicieron peticiones de red. El
major es un candidato a resolver, no una versión exacta instalada/aprobada;
--save-exact solo habría fijado la versión si la resolución hubiera pasado.
SHA-256 de package.json y package-lock.json antes/después: sin cambios.
No se inventó una entrada lock/integridad ni se descargaron assets de una CDN.
No hay Swagger UI ni endpoint de documentación nuevos que declarar funcionales;
no se ejecutaron pruebas de aceptación inexistentes o un navegador para simularlas.

## Estado y continuación

T049 permanece pendiente y bloquea T050; T040 espera T050 y T041 espera T040.
No se iniciaron esas tareas ni T034. Para resolver manteniendo la prohibición
de red hace falta un paquete/tarball local legítimo de Swagger UI, con versión
y recursos completos verificables (y cualquier dependencia que requiera).
El equipo debe indicar su ruta o aportar la dependencia a la caché local fuera
de este turno. No se solicitó ni se ejerció una excepción para conectarse.

Antes de T041 también se debe respetar el límite sin SQL: el verify actual invoca
npm test y este incluye PGlite. No se ejecutó ninguno; T040 deberá separar y
registrar las verificaciones sin SQL, sin fingir que se repitieron las pruebas SQL.

T034 sigue requiriendo revisión humana del nuevo hash SQL, nuevo preview
autorizado, evidencia externa de tablas/permisos/historial, cuentas/membresías y
fixtures sintéticos, permiso para escrituras de prueba y limpieza revisada.
Detalle en [expediente T034](002-entorno-remoto.md). No se aplica SQL por obtener
una dependencia ni se infiere autorización remota del cierre de tareas locales.

No se leyó .env/!.env.example, ejecutó SQL o conectaron servicios externos.
RF/HU/CA, backlog y estados de tareas completadas conservados.
