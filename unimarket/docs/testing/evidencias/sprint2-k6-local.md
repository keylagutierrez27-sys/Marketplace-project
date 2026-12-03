# k6 nativo — intento acotado del Worker local

2026-12-02. Autorización: instalar k6 oficial, 1 VU/10 segundos, máximo **20 GET
en total**, producto sintético, exclusivamente loopback. Se ejecutó **una vez**
`npm run measure:worker:local`; npm salió 1 y k6 salió **108**. Resultado
[numérico sanitizado](sprint2-k6-local.json). **Medición bloqueada; no aprobada.**

## Herramienta y preparación comprobadas

k6 **2.4.0**, Windows amd64, instalado en `.tools/k6/2.4.0/k6.exe`, fuera de Git
y sin cambiar PATH global. Fuente: [release oficial Grafana](https://github.com/grafana/k6/releases/tag/v2.4.0).
Versión, URLs y hashes fijados en [manifest](../../../tools/k6/version.json).
Se verificaron el archivo de checksums oficial, el ZIP y el ejecutable.
`scripts/install-k6-local.ps1` se ejecutó por autorización expresa; los comandos
de comprobación/medición nunca descargan herramientas. El primer intento de
descarga falló sin causa recuperable; el posterior completó todas las verificaciones.

`npm run check:k6:worker-local`: salida 0, native_tool_available/version 2.4.0.
Se corrigió la detección del nombre Windows `k6.exe`.
`node scripts/inspect-k6-offline.mjs`: salida 0; ambos perfiles inspeccionados
nativamente, sin VUs/HTTP/archivos privados. El primer inspect abortó con 107
porque inspect no incorpora el entorno por defecto; se corrigió usando
`--include-system-env-vars` sobre un entorno mínimo exclusivamente sintético.
El resumen del run fija `--new-machine-readable-summary=false`; no se asume el
formato antiguo por defecto en k6 2.4.0.

Revisiones SHA-256 de los perfiles inspeccionados:

| Archivo | SHA-256 |
|---|---|
| catalog.k6.js | d24b8edd599a9425febca6883134eac421a8706dd8fa45bf2c626529dc5a3628 |
| profile.mjs | 60823628ee09361e72a64f7911b15c5f4dbb3b10109007be4ced1bc161b65e9e |
| worker-local.k6.js | 373ee7f52e675d6c8e0d6ebbaee5f8e1ecd95180d925780fd0cdd9712e298ef2 |

## Alcance efectivo y resultado

Wrangler **4.170.0** inició workerd en un puerto literal 127.0.0.1. La preparación
de readiness usó únicamente su mensaje local de arranque: **cero GET de health
o preflights técnicos**. No se repitieron los 19 controles técnicos ya aprobados.
El perfil reserva un GET al marcador y como máximo 19 al catálogo (10 s,
constant-vus=1, pacing 0,5 s, sin redirecciones, timeout 2 s).

El resumen observó **1 GET total, 0 GET medidos, 0 VU activos observados y máximo
1 VU reservado**. k6 abortó durante setup: la ventana de diez segundos configurada
no llegó a ejecutarse. No se conservó status HTTP/código de transporte del marcador;
**la causa concreta no puede concluirse del resumen filtrado**. No atribuirlo a
TLS, timeout, DTO, Supabase o falta de rendimiento sin más evidencia.
Los ceros de percentiles/checks sin muestras no son latencia cero ni éxito.
No hay RPS, p50/p95/p99 o capacidad válidos para el catálogo.

Se detuvo el árbol de procesos propio y se retiraron sus temporales. Sin reintento
de carga. Se añadió clasificación local de setup abortado y validación del
presupuesto a partir del resumen para futuras ejecuciones; **esa clasificación
no es una segunda ejecución**. Pruebas offline afectadas: **7 correctas, 0 fallidas,
salida 0** (`npm run test:worker-load:preparation`). Sintaxis del arnés/inspector:
salida 0. Binario comprobado como ignorado por Git.

## Límites y siguiente diagnóstico

El Worker usa Express/casos de uso/SDK reales, pero transporte Supabase
**sustituido en memoria** y un producto sintético. No se conecta al proyecto,
no hay cuentas, SQL, Auth real, RLS, PostgreSQL, CDN ni red cloud en la medición.
No representa T058/T059, CQ-04/ESC-04, 500/2000 VU o 10000 cuentas.
CPU/RAM no medidas. La máquina Windows ejecuta generador y Worker juntos.

Antes de otro intento, preparar diagnóstico numérico de setup (status HTTP y
código k6 de transporte, sin cuerpos/logs), o aislar el marcador en una prueba
puntual local. No repetir la carga para adivinar la causa. No se hizo ese nuevo
diagnóstico aquí. T034/F03/corrida, integración real, CI y despliegue sin cambios.

Revisión posterior, solo con dobles: [diagnóstico offline de setup](sprint2-k6-setup-diagnostico.md).
14 comprobaciones correctas; sin repetir k6/HTTP. No recupera el status histórico
ni confirma una causa de transporte. Perfil y resultado histórico intactos;
instrumentación propuesta todavía sin aplicar.
