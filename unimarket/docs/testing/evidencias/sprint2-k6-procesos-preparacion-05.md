# Preparación 05 — identificación de procesos y salida sanitizada

2026-12-02. Una única preparación local, sin k6 ni llamadas de negocio:

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

Se utilizó un envoltorio que conserva únicamente el resultado filtrado en
[JSON separado](sprint2-k6-preparacion-procesos-05.json). No hubo otro intento.
Los resultados anteriores, perfil/timeout HTTP de 2 s y tasks.md permanecen
idénticos según SHA-256. T057 no se convierte en medición aprobada.

## Instrumentación local

- Cada OS hijo workerd recibe un ordinal propio, independiente de reutilizar
  una instancia Miniflare. El rol usa `workers[].config.name` en Miniflare V5.
- Callback exit conserva código numérico o null y señal permitida; callback
  error solo clasifica códigos conocidos. No se serializan objetos Error.
- Los registros persistidos tienen exclusivamente stage, event, role, ordinal,
  exitCode, signal y errorCategory. No contienen mensajes, PID, rutas, argumentos,
  cuerpos, URLs, tiempos ni credenciales. Categorías/señales con lista cerrada.
- Se comprueba que un ordinal no cambie de rol. Una salida con código cero se
  distingue de una salida no cero o señal, pero sigue deteniendo la preparación.
- `--prepare-only` no consulta ni ejecuta el binario k6; excluye las rutas de
  health/Swagger, marcador, catálogo y la rama del generador. El control interno
  de Wrangler/proxy sigue siendo parte de su arranque local, no carga de negocio.

## Verificaciones previas sin red

```powershell
node --test --test-isolation=none tests/worker-lifecycle.test.mjs tests/local-worker-readiness.test.mjs
```

**33 pruebas correctas, cero fallidas, salida 0**. Sintaxis comprobada. Dobles
separados de proxy/aplicación mantienen ordinal, código y señal sin mezclarlos;
dos procesos de una misma instancia también reciben ordinales distintos.
Se verifica filtrado de campos/valores ajenos y que prepare-only no alcance
k6 o llamadas de negocio. No se ejecutaron suites completas anteriores.

## Resultado observado

| Campo | Valor conservado |
|---|---|
| Proceso que terminó | Aplicación Worker, ordinal **2** |
| Etapa / evento | preparation / runtime_exited |
| Código numérico de salida | **null** |
| Señal | **SIGKILL** |
| Categoría del proceso | **process_signaled** |
| Categoría de la preparación | **local_worker_exited** |
| Salida del comando envoltorio | 1; no equivale al código de workerd |
| Proxy | Ordinal 1 observado; había recibido pause, sin ACK de play |
| Perfil k6 / llamadas de negocio | No iniciados |

`exitCode=null` está capturado explícitamente del evento con señal; no se
descartó un código conocido ni se convierte artificialmente en 137 u otro valor.
Se conservaron rol, ordinal y SIGKILL. No hay un código numérico adicional que
recuperar de ese evento. Los temporales propios se retiraron.

Esto identifica qué proceso terminó y el mecanismo de terminación observado.
**No demuestra quién envió SIGKILL, por qué lo hizo, si fue una recarga controlada
o un fallo, ni que sea la causa de los timeouts históricos 1050.** No se repitió
preparación para buscar esos datos ni se aceptó continuar sin el ACK.

No se conectó Supabase, crearon cuentas/fixtures remotos, ejecutaron SQL,
migraciones, F03, push o despliegues. T034/RLS/integración real siguen pendientes.
