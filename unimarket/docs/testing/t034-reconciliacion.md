# T034 — reconciliación de la corrida parcial

2026-11-27. Limpieza autorizada únicamente para los recursos sintéticos de la
corrida conservada. No inicia otra corrida, F01–F11, migraciones ni fixtures.
T034 permanece pendiente y no cambia el conteo de tareas.

Actualización posterior: las membresías ya fueron verificadas ausentes en SQL
Editor por la operadora. Para retirar únicamente las cinco cuentas usar el
[modo Auth-only](t034-auth-only.md), sin consultas SQL de Management API. Las
instrucciones ResumeCleanupOnly siguientes se conservan para el alcance previo;
no son el comando de retirada Auth de esta fase.

## Estado local observado

Lock asociado al manifiesto, cinco cuentas A–E `created`, `pending=members`,
preparación fallida con HTTP 400 en `members_prepare`. Membresías registradas: 0;
productos y solicitudes registrados: 0. Todos los casos F01–F11 `not_run`.
Estos contadores no demuestran ausencia remota de las cuatro membresías A–D.

## Ejecución en PowerShell 7

Desde la raíz del repositorio:

```powershell
pwsh -NoProfile -File .\scripts\t034-reconcile-manual.ps1 -ResumeCleanupOnly -CheckOnly
pwsh -NoProfile -File .\scripts\t034-reconcile-manual.ps1 -ResumeCleanupOnly
```

El primer comando es exclusivamente local, sin solicitudes de credenciales.
Valida también la copia original y el progreso de la reconciliación interrumpida.
El segundo es el comando que realizará lecturas y limpieza remotas autorizadas;
no se ha ejecutado como parte de la implementación del modo.
El segundo solicita ocultamente URL del proyecto, SUPABASE_ACCESS_TOKEN y la
referencia comparada privadamente con el Dashboard. URL sin barra final:
`https://<referencia>.supabase.co`. Obtener URL/referencia en configuración del
proyecto dedicado y PAT desde la cuenta Supabase con acceso a ese proyecto.
No se necesitan contraseña SQL, clave publicable ni claves ingresadas por chat.
El PAT debe permitir lectura del proyecto, lectura de secretos de API Keys y
consultas administrativas de base de datos. La clave Admin Auth existente se
resuelve solo en memoria para inspeccionar/eliminar las cinco cuentas.

Selecciona el único lock T034 del directorio temporal. Si hay más de uno, se
detiene: el operador debe identificar el manifiesto correcto y usar
`-ManifestPath <ruta-local-al-manifest.json>`; no borrar ni escoger locks al azar.
Los secretos pasan exclusivamente al entorno del hijo, sin heredar el entorno
completo, sin archivos ni argumentos de credenciales. Se desactiva telemetría y
se descarta stdout/stderr sin imprimirlos. El entorno del hijo y las variables
temporales del lanzador se vacían al finalizar; no se carga `.env`.

## ResumeCleanupOnly — guardas y orden

1. Validar hash de candidata, formato/estado del manifiesto y correspondencia
   exacta del lock. Esta modalidad admite únicamente el fallo parcial descrito
   y exige que manifest.before-reconciliation.json coincida byte a byte con el
   manifiesto original conservado y que reconciliation.json pertenezca a él.
   No crea ni reemplaza esa copia ni modifica el progreso histórico. Una guarda
   local separada impide dos reanudaciones simultáneas; una guarda abandonada
   tras un cierre abrupto exige revisión local, no retirada automática.
2. Verificar remotamente nombre UniMarket Desarrollo, referencia confirmada,
   URL y huella del destino guardada en el manifiesto, estado ACTIVE_HEALTHY.
3. Consultar current_user y sus permisos mediante el mismo POST administrativo
   a Management API usado para inventario y limpieza, con read_only=true.
   La identidad SQL se mantiene solo en memoria. Se exige una comprobación
   conservadora suficiente: autoridad de propietario efectivo o superusuario
   sobre las tres tablas, SELECT/UPDATE/DELETE efectivos, USAGE de public y
   plpgsql y visibilidad completa pese a RLS (propiedad sin FORCE, superusuario
   o BYPASSRLS). BYPASSRLS por sí solo no basta. Un resultado insuficiente o
   cambio de current_user detiene sin conceder ni alterar permisos.
4. Leer las cinco cuentas por UUID exacto. Deben coincidir UUID, correo sintético
   derivado del alias/run original e identidades exclusivamente del proveedor
   email con la misma identidad; no cuentas anónimas ni con teléfono. Solo se
   acepta una cuenta ya ausente si el progreso previo registra su eliminación
   iniciada o confirmada. Una cuenta confirmada ausente que reaparece detiene.
