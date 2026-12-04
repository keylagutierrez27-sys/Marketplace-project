# T034 — diseño del ejecutor independiente F04–F11

2026-12-03. **Solo diseño; no ejecutor implementado ni operación habilitada.**
T034 pendiente, 52/69. No se reanuda la corrida bloqueada ni se ejecutan casos.
[Contrato descriptivo](t034-f04-f11-diseno.json), sin entrypoint ni argumentos
ejecutables. Las 26 pruebas allí enumeradas están planificadas, no ejecutadas.

Fuentes: [plan F01–F11](t034-plan-rls-fixtures.md),
[HTTP](../../specs/002-first-delivery/contracts/http.md),
[pendientes actuales](t034-pendientes-tras-f03-only.md) y
[nueva base local](evidencias/034-linea-base-dependencias-2026-12-03.md).
F03-only queda fuera: no se repite ni se incorpora como F03 histórico aprobado.

## 1. Decisión de seguridad y bloqueo D

El JWT de D obtenido antes de deshabilitarlo estaba solo en memoria. El cierre
del ejecutor vacía esa memoria; no se puede recuperar del checkpoint, origen,
logs o manifiesto. No se inspecciona memoria de procesos ni se intenta extraerlo.
Un login nuevo obtiene una sesión posterior y **no reemplaza** la prueba anterior.
No reactivar D, cambiar enabled o crear otra cuenta para fabricar esa evidencia.

Por tanto, el perfil íntegro F04–F11 debe detenerse **antes de login/red/escrituras**
por pre_disable_D_JWT_unavailable. La revisión del lockfile o la autorización
histórica de los casos no elimina ese bloqueo. El diseño no habilita el perfil.

Un perfil parcial con sesiones actuales podría demostrar únicamente los casos
que no dependan del token anterior, dejando explícita la falta de cobertura D.
**No se elige ni aprueba ese recorte aquí**: necesita revisión de alcance y de
sus aserciones por actor antes de implementar/habilitar cualquier operación.
El resultado sería partial_observed/incomplete, nunca T034 complete ni la prueba
de revocación de una sesión previa. No se cancelan ni eliminan requisitos.

## 2. Expediente separado e inmutable respecto de la corrida original

Directorio nuevo privado fuera del repositorio y de la carpeta de la corrida;
nombre de diseño unimarket-t034-supplement-<UUID>, no creado en esta revisión.
No usar openPhasedJournal, executePreflight, advancePhased, Continue o New:
esos caminos escriben estado o ejecutan casos ajenos al subconjunto.

El expediente contendría:

| Archivo | Contenido previsto, sin secretos |
| --- | --- |
| supplement.json | Versión, ID propio, vínculo al ID de corrida padre, targetHash, hashes de checkpoint/origen/lock/contrato revisado, perfil y cobertura aprobados, estado propio y recursos P_N/R_N. |
| events.ndjson | Eventos secuenciales de intención/resultado, case/actor/canal, método/ruta lógica, clave de operación propia, hashes de payload y snapshots, status/código permitido y estado de recurso. Sin URL, cuerpos de respuesta o filas. |
| supplement-controller.lock | Exclusión del controlador nuevo, solo dentro del expediente nuevo; nunca sustituye o elimina el lock padre. |

Creación exclusiva sin sobrescritura. supplement.json se actualiza atómicamente;
events.ndjson es append-only, con secuencia y encadenamiento de hashes para
detectar interrupción/alteración, sin afirmar que sea una firma contra un actor
que controle el equipo. La intención debe quedar durable antes de cada intento.
Si escritura/flush falla, no enviar HTTP. Una cola truncada se conserva y detiene;
no se trunca ni se reconstruye silenciosamente para seguir.

Los UUID técnicos, claves de intento y vínculo al padre son privados, pero no
credenciales. Nunca guardar correos, contraseña, JWT, PAT, clave API, referencia
del proyecto, URL o cadena PostgreSQL. Solo hashes no reversibles del destino y
alias aparecen en informes compartidos. El expediente no se añade a Git.

