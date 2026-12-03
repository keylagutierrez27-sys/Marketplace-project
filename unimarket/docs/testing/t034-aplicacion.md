# Procedimiento separado de aplicación de la candidata T034

Preparado localmente el 2026-11-26. La operadora ya autorizó aplicar la candidata
exacta al proyecto dedicado UniMarket Desarrollo. **No ejecutado desde Codex.**
No usar `preview-mvp.mjs` para aplicar: sigue siendo exclusivamente dry-run.

Candidata única: `supabase/migrations/20261125000100_product_purchase_requests.sql`.
SHA-256 autorizado:

```text
1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4
```

## Ejecución por la operadora

1. Abrir PowerShell **7** independiente, fuera de Codex/CI, sin transcripción,
   grabación ni redirección de salida. No pegar secretos como comandos, no usar
   `.env`, no iniciar `supabase link` y no activar debug.
2. Revisar `scripts/apply-mvp-manual.ps1`. Introducirá la referencia del destino
   y la referencia comprobada independientemente en Dashboard mediante solicitudes
   ocultas. Se detiene si difieren; confirmar que es el proyecto exclusivo de
   desarrollo, no otro curso ni producción de UniMarket.
3. Ejecutar una sola vez desde la raíz:

   ```powershell
   pwsh -NoProfile -File .\scripts\apply-mvp-manual.ps1
   ```

4. El script valida el hash antes de pedir secretos, requiere CLI local 3.x y
   prepara un directorio temporal nuevo con `supabase/config.toml` y **un solo
   archivo de migración**, con copia de hash idéntico. No copia seeds ni otras
   migraciones. El plan local informa únicamente esa condición, no objetos remotos.
   No demuestra ausencia de colisiones o coherencia del historial remoto.
5. El token de acceso y la contraseña se introducen con `Read-Host -AsSecureString`.
   No se exportan al entorno de PowerShell: se pasan solo al entorno del hijo CLI.
   Este recibe `UNIMARKET_TARGET=development`, `SUPABASE_TELEMETRY_DISABLED=1`
   y HOME/APPDATA/TEMP aislados. No descubre `.env` del repositorio ni reutiliza
   el vínculo local. El entorno de la llamada local de versión también desactiva
   telemetría.
6. La única llamada de aplicación construida es esta, con valores privados en
   memoria y **sin imprimirla con sus argumentos reales**:

   ```text
   supabase db push --remote=<referencia-confirmada> --workdir=<temporal-aislado> --output-format json
   ```

   No contiene `--yes`, seeds, SQL Editor ni comandos de reparación. La CLI puede
   administrar su historial como parte de la aplicación; aislar los archivos no
   significa impedir esa contabilidad de migraciones.
7. La salida y los errores se capturan solo en memoria; únicamente se imprime
   un resumen fijo con etapa, categoría/código y coincidencia del argumento.
   La entrada de la CLI queda cerrada: no se envía confirmación automática. Si
   exige consentimiento interactivo, devuelve error y **se detiene**; no añadir
   `--yes`, cambiar de modo ni reintentar automáticamente. Este límite puede
   impedir aplicar con una CLI que exija ese consentimiento.
8. Ante fallo o timeout, detenerse: no suponer rollback ni repetir, porque una
   respuesta fallida puede dejar incierto el resultado. Compartir solo el resumen
   sanitizado para revisión. Salida 0 tampoco acredita por sí sola RLS ni cierra T034.

Los búferes nativos de entrada se ponen a cero y los entornos administrados se
vacían al terminar. El proceso necesita copias transitorias en texto claro; no
se promete borrado verificable de todas las copias de memoria. No guardar logs ni
respuestas completas. El directorio temporal se conserva para no introducir una
eliminación recursiva; el script no escribe credenciales en él ni imprime su ruta.
Cualquier archivo adicional que escriba la propia CLI no se inspecciona ni se
considera validado por esta preparación. Cerrar la PowerShell al terminar.

## Revisión posterior, solo si se comunica aplicación satisfactoria

Registrar en `evidencias/002-entorno-remoto.md` el hash exacto, fuente del resultado,
categoría/salida y límites. Mantener el historial anterior. Esta preparación no
registra una aplicación que aún no ocurrió.

La autorización recibida permite inspecciones posteriores de **metadatos**:

- `pg_class`, `pg_namespace`, `pg_attribute`: tres tablas, vista, propietarios,
  RLS activa y exactamente sus siete columnas públicas.
- `pg_get_viewdef` y `pg_class.reloptions`: filtros de disponibilidad/habilitación,
  `security_invoker=false` y `security_barrier=true`.
- `pg_roles`, `pg_auth_members` y `pg_has_role` MEMBER/USAGE/SET: atributos y
  concesiones directas/indirectas del lector; distinguir el ADMIN automático del
  creador de la concesión temporal retirada.
- `has_schema_privilege`, `has_table_privilege`, `has_column_privilege`, ACL y
  `pg_default_acl`: permisos efectivos de PUBLIC, anon, authenticated, service_role
  y lector; no inferir ausencia de acceso por un REVOKE directo.
- `pg_policy`/`pg_policies`, `pg_proc`, `pg_trigger` y `pg_constraint`: políticas,
  funciones/propietarios/search_path/EXECUTE, triggers y restricciones esperados.
- Existencia y versiones del historial del migrador, sin consultar cuerpos de
  sentencias; configuración Data API desde Dashboard. No hacer HTTP.

No consultar filas de productos, membresías, solicitudes o Auth; no preparar
cuentas/fixtures ni ejecutar pruebas con escrituras o limpieza. Aún no se hicieron
estas inspecciones. La ausencia de fixtures y permisos de pruebas conserva la
puerta T034 pendiente aunque se confirme la aplicación y sus metadatos.
