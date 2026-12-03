# T034 — ejecución manual acotada F01–F11

**Estado vigente 2026-11-28:** la entrada actual es
[t034-flujo-por-fases.md](t034-flujo-por-fases.md), implementada y verificada solo
localmente, con ejecución remota pendiente de revisión. Usar únicamente
scripts/t034-phased-manual.ps1 -Action Check -CheckOnly para comprobarla ahora.
Las instrucciones del lanzador histórico que siguen no deben ejecutarse:
conservan resultados anteriores, pero ese modo continúa bloqueado. No reabrir
la corrida aborted_clean ni reutilizar sus UUID. T034 pendiente, 50/69.

2026-11-27. **Ejecutor implementado y verificado solo con dobles locales.**
La autorización F01–F11/preparación/limpieza ya existe; no se vuelve a solicitar.
No se ejecutó contra Supabase. **T034 pendiente; 50/69 completas.**
El plan normativo es [t034-plan-rls-fixtures.md](t034-plan-rls-fixtures.md).

## Comprobar sin secretos ni red

Desde la raíz del repositorio, PowerShell 7:

```powershell
pwsh -NoProfile -NonInteractive -File scripts/t034-manual.ps1 -CheckOnly
```

Resultado comprobado: `etapa=local_preflight; categoria=ready_for_inputs; salida=0`.
Comprueba ejecutor, contrato, hashes y prerrequisitos locales. No pide entradas,
no ejecuta Node de pruebas, no confirma sesión/destino remoto ni demuestra RLS.

## Comando para una ejecución posterior, todavía no realizada

```powershell
pwsh -NoProfile -File scripts/t034-manual.ps1
```

No añadir -NonInteractive a esa ejecución: el lanzador debe poder pedir entradas
ocultas localmente. No usar los helpers de aplicación/dry-run ni el runner general
integration-remote, que exige T034 completa y corresponde a otras suites.

### Entradas exactas que solicitará

| Entrada | Función | Dónde obtenerla |
|---|---|---|
| SUPABASE_URL | Origen HTTPS del proyecto dedicado | Connect/configuración de conexión del proyecto en Dashboard |
| SUPABASE_PUBLISHABLE_KEY | Auth y Data API funcionales con rol anónimo o JWT propio | Settings → API Keys del mismo proyecto; clave publicable moderna |
| SUPABASE_ACCESS_TOKEN | Metadatos de destino, preparación y limpieza administrativa | Ajustes de cuenta → Access Tokens; token limitado a UniMarket Desarrollo |
| Referencia confirmada privadamente | Comparación independiente con el hostname de la URL | Dashboard del proyecto dedicado, cotejada con la referencia ya confirmada por la operadora |

Todo se introduce mediante Read-Host -AsSecureString, incluso configuración
pública y referencia privada. No se imprimen valores ni se ponen en argumentos,
archivos, historial, logs o entorno padre. El lanzador pasa solo al hijo las tres
variables y la referencia como UNIMARKET_CONFIRMED_PROJECT_REF. Fija en ese hijo
UNIMARKET_TARGET=development, UNIMARKET_ENV_SOURCE=process y
SUPABASE_TELEMETRY_DISABLED=1; son marcadores, no prueba de destino. En finally
se vacían entradas/entorno hijo y se liberan BSTR/SecureString/proceso. No se
promete borrado criptográfico de toda copia de strings administrados en memoria.

No solicita contraseña SQL, DATABASE_URL, SUPABASE_PROJECT_ID, credenciales de
cuentas de prueba ni una URL de backend. No usa CLI ni credenciales almacenadas
por login. Las contraseñas sintéticas se generan en memoria y se descartan.

### Token administrativo y separación de privilegios