5. Consultar solo las membresías de esos cinco UUID y conteos de productos por
   propietario y solicitudes por participante. Solo se admiten 0–4 membresías
   habilitadas de A–D. Una membresía de E, un producto o una solicitud obliga a
   detenerse: el manifiesto no contiene IDs de negocio para autorizar su borrado.
   Nunca se borran recursos descubiertos por un filtro de propietario.
6. Tras todas las lecturas satisfactorias, guardar únicamente el nuevo progreso
   en cleanup-resume.json, con huella del original y estados por alias. La copia
   original ya existente es de solo lectura. El modo inicial sin la opción
   ResumeCleanupOnly conserva su comportamiento anterior y no sirve para
   reanudar esta corrida porque intenta crear nuevamente una copia exclusiva.
7. Revalidar destino y autoridad. Si quedan membresías, eliminar exclusivamente
   los UUID observados
   y autorizados. Una única sentencia con bloqueo de las tres tablas vuelve a
   verificar el conjunto exacto, habilitación y ausencia de dependencias; falla
   atómicamente si cambió el inventario. La sentencia comprueba de nuevo el
   mismo current_user, sus privilegios y visibilidad antes del borrado. Si no
   quedan membresías, no envía un DELETE innecesario. Verificar ausencia después.
8. Para cada cuenta, revalidar destino, autoridad, identidad y ausencia de membresías y
   negocio asociado antes de eliminar su UUID mediante Admin Auth. Comprobar
   respuesta 404 sin usuario tras cada eliminación.
9. Repetir las comprobaciones finales de ausencia. Solo entonces registrar
   `aborted_clean`, `cleanup=complete`, cuentas `deleted`, conservar casos
   `not_run` y liberar exclusivamente el lock original después de cotejarlo.

Ante cualquier discrepancia, fallo o ausencia no confirmada: detener, conservar
lock, manifiesto y progreso. No hay reintento ni reparación automática. Si quedó
limpieza parcial, revisar el progreso antes de otra ejecución explícita con
ResumeCleanupOnly. Esa opción admite retomar una eliminación de cuenta registrada
como incierta y comprobar su ausencia, sin crear cuentas nuevas. Nunca borrar ni
reemplazar la copia o el lock para eludir una guarda. Mantener exclusiva la ventana
operativa. No se marca T034 completa ni se acredita RLS con una limpieza.

## Diagnóstico independiente del HTTP 400

La respuesta histórica se descartó y solo quedó HTTP_400: no se puede recuperar
su causa específica del manifiesto. No se repite la preparación de membresías
para diagnosticarlo. El código existente envía una transacción con varias
sentencias a Management API; la causa de su rechazo sigue sin confirmar.

El reconciliador admite exclusivamente una lista cerrada de códigos SQLSTATE y
errores del proveedor; nunca extrae códigos desde texto libre ni conserva mensajes,
detalles, cuerpos o logs. Si falla una petición de reconciliación, guarda únicamente
`providerCode` (o null) en `reconciliation-diagnostic.json`. Este código corresponde
a esa petición, no demuestra la causa del HTTP 400 histórico. ResumeCleanupOnly
usa un archivo separado cleanup-resume-diagnostic.json con etapa de lista cerrada,
categoría segura, estado HTTP y código de proveedor permitido (o null); no
sobrescribe el diagnóstico anterior. La identidad SQL nunca se guarda. Si no se dispone de
un código estructurado del intento original, el diagnóstico original sigue pendiente.

## Evidencia local

ResumeCleanupOnly: 40 pruebas locales correctas (17 del reconciliador inicial
y 23 de reanudación), cero fallidas, salida 0. Incluyen transporte Management API
y Admin Auth simulado, rechazo por autoridad insuficiente/cambio de rol, fallo
HTTP con diagnóstico filtrado, interrupción tras borrar una cuenta y segunda
reanudación explícita. La prueba del lanzador usa PowerShell -NonInteractive
para comprobar que CheckOnly no solicita secretos. Ningún SQL se ejecuta en
estas pruebas: se inspecciona como texto y se responden dobles en memoria.

La comprobación real exclusivamente local
`pwsh -NoProfile -File scripts/t034-reconcile-manual.ps1 -ResumeCleanupOnly -CheckOnly`
terminó con ready_for_inputs, salida 0. Manifiesto, lock, copia y progreso
conservados sin cambios; hash de candidata intacto. El modo remoto de reanudación
no fue ejecutado, no se acredita limpieza ni se completa T034.

Pruebas con dobles, sin SQL ni llamadas remotas: cuentas/identidades distintas,
inventario inesperado, destino incorrecto, fallo de backup, fallo de limpieza,
ausencia no confirmada, limpieza de 0/2/4 membresías y filtrado de diagnósticos.
La ejecución `-CheckOnly` valida los archivos existentes sin modificarlos ni
solicitar secretos. Ningún resultado local equivale a limpieza remota.
