# T057 — perfil k6 preparado, sin ejecución de carga

**Perfil adicional solo local, 2026-12-02:** [worker-local.README.md](worker-local.README.md)
prepara un diagnóstico pequeño del Worker con proveedor en memoria. No reutiliza
este perfil Supabase, no omite sus puertas ni cierra T058/T059. k6 sigue ausente;
no se descarga ni se reportan métricas nativas inventadas.

2026-11-27. **Preparación local parcial.** No hay k6 disponible en el PATH
revisado; versión/binario y compatibilidad nativa pendientes. No se descargó
ninguna herramienta. Node valida sintaxis/guardas, **no sustituye k6**.
No hay carga autorizada ni cuentas/dataset creados por esta tarea.

Fuentes: [T057–T060](../../specs/002-first-delivery/tasks.md),
[perfil propuesto](../../specs/002-first-delivery/plan.md),
[HTTP](../../specs/002-first-delivery/contracts/http.md),
[calidad T056](../../docs/testing/evidencias/sprint2-calidad.md).
Misma API Express/monolito/capas; no endpoints nuevos, SQL, seeds o clientes SQL.

## Herramienta y dos modos separados

- `catalog.k6.js` importa solo módulos **incluidos en k6** y `profile.mjs` local.
  Sin CDN, imports HTTP, paquetes nuevos ni archivos de credenciales.
- Modo normal: carga el tasks.md público y exige T034/T035/T036/T037/T038/T051/T057
  completas, además de configuración y autorizaciones explícitas. No existe URL,
  proyecto, pool, presupuesto o perfil por defecto. Ninguna bandera del script
  cierra tareas. Inspección sintáctica no autoriza `k6 run`.
- Modo `UNIMARKET_K6_OFFLINE_INSPECT=1`: expone únicamente el calendario propuesto
  para una futura inspección nativa. No lee tasks.md ni requiere JWT/destino; usa
  cero credenciales/cuentas. Tanto setup como default **abortan antes de HTTP**,
  incluso si alguien ejecuta run en vez de inspect. Su resumen identifica el modo
  y muestra cero VU aprobados. No es un ensayo de carga con éxito ficticio.

Comandos offline realmente utilizables con Node, sin ejecutar módulos k6 reales:

```text
node --check tests/load/catalog.k6.js
node --test --test-isolation=none --test-reporter=spec tests/load-profile.test.mjs
```

Cuando se disponga de un binario local: revisar versión y ayuda, fijar la versión
exacta en esta evidencia y verificar `k6 inspect` en el modo offline anterior,
con `K6_NO_USAGE_REPORT=true` y `K6_LOG_OUTPUT=none`. Usar un proceso limpio y
configuración vacía/controlada de k6, sin cargar configuración personal/cloud o
credenciales. **No se ejecutó inspect ni se confirmó su compatibilidad aquí.**
Verificar en esa versión opciones, SharedArray, execution, decoding y métricas.
No probar compatibilidad enviando peticiones al proyecto.

## Perfiles y pacing propuestos, pendientes de aprobación de capacidad

| Perfil explícito | Executor | Plan |
|---|---|---|
| smoke1 | constant-vus | 1 VU durante 30 s; T058 no avanza si hay fallo. |
| smoke5 | constant-vus | 5 VU durante 60 s, después del smoke anterior aprobado. |
| progressive | ramping-vus, startVUs=0 | 50/100/250/500/1000/1500/2000 VU hasta el máximo explícitamente aprobado; rampa 60 s y sostén 120 s por nivel; descenso 60 s a cero. |

gracefulRampDown/gracefulStop: 30 s. Perfil completo: 1320 s (22 min), más setup
y gracia; tope 500: 780 s (13 min). El script acepta un máximo por invocación y
exige aprobación de todos los niveles que esa invocación alcanzaría. No avanzar
a otro máximo sin revisión; no usar overrides CLI de VUs/duración/destino/output.

