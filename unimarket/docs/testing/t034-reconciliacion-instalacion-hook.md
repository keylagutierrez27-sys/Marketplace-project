# T034 — reconciliación de instalación incierta: propuesta de solo lectura

Resultado posterior aportado por la usuaria, 2026-12-02:
installationAssessment=objects_absent, hookStillUnconfiguredInCatalog=true,
F03Executed=false y applicationEnabled=false. Registrado en la evidencia T034;
Codex no repitió consultas. El diagnóstico local de incompatibilidad del canal
mutante consta en [la nota de bloqueo](t034-ejecutar-hook-f03.md); no afecta a los
SELECT individuales de este procedimiento. Los apartados de preparación que
siguen son antecedentes y referencia del lector, no resultados adicionales.

Lanzador independiente preparado localmente. Desde PowerShell 7:

```powershell
pwsh -NoProfile -File E:\UniMarket\scripts\reconcile-hook-readonly-manual.ps1 -CheckOnly
```

Solo para la inspección manual de lectura, sin volver al lanzador -Execute:

```powershell
pwsh -NoProfile -File E:\UniMarket\scripts\reconcile-hook-readonly-manual.ps1 -ReadOnly
```

Se ejecutó únicamente CheckOnly y pruebas offline. No se ejecutó ReadOnly.
El modo de lectura solicita ocultamente referencia y comparación privada,
nombre UniMarket Desarrollo, ruta/huella de CA aprobada y contraseña PostgreSQL.
No pide PAT, clave API o contraseñas de cuentas sintéticas. Mantiene el perfil
directo y valida la pertenencia del checkpoint/origen/lock sin escribirlos.
El único borrado local del wrapper es su propio directorio cliente temporal,
con nombre/parent validados; no borra datos o archivos de la corrida conservada.
Los errores y resultados se devuelven mediante campos permitidos, sin logs.

2026-12-02. **Preparada para revisión; ninguna consulta ejecutada.** No volver a
ejecutar -Execute. No instalar, activar, revertir, recargar, modificar permisos,
probar HTTP/F03 o limpiar recursos. No alterar checkpoint, manifiesto, origen,
lock o estado de tareas. F03 histórico failed, corrida blocked, T034 pendiente,
50/69; no se habilita aplicación por esta preparación.

## Diagnóstico local del resultado informado

La operadora informó stage=installation, candidateInstalled=uncertain,
hookConfigured=false, reloadNotified=false, F03=not_run, dataUnchanged=null,
rollback=not_needed y remoteAttempted=true. Son campos reportados por la usuaria,
no una observación adicional del proyecto por Codex. No se proporcionaron en
este mensaje la categoría del fallo ni su código de salida.

La revisión exacta de executeFlow y createSqlTransport confirma:

- candidateInstalled pasa a uncertain **antes** de completar io.write(install).
  La llamada vuelve a validar archivos/CA antes de iniciar la CLI; puede fallar
  ahí, al arrancarla, durante la operación o al revisar salida/archivos después.
  Un error del transporte después de commit también puede dejar este estado.
  Por tanto no prueba ni commit ni rollback, ni que se enviara la candidata.
- remoteAttempted se marca para cada invocación CLI, también las lecturas del
  preflight. true no identifica qué llamada alcanzó el servidor.
- No se llegó al retorno normal de la llamada de instalación: de lo contrario
  el estado sería metadata_pending y seguiría la verificación de objetos.
- La rama que configura y notifica está después de la instalación/verificación;
  este intento no la alcanzó según ese flujo. hookConfigured=false y
  reloadNotified=false son estado del ejecutor, **no** una consulta fresca de la
  configuración persistida ni prueba de que otro actor no la modificara.
- F03 no se inició; no se ejecutó la rama de rollback. dataUnchanged=null no
  acredita una comparación de datos posterior al intento.

La candidata está fuera de migrations y el lanzador la envía por db query, no
por db push. No inserta en supabase_migrations.schema_migrations. **Una entrada
ausente de su versión es compatible con función instalada correctamente.** Una
entrada presente tampoco vincula ese registro al hash de este archivo.

## Fuente revisable y pin local

Candidata SHA-256 confirmado:
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd.

