# T034 — retirada exclusiva de las cinco cuentas Auth

**Resultado posterior registrado, 2026-11-27:** la operadora comunicó aborted_clean
y la inspección local confirma cinco cuentas deleted, cinco ausencias verificadas,
progreso cleanup_verified y lock asociado ausente. La copia original permanece
íntegra; no se repitieron conexiones. No ejecutar de nuevo este modo ni reabrir
ese manifiesto. T034 sigue pendiente porque F01–F11 continúan not_run. Los
apartados siguientes documentan el procedimiento y la evidencia de preparación.

2026-11-27. Preparado y probado localmente; no ejecutado contra Supabase.
La autorización vigente cubre exclusivamente los cinco UUID sintéticos de la
corrida conservada. No inicia otra corrida ni F01–F11. T034 sigue pendiente.

## Prerrequisito reportado y vínculo con la corrida

La operadora confirmó en SQL Editor current_user=session_user=postgres,
visibilidad completa, cero membresías/productos/solicitudes y cinco cuentas Auth.
Es una observación manual reportada; el ejecutor Auth-only no afirma haber
consultado nuevamente esos datos y no usa Management API para SQL.

Se preparó auth-only-sql-editor-confirmation.json en el temporal privado de la
corrida, separado del manifiesto y su copia. Contiene la fuente de esa observación,
sus flags/conteos y el SHA-256 del manifiesto original. El ejecutor solo lo lee;
no lo crea ni presupone una confirmación para otra corrida. No copiarlo a otra
corrida ni sustituir hashes para eludir el vínculo. No contiene credenciales.
Mantener la ventana sin otras pruebas o preparación de datos. Si se conoce un
cambio posterior del inventario, detenerse antes de usar el modo.

## Comandos desde E:\UniMarket, PowerShell 7

Comprobación exclusivamente local, sin pedir entradas ni escribir progreso:

```powershell
pwsh -NoProfile -NonInteractive -File .\scripts\t034-reconcile-manual.ps1 -AuthOnly -CheckOnly
```

Ejecución manual de Auth-only, cuando la operadora la inicie:

```powershell
pwsh -NoProfile -File .\scripts\t034-reconcile-manual.ps1 -AuthOnly
```

El lanzador selecciona scripts/t034-auth-only.mjs; no ejecuta el reconciliador SQL.
No combinar -AuthOnly con -ResumeCleanupOnly. Si existe más de un lock, se detiene:
identificar el manifiesto correcto y usar -ManifestPath con su ruta privada exacta.
No eliminar locks para forzar la selección.

Solicita mediante Read-Host -AsSecureString:

- SUPABASE_URL, sin barra final, desde configuración del proyecto dedicado.
- SUPABASE_ACCESS_TOKEN (PAT de la cuenta autorizada).
- UNIMARKET_CONFIRMED_PROJECT_REF, cotejada privadamente con Dashboard.

El PAT necesita acceso de lectura al proyecto y a la clave administrativa existente
de Auth. Este modo no necesita permisos para consultas SQL, contraseña de base,
clave publicable ni clave administrativa introducida manualmente. La clave se
obtiene únicamente en memoria desde Management API y se usa solo para Auth Admin.
No introducir entradas por chat ni usar .env. El entorno del hijo es aislado,
desactiva telemetría y elimina entradas temporales al terminar. No se guardan
secretos ni respuestas completas. El borrado exige conexión con el proveedor;
CheckOnly no la realiza.

## Límites, secuencia y fallo parcial

1. Valida manifiesto/lock, copia original byte a byte, hash de candidata y
   confirmación del SQL Editor ligada al manifiesto. No admite progreso ajeno.
2. La red permite solo GET de proyecto y GET de API keys en Management API.
   Están excluidos database/query, Data API, Storage, CLI y rutas comerciales.
3. Confirma nombre UniMarket Desarrollo, referencia exacta, URL/huella y estado
   ACTIVE_HEALTHY. Verifica de nuevo el destino antes de cada cuenta y al final.
4. Lee las cinco cuentas por UUID antes del primer borrado. Exige UUID y correo
   sintético derivados del manifiesto, proveedor email coherente, sin teléfono
   ni cuenta anónima. Una identidad distinta detiene sin eliminar ninguna.
5. Antes de cada DELETE, vuelve a leer esa cuenta y validar la identidad. Guarda
   estado deleting en auth-only-progress.json y usa Admin Auth deleteUser(id,false).
   La red Auth permite únicamente GET/DELETE sobre los cinco UUID exactos.
6. Comprueba 404 sin usuario después de cada borrado y repite la comprobación
   para los cinco UUID al final. Una ausencia previa inesperada detiene; solo se
   admite si el progreso de Auth-only registraba deleting/absent. Una cuenta
   marcada absent que reaparece detiene.
7. Conserva siempre manifest.before-reconciliation.json y el progreso histórico.
   Ante error/discrepancia mantiene el manifiesto y lock originales; no reintenta
   automáticamente. El progreso permite revisar una limpieza parcial antes de
   otra ejecución explícita, sin volver a borrar las cuentas confirmadas ausentes.
8. Solo con cinco ausencias verificadas registra outcome=aborted_clean,
   cleanup=complete y cuentas deleted en el manifiesto actual, preservando la
   copia original, y libera exclusivamente el lock asociado. El registro distingue
   la ausencia de negocio reportada manualmente de la ausencia Auth verificada.
   Conserva F01–F11 not_run y no completa T034.

No comprueba nuevamente membresías ni concede permisos para hacerlo. Si Auth
rechaza un borrado (por ejemplo, por dependencias que reaparecieron), se detiene;
no limpia otras tablas ni intenta reparar el estado. La guarda local compartida
impide limpieza y reanudación simultáneas. Ante una guarda abandonada, revisar
localmente; no retirarla automáticamente.

## Resultado sanitizado para compartir

Copiar solo la línea JSON final del lanzador, sin transcripciones, manifiestos,
UUID, correos, referencias, claves ni respuestas crudas. Ejemplo de éxito en una
primera ejecución completa (ejemplo, no resultado remoto obtenido):

```json
{"categoria":"aborted_clean","salida":0,"accountsDeleted":5,"accountsAbsenceVerified":5,"lock_liberado":true,"etapa":"completed"}
```

Tras una reanudación, accountsDeleted puede ser menor que cinco; lo obligatorio
para cerrar es accountsAbsenceVerified=5, salida=0 y lock_liberado=true.
En fallo compartir también la línea filtrada, incluidos categoría, etapa, salida,
conteo de ausencias registrado y HTTP/código permitido si aparecen. El fallo
no confirma ausencia total. No iniciar F01–F11 ni reiniciar automáticamente.

## Evidencia local

- 16 pruebas Auth-only y 40 de regresión: 56 correctas, 0 fallidas, salida 0.
  Transportes completamente simulados; no SQL ejecutado ni cuentas reales.
- CheckOnly real sobre la corrida local: ready_auth_only, salida 0, sin entradas
  ni llamadas remotas. Originales conservados sin cambios.
- Journal local compartido separado de SQL en scripts/t034/cleanup-journal.mjs.
- T034 pendiente, 50/69; ningún checkbox ni candidata modificados.
