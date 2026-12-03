> Actualización de preparación 2026-11-26: la matriz de precio/texto/permisos ya fue ampliada, sin ejecutarse. Ver [pruebas preparadas](013-preparacion-pruebas-sql.md). Las carencias del test descritas más abajo corresponden a la inspección anterior. La candidata y la autorización de ejecución siguen pendientes.

# T013 — alcance exacto pendiente de autorización, sin ejecutar

Fecha: 2026-11-26. Inspección estática de tests/mvp-migration.test.mjs y candidata;
**no se importó ni creó una instancia PGlite ni se ejecutó SQL**. No se cambia la
migración o el test SQL. Esta ficha describe una futura ejecución autorizada.

## Motor y comando limitado propuesto

Dependencia existente @electric-sql/pglite 0.6.0. El test usa new PGlite() sin
URL, dataDir o conexión externa y registra context.after(() => db.close()).
La documentación local del paquete describe ese modo como PostgreSQL en memoria.
No usa Supabase CLI, Docker, SQL Editor, archivos privados o variables operativas.
La versión efectiva de PostgreSQL embebida no se consultó hoy: hacerlo con SELECT
version() sería ya SQL y queda para el ensayo autorizado si se incluye.

Comando dirigido, **no ejecutado**:

```text
node --test --test-isolation=none tests/mvp-migration.test.mjs
```

No usar npm test/verify como sustituto: amplían el conjunto ejecutado. La revisión
de T013 requiere revisar/ampliar su cobertura además de lanzar el test actual.

## SQL que ejecutaría el test actual

1. Preparación de Auth simulado, exactamente este bloque local:

```sql
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
```

2. Ejecutaría íntegramente
   supabase/migrations/20261125000100_product_purchase_requests.sql dentro del
   motor efímero: BEGIN/COMMIT, esquema unimarket_private, tres tablas, cinco
   índices, RLS en las tres tablas, seis políticas, cuatro funciones SECURITY
   DEFINER, dos triggers y REVOKE/GRANT de esquema, función, tabla y columna.
   Revisión inspeccionada, SHA-256:
   62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.

3. INSERT de cinco UUID sintéticos en auth.users: A, B, C, una cuenta disabled y
   otra no incluida en membresía. INSERT de membresía enabled=true para A/B/C y
   false para disabled; la quinta queda sin fila. No contraseñas, correos o JWT.

4. Para cada actor: SET ROLE authenticated (o anon), SELECT set_config sobre
   request.jwt.claim.sub con su UUID sintético o cadena vacía, consultas de prueba
   y RESET ROLE en finally. Esto simula identidad en SQL; no verifica firma JWT.

5. DML de producto: A inserta cinco campos válidos, precio 12.50; B consulta.
   Prueba SELECT anónimo y consultas/INSERT de disabled/no incluido. Intenta
   falsificar owner_id, título vacío, precio -1, image_paths, actualizar
   is_available, borrar producto y autoactivar membresía. Esos intentos deben
   rechazarse o no modificar filas según los permisos/RLS.

6. DML de solicitudes: intenta autocompra A; B inserta product_id/clave UUID,
   verifica partes/pending/fecha nula y rechaza duplicado comprador/clave. A/B leen;
   C no. B/C intentan aceptar y no modifican filas. Intenta falsificar estado
   inicial y cambiar comprador; deben rechazarse. A acepta y obtiene fecha;
   repetir decisión incompatible no cambia filas. B no borra solicitudes.

7. C crea otra solicitud con gen_random_uuid(); A la rechaza. El fixture de
   operador actualiza producto a oculto y deshabilita B: comprueba catálogo/historia,
   rechazo de nuevo envío y pérdida de lectura comercial. Luego reactiva producto
   y deshabilita A: C deja de verlo. Son UPDATE administrativos únicamente dentro
   del motor efímero, fuera del rol comercial; no endpoints de administración.

No es una vista previa ni una prueba solo SELECT: ejecutaría DDL y DML reales en
memoria, incluidos intentos UPDATE/DELETE cuyo rechazo forma parte de la prueba.
La instancia se cierra al terminar, incluso ante fallo. No aplica nada a Supabase.

## Qué debe quedar revisado antes de solicitar permiso para ejecutarlo

- Revisión/hash y único archivo SQL de entrada, sin cambios ocultos o seeds nuevos.
- Motor nuevo en memoria, sin dataDir/URL/cliente remoto, sin import de cargador
  de entorno, y cierre garantizado. Estas condiciones se inspeccionaron en texto;
  no se inicializó el motor para confirmarlas por ejecución hoy.
- Comando dirigido al único test y datos sintéticos; roles de prueba sin LOGIN.
  Distinguir fixture de operador y operaciones bajo authenticated/anon.
- Matriz ampliada de casos T013, con resultado esperado y comparación de filas
  antes/después, además del error. Revisar columnas protegidas, filas ajenas,
  historia, estado final, FK e idempotencia por comprador/clave.
- SELECT locales de metadatos previstos para permisos efectivos de tabla/columna/
  función, dueño SECURITY DEFINER, search_path, esquema privado y privilegios
  heredados. El test actual no cubre completamente esas inspecciones.
- Casos de precio aprobados: 1.230 aceptado equivalente a 1.23; 1.231 y -0.001
  rechazados antes del redondeo. Casos de texto: U+0020, no vacíos, fronteras
  160/5000/80/200 por puntos Unicode, tabs/NBSP sin recorte adicional y valor
  almacenado normalizado. El test actual solo cubre vacío/-1, no esta matriz.

**Hallazgos conocidos:** numeric(12,2) convierte antes del CHECK y puede admitir
1.231 redondeado o -0.001 como cero; btrim comprueba longitud pero no normaliza el
valor almacenado. Ejecutar solo la prueba existente podría dar verde sin cumplir
las reglas aprobadas. Ampliar la cobertura debe exponer estos problemas; no
debilitar expectativas ni corregir SQL automáticamente para forzar el resultado.

La eventual autorización solicitada debería limitarse a revisar/ampliar pruebas y
ejecutar SQL en este PGlite efímero. Corregir la candidata o aplicar remotamente
requiere otra autorización explícita. No se pide ese permiso en esta intervención.

Aunque pasara, no probaría Auth/PostgREST/JWT reales, ACL/historial del proyecto
remoto, concurrencia real ni despliegue. T005 filtrada tampoco confirmó ese detalle.
T013 permanece pendiente y T027 no se desbloquea por esta inspección.