[Constructor puro de cinco SELECT fijos](../../tools/f03-activation/reconciliation-queries.mjs).
No ejecuta nada y no importa el ejecutor, transporte mutante o SQL de activación.
Solo acepta los bytes exactos de la candidata; el cuerpo esperado se compara
mediante SHA-256, sin devolver código de función, datos o logs completos.

SHA-256 del lote de consultas serializado:
ff9a103a2b6c91c707c9fd95d65a3e52806c145654dad4d3d647d93044bb3a87.

Hash esperado de prosrc extraído del archivo exacto:
632621083336ac3fb5e6976bca9baf42d7918eedb0ebd28ad6d60dbcb644f6bf.
Es hash del cuerpo, **no** hash del archivo completo registrado en PostgreSQL.

## Canal y guardas de la futura inspección

Reutilizar el constructor explícito y transporte de solo lectura ya probados,
CLI 3.4.0 fijada por hash, destino privado comparado con Dashboard y huella del
origen de la corrida, usuario/base postgres, TLS verify-full, CA aprobada y
telemetría desactivada. Contraseña mediante entrada oculta solo al entorno del
hijo; sin .env, token, clave API, argumentos con secretos o fallback.

Verificar la correspondencia del origen/checkpoint/lock **sin** abrir el journal
de escritura, adquirir locks de controlador o cambiar sus bytes. No basta con
que SQL diga postgres para identificar UniMarket Desarrollo: la selección de
proyecto se valida mediante referencia/hostname TLS y origen confirmado antes
de conectar; no se publican referencias, IDs o URLs.

Este lote se ejecutaría únicamente por la ruta db query --read-only, con SQL
fijo por stdin y BEGIN READ ONLY/ROLLBACK de la CLI. Sin --yes, db push, link,
DO, SQL dinámico, llamadas al hook o funciones de instalación/recarga. Las
funciones pg_catalog de introspección consultan metadatos; no invocan el hook.
La preconsulta anterior tiene su propio SELECT fijado: no reemplazar su pin o
inyectar estas consultas a través del lanzador de aplicación. La nueva ruta
independiente reside en tools/f03-reconciliation y no importa flow/config-sql,
el canal mutante, controladores, journals o ejecutores F03. Sus únicas opciones
son CheckOnly/ReadOnly; no acepta SQL o argumentos CLI libres. Nunca reutiliza
-Execute. Fuerza --read-only en todas las llamadas y no implementa compensación,
reintento, recarga o fallback ante errores.

## Orden y aceptación de cada consulta

| Orden / consulta fija | Comprobación | Resultado aceptable / acción |
| --- | --- | --- |
| 1 identityAndHistoryMetadata | current_user/session_user, base postgres, TLS, authenticator; existencia/tipo/SELECT/columna version/RLS del historial | Identidad esperada, database_matches=true, tls=true. Si contexto difiere, detener todo. Si historial no es tabla visible sin filtrado o no tiene version compatible, registrar ausente/no observable y no ejecutar la consulta 2. No ampliar permisos. |
| 2 historyVersion, condicional | Solo cuenta filas de version 20261202000100; no lee statements, nombres o SQL almacenado | Registrar el conteo orientativo. 0 no prueba ausencia de instalación; >0 no demuestra hash o archivo ejecutado. Conteo >1 es discrepancia. |
| 3 candidateObjectsAndDefinition | Esquema y todas las rutinas con ese nombre, firma exacta de cero argumentos/void, owner, lenguaje, INVOKER, search_path y hash de prosrc; hash normalizado de pg_get_functiondef | Para estado instalado compatible: esquema/función dueños postgres, una función sin sobrecargas inesperadas, lenguaje plpgsql, INVOKER, search_path vacío y body_matches_candidate=true. Se informa también número de rutinas/relaciones del esquema. Ausencias o diferencias se registran, nunca se reparan. |
| 4 objectPrivileges | ACL de esquema/función, incluidos defaults incorporados y PUBLIC; USAGE/CREATE/EXECUTE efectivos de anon/authenticated/service_role | Esquema USAGE=true y CREATE=false para API; función EXECUTE=true; sin concesiones PUBLIC o a roles ajenos no previstos. Si falta el objeto/rol, privilegios null: no interpretarlos como permisos denegados comprobados. Contrastar ACL y predicados efectivos, que incluyen herencias. |
| 5 hookSettings | Clave exacta en los defaults globales y por base de authenticator y defaults genéricos relevantes | configured_key_entries=0 confirma que sigue sin esa clave en los ámbitos inspeccionados, conforme al método oficial del proyecto alojado; no observa runtime. Cualquier entrada, incluso vacía o propia, es cambio respecto de la línea base: preservar y entregar el diagnóstico sin activar ni revertir. |

