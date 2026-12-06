# Plan de carga, sin resultado ejecutado

Estado: pendiente. Este archivo no acredita 2.000 VUs ni latencia/error medidos.

El script tests/load/unimarket-load.k6.js escala 50/100/250/500/1000/1500/2000 VUs con rampas de dos minutos y mesetas de tres; descenso de dos minutos. Consulta exclusivamente GET de catálogo, sin sesión ni escrituras. Umbrales: p95 <300 ms, error <1 %. No prueba operaciones transaccionales.

Antes de ejecutar: confirmar privadamente dominio de Desarrollo, capacidad del generador, límites/costes del proveedor y autorización de carga. UNIMARKET_LOAD_BASE_URL debe terminar en /api/v1; UNIMARKET_LOAD_APPROVED=development-only es un interlock, no prueba identidad del proyecto. No ejecutar contra producción. No se instalaron ni ejecutaron k6 ni cargas en esta continuación.

Ejecución por operador autorizado: k6 run --summary-export resultado.json tests/load/unimarket-load.k6.js. Registrar versión k6, commit, destino sin secretos, hardware, fechas, VUs realmente alcanzados, iteraciones, checks, errores, p95 y salida. Una ejecución interrumpida o con generador saturado no acredita el objetivo.