El registro original solo se lee en una futura ejecución revisada y se verifica
por bytes antes de cada operación. Nunca se actualizan sus casos, verified,
pending, recursos, firmas, etapa, origen o lock; el resultado histórico permanece.
Si cambia, detener sin restaurar ni escribir. Comprobar también ausencia de otro
controlador y ventana exclusiva de operadora; las guardas no garantizan por sí
solas exclusión frente a un administrador externo.

## 3. Inventario, registro de P_N/R_N y decisiones

Antes de cualquier caso remoto futuro: destino dedicado confirmado, cinco
identidades sintéticas exactas, membresías A/B/C habilitadas y D deshabilitada,
E sin membresía, cuatro productos y tres solicitudes con UUID/relaciones/estados
esperados, P_H oculto, P_D excluido y R_A/R_R/R_H pending. Leer solo el conjunto
y relaciones autorizados con visibilidad completa; no inferirlo de contadores
locales. Snapshot administrativo sirve para integridad, no para demostrar RLS.

| Recurso/acción | Registro previo | Confirmación posterior |
| --- | --- | --- |
| P_N por A, una vez, F06/F07 | Alias, actor/canal, hash de cuerpo, expectedBefore=4, estado planned y luego inflight durable antes del POST. Precio 1.230 y cinco columnas permitidas. El UUID lo genera el servidor. | ID devuelto, propietario A y campos/fechas derivados; diferencia exacta de inventario de una fila; total 5. Registrar created_observed. No repetir para probar también 1.23: esa evidencia procede de los iniciales. |
| R_N por B sobre P_A, una vez, F08 | Clave de intento UUID propia registrada antes del POST, product_id autorizado, actor/canal, hash del cuerpo, expectedBefore=3 y estado inflight. | ID, buyer B/seller A, P_A, pending/fechas y misma clave; total 4. Ninguna segunda solicitud adicional. |
| R_A accepted y R_R rejected por A, F10 | Alias/ID existente, estado/fecha previa, decisión prevista, intención durable; los negativos de otros actores deben ocurrir primero. | Conservar ID/partes/created_at; registrar estado y decided_at en el suplemento. Repetición compatible no cambia fecha y conflicto incompatible no sustituye la decisión. No reabrir o restaurar filas al terminar. |
| Negativos de cualquier caso | Actor, tipo lógico, IDs/claves enviados cuando existan, hash de cuerpo y snapshot previo. | Denegación contractual más snapshot sin efectos. Si se observa una fila o cambio inesperado, registrar su ID en el suplemento y detener; no borrar ni ampliar el presupuesto. |

Presupuesto total de esta corrida y suplemento juntos: cinco cuentas, cuatro
membresías, como máximo cinco productos y cuatro solicitudes. Los existentes no
se recrean. Los negativos no tienen presupuesto de creación. Si un POST pierde
respuesta, guardar uncertain y detener: no nuevo POST, nueva clave, UUID supuesto
o compensación. Una futura reconciliación de solo lectura deberá relacionar el
intento con diferencias de inventario autorizadas; una coincidencia de título
por sí sola no demuestra identidad ni propiedad. No proclamar cero efectos.

No hay reintentos automáticos por red. Las repeticiones previstas en F10/F11
son aserciones explícitas y acotadas del contrato, no recuperación de errores.
F11 exige autenticar/habilitar, buscar el intento propio y devolverlo antes de
comprobar disponibilidad; usar R_H oculto y R_N sin crear otra solicitud.

La limpieza futura requerirá revisar la **unión de IDs padre + suplemento** y
las decisiones observadas; el manifiesto padre no contiene P_N/R_N nuevos.
No llamar al limpiador legacy con el conjunto antiguo ni fusionar el suplemento
escribiendo el padre. Este diseño no incluye DELETE administrativo, limpieza,
aprobación de ese procedimiento o liberación del lock padre.

## 4. Guardas y canales propuestos

G01–G16 están enumeradas en el contrato descriptivo. Su aplicación prevista:

1. Puerta de diseño cerrada y perfil aprobado; el perfil íntegro falla por D
   antes de cualquier efecto. No se acepta un flag para ignorarlo.
2. Perfil explícito del mismo proyecto de desarrollo y TLS verify-full/CA; no
   fallback. Hashes de base/contrato/candidata revisados; el hash histórico no se
   sustituye en silencio. No instalación, ALTER, recarga ni migraciones.