En el paso 1, ejecutar historyVersion solo si history_exists, history_is_table,
history_select y history_version_supported son true e history_rls_active=false.
No usar CASE con una referencia estática a una tabla ausente para simular esta
guarda: la selección del SELECT 2 se decide después de leer el resultado 1.
Si los metadatos no se pueden observar, registrar esa limitación y no inventar
un resultado negativo. No llamar a una función para probar su EXECUTE.

La definición se contrasta por cuerpo/firma/atributos y una huella normalizada
de pg_get_functiondef; el DDL devuelto por esa función de catálogo no se ejecuta.
Una diferencia de formato o finales de línea necesita revisión; no normalizar
la candidata para hacer coincidir un hash. Otras identidades de propietario/ACL
se muestran como other_role, no nombres privados de roles. No se devuelven OID,
grantees privados, referencias de proyecto, contraseñas o definiciones completas.

## Interpretación conjunta, sin acciones correctivas

| Resultado de metadatos | Conclusión permitida |
| --- | --- |
| Sin esquema/función ni clave del hook | No se observan objetos de esta candidata ni hook configurado en los ámbitos consultados. Compatible con SQL no enviado o transacción abortada; no distingue la causa histórica. |
| Esquema/función/definición/ACL compatibles, sin hook | Instalación de objetos compatible con la candidata; función inactiva por configuración de base. No prueba cuándo/quién la instaló o qué salida recibió la CLI. |
| Esquema parcial, rutina inesperada, owner/definición/ACL distintos | Discrepancia; detenerse para revisión. No reinstalar, revocar, borrar o "completar" objetos automáticamente. |
| Entrada del hook presente | La configuración cambió respecto del preflight. Preservarla íntegramente y detener cualquier operación correctiva. No notificar ni revertir. |
| Historial ausente o sin versión | No es una prueba de fallo: esta ruta de instalación no escribe el historial. |

No etiquetar migrationApplied=true a partir de estas lecturas: informar por
separado historyEntryObserved, candidateObjectsMatch y hookSettings. No existe
comparación del SHA-256 del archivo contra un hash remoto del historial con este
procedimiento. Las ACL presentes no demuestran el comportamiento HTTP o RLS.

## Límites y punto de parada

No hay todavía resultados remotos de esta reconciliación. No confirma ausencia
de cambios en datos de negocio: este lote no los lee; la candidata estática no
contiene DML de negocio, pero eso no sustituye una comparación de snapshots.
No identifica por sí solo la causa del error de transporte ni si falló antes o
después del commit. Faltan la categoría/código sanitizados del fallo informado.

El punto de parada es entregar metadatos sanitizados y clasificar el estado
sin ninguna decisión automática de instalación, activación, recarga o limpieza.
Primero se entrega este diagnóstico para revisión; no se ha iniciado sesión.

Pruebas locales finales: 38 comprobaciones correctas, salida 0 (11 del lote y 27
del canal/lector). Cubren hash exacto, SELECT sin mutaciones, ausencia de llamada
al hook, existencia del historial antes de leerlo, búsqueda directa independiente
de settings, ACL efectivas, ámbitos y descarte de campos no permitidos.
Con CLI simulada se rechazaron install/activate/rollback/F03/cleanup antes de
iniciar proceso; todos los comandos válidos mantuvieron los mismos ocho
argumentos, incluyendo --read-only, sin --yes. Se revisaron estáticamente los
imports transitivos y el binario fijado: su ruta de lectura usa BEGIN READ ONLY
y ROLLBACK. CheckOnly correcto con cliExecuted=false/remoteAttempted=false.
No constituyen ejecución ni validación sintáctica de PostgreSQL; no se ejecutó
SQL, CLI, HTTP o conexión. No se leyó o escribió la corrida real para estas pruebas.
