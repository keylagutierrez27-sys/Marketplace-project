# Diagnóstico k6 del Worker local — distinto de T058/T059

2026-12-02. **k6 2.4.0 instalado; intento abortado en setup.** Release oficial,
versión y hashes en `tools/k6/version.json`; binario `.tools/k6/2.4.0/k6.exe`
ignorado por Git, sin PATH global. Un GET total, cero medidos, salida k6 108.
No hay percentiles/RPS válidos ni causa HTTP recuperable del resumen filtrado.
[Evidencia](../../docs/testing/evidencias/sprint2-k6-local.md).

## Comandos

```powershell
npm run test:worker-load:preparation
npm run check:k6:worker-local
```

El segundo verifica versión y hash sin iniciar Worker/HTTP o descargar nada.
Si falta herramienta se detiene como local_k6_missing (Node 2; npm puede
normalizarlo a 1). La instalación es un paso explícito separado autorizado,
`pwsh -NoProfile -File scripts/install-k6-local.ps1`; no usar npx.

Para comprobar solo el servidor/dataset de laboratorio con Wrangler ya instalado:

```powershell
npm run build:worker
npm run check:worker:measurement
```

Arranca un Worker local temporal con SDK/adaptadores/casos reales y proveedor
Supabase sustituido en memoria; un producto sintético, cero cuentas reales o SQL.
Comprueba marcador y DTO/lista/detalle, no ejecuta k6 ni mide carga. Se retira todo
lo temporal al terminar. El proveedor simulado está excluido del bundle publicable.

Comando de medición (no repetir el intento fallido sin revisar su diagnóstico):

```powershell
npm run measure:worker:local
```

Primero comprueba existencia/versión, después arranca su propia fixture Wrangler
en un puerto loopback asignado. No necesita URL, JWT o secreto del operador y
no admite argumentos de destino, VUs, duración o salida externa. El runtime
nativo/flags se inspeccionaron con `node scripts/inspect-k6-offline.mjs`, sin
HTTP/VUs. El run usa resumen legacy explícito para el formato numérico revisado;
un error no habilita carga remota, cambios o fallback.

## Perfil fijo, pequeño y no remoto

| Propiedad | Perfil configurado; no representa una medición aprobada |
|---|---|
| Destino | Solo http://127.0.0.1:puerto/api/v1, puerto 1024–65535, sin credenciales/query/fragmento |
| Fixture | Marcador synthetic-worker-local y producto conocido, proveedor en memoria; no base real |
| Ejecutor | constant-vus, 1 VU, 10 s, gracefulStop 2 s |
| Pacing/presupuesto | 0,5 s; máximo 20 GET TOTAL: 1 marcador + hasta 19 medidos; readiness por log, sin HTTP técnico adicional |
| Mezcla | 4 listas/1 detalle por ciclo; reportar conteos reales, no una proporción teórica en muestras incompletas |
| Seguridad | Solo GET, redirects=0, timeout 2 s; sin JWT, claves, login, POST, cuentas o SQL |
| Abortos | Fixture/DTO/no-store inesperados, más de 1 VU o ventana modificada; no continuar con otro origen |
| Salida | Solo métricas numéricas locales: conteos, errores/checks, mediana, p95/p99/min/max; sin URL, cuerpos, cabeceras o logs completos |

La fixture exige loopback y binding sintético; no funciona como entrada cloud.
El perfil valida el marcador antes de la ventana cronometrada, fija objetivo
literal y rechaza salidas cloud/proxies/debug/exports por entorno. El lanzador
usa entorno mínimo, homes/configuración temporales y métricas de uso desactivadas.
Los temporales son propios, ajenos al manifiesto/checkpoint/lock de T034.

La sesión k6 futura mide únicamente el cliente HTTP, Wrangler/workerd/Express/SDK
y el doble en memoria. **No mide Supabase/PostgreSQL/RLS, red cloud, CDN o seguridad
de usuarios**. No certifica CQ-04, 500/2000 VU, 10 000 cuentas ni capacidad productiva.
No cierra T034, T058/T059, T054, integración real o CI. T057 cierra preparación y
T060 consolida el bloqueo; no son certificaciones de rendimiento. El perfil remoto existente
catalog.k6.js y sus dependencias/autorizaciones se conservan sin cambios.

## Evidencia local disponible

Siete pruebas offline de política/detección/DTO/lanzador visible, filtrado y
presupuesto; inspect nativo de ambos perfiles, salida 0. El intento no alcanzó
la ventana de diez segundos ni sus checks. Consultar
[evidencia de preparación histórica](../../docs/testing/evidencias/sprint2-demo-medicion-local.md)
y [resultado actual](../../docs/testing/evidencias/sprint2-k6-local.md).
