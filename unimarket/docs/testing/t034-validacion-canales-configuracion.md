# T034 — revisión local separada de activación y reversión

2026-12-02. Solo diseño de validación. No implementa/habilita canales, no ejecuta
SQL, cliente PostgreSQL, Docker o conexiones. T034 pendiente, 50/69; F03 failed,
corrida blocked. `TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED=false` y el rechazo
`activation_channel_unreviewed` se conservan.

## Estado real del flujo

La instalación se deriva al adaptador psql de candidata exacta. Su autorización
de hash no admite los bloques de configuración. El transporte Supabase `db query`
acepta solo lectura: no se debe reutilizar para enviar esos bloques multisentencia.
En `run.mjs`, `io.write` admite únicamente `install`; `activate` y `rollback`
siguen rechazados antes de lanzar un proceso. No basta con abrir la puerta de
instalación para disponer de activación/reversión seguras.

Los bloques fijos de referencia están en `tools/f03-activation/config-sql.mjs` y
el plan revisado. La validación futura debe tratarlos por separado:

| Canal | Archivo/bloque autorizado | Condición de preservación |
|---|---|---|
| Activación | ACTIVATE_SQL, hash `e8eada7893cc231a2d6a4a2969f5808a4c436de81cc8fe6225f44893d3b11b1e` | Detenerse si aparece cualquier entrada previa aplicable del hook; configurar solo authenticator IN DATABASE postgres |
| Reversión | ROLLBACK_SQL, hash `e739bbc22c6854fdc160d5e1cd86d945151a238f3f658be69bf7d41907bc7440` | Retirar solo esa clave si aún es la única configuración aplicable y conserva exactamente el valor propio; preservar cualquier cambio ajeno |

## Validación local futura propuesta, sin ejecutar ahora

1. Diseñar un canal de configuración independiente con allowlist de operación y
   hash exactos. No ampliar el validador de la candidata para aceptar SQL libre,
   añadir una ruta db query mutante o convertir errores en reintentos automáticos.
   Compartir constructor de conexión/TLS y el transporte psql de stdin seguro.
2. Pruebas offline con dobles, separadas para cada bloque: verificar bytes exactos,
   operación/hash inseparables, una sola sesión e invocación, ON_ERROR_STOP,
   BEGIN/COMMIT propios sin segunda envoltura y contraseña exclusivamente en el
   entorno hijo. Rechazar SQL alterado, overrides, fallback, psqlrc/pgpass, tipo de
   operación distinto y secretos en stdout/stderr tanto Buffer como texto.
3. Antes de habilitar cualquier ruta, completar la elección del cliente Windows:
   la búsqueda local actual encontró 18.6 y 18.7 por metadatos, no 17.12. El
   adaptador sigue fijado a 17.12. No cambiar el pin o aprobar otro cliente solo
   porque existe; revisar distribución/huella y probar el binario y sus bibliotecas
   en un laboratorio sintético mediante el mismo proceso Windows que se usaría.
4. Tras autorización para SQL exclusivamente local, validar activación en
   PostgreSQL efímero: contexto/identidad correctos, ausencia previa, ámbito
   exacto, persistencia de otros ajustes y notificación de commit observada con
   un listener sintético. Configuraciones previas en cada ámbito deben detener
   el bloque sin cambios. Un fallo inducido debe revertir todo el bloque y no
   emitir notificación confirmada. Probar también un contexto no autorizado.
5. Validar reversión en otra matriz local: valor propio intacto, valor cambiado,
   ajustes ajenos, más de una entrada aplicable, ausencia de la clave, identidad
   incorrecta, fallo antes de COMMIT y pérdida de conexión. Confirmar conservación
   de ajustes ajenos y ausencia de repetición/reparación automática. Una salida
   incierta exige diagnóstico, no declarar que se revirtió ni reintentar.
6. Con dobles, verificar que la orquestación no inicia HTTP/F03 hasta instalación,
   ACL y activación verificadas; que jamás continúa F04–F11 o limpieza y que
   checkpoint/manifiesto/lock permanecen intactos ante todos los errores. Mantener
   una prueba explícita de puerta cerrada antes de prompts/procesos.

Un listener local de NOTIFY solo demuestra entrega PostgreSQL en el laboratorio.
No prueba que PostgREST alojado reciba/ejecute la recarga. Ese efecto, la autoridad
efectiva y los permisos del proyecto siguen siendo verificaciones remotas futuras,
dentro de su autorización específica; no se hacen en esta revisión.

## Corrección diagnóstica ya realizada

`capturedText` normaliza en memoria Buffer UTF-8, string y salida ausente; rechaza
otros tipos sin invocar su toString. El diagnóstico extrae solo SQLSTATE permitido,
salida, código de proceso y señal. No reenvía mensajes completos. El control de
secretos ocurre antes de construir ese diagnóstico y el entorno hijo se limpia
también si hay error. No se cambia la semántica transaccional o las puertas.

70 pruebas Node offline de adaptador, flujo y transporte pasaron (salida 0).
La simulación de procesos no ejecuta psql, SQL ni conexiones y no acredita que
los canales de activación/reversión ya estén implementados o validados en runtime.