El PAT necesita acceso únicamente al proyecto dedicado y estas capacidades:
Project Settings (Read), Database (Read-write), API Keys (Read) y API Key Secrets
(Read). El acceso efectivo depende también del rol de la operadora. Consulte
[Personal Access Tokens](https://supabase.com/docs/guides/platform/personal-access-tokens).
No se crea ni cambia ningún token/clave automáticamente.

Con ese PAT se obtiene en memoria una clave administrativa **ya existente** del
proyecto para Admin Auth: una secret key única o la legacy service_role si es
la opción inequívoca disponible. No se solicita una cuarta credencial, no se
crean/rotan claves y no se guarda su valor. Si faltan permisos, la clave no es
inequívoca o Admin Auth no responde como se espera, se detiene antes de crear
cuentas. Véase [Get project API keys](https://supabase.com/docs/reference/api/v1-get-project-api-keys).

Esa clave se usa exclusivamente en /auth/v1/admin/users para preparar/eliminar
las cinco cuentas. La administración de membresías, los dos cambios técnicos
y limpieza de negocio usa SQL fijo por Management API, no service_role/Data API.
El endpoint [Run a query](https://supabase.com/docs/reference/api/v1-run-a-query)
es experimental: incompatibilidad o respuesta incierta implica parar, sin
fallback a CLI/SQL Editor, cambios de permisos o reparación automática.

Las comprobaciones F01–F11 usan solo clave publicable y ausencia de JWT o los
JWT propios A/B/C/D/E. El perfil Data API es public explícitamente. La API única
se empaqueta desde su composición real y se inicia en loopback con puerto
efímero, sin entrypoint server.ts, cargador de archivos de entorno o Swagger.
Recibe únicamente URL/clave publicable y transporte SDK limitado al proyecto;
no recibe credenciales administrativas. No depende de una API ajena ya corriendo; esa instancia desactiva la caché de
aplicación para revalidar la fuente en cada comprobación.

## Guardas y fases

1. Verificar el ejecutor y su contrato, más 41 archivos relacionados fijados (módulos auxiliares, composición
   API, lockfile y candidata) y puertas T006/T041/T069; no exige T034 completa.
   Confirmar SHA-256 SQL 1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4.
2. Comparar URL/ref introducidos y, antes de cada fase, consultar por ref explícito
   el proyecto: nombre exacto UniMarket Desarrollo, ref coincidente y ACTIVE_HEALTHY.
   Una etiqueta production del proveedor no define el uso del proyecto. Desajuste,
   red/HTTP inesperado o destino no verificable detiene la corrida antes de esa fase.
3. Exigir que las tres tablas de UniMarket estén vacías (solo conteos), vista
   pública accesible y vacía mediante HEAD sin filas, y cinco IDs Auth preasignados
   ausentes. No borrar ni reutilizar datos previos para conseguir ese estado.
   La ventana debe mantenerse exclusiva; no introducir datos ajenos mientras se
   valida el listado sin filtros comerciales. Conteo/ID inesperado obliga a parar.
4. Crear cinco cuentas nuevas con correos ficticios del dominio reservado
   example.com, contraseñas aleatorias y email_confirm; no enviar correos, cambiar
   política de registro o reutilizar cuentas. Registrar IDs preasignados antes de
   cada intento de creación. Cuatro membresías inicialmente habilitadas; E sin fila.
5. Crear cuatro productos y tres solicitudes iniciales con sus actores. P_A/P_H:
   API A; P_B/P_D: Data API B/D. R_A/R_H: API B; R_R: Data API B. Verificar propietario,
   participantes, defaults, conteos y estado. Después ocultar solo P_H y deshabilitar
   solo D en una transacción con una fila afectada por cambio. JWT de D se conserva.
6. Ejecutar F01–F11 secuencialmente. P_N se crea por Data API con 1.230 y se relee
   como 1.23; entradas 1.23 ya se verifican en los cuatro productos iniciales. R_N
   se crea por API B. Máximos: cinco productos, cuatro solicitudes, cuatro membresías,
   cinco cuentas. No duplicar creaciones para atribuirlas a dos canales.
7. Cada negativo compara antes/después lecturas bajo JWT de observadores sintéticos
   pertinentes; nunca considera un timeout o fallo de red como cero filas. Campos
   protegidos, precios y blancos se contrastan por API y Data API. Público: siete
   campos, productos ocultos/deshabilitados ausentes; HEAD global y conjunto de IDs
   filtrados deben coincidir antes de leer el listado de API sin filtros.
8. Los casos quedan observed hasta completar, al iniciar la limpieza tras cerrar API/contextos, el inventario
   acotado de todos los IDs/propietarios sintéticos y sus efectos esperados. Esa
   inspección administrativa detecta filas invisibles a actores deshabilitados;
   es una guarda de limpieza/efectos, **no una prueba de permisos RLS**. Solo las
   peticiones anónimas/JWT acreditan las aserciones funcionales correspondientes.
9. Si todo coincide, limpiar negocio en una transacción:
   solicitudes → productos → membresías, por IDs exactos, partes/propietarios y
   conteos. Detectar referencias/filas fuera del conjunto antes de confirmar;
   ningún CASCADE, TRUNCATE, DDL, privilegio nuevo o ampliación del borrado.
10. Verificar cero IDs de negocio residuales; confirmar destino de nuevo antes de
    cada eliminación Auth por ID y comprobar 404 posterior. Un fallo detiene las
    cuentas restantes. No se borra Auth mediante SQL, no se compensa ni reintenta.

Los fallos durante preparación o pruebas **no disparan limpieza automática**.
Se conserva la evidencia para revisión, sin continuar al siguiente caso/fase.
La limpieza final autorizada se ejecuta solo tras aserciones satisfactorias y
conteos exactos. No se ejecutan T035–T039, carga, concurrencia ni E2E.

## Manifiesto y fallos parciales

Directorio privado de la sesión: %TEMP%/unimarket-t034-*/manifest.json. El nombre
concreto no se imprime porque incluye una ruta local privada. Identificar la
corrida por el manifiesto y fecha, no borrar datos por patrones o prefijos.
Contiene solo UUIDs técnicos, aliases, hash de destino, fases, intentos, canales,
estados y comprobaciones; no correos, contraseñas, JWT, claves, respuestas o logs.
Los datos de respuesta y snapshots permanecen únicamente en memoria.

Se guarda intención antes de escribir y IDs inmediatamente al recibirlos. Si
hay respuesta incierta, conservar pending/IDs conocidos/clave de intento; no
suponer que no hubo efecto ni repetir con otra clave. IDs recibidos de respuestas
inesperadas quedan separados como unexpected, sin limpieza automática ampliada.

Un lock local por hash de proyecto impide otra corrida mientras haya una corrida
incompleta; pending_manifest obliga a revisar el manifiesto. Solo se libera después
de guardar limpieza completa comprobada. No quitarlo para reiniciar a ciegas.
La exclusión es local a esa sesión/usuario, no una prueba de concurrencia global.

STDIN del hijo se cierra, sus argumentos son fijos y no contienen secretos. Solo
se imprime JSON reducido de etapa/categoría/causa/salida/coincidencia, estados
F01–F11, limpieza y conservación del manifiesto. No se reenvían streams completos.
Un resultado passed exige once casos passed, salida 0, destino true y limpieza
complete; el lanzador no marca tareas ni modifica evidencia del repositorio.

Aun con éxito y limpieza completa, no quedan fixtures disponibles para T035–T039.
No cerrar T034 o habilitar esas suites por el solo informe del ejecutor: revisar
la evidencia y la disponibilidad real que exigen sus tareas. Una preparación
posterior necesita su propio presupuesto; no está implícita en esta corrida.

## Verificaciones locales realizadas

```powershell
node --test --test-reporter=spec tests/t034-preflight.test.mjs
pwsh -NoProfile -File tests/t034-launcher.test.ps1
pwsh -NoProfile -NonInteractive -File scripts/t034-manual.ps1 -CheckOnly
```

La suite Node bloquea fetch global y usa dobles independientes para probar fases,
casos, efectos, paradas y limpieza; el SDK Admin también usa respuestas simuladas.
El SQL generado se inspecciona como texto, nunca se ejecuta. El empaquetado de API
es local, sin abrir su listener en estas verificaciones. Las pruebas de manifiesto
usan un temporal propio y lo retiran; no hay manifiesto de una corrida real.
Resultados finales: 21 tests Node correctos, 23 controles PowerShell correctos y
-CheckOnly ready_for_inputs; salida 0 en los tres. El expediente registra detalles. La revisión local no prueba
compatibilidad del endpoint Management en este proyecto ni comportamiento RLS real.


## Diagnóstico seguro tras un fallo anterior

La investigación local del último execution_failed encontró preparation/failed,
cinco cuentas planned, cero fixtures registrados, F01–F11 not_run y ningún bundle
api.mjs. El manifiesto anterior no contenía paso/HTTP/causa: no puede confirmar
si se llegó a invocar fetch o recibir respuesta. No se modificó ni se borró ese
manifiesto o su lock; un nuevo intento está bloqueado por pending_manifest.
-CheckOnly sigue siendo una comprobación de archivos/prerrequisitos, no un
permiso para ignorar ese estado ni una comprobación de sesión remota.

El ejecutor actualizado registra únicamente diagnostic con paso fijo, categoría,
código permitido, estado HTTP y contadores de fetch/respuestas. No registra
mensajes, stack, rutas, URLs, credenciales o streams completos. Los contadores
no prueban tráfico enviado: fetch puede fallar antes de transmitir. La salida
PowerShell filtra la misma allowlist. No se rellenan datos retrospectivos del
intento viejo ni se omiten controles de destino/presupuesto/limpieza.

Verificación solo local: 22 tests de diagnóstico Node, 10 controles PowerShell
y dos tests seleccionados de HTTP simulado/empaquetado, todos correctos. El
expediente contiene hechos, límites y resolución condicional por paso. Antes de
reintentar hay que revisar y resolver explícitamente el lock conservado; no se
hizo en esta investigación, que excluía conexiones, escrituras y limpieza.


## Corrida anterior reconciliada localmente

2026-11-27: por instrucción expresa y tras verificar todos los controles de parada
previamente a escrituras, se guardó una copia íntegra manifest.original.json,
se registró aborted_prewrite en el manifiesto de esa corrida y se liberó solo
su lock asociado. El original conserva cinco planned y cero recursos/casos.
Pudo haber lecturas remotas; no se inició escritura según el límite de control
verificado. No se consultó ni limpió Supabase ni se inició el lanzador.
Este cierre administrativo no cambia las reglas automáticas del ejecutor ni
marca T034 completa; la nota anterior sobre ese bloqueo describe el historial.

Para iniciar después una corrida nueva, sin reutilizar el manifiesto cerrado:

```powershell
Set-Location -LiteralPath 'E:\UniMarket'
pwsh -NoProfile -File .\scripts\t034-manual.ps1
```

No se ejecutó ese comando en la reconciliación. La corrida nueva conserva las
entradas ocultas y guardas existentes y deberá demostrar sus propios resultados;
no hereda éxitos de la corrida aborted_prewrite.
# Aviso vigente — nueva ejecución bloqueada

2026-11-27: corrida previa aborted_clean, Auth ausente según el registro del
ejecutor y lock liberado. No reabrir ese manifiesto. El lanzador original y la
entrada Node tienen una puerta sql_editor_plan_pending antes de crear cuentas
o conectar. La [ruta SQL Editor propuesta](t034-ruta-sql-editor.md) requiere revisión
e implementación de continuación y limpieza. Las instrucciones siguientes son
históricas; no basta con retirar la puerta para que el flujo sea compatible.

