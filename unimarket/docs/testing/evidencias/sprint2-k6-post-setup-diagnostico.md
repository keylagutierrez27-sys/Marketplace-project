# Intento 02 — revisión de abortos y diagnóstico posterior al setup

2026-12-02. Revisión exclusivamente local. No se ejecutó k6, Wrangler, HTTP,
SQL ni conexiones. Sin .env/credenciales, cambios de estado o nuevas métricas.
El [intento 02](sprint2-k6-local-intento-02.json), su informe/diff, el intento
anterior y tasks.md se conservan íntegros. **Salida histórica 108**, sin aprobación
de rendimiento o cambios a T057/T034/F03/corrida.

## Inventario del código exacto del intento 02

Se revisaron todas las llamadas `exec.test.abort()` del perfil y su
[diff histórico](sprint2-k6-diagnostico-intento-02.diff). No hay otra llamada
independiente a `test.abort()` ni un aborto equivalente en el lanzador/filtro.
Las líneas eliminadas del diff son antecedentes, no rutas ejecutables adicionales.

| Fase | Llamadas activas del intento 02 y condición |
|---|---|
| Setup: transporte | Excepción del GET; respuesta ausente/status 0; error_code con status 200 (tres llamadas) |
| Setup: HTTP | Status distinto de 200 |
| Setup: JSON | Excepción al decodificar JSON |
| Setup: contrato | scope/provider/rlsVerified/syntheticProducts inesperados |
| Iteración: comprobante | setupData.localFixtureValidated distinto de true, antes de GET |
| Iteración: presupuesto | VU ID distinto de 1, más de un VU activo o ventana superior a 11000 ms, antes de GET |
| Iteración: respuesta | `!valid`, después de `check(valid)`: status distinto de 200, JSON inválido, no-store ausente o DTO inesperado. Mensaje `local_contract_failed` |

Total: seis llamadas de setup y tres posteriores. El máximo de 19 GET medidos
no aborta: duerme y retorna, por lo que no explica salida 108.

## Condición encontrada y límites

El resumen histórico tiene marker_validated/HTTP 200, dos GET medidos y checks
50% aprobados. En el código exacto **el único check de lectura** se registra
inmediatamente antes de `if(!valid) exec.test.abort(...)`. Las guardas anteriores
al GET no registran checks fallidos. Por ello la rama de aborto identificable
es **local_contract_failed**, en la lectura cuyo check falló. Con un VU y aborto
inmediato, la secuencia es compatible con primer listado válido y segundo
listado inválido; ambas primeras selecciones son listado, no detalle.

El 50% de http_req_failed indica además una respuesta HTTP no esperada o fallo
de transporte entre las dos muestras; un DTO/cabecera defectuosos con status 200,
por sí solos, no explican esa métrica. No se conservaron status/error_code, de
modo que **no se decide entre transporte y HTTP ni se afirma timeout** por un
máximo cercano a dos segundos. No se inventa cuál subcondición de valid falló.

## Cambio local de diagnóstico implementado

Se sustituye el mensaje común por categorías cerradas:

- read_transport_error: excepción/status 0/respuesta ausente/error_code con 200.
- read_http_status: status distinto de 200; prevalece sobre su error_code HTTP.
- read_invalid_json, read_cache_policy_mismatch y read_payload_mismatch.
- setup_validation_required, vu_identity_invalid, active_vu_limit y
  execution_window_exceeded para las guardas previas al GET.
- read_validated únicamente para lectura que supera los controles.

Gauges fijas retienen solo código de categoría, status numérico y error_code
numérico acotado. Resumen y lanzador filtran esos valores; no guardan errores
completos, cuerpos, headers, destinos o credenciales. Un rechazo registra un
check fallido, aborta y retorna, sin dormir ni reintentar. Se conserva el perfil
de 1 VU/10 s, máximo 20 GET (1+19), timeout 2 s y redirects=0.

El filtro también reconoce guardas antes del primer GET; no presupone que cero
GET medidos significa fallo del marcador. Si el setup fue válido pero no existe
diagnóstico posterior, devuelve local_k6_post_setup_aborted, sin inventar causa.
Estos cambios no se aplican retroactivamente a la evidencia histórica.

## Pruebas y revisión

```powershell
node --test --test-isolation=none tests/local-worker-setup-diagnostic.test.mjs tests/local-worker-load.test.mjs
node --check tests/load/worker-local.k6.js
node --check scripts/check-wrangler-local.mjs
```

Resultado final: **37 correctas, cero fallidas, salida 0**; sintaxis correcta.
Se usan VM y dobles sin fetch/process/require o clientes HTTP reales expuestos.
Una respuesta válida seguida de status 0/error_code 1050 reproduce el check
fallido y produce read_transport_error; **1050 es exclusivamente un dato
sintético de la prueba, no el código histórico**. Otros dobles cubren HTTP 500,
JSON inválido, no-store incorrecto y DTO inesperado, con categorías distintas.
Cada secuencia produce solo tres invocaciones al doble (marcador + dos lecturas),
checks true/false y ningún retry; son aserciones de control, no muestras k6.

También se comprueban las guardas previas al GET con cero llamadas/checks,
retorno seguro si abort no lanza, filtrado de códigos ajenos/no numéricos y
ausencia de mensajes/cuerpos/URLs sintéticos en el resumen. Se revisó el diff
actual y se verificaron hashes históricos/tasks.md contra la copia previa.

[Diff de esta revisión](sprint2-k6-post-setup-diagnostico.diff).
No se ha probado esta instrumentación en el runtime nativo ni se ha corregido
un fallo del servicio cuya subcausa todavía no se conoce. El siguiente intento
de carga requiere una instrucción posterior; no se inicia automáticamente.
