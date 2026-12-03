# T034 — preparación aislada del canal explícito

Fecha: 2026-12-01. Solo trabajo local autorizado. T034 pendiente, **50/69**,
F03 **failed** y corrida **blocked**; no se cambia tasks.md ni la corrida conservada.

## Puerta previa: soporte real de opciones, por lectura estática

CLI instalada 3.4.0; binario Windows x64 SHA-256
`8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa`.

Se leyó el registro de opciones de ambos comandos, no solo documentación de otro
comando ni cadenas aisladas de ayuda:

- `UMn`, definición de push, contiene `Qa({subject:"database",dbUrl:!0})`.
- `Y2n`, definición de query, contiene el mismo registro.
- `Qa`, offset 133464208, incorpora el alias `dbUrl:p4r()`; `p4r` registra
  `--db-url`, obsoleto pero admitido en 3.4.0, y recomienda `--remote=<db-url>`.
- `Target.resolve`, offset 135710455, convierte DbUrl en destino `kind:"db-url"`.
- Push (`DMn`, offset 138242901) pasa ese destino a `resolveConnection`.
- Query (`G2n`, offset 138346065) usa el resolver para el destino explícito;
  el camino por referencia usa Management API y no se considera equivalente.

**Conclusión estática: ambos admiten la conexión explícita.** Esto habilita preparar
la pieza offline; no confirma TLS, contraseña, rol o efectos de una ejecución real.

Comando ejecutado: `python tools/tls-policy-lab/inspect_cli_static.py`.
**Salida 0; 17 patrones encontrados**. Inspección de bytes; `cliExecuted=false`.
El inspector conserva `commonPolicyDemonstrated=false` y
`safePasswordChannelDemonstrated=false`: no contradicen igualdad de descriptores
con dobles, porque siguen refiriéndose al cliente real.

## Pieza preparada y alcance comprobado

[Módulo aislado](../../../tools/explicit-db-channel/channel.mjs) y
[README de contrato/límites](../../../tools/explicit-db-channel/README.md).
No está integrado al helper ni ofrece una ruta activa hacia procesos reales.

| Criterio local | Resultado |
| --- | --- |
| Compartir host, usuario, puerto, base, CA y TLS | PASS con dobles: un constructor genera la misma URL y entorno para ambos modos. |
| Contraseña fuera de URL/argv/stdin/salida | PASS con secreto sintético. Solo se entrega al doble en `PGPASSWORD`; descripciones/inspect/JSON públicos no la exponen. |
| Rechazar overrides y fallback | PASS para entorno/argv adicionales, host alternativo o múltiple, pooler, puerto/base/usuario/TLS distintos y modo inyectado. |
| Guardas de perfil | PASS para destino y confirmación no coincidentes, CA/workspace relativos, CA de red o con `..`, huella ausente y contraseña vacía. |
| Errores, timeout y cancelación | PASS simulados: un solo intento, salida de categoría/código permitidos, sin reproducir logs o excepciones, entorno entregado vaciado al terminar. |
| Diagnóstico fijo | PASS de preparación: SELECT de metadatos y `--read-only`, sin SQL libre. No se ejecuta ni valida en PostgreSQL. |
| Operaciones reales desactivadas | PASS: ambos métodos rechazan incluso con parámetros de consentimiento. No hay importación de procesos o red. |

Comando ejecutado:
`node --test --test-reporter=spec tools/explicit-db-channel/channel.test.mjs`.
**Salida 0; 31 pruebas pasaron, 0 fallaron.** La primera ejecución de 29 pruebas
también pasó; se añadieron rechazo de secreto en perfil visible y modo inyectado,
y se reforzó la comprobación de resultado ante mutación de entrada.

Estas pruebas no demuestran ausencia de secretos en historial/logs/archivos de la
CLI: **no la ejecutan**. La pieza no escribe archivos ni usa un shell, pero un
futuro cliente puede comportarse de otra forma. No se ensayó una contraseña real.

## Pendientes antes de cualquier habilitación

1. Revisión del contrato de conexión directa y fortalecimiento a `verify-full`.
2. Verificar CA real pública contra huella, vigencia y cadena; controlar sustitución
   de archivo. La pieza solo valida forma del perfil, no el certificado en disco.
3. Integración separada del helper con sus guardas de hash, destino, consentimiento
   y una única migración; workspace/configuración sin seed ni efectos adicionales.
4. Demostrar con CLI fijada, en laboratorio autorizado, política TLS efectiva,
   ausencia de fallback, consumo de `PGPASSWORD` y ausencia de filtraciones en
   argumentos, historial, archivos, logs y fallos/cancelación. Los dobles no lo prueban.
5. Revisar PowerShell de entrada oculta, entorno operativo mínimo, transcripción y
   límites de inspección de memoria/entorno. El token Management API no forma parte
   de este perfil; cualquier necesidad adicional requiere justificación separada.
6. Confirmar identidad/autoridad del migrador desde el canal real solo cuando se
   autorice esa inspección; no inferirlas de SQL Editor o Management API.

No se ejecutaron CLI Supabase, SQL, consultas, conexiones, HTTP, dry-run,
migraciones, fixtures o limpieza. Helper, candidata, migración activa, manifiesto,
checkpoint y lock no se modificaron. El diseño sigue pendiente de revisión y las
dos operaciones reales continúan **deshabilitadas**.
