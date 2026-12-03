# T013 — preparación ampliada (registro histórico)

**Estado posterior vigente:** tras aquellos fallos, T067 corrigió la candidata y
T068/T013 pasaron con salida 0, 67 resultados correctos y cero fallidos.
Véase [corrección y validación final](067-068-correccion-validacion-sql.md).
Esta preparación y su hash antiguo son registros históricos.
Véase [registro de la invocación](013-ejecucion-pglite.md). Las afirmaciones de
«no ejecutado» que siguen corresponden exclusivamente a la preparación anterior.

Fecha: 2026-11-26. Autorización recibida: añadir pruebas de precio, texto y permisos
efectivos, sin ejecutar SQL, leer .env o conectar Supabase. **Preparación completada;
T013 permanece pendiente de ejecución/verificación.** No se modifica la candidata.

## Cambios en tests/mvp-migration.test.mjs

Se conserva la prueba original de RLS/invariantes y se añaden tres grupos:

| Grupo | Expectativas preparadas, no ejecutadas |
|---|---|
| Precio | 1.23 y 1.230 se aceptan y devuelven price_amount::text = '1.23'; 1.231, -1, -0.01 y -0.001 se rechazan sin registros nuevos o modificados. Los parámetros se envían como strings decimales para conservar la entrada hasta PostgreSQL. |
| Texto | Cada uno de title/description/category/condition_description rechaza vacío y solo U+0020; el valor almacenado debe recortarse al inicio/final. Fronteras exactas y exceso de 160/5000/80/200 puntos Unicode usando caracteres no BMP; tabs/NBSP no se recortan adicionalmente. |
| Permisos efectivos | anon, authenticated y un rol sintético heredero: privilegios de tabla/columna, opciones de concesión, uso/CREATE de esquema privado y public, RLS habilitada y roles sin LOGIN/superusuario/bypass. Cuatro funciones: dueño local, SECURITY DEFINER, search_path vacío, retorno/volatilidad y EXECUTE mínimo. |

Cada inválido lee snapshot completo antes y después y exige ambas condiciones:
error de validación y cero cambios. Permisos, sintaxis o fallo genérico del motor
no cuentan como validación: se admiten errores SQL de clases 22/23 o P0001 para
validación explícita. Hay controles de inserción válida. No se revierte una
inserción inesperadamente aceptada antes de observarla; así no se oculta el defecto.
Los casos van en subtests secuenciales, con estado autocommit y motor de grupo
independiente. Un caso fallido no legitima los siguientes ni cierra la tarea.

Los permisos se consultarán con has_table_privilege, has_column_privilege,
has_schema_privilege y has_function_privilege, que consideran derechos efectivos.
Se crea solo en memoria unimarket_test_inherited, NOLOGIN/INHERIT y miembro de
authenticated, para comprobar herencia controlada. No hay permiso amplio de
INSERT/UPDATE/DELETE ni GRANT OPTION comercial; INSERT/UPDATE solo por columnas
aprobadas. SELECT de authenticated incluye columnas reservadas de las tablas,
como image_paths; no se afirma que SQL oculte esa columna. Sigue vacía/reservada
y no debe recibir enlaces privados sin revisión posterior.

Las funciones deben pertenecer al creador de esta revisión en el motor de prueba;
se compara con current_user local, sin inventar el dueño remoto. Solo los dos
helpers booleanos tienen EXECUTE comercial, sin delegación; las dos funciones trigger no.
La ausencia de exposición del esquema por Data API no puede probarse en PGlite.

## Aislamiento preparado

El helper createLocalDatabase(context) se invoca solo dentro de los tests. Antes
de crear el motor lee únicamente la candidata conocida y verifica su SHA-256:
62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.
Una revisión distinta exige revisar/actualizar conscientemente ese hash; no se
ejecuta automáticamente otro SQL. El contenido comprobado se conserva en memoria
y ese mismo contenido es el que se pasaría al motor.

Se mantiene **new PGlite()**, sin URL/dataDir, con @electric-sql/pglite 0.6.0:
PostgreSQL WASM efímero en memoria, no servidor Supabase ni base persistente.
Se registra context.after(() => db.close()) antes de ejecutar preparación SQL.
Hay cuatro instancias previstas: la prueba original y cada uno de los tres grupos;
cada instancia es nueva y se cierra al terminar su contexto, incluso ante fallos.
No se inicializó ninguna de ellas en esta intervención.

La preparación Auth simulada sigue usando roles NOLOGIN, cinco UUID sintéticos,
auth.uid() basado en set_config y ningún correo, contraseña o token. asUser admite
solo tres nombres de rol fijos y siempre restablece el rol en finally, incluido
si falla set_config. No importa SDK, CLI ni cargador de entorno.

## Verificaciones realizadas hoy

- Lectura/inspección estática del test, candidata y evidencia anterior.
- node --check tests/mvp-migration.test.mjs: **correcto**; no evalúa imports ni
  cuerpos, no instancia PGlite y no ejecuta SQL.
- Hash de candidata conservado; cambios acotados al test y documentación.
- Estado T013 sin marcar y T027 todavía bloqueada. Sin cambios de dependencias.

No se ejecutaron node --test, npm test, verify, Jest, PGlite, CLI o migraciones.
No hay resultado de prueba SQL ni de privilegios que declarar correcto todavía.
No se leen .env/!.env.example, instalan paquetes o conectan servicios.

## Próximo comando, solo tras autorización de SQL local

```text
node --test --test-isolation=none tests/mvp-migration.test.mjs
```

Ejecutaría el SQL de preparación Auth, la candidata y DML/metadatos sintéticos en
esos motores de memoria, no una vista previa. La matriz ampliada debe exponer,
sin ocultarlas, las diferencias conocidas: numeric(12,2) puede redondear 1.231 o
-0.001 antes del CHECK, y btrim no normaliza el valor almacenado. No se corrige SQL
ni se debilitan pruebas para forzar verde. Una corrección de candidata exige su
revisión identificada; aplicación remota necesita autorización separada.

Traza conservada de T013: ACC-03/06/08/10/11/12/15/16/17/18/19 y RF-06/07/10/
22/23/32 con sus HU/CA originales. 54 RF/29 HU/54 CA y 47 RF posteriores intactos.