Una sola petición **GET** por iteración y pausa de 1 s, sin batch, POST, login,
refresh o creación de datos durante la ventana medida. Mezcla determinista por
ciclos de 50 iteraciones: 36 listados públicos, 9 detalles públicos y 5 sesiones
privadas (72/18/10 total). Dentro del catálogo se conserva **80% listado/20%
detalle**. En muestras pequeñas reportar los conteos reales, no esa proporción
teórica como resultado observado.

La enmienda T069 hizo públicos ambos GET de catálogo: siempre se omite bearer y
no se invoca la caché autenticada por agregar un JWT. La fracción privada usa el
GET /session **existente**, con JWT propio y enabled=true. No se añaden catálogo
privado, lecturas de solicitudes, escrituras o filtros comerciales para la carga.
La caché autenticada se valida aparte en T054. No usar /health para CQ-04.

Antes de medir, setup hace un GET /session por token para verificar identidad y
habilitación con la API real. Está fuera de la mezcla cronometrada, pero dentro
del presupuesto y de las métricas etiquetadas scope=setup. Si falla, abortar sin
entrar a carga ni pedir/renovar tokens automáticamente.

## Entradas del proceso; ningún archivo de entorno

No preparar todavía valores reales ni ejecutar carga. Un operador autorizado
deberá introducir credenciales mediante solicitud oculta y limpiar el entorno
al terminar, sin historial de valores, logs completos, `.env` o archivos JWT.

| Nombres | Regla |
|---|---|
| UNIMARKET_TARGET, UNIMARKET_K6_GENERATORS | development y un solo generador/proceso (`1`). No distribuir ni duplicar cargas con esta autorización. |
| UNIMARKET_K6_ALLOW_REMOTE, UNIMARKET_K6_CAPACITY_APPROVED, UNIMARKET_K6_MONITOR_APPROVED | Cada una debe ser approved; representan decisiones del operador, no descubrimiento de capacidad por el script. |
| UNIMARKET_K6_PROJECT_ID, UNIMARKET_K6_CONFIRMED_PROJECT_ID | Referencias idénticas comprobadas privadamente con Dashboard del proyecto dedicado; no imprimir ni incluir en reportes. |
| UNIMARKET_K6_SUPABASE_URL | URL HTTPS canónica del mismo proyecto; se contrasta con el issuer de JWT. No contacto directo con ese endpoint desde k6. |
| UNIMARKET_K6_API_BASE_URL, UNIMARKET_K6_CONFIRMED_API_BASE_URL | Coincidencia exacta, ruta /api/v1, sin usuario/contraseña/query/fragmento; HTTPS salvo HTTP loopback local explícito. El operador debe comprobar también que el backend apunta al mismo proyecto: igualdad de variables no lo demuestra. |
| UNIMARKET_K6_PROFILE, UNIMARKET_K6_MAX_VUS, UNIMARKET_K6_APPROVED_LEVELS | Perfil/techo coherentes; lista JSON numérica de niveles aprobados. Sin defaults ni saltos a 2000 por mera disponibilidad de máquina. |
| UNIMARKET_K6_JWT_POOL | Array JSON en memoria de 1–10 JWT de sujetos distintos habilitados. Claims role=authenticated, issuer correcto y vigencia mayor que duración+30 s gracia+60 s setup+120 s margen. No es verificación criptográfica offline; setup/API verifica la identidad real. |
| UNIMARKET_K6_ALLOW_POOL_REUSE | approved si hay menos identidades que VUs. Reutilización explícita; nunca declarar 500/2000 usuarios distintos con un pool pequeño. |
| UNIMARKET_K6_PRODUCT_IDS | Array JSON de 1–20 UUID de productos sintéticos visibles ya preparados por otra intervención; solo referencias de detalle, no datos creados por el script. |
| UNIMARKET_K6_REGISTERED_ACCOUNTS, UNIMARKET_K6_VISIBLE_PRODUCTS | Conteos declarados y respaldados externamente, no mediciones realizadas por k6. Visibilidad debe permanecer estable durante la prueba. |
| UNIMARKET_K6_MAX_REQUESTS | Presupuesto entero aprobado por proceso, incluyendo setup. Sin presupuesto, no petición. |
| K6_NO_USAGE_REPORT, K6_LOG_OUTPUT | true / none; no telemetría de uso ni logs de peticiones. Compatibilidad efectiva aún pendiente del runtime local. |

