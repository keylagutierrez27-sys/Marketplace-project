# Diagnóstico offline del setup k6 — propuesta antes de corregir el perfil

2026-12-02. No se ejecutó k6, Wrangler, listener, HTTP o conexión remota.
No se leyó .env ni credenciales. Perfil, lanzador, tasks.md y
[resultado histórico](sprint2-k6-local.json) sin cambios: salida **108**,
un GET total, cero medidos. No se transforma el intento en éxito.

## Paso localizado y límite de la causa

En `tests/load/worker-local.k6.js`, setup:

1. Construye correctamente `http://127.0.0.1:puerto/__local-measurement`.
2. Envía un GET sin redirects y con timeout 2 s.
3. Intenta `response.json()`; el catch descarta cualquier error.
4. Un único if reúne status distinto de 200, JSON ausente/inválido y campos
   scope/provider/rlsVerified/syntheticProducts discrepantes. Todos producen
   `exec.test.abort('LOCAL_K6_STOP: unexpected_local_fixture')`.

El historial localiza el aborto en setup, tras su único GET y antes de iterar.
**No permite identificar cuál de esas condiciones falló**: status y código de
transporte no se conservaron. El catch silencioso y el mensaje común son un
defecto de observabilidad comprobado, no prueba de timeout o HTTP 500. El mensaje
de readiness de Wrangler tampoco demuestra la respuesta HTTP del marcador.

La fixture real, ejecutada directamente en VM con su proveedor en memoria,
devuelve 200 y los campos/valores esperados; prepara exactamente un producto
y ninguna solicitud. El caso válido también supera setup en el perfil con
dobles. **No se encontró un fallo determinista de URL o contrato que explique
la corrida histórica.** No extrapolar la VM al transporte de Wrangler/k6.

## Comprobaciones ejecutadas

```powershell
node --test --test-isolation=none tests/local-worker-setup-diagnostic.test.mjs
```

**14 correctas, 0 fallidas, salida 0**. Códigos reales de perfil/política/fixture
y proveedor cargados en VM; módulos HTTP/k6 sustituidos por objetos en memoria.
No se exponen fetch/process/require. Request/Response solo manipulan objetos;
no se envían peticiones. No son métricas HTTP ni rendimiento nuevo.

- Configuración inválida: cero invocaciones al doble, incluso del marcador.
- Status simulado 0/500/503, JSON inválido/nulo o cada campo discrepante:
  un marcador simulado, aborto y cero invocaciones de catálogo.
- Excepción del transporte simulado: sin reintento ni iteraciones.
- Marcador válido: setup termina y la siguiente lectura simulada es el listado.
- Fixture real: marcador válido, un producto en memoria, ninguna solicitud.
- JSON histórico íntegro, incluida salida 108 y valores desconocidos null.

**Garantía precisa:** un setup fallido después del GET del marcador no hace
cero peticiones; hizo una de preparación. El ciclo simulado aborta sin lecturas
de carga posteriores. El doble de abort lanza una excepción; no vuelve a validar
el planificador nativo de k6. El histórico observó cero GET medidos, no cero totales.

## Corrección propuesta — no aplicada al perfil ni al lanzador

1. Separar transporte, status HTTP, parseo JSON y contrato. Usar categorías
   cerradas: marker_transport_error, marker_http_status, marker_invalid_json,
   marker_contract_mismatch y marker_validated. Clasificar transporte antes de JSON.
2. Conservar solo etapa/categoría y status/error_code numéricos en métricas de
   setup permitidas por handleSummary y el filtro del lanzador. No conservar
   response.error, cuerpos, URL, headers, stderr o logs completos.
3. Devolver un token de validación de setup y exigirlo al principio de default,
   antes de cualquier GET. Si falta, abortar y retornar. Probar que incluso una
   llamada directa a la iteración sin setup válido hace cero peticiones.
4. Mantener 1 VU/10 s y máximo 20 GET (1+19), sin retries/fallback. No aumentar
   timeout o añadir sleeps/preflights para ocultar una causa desconocida.
5. Probar categorías, filtrado y bloqueo explícito con dobles antes de otro
   intento. Solo una ejecución posterior revisada podría determinar la causa
   HTTP/transport concreta; no se ha ejecutado ni propuesto repetirla ahora.

Esta propuesta corrige observabilidad y añade defensa local; no promete reparar
un fallo del servicio todavía desconocido. T057 sigue completa como preparación,
no medición; T060 informa bloqueo. T034/F03/corrida y puertas sin cambios. No se
ejecutaron suites anteriores, SQL o acciones remotas.
