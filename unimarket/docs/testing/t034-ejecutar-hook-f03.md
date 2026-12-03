# T034 — lanzador independiente: candidata acotada y solo F03

## Bloqueo local vigente — 2026-12-02

Actualización local para revisión: [adaptador de instalación psql](t034-canal-transaccional-psql.md).
El archivo exacto ya tiene una ruta de código dedicada por stdin, pero sigue
deshabilitada. CheckOnly ahora informa transactional_installation_review_pending;
no se ejecutó psql ni se encontró un cliente local validado. Supabase CLI queda
exclusivamente para lecturas, y activación/reversión/F03 siguen bloqueadas. El
diagnóstico legacy que se describe abajo se conserva como causa histórica del
cambio, no como descripción del nuevo adaptador.

**No repetir -Execute.** La inspección del binario CLI 3.4.0 fijado confirmó que
db query envía el texto completo a queryRaw mediante queryMode=extended. La
candidata tiene 11 sentencias de nivel superior; activación y reversión, 7 cada
una. Ese canal no es compatible con esos lotes. El lanzador ahora se detiene
localmente antes de pedir credenciales o conectar; el bloqueo inicial era
cli_batch_protocol_incompatible. Los pasos siguientes se conservan como diseño
histórico, no como una instrucción para reintentar ese canal.

Diagnóstico seguro, sin ejecutar la CLI, SQL o red:

```powershell
node .\tools\f03-activation\diagnose-cli-local.mjs
```

El error concreto histórico no se conservó: stdout/stderr solo estuvieron en
memoria; el resultado no retuvo el código interno de CLI o SQLSTATE. La salida
estática no inventa esos valores. No se debe inferir que el fallo histórico tuvo
un SQLSTATE concreto, aunque la incompatibilidad del diseño esté identificada.