Se rechazan K6_HTTP_DEBUG, K6_OUT, K6_CLOUD_TOKEN, K6_SUMMARY_EXPORT y TLS inseguro.
Nunca usar cloud, debug, exportación cruda o URLs con tokens. La futura ejecución
debe revisar los argumentos CLI y capturar cualquier stderr inesperado en memoria:
el script no puede impedir que un operador active logging mediante flags externos.
No hay un lanzador remoto autorizado en esta entrega.

El pool usa SharedArray por proceso, sin cachear respuestas de sesión. No se
renueva durante carga. Límite conservador de entradas JWT+IDs: 16000 caracteres
ASCII; evita pretender pasar miles de tokens por una variable de Windows. No
garantiza margen del entorno completo ni consumo real de RAM por VU: revisar
límites de SO y duplicaciones internas de __ENV en la versión elegida. No tomar
el pool limitado como representación de 10000 logins o cuentas simultáneas.

## Métricas y paradas

- Etiquetas fijas route/resource/scope/stage: listado, detalle, sesión; setup,
  ramp_N/hold_N/ramp_down. Sin URLs/IDs/JWT en tags del script ni en resumen.
- Métricas k6: duración p50 (med)/p95/p99, http_req_failed, http_reqs/RPS,
  checks, iteraciones y VU activos/máximos. Contadores por ruta. Comparar en
  **hold_500 y resource=catalog** p95 con 300 ms y exigir muestras; no mezclar
  setup/sesión con el p95 de catálogo ni reemplazar CQ-04 con la meta 2000 VU.
  Se materializan submétricas por etapa y una distribución de VUs activos
  observados al emitir solicitudes. Sus thresholds centinela no significan que
  un escalón sin muestras haya pasado. El rate global de un contador de k6 no
  equivale a RPS del sostén: calcularlo aparte con conteo y tiempo efectivamente
  observado por el monitor/series autorizadas, especialmente si hubo aborto.
- checks >=99% y errores <1% como objetivos propuestos; abortar si errores >=5%
  tras 30 s. 429, redirección, discrepancia de acceso/identidad, DTO privado o
  ausencia de no-store abortan inmediatamente. Sin retry automático de escrituras
  ni lecturas: no hay escrituras y se avanza a la siguiente iteración solo si
  no se activó una parada. Fallos 5xx/red entran en la tasa de errores.
- CPU/RAM de API/generador >=85% durante 30 s, cuota/costo agotado o límite de
  Supabase exigen parada por el monitor/operador externo aprobado. **No se miden
  ni se automatizan esas guardas en este script.** Sin ese control, no autorizar
  carga. Registrar abortos y máximo alcanzado, nunca desactivar guardas para subir.
- Resumen con whitelist de métricas/conteos, sin serializar options, respuesta,
  headers, URLs o pool. Aún falta validar que la versión real de k6 conserva las
  submétricas/percentiles y la salida filtrada prevista. No exportar data completo.

## Presupuesto preliminar para revisar

Por VU se permite a lo sumo floor((MAX_REQUESTS − poolSize)/maxVUs) iteraciones;
la primera que exceda ese límite aborta antes de HTTP. Sumado setup, la cota del
script no supera MAX_REQUESTS por proceso si cada iteración envía un GET y no
hay redirects. Puede abortar **antes** de consumir el presupuesto global por
asignación conservadora a VUs. Los overrides/ejecuciones paralelas no están
autorizados y necesitan revisión propia.

