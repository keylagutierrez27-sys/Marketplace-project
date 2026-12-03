# T034 — complemento fijo de metadatos del hook

Actualización 2026-12-02: la operadora ya reportó hook_details_prequery_completed,
salida 0; consta en la evidencia T034. El contraste posterior con el método
oficial de Supabase alojado está en el [plan actualizado](t034-plan-activacion-hook.md).
La ausencia de la clave en los ámbitos global y por base de authenticator permite
concluir que no hay hook configurado en esa base conforme a ese método; no prueba
runtime. No se exige inspeccionar un entorno interno del servicio alojado para
interpretar ese resultado. Los apartados de preparación siguientes son históricos.

Preparado localmente, no ejecutado remotamente. Autorización de diagnóstico ya
registrada; no se solicita de nuevo. Faltan en el proceso actual credenciales y
perfil/CA confirmados. No leer .env ni poner secretos en el chat.

Comando en PowerShell 7 independiente con entradas ocultas:

```powershell
pwsh -NoProfile -File E:\UniMarket\scripts\prequery-hook-details-manual.ps1 -ExecuteReadOnly
```

El destino y su confirmación independiente, ruta/huella de CA y contraseña se
solicitan ocultos. Confirmación de alcance: `INSPECCION_HOOK_DETALLES`. Mantiene
conexión directa postgres, verify-full, CA aprobada, contraseña solo en entorno
hijo y telemetría desactivada. No sustituye al SELECT anterior ni su evidencia.
La contraseña no se incluye en archivos, argumentos, historial o salida. No
alcanza código de aplicación. No se ejecutó el lanzador contra el proyecto.

Fuente fija: tools/explicit-db-channel/hook-details-query.mjs. SHA-256 del SELECT:
`4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb`.

- Lee pg_db_role_setting para global/base/rol/rol+base como el diagnóstico anterior;
  añade pg_settings de **esta sesión**, sin atribuirlo al proceso PostgREST.
- Identifica nombres simples; los valores vacíos/no interpretables quedan visibles
  como estado, sin revelar valores arbitrarios. La resolución por catálogo solo
  cubre nombres cualificados simples y funciones de cero argumentos. Nombres sin
  esquema, citados, sobrecargas con defaults o valores no reconocidos requieren
  revisión de resolución en el contexto real; cero coincidencias no prueba una
  ausencia absoluta. No invoca ninguna función configurada ni lee su cuerpo.
- Para coincidencias, obtiene propietario (otros roles quedan anonimizados), ACL
  explícita o default incorporado y USAGE/EXECUTE efectivos de anon, authenticated
  y service_role por OID. Los predicados efectivos incluyen PUBLIC y herencias;
  las ACL listadas no sustituyen esos predicados. No expone IDs ni grantors ajenos.
- Autoridad de defaults de authenticator: requisito de catálogo reportado aparte.
  Autoridad de defaults de base: superusuario o propiedad efectiva vía USAGE de
  rol propietario de la base; no inferida de CREATEROLE. ALTER SYSTEM: ACL efectiva
  específica del parámetro o superusuario; no ejecuta ALTER SYSTEM. Contexto y
  ACL SET del parámetro se informan aparte; si no hay registro de ACL SET, devuelve
  null y no lo convierte en denegación o autorización del servicio.
- `postgres_reload_conf_execute` solo es permiso de ejecución de una función
  PostgreSQL; no la ejecuta, ni demuestra autorización/recarga de PostgREST.
  `configuration_change_effective=pending_parameter_and_provider_verification`;
  `runtime_configuration` y `postgrest_reload_authority` = `no observable`. No hay
  conexión a la configuración administrativa del proveedor; no se ejecuta NOTIFY,
  pre-config ni hook. No deducir recarga de ADMIN OPTION o CREATEROLE.

CheckOnly no solicita credenciales ni ejecuta CLI. Pruebas offline con dobles
comprueban comando fijo read-only, pin de SQL/CLI, TLS compartido, ausencia de
secretos en argumentos/salida y rechazo de rutas de aplicación y salida extraña.
No se ejecuta SQL, HTTP o Docker en esas pruebas. Candidatas, migración activa,
función/hook real, permisos, estado de corrida y tareas no se modifican.