Referencia: [PostgreSQL 17, Extended Query](https://www.postgresql.org/docs/17/protocol-flow.html#PROTOCOL-FLOW-EXT-QUERY).
El protocolo admite una sentencia por Parse, a diferencia del protocolo simple.
No dividir por punto y coma (hay cuerpos PL/pgSQL), no retirar BEGIN/COMMIT ni
modificar el archivo autorizado para evitarlo. Antes de otro intento se requiere
revisar y probar localmente un canal que ejecute el archivo completo en una
transacción segura, con el mismo destino/TLS y credenciales fuera de argumentos.
Ese cambio no se implementa ni habilita aquí. Las lecturas independientes del
lanzador de reconciliación no usan lotes y continúan disponibles.

2026-12-02. La autorización de instalación/activación y F03 ya está registrada.
Este documento y su preparación local **no son un resultado remoto**. No se
ejecutó la aplicación aquí. La migración activa, candidata anterior y corrida
conservada permanecen intactas; T034 pendiente, 50/69.

## Comandos exactos en PowerShell 7 independiente

Comprobación local, sin secretos, CLI ni conexión:

```powershell
pwsh -NoProfile -File E:\UniMarket\scripts\activate-hook-f03-manual.ps1 -CheckOnly
```

Para ejecutar únicamente el alcance ya autorizado, con las solicitudes ocultas:

```powershell
pwsh -NoProfile -File E:\UniMarket\scripts\activate-hook-f03-manual.ps1 -Execute
```

No usar `t034-phased-manual.ps1 Continue`, `New`, el reconciliador, el helper de
preview o el helper de aplicación antiguo: ninguno representa este flujo.
No repetir el comando automáticamente ante error. Una instalación completada
sin activación posterior debe diagnosticarse; el lanzador no la reinstala ni
continúa a través de una colisión. No borra objetos ni fixtures para resolverla.

## Entradas ocultas y procedencia

Antes de cualquier reintento, se puede comprobar únicamente la CA, sin introducir
credenciales o referencias y sin ejecutar el flujo:

```powershell
pwsh -NoProfile -File .\scripts\check-hook-ca-manual.ps1
```

Solicita ruta y SHA-256 mediante entrada oculta; la salida no muestra ruta,
hash, contenido o identidad del certificado. Comparte exactamente el núcleo
`ca-validation.mjs` con el lanzador PowerShell y el runner Node, incluida la
revalidación antes de operaciones. No corrige ni recorta automáticamente entradas.

| Categoría | Motivo local |
| --- | --- |
| ca_path_quoted | Ruta introducida con comillas externas o incompletas |
| ca_path_invalid | Ruta relativa, espacios externos, extensión no admitida, URI/UNC o formato inválido |
| ca_path_unavailable | No se pudo leer el archivo local |
| ca_hash_invalid / ca_hash_mismatch | Huella mal formada / bytes distintos de la huella esperada |
| ca_pem_invalid | PEM/DER no interpretable, más de un certificado o marcador de clave privada |
| ca_not_valid | El certificado no tiene la propiedad de CA esperada |
| ca_dates_invalid / ca_not_yet_valid / ca_expired | Fechas no válidas / vigencia futura / vencido |
| ca_valid | Hash, PEM, propiedad de CA y vigencia correctos |

Es validación local de material de confianza; no comprueba el certificado del
servidor ni una conexión TLS. No ejecuta CLI, SQL, HTTP, instalación o recarga.
La categoría genérica ca_invalid histórica no permite recuperar qué entrada se
introdujo entonces; no se deduce que el certificado aprobado estuviera mal.

Todos los Read-Host usan AsSecureString, incluidas las confirmaciones. No poner
estos valores en argumentos, archivos, historial, chat o transcripciones.

1. Referencia de UniMarket Desarrollo y la misma referencia comparada en privado
   con Dashboard; después el nombre literal `UniMarket Desarrollo`.
2. Ruta absoluta de la CA pública aprobada y el SHA-256 aprobado de ese archivo:
   usar los mismos de la preconsulta segura anterior; no descargar o suponer otro.
3. Confirmación `SIN_CONCURRENCIA`: cerrar otros ejecutores y evitar ediciones de
   configuración/fixtures durante esta operación. El chequeo no crea ni retira
   locks de la corrida. Detecta un phase-controller activo y cambios de archivos,
   pero no bloquea a otros operadores remotos; la ventana es requisito.
4. Confirmación `ESQUEMA_NO_EXPUESTO`, después de verificar en la configuración
   Data API que `unimarket_http_guard` no figura entre los esquemas expuestos.
5. Confirmación `ACTIVAR_SOLO_F03` para la candidata hash
   `85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd`.
6. Contraseña PostgreSQL del usuario postgres en ese proyecto (Database Settings).
7. Clave **publicable** del mismo proyecto, prefijo `sb_publishable_` (API Keys).

No necesita PAT, service_role, clave secreta, JWT o contraseñas de las cuentas
sintéticas. No abre `.env` ni `!.env.example`. No modifica el entorno persistente:
los secretos se entregan solo al entorno del hijo, se retiran las referencias en
finally y el proceso termina; no se promete borrado criptográfico de cadenas en
memoria ni aislamiento frente a administradores del equipo.

El checkpoint por defecto es `%TEMP%\unimarket-t034-woQ13f\checkpoint.json`.
No usar otra corrida. Se valida ruta, versión, UUID de corrida, cinco cuentas
created, IDs del origen y correspondencia con su lock; 4/4/3 registrados,
F03 histórica failed y F04–F11 not_run. No se imprime ningún UUID. No se cambia
checkpoint, origin, manifiesto ni lock y no se crean cuentas o fixtures.

## Orden implementado

1. Verificar hash de candidata, binario CLI 3.4.0 y los dos bloques SQL exactos
   del plan. Rechazar overrides o cambios. No invocar CLI para obtener versión.
2. Validar el perfil dedicado contra la referencia confirmada y la huella de
   origen del checkpoint. Conexión directa db del proyecto, postgres/base
   postgres, puerto 5432, verify-full y CA pública coincidente/vigente. Entorno
   de CLI aislado con PGPASSWORD, PGSSLMODE y PGSSLROOTCERT; sin fallback,
   token, proxy heredado, NODE_OPTIONS o perfil de otro servicio. Telemetría 1.
3. Por SELECT de solo lectura, verificar identidad postgres, TLS, visibilidad no
   filtrada de las tres tablas y requisitos de instalación/autoridad de catálogo;
   ausencia de esta clave en los ámbitos relevantes y de colisión del esquema.
   Obtener snapshot de relaciones/columnas/políticas/membresías y datos limitados
   a IDs o relaciones de los fixtures. Verificar exactamente los datos sintéticos
   previstos, D deshabilitado, producto H oculto y tres solicitudes pendientes.
4. Instalar **una sola vez** el archivo candidato completo, sin transformarlo,
   por `db query` con SQL por stdin. Usa --yes solo en las tres operaciones
   mutantes fijas (instalar/configurar/revertir), tras las guardas y confirmación
   humana. No usa db push, link, otras migraciones, seeds o historial de migraciones.
   El workdir temporal contiene solo config local, no SQL o credenciales.
5. Comprobar función exacta (cuerpo/firma/dueño/INVOKER/search_path), ACL mínimas
   efectivas, no CREATE para API ni ACL adicionales en esquema/función nuevos.
   Verificar metadatos existentes y datos sin cambios. Si falla: detener antes
   de activar; la función puede quedar instalada e inactiva, sin eliminarla.
6. Reconfirmar línea base y ejecutar el bloque completo del plan: exclusivamente
   `ALTER ROLE authenticator IN DATABASE postgres SET pgrst.db_pre_request ...`,
   `NOTIFY pgrst, 'reload config'` y COMMIT con sus guardas. No pg_reload_conf.
   Comprobar entrada propia exacta y ausencia de otros cambios relevantes.
7. Ejecutar solo F03: seis GET anónimos de las tablas base (selección completa
   y columna conocida, por UUID) y doce denegaciones POST/PATCH/DELETE sobre
   las tres bases y vista. Mismos payloads sintéticos del F03 original; no ejecuta
   preparación, login, F01/F02, F04–F11, carga, E2E o limpieza. La vista requiere
   además 42501 y el marcador exacto del nuevo guard; un 401 ajeno no basta.
   Las peticiones solo llevan apikey publicable, sin JWT ni clave privilegiada.
8. Comparar snapshots de datos después de cada petición, incluso si esta falla;
   validar que no hay filas inesperadas vinculadas a la corrida. Cualquier
   discrepancia detiene las demás peticiones. Solo se conserva en la salida
   estado/conteos/comparación: nunca cuerpos, valores de negocio, IDs o logs.
9. Si falla después de intentar activar, leer el estado de la clave. Revertir
   solo si existe la única entrada propia con el valor recién instalado, usando
   el bloque RESET+NOTIFY exacto del plan. Si hay otro valor/ámbito inesperado,
   detenerse sin sobrescribirlo. Verificar ausencia en catálogo; no atribuirle
   por ello una recarga funcional confirmada. Si la reversión falla, reportarla
   unconfirmed sin reintentar. No borra función, schema, cuentas o fixtures.

Cada comando SQL usa el mismo constructor de conexión probado y CLI fijada; las
lecturas llevan --read-only, cuya ruta fija usa BEGIN READ ONLY/ROLLBACK. Las
escrituras son SQL explícito aprobado, no migraciones automáticas. Los bloques
de configuración/reversión se fijan por hash y se comparan con el plan, con
normalización de CRLF solo del Markdown; el hash de candidata es de bytes exactos.

## Salida a compartir

Compartir únicamente el JSON final y el código de salida. Éxito esperado:
category=activation_F03_completed, stage=completed, candidateInstalled=true,
hookConfigured=true, reloadNotified=true, F03=passed, httpChecksPassed=18,
dataUnchanged=true, rollback=not_needed, historicalRunUnchanged=true.

Son señales esperadas, **no resultados observados aún**. reloadNotified indica
emisión del comando, no una confirmación independiente del runtime; la denegación
con marcador en las tres rutas/métodos aporta la evidencia funcional de F03.
El resultado separado no cambia el F03 histórico ni completa T034. El resto de
los criterios y tareas sigue pendiente según su evidencia.

Ante cualquier resultado distinto, detenerse y compartir solo ese JSON: no volver
a lanzar, arreglar permisos, borrar recursos o repetir HTTP automáticamente.

## Evidencia local de preparación

- 30 pruebas Node offline con dobles: guardas, objetivo exacto, 18 peticiones F03,
  fallo de instalación, cambios ajenos, ACL, fallos de HTTP/marcador/datos,
  reversión limitada o bloqueada, entorno/argumentos y diagnóstico sanitizado.
- 8 comprobaciones reales PowerShell 7 → hijo Node, solo valores sintéticos:
  contraseña/env, verify-full/CA y telemetría sin revelar valores.
- CheckOnly correcto: candidateHashMatches=true, CLI 3.4.0 fijada,
  cliExecuted=false, remoteExecuted=false.

No se probó este nuevo flujo contra PostgreSQL/PostgREST real: no se ejecutó SQL,
CLI, HTTP o Supabase durante su preparación. No confundir dobles y validación
estática con instalación o prueba remota. La primera ejecución se detendrá si
una consulta o comprobación no es compatible con el proyecto real.
