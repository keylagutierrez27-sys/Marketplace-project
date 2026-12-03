# T034 — propuesta de limpieza de membresías en SQL Editor

2026-11-27. SQL generado y revisado como texto; no ejecutado. T034 pendiente.

## Motivo y alcance

La operadora reportó current_user=session_user=supabase_read_only_user en el
diagnóstico Management API: SELECT=true, DELETE=false y owner_authority=false
en las tres tablas. Eso describe esa modalidad de consulta, no la sesión del
SQL Editor. No se otorgarán permisos ni se intentará borrar membresías por
Management API.

Se generaron dos archivos privados junto al manifiesto conservado, fuera del
repositorio, con sus UUID exactos:

- cleanup-memberships-sql-editor.sql: transacción propuesta.
- verify-memberships-sql-editor.sql: comprobación posterior de solo lectura.

El generador puro scripts/t034/sql-editor-memberships.mjs no ejecuta SQL ni hace
llamadas remotas. Ningún UUID de esta corrida se incorpora a la documentación
compartida o al generador. La candidata, manifiesto, copia y lock no cambian.

## Revisión antes de ejecutar manualmente

1. Confirmar privadamente en Dashboard que está abierto UniMarket Desarrollo,
   con la referencia previamente confirmada. El nombre de base de datos o del
   rol postgres no identifica por sí solo el proyecto; el SQL no puede demostrar
   ese destino. Nunca ejecutar en otro proyecto.
2. Abrir el archivo privado completo, cotejar localmente sus cinco UUID con el
   manifiesto y revisar el DELETE: solo A/B/C/D; E se inspecciona y nunca se
   incluye en el borrado de membresías. No compartir el SQL con IDs en el chat
   ni incorporarlo a Git. No ejecutar una selección parcial del archivo.
3. La transacción exige current_user=session_user=postgres, autoridad de
   propietario efectiva o superusuario, privilegios para las lecturas/bloqueos,
   DELETE de membresías y visibilidad no filtrada por RLS. Si no se cumple,
   aborta sin ampliar permisos ni cambiar de rol automáticamente.
4. Toma bloqueos limitados por timeout en las tres tablas para impedir cambios
   concurrentes durante la revisión y el borrado. No altera filas ajenas. Rechaza
   triggers/reglas de usuario en membresías y claves foráneas con acciones de
   borrado capaces de propagar cambios. No modifica esas dependencias.
5. Comprueba por sus cinco UUID las cuentas sintéticas y sus correos esperados,
   sin devolver los correos. No admite cuentas anónimas ni con teléfono. Los
   productos o solicitudes vinculados a esos UUID obligan a abortar. Cualquier
   membresía de E o membresía no habilitada en A–D también aborta.
6. Solo entonces elimina las membresías A–D presentes (0–4), verifica el conteo
   exacto y la ausencia de membresías para los cinco UUID, y confirma de nuevo
   que no hay productos ni solicitudes. No borra Auth, productos o solicitudes.
   Si aparece cualquier error, no continuar con Auth; comprobar la reversión
   de la transacción y conservar manifiesto/lock. No repetir automáticamente.

## Resultado que permitiría avanzar

Después de un COMMIT confirmado, ejecutar manualmente solo el segundo archivo,
en el mismo proyecto y SQL Editor. Aceptar exclusivamente:

- expected_session=true y unfiltered_visibility=true;
- memberships_remaining=0, products_remaining=0 y requests_remaining=0;
- auth_accounts_remaining=5, porque el SQL no debe haber retirado cuentas.

Una salida vacía, error, count distinto, flag false/null o falta de confirmación
del COMMIT obliga a detenerse. La notificación dentro del bloque DO por sí sola
no prueba que se haya confirmado la transacción. Guardar solo el resultado
sanitizado de COMMIT y los conteos/flags, sin filas ni identificadores.

## Retirada posterior de Auth con el ejecutor

No ejecutar F01–F11, t034-manual.ps1 ni el ResumeCleanupOnly actual: este último
volvería a exigir autoridad de propietario en Management API, incluso después
de desaparecer las membresías. No es una instrucción utilizable para esta fase.

El siguiente trabajo necesario es una modalidad exclusiva de retirada Auth que:

1. Reutilice el manifiesto/lock y el progreso conservados, sin reemplazar la copia
   original ni crear otra corrida. Solicite PAT/URL/ref mediante entrada oculta.
2. Revalide destino e inspeccione las cinco cuentas por UUID e identidad sintética
   exacta. Use Admin Auth solo para esas cuentas, nunca borrados por correo o lista.
3. Antes de cada eliminación, confirme inventario cero mediante un canal con
   SELECT y visibilidad completa acreditados. Para una comprobación SQL de solo
   lectura no debe exigir DELETE ni propiedad si la visibilidad está asegurada;
   si no puede demostrarla, detenerse. El resultado manual del SQL Editor no
   sustituye una comprobación vigente contra cambios posteriores.
4. No incluya SQL de borrado ni preparación de datos: si reaparece una membresía,
   producto o solicitud, detenerse. No omitir la guarda de inventario.
5. Registre intención por UUID antes de cada Admin Auth deleteUser, compruebe
   404 sin usuario después y conserve progreso ante un fallo parcial.
6. Solo tras verificar ausencia final de todas las cuentas y del inventario,
   registre aborted_clean y libere únicamente el lock asociado. Esto no completa
   T034 ni acredita las pruebas funcionales de RLS.

En la preparación original del SQL esa modalidad aún no estaba implementada.
La instrucción posterior y el resultado manual reportado habilitaron su
implementación local: [modo Auth-only](t034-auth-only.md). Usar su comando con
-AuthOnly; no el ResumeCleanupOnly anterior. El modo nuevo no exige autoridad
SQL ni realiza consultas de negocio, y mantiene separada la fuente manual de
la comprobación de ausencias Auth. Aún no ha sido ejecutado contra Supabase.

## Evidencia local

5 pruebas del generador correctas, salida 0. Solo inspeccionan cadenas SQL con
UUID ficticios: alcance exacto del DELETE, sesión/autoridad, dependencias,
transacción, postcondiciones y verificación SELECT. No ejecutan SQL ni PGlite.
Archivos exactos de esta corrida generados con creación exclusiva en su temporal;
SHA-256 de la propuesta: e538958dbf1f4119a169a3b9d71e7b7da99fda7c0211ccac319f7f0c0accc27b.
SHA-256 de la verificación: 94eb6d0b19aa5dd91505f0cc66bf4dd5954f64d59a83bc43d86f2a52ada63dab.
No son hashes de la migración y no aprueban una ejecución. No conexiones, SQL
ejecutado, limpieza ni cambios de permisos como parte de esta preparación.