3. Lectura inmutable del padre, correspondencia de lock y exclusión del nuevo
   controlador. Cualquier estado/ID/propiedad diferente detiene.
4. Transporte funcional con clave publicable/JWT del actor; administrativo
   exclusivamente para SELECT de inventario por el canal seguro revisado.
   No service_role/postgres/clave secreta para acreditar RLS o decisiones.
5. API local real con composición revisada y proveedor Supabase real solo cuando
   se autorice esa fase. Data API directa contrasta permisos; Express no los
   sustituye. Sin import del driver legacy que aprovisiona o limpia.
6. Allowlists de casos, rutas y métodos del plan. F04/F05/F09 incluyen negativos
   o consultas acotadas; no se confunde «verificación» con ausencia de escrituras.
   Prohibidos F01–F03, otros recursos, otros actores, concurrencia, E2E y k6.
7. Antes/después de cada intento, inventario verificable y registro durable. Un
   timeout/error de snapshot deja integridad desconocida, no true. No se aceptan
   errores de red como denegación RLS ni HTTP 500 como éxito.
8. Secretos solicitados localmente con entrada oculta y entorno mínimo de hijo;
   memoria efímera, sin archivos/historial/logs. No pedirlos por chat. Para un
   futuro perfil actual: referencia/URL confirmadas, clave publicable,
   contraseñas sintéticas de actores requeridos y contraseña SQL para SELECT con
   CA pública aprobada. No PAT/Admin Auth si solo se usan identidades de usuario
   y el canal explícito de inventario. No hacer login D para fingir sesión previa.

Salida compartible: categoría, fase, perfil/cobertura, actor alias, caso, método,
status/SQLSTATE permitido, conteos y booleans de integridad. Sin errores completos,
UUID, filas, referencias, credenciales o contenido del expediente privado.
Todos los finales son parciales o bloqueados respecto de T034; nunca cierre del
padre. Mantener el suplemento para futura disposición verificada, no descartarlo
al acabar ni liberar el lock de otra corrida.

## 5. Pruebas offline diseñadas, aún no implementadas

La matriz O01–O26 del JSON asigna al menos una prueba a cada F04–F11 y G01–G16.
Un futuro harness debe sustituir fetch, login, inventario y almacenamiento; bloquear
red real y no importar el journal padre. Las pruebas de persistencia usarán solo
un directorio sintético nuevo propio y nunca el temporal conservado.

- O01–O08: casos y reglas reales frente a dobles independientes, incluidos
  estados/errores y efectos, sin afirmar que un doble pruebe PostgreSQL/RLS.
- O09/O10: D perdido o login nuevo rechazan cobertura íntegra antes de red.
- O11–O16: destino/TLS, archivos inmutables, controladores, identidades/IDs,
  rutas prohibidas y fallo al registrar antes de HTTP.
- O17–O21: respuesta perdida, clave preservada, presupuesto, cambios pese a
  denegación y snapshot fallido; no retry, reparación o falso rollback.
- O22–O26: separación de privilegios, ausencia de limpieza/lock padre, secretos
  Buffer/texto/errores anidados, grafo de imports y cobertura parcial explícita.

Solo se comprobará estáticamente la consistencia de esta matriz en esta etapa.
No hay resultados observados de esas 26 pruebas, ni comando para ejecutar F04–F11.

## 6. Qué queda ejecutable y siguiente paso

Sigue disponible únicamente el CheckOnly por fases ya verificado, sin credenciales
ni red; no ejecutado de nuevo al redactar este diseño:

```powershell
Set-Location E:\UniMarket
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action Check -CheckOnly
```

Esperado: salida 0, localImplementationReady=true y remoteExecutionReady=false.
El próximo paso es revisar este diseño, especialmente el perfil parcial y la
custodia del suplemento para la limpieza futura, antes de implementar un harness
offline. No existe un comando remoto F04–F11 habilitado. La cobertura íntegra del
escenario de D no puede lograrse sobre esta sesión perdida; queda pendiente una
decisión de alcance y de validación posterior, no un atajo técnico.

No se crean suplementos, cuentas o fixtures reales, ni se leen o cambian archivos
de la corrida. No se cambia tasks.md, SQL/candidatas, permisos o resultados históricos.
