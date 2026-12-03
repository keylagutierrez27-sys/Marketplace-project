# T067 / T068 — corrección y validación final local

Fecha: 2026-11-26. Autoridad: instrucción del solicitante para corregir la
candidata según T006 y repetir T013 exclusivamente en PGlite efímero.

## Revisión identificada

Archivo: `supabase/migrations/20261125000100_product_purchase_requests.sql`.

- Hash anterior (T005/T006): `62bad80a1611f22df8be8de02e9553361b90960926a5387734c050984f625708`.
- Hash nuevo: `fd1cc09d6fc1fe75634c7405d9073eb3c9ffe7e1242b4542bea9f8128b548396`.

T067 usa numeric sin escala fija para conservar la entrada hasta validarla.
El trigger BEFORE INSERT OR UPDATE rechaza NULL, negativos, valores fuera de
0..9999999999.99 y valores distintos de trunc(valor,2). El rango excluye también
NaN/infinidades. Solo después normaliza con round(valor,2), sin cambiar el valor
válido: 1.230 equivale a 1.23. CHECK adicional conserva rango/centavos.
El máximo conserva el rango anterior; no define moneda ni precio comercial.

El trigger almacena btrim(valor, chr(32)) en los cuatro textos. CHECK conserva
no vacíos y máximos 160/5000/80/200 puntos Unicode. Tabs/NBSP no se recortan.
La nueva función guard_product_values es SECURITY INVOKER, search_path vacío,
sin consultas ni elevación; EXECUTE revocado a PUBLIC/anon/authenticated.
Cuatro SECURITY DEFINER anteriores, grants por columna y RLS sin ampliación.
No se concede edición/borrado comercial ni se añade funcionalidad de edición.

## Pruebas y ejecución T068/T013

Se mantiene new PGlite() sin argumentos, sin URL/dataDir y con cierre por
contexto; roles/UUID sintéticos, sin cargador de entorno ni SDK Supabase.
El test fija conscientemente el hash nuevo antes de crear el motor. Cada inválido
exige error de validación y snapshot completo sin registros nuevos/modificados.

Casos ampliados: cero, ceros decimales adicionales, máximo/exceso de rango,
precisión no nula adicional, negativos menores a un centavo, NaN/infinidades y
límites Unicode tras recorte. Se verifica nueva función y permisos efectivos
de tabla/columna/esquema/funciones, herencia, dueño local, search_path y RLS.
Heredero sintético inserta datos normalizados sin EXECUTE del trigger y no puede
editar/borrar; anon no inserta y deshabilitado no lee. Regresión de solicitudes
conservada. node --check del test: correcto.

Una sola ejecución SQL en esta intervención:

```text
node --test --test-isolation=none --test-reporter=dot tests/mvp-migration.test.mjs
```

**Salida 0; 67 resultados correctos y 0 fallidos:** 64 casos individuales y
tres grupos padres. [Salida compacta conservada](068-pglite-dot.txt).
Hash comprobado antes/después, idéntico. No se retocó SQL después de probar.

## Estado y límites

T067, T068 y T013 completas como corrección/verificación local de las reglas
aprobadas en T006. T027 habilitada por dependencias, sin iniciarse. T067 depende
de T006/T007 y T068 de T067/T007; T027 conserva T013 y añade T068.
Grafo revisado: 68 tareas, 117 dependencias, cero ciclos/referencias inexistentes.
21 ACC funcionales y 10 ACC-S2 con tareas asociadas; no equivalen a aceptación
funcional remota. 54 RF/29 HU/54 CA y backlog de 47 RF posteriores conservados.

T005 corresponde al hash anterior. Faltan revisión humana del nuevo hash,
nuevo preview autorizado y permisos/propietarios/exposición Data API/historial
remotos (SQL-R03/R04) antes de cualquier aplicación. La salida filtrada anterior
no confirmó operaciones ni historial. PGlite no demuestra JWT/PostgREST ni ACL
remotas. T034 sigue siendo puerta externa, sin nueva autorización de aplicación.
No se leyó entorno privado, conectaron servicios ni aplicó SQL remotamente.