Para dimensionar antes de autorizar se reporta una cota temporal conservadora:
maxVUs × (duración+30 s) + maxVUs + poolSize. A 2000 VU son aproximadamente
2,7 millones de peticiones potenciales del generador; no es un presupuesto
aprobado ni una predicción de RPS. Con pacing de 1 s, la respuesta del servidor
reduce la tasa; medir saturación/CPU/RAM y no extrapolar un smoke a esa escala.

Cada lectura pública actual implica una consulta de vista; /session verifica
Auth y membresía. La mezcla sugiere aproximadamente 1,1 llamadas de proveedor
por GET del generador, más setup, **antes de reintentos internos/otros costos**.
No es un límite duro de consultas SQL ni una cotización. T051 debe revisar planes
y recursos reales; faltan cuotas, presupuesto económico/egress, tamaño de DTO,
capacidad del generador/API y permiso del proyecto. Solo los IDs de detalle
conocidos no aseguran que páginas del listado contengan exclusivamente datos
autorizados: revisar el catálogo completo accesible antes de aprobar su lectura.

## Dataset de 10000 cuentas — definición propuesta, no aprovisionamiento

Propuesta de versión de dataset para revisión, sin nuevas políticas comerciales:
10000 identidades Auth ficticias, 8000 con membresía habilitada, 1000 deshabilitadas
y 1000 sin membresía (9000 filas de membresía). Proponer 10000 productos:
8000 disponibles de habilitados, 1000 ocultos de habilitados y 1000 disponibles
de deshabilitados. Prever textos sintéticos cortos, precio exacto y ningún archivo
Storage o dato personal real. Los cambios técnicos para ocultar/deshabilitar se
harían solo por operador, no por nuevos endpoints. No se aprovisionaron cuentas,
registros, correos ni archivos de datos/seed en T057; los valores ficticios de
las pruebas offline no identifican cuentas o productos reales.

Las cantidades son **pendientes de aprobación**. Preparar esa población requerirá
autorización separada, revisión de límites Auth/costos, manifiesto privado de IDs,
plan de preparación y limpieza revisada. No se recicla automáticamente el plan
pequeño de T034 para una población mayor. Antes de carga, comprobar aparte las
exclusiones de ocultos/deshabilitados; no inducir cambios mientras se mide.

Pool de sesión, población registrada y VUs son tres cantidades independientes.
Paginación recorre offsets técnicos dentro del volumen visible declarado; no
implementa búsqueda/filtros comerciales. Un volumen mínimo o pool reutilizado
no acredita CQ-04 ni capacidad de 10000 cuentas. Crecer exige medir planes/índices
T051, límites de Supabase y del único backend/generador, comparar recursos y
revisar presupuesto; no dividir en microservicios ni introducir otra base.

## Estado y próximos controles

k6 2.4.0 está fijado en `tools/k6/version.json` e instalado localmente fuera de
Git. `node scripts/inspect-k6-offline.mjs` validó ambos perfiles con inspect nativo
en entorno mínimo: cero VUs/HTTP o archivos privados. T057 se cierra como
preparación con bloqueo documentado; capacidad/destino/pool/monitor y presupuesto
reales siguen pendientes. Esto no valida submétricas o pool bajo carga. T058 espera
T057/T051/T038 y permiso expreso de carga; este script no las habilita. T059
requiere además aprobar cada escalón. Las pruebas funcionales de concurrencia e
idempotencia son T037 y no se sustituyen por GET de catálogo/sesión.

El perfil separado de loopback tuvo un intento autorizado de 1 VU/10 s,
máximo 20 GET: abortó tras el marcador (1 GET total, 0 medidos, salida k6 108).
No es T058/T059 ni una medición de rendimiento. [Resultado](../../docs/testing/evidencias/sprint2-k6-local.md)
y [consolidación T060](../../docs/testing/evidencias/sprint2-k6.md).
