# k6 local — diagnóstico implementado y segundo intento histórico

2026-12-02. Se conserva íntegra la [evidencia anterior](sprint2-k6-local.json):
108 durante setup, un GET y cero medidos. Esta es **una nueva ejecución autorizada**,
sin reintentos dentro de la intervención. No se cambia tasks.md ni el estado T057.
T057 no se convierte en medición aprobada; T034/RLS/integración Supabase/CI intactas.

## Corrección y revisión previa sin red

- Categorías separadas de transporte, status HTTP, JSON inválido y contrato
  inesperado. Un error_code asociado a HTTP 500 se clasifica como HTTP;
  no se confunde automáticamente con un fallo de transporte.
- Gauges numéricas para categoría fija, status y código de transporte. El
  resumen/lanzador solo conservan números finitos y categorías permitidas;
  sin cuerpo, mensajes de proveedor, URLs o logs completos.
- Setup válido devuelve un comprobante; default lo exige antes de cualquier
  GET. Si falta o falla setup, aborta y retorna aun si un doble de abort retorna.
- Presupuesto sin cambios: 1 VU/10 s, pacing 0,5 s, máximo 20 GET total
  (un marcador + hasta 19 medidos); sin redirects, retries o destino alternativo.

Comando previo:

```powershell
node --test --test-isolation=none tests/local-worker-setup-diagnostic.test.mjs tests/local-worker-load.test.mjs
```

**23 correctas, cero fallidas, salida 0**, sin red. Sintaxis de perfil y arnés:
salida 0. Se revisó el diff contra copias locales previas a editar; los hashes
de tasks.md y tres archivos de evidencia histórica seguían idénticos.
Destino revisado: literal 127.0.0.1 y puerto asignado localmente, Wrangler --local;
entorno mínimo, telemetría desactivada, transport Supabase solo en memoria.
No se repitieron suites completas ni inspecciones nativas anteriores.

## Único run de esta intervención

```powershell
npm run measure:worker:local
```

[Resultado sanitizado](sprint2-k6-local-intento-02.json). k6 2.4.0 / Wrangler
4.170.0. El marcador pasó: **marker_validated, HTTP 200, transportCode=0**.
La carga inició y después abortó: **salida k6 108 / npm 1**.

| Dato realmente producido | Resultado |
|---|---|
| GET totales | 3: un marcador y dos medidos |
| VU máximo observado | 1 |
| Duración informada por k6 | 2637,1024 ms; no completó los 10 s configurados |
| Fallos HTTP / checks aprobados | 50% / 50% de dos lecturas medidas |
| p50 / p95 / p99 medidos | 1023,5011 / 1902,66808 / 1980,816256 ms |
| Rate de GET medidos informado por k6 | 0,7584081679952966 solicitudes/s |
| Temporales/procesos propios | Retirados por el arnés |

Son métricas del subgrupo scope:local-worker, **dos muestras incluyendo una
petición fallida**, no resultados de diez segundos sostenidos ni un SLA.
La duración es el campo testRunDurationMs del resumen k6; no se presenta como
tiempo exclusivo del catálogo. El rate es el agregado que produjo k6, no un
cálculo sobre diez segundos ni capacidad extrapolada.

La instrumentación localiza el nuevo bloqueo **después de setup**, en la lectura
medida/validación de contrato. Su status/código de transporte no se instrumentaron
en este alcance; no inferir timeout solo porque el máximo ronda dos segundos.
La causa del intento anterior tampoco puede reconstruirse desde este éxito de setup.
No se efectuó ningún segundo run ni corrección posterior para forzar éxito.

Sin Supabase u otro destino remoto, SQL, migraciones, cuentas, F03, limpieza de
fixtures remotos, push o despliegue. El Worker usa código real y proveedor
sustituido en memoria; no acredita PostgreSQL, Auth real, RLS o capacidad productiva.
