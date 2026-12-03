# T057 — preparación local de k6

## Estado vigente — 2026-12-02

**T057 completa como preparación**, no como prueba de rendimiento. Dependencias
T044/T056/T069 completas. k6 **2.4.0** oficial instalado localmente y fijado por
versión/SHA-256; `npm run check:k6:worker-local` salida 0. Inspección nativa
`node scripts/inspect-k6-offline.mjs` salida 0 para ambos perfiles, sin VUs/HTTP
o archivos privados. Las nueve pruebas anteriores del perfil no se repitieron.
Las siete pruebas de guardas locales modificadas pasaron.

El script/perfil, dataset propuesto, escalado y bloqueos de capacidad/destino
de las secciones históricas se conservan. El criterio de T057 pide documentar
**aprobación o bloqueo** antes de cargar: se registra **bloqueo** de capacidad,
pool, monitor, presupuesto y destino real; no se inventa aprobación. T058 sigue
bloqueada además por T051/T038 y autorización específica para Supabase.
Native inspect valida parsing/opciones/imports, no comportamiento del pool o
submétricas bajo carga. El intento autorizado del perfil separado de loopback
abortó en setup: [resultado y límites](sprint2-k6-local.md).

## Historial — estado previo de 2026-11-27, superado solo en preparación

2026-11-27. **T057 parcial, sin marcar completa.** Dependencias comprobadas en
tasks.md: T044, T056 y T069 completas. No depende de aplicar T034 para preparar
el perfil, pero ninguna carga queda habilitada con las puertas remotas pendientes.
Solo se realizó trabajo local; no se repite T069 ni se cambia la migración.

Fuentes: [perfil de plan.md](../../../specs/002-first-delivery/plan.md),
[contrato HTTP](../../../specs/002-first-delivery/contracts/http.md),
[spec](../../../specs/002-first-delivery/spec.md),
[T056/calidad](sprint2-calidad.md) y tareas T057–T060.
Traza conservada: C8; ACC-07/08/20 y ACC-S2-11;
RF-10→HU-06→CA-10, RF-06→HU-03→CA-06, RF-22→HU-13→CA-22,
RF-32→HU-17→CA-32; AC-06/ESC-04/CQ-04. Preparar herramientas no cierra sus CA.

## Artefactos y criterios preparados

| Criterio T057 | Trabajo local realmente completado | Límite o pendiente |
|---|---|---|
| Script y executor | [catalog.k6.js](../../../tests/load/catalog.k6.js) y [profile.mjs](../../../tests/load/profile.mjs): smoke 1 VU/30 s, 5 VU/60 s; progressive ramping-vus desde 0, niveles 50/100/250/500/1000/1500/2000, rampa 60 s/sostén 120 s, descenso 60 s y gracia 30 s. | Calendario preparado; no se ejecutó k6 ni se aprobaron escalones. |
| Pacing y lecturas | Un GET/iteración y sleep(1); catálogo 80/20 listado/detalle dentro de la porción pública. Propuesta total 72% listado, 18% detalle y 10% GET /session existente. No bearer en GET público, no rutas nuevas, escrituras, login/refresh durante carga o /health como benchmark. | Mezcla explícitamente propuesta, no aprobada o medida. JWT en los GET públicos no prueba caché autenticada; T054 conserva esa validación. |
| Pool JWT por proceso | SharedArray previsto, sujetos distintos, issuer/rol/expiración revisados en memoria, límites 1–10 tokens y 16000 caracteres ASCII de pool+IDs. Reutilización exige aprobación. Setup comprueba identidad/habilitación por API antes de carga. | Sin tokens reales. Claims no verifican firma; esa verificación depende de la API. SharedArray/memoria/vigencia real requieren runtime/version y operador. |
| Métricas/etapa | Submétricas p50/med, p95/p99, errores/checks/conteos, VUs observados y contadores por ruta; comparación p95<300 ms solo catálogo/hold_500 con muestras. Resumen de campos permitidos. | No verificado en k6. Thresholds centinela no acreditan etapas sin muestras. RPS por etapa requiere tiempo observado, no rate global del contador. |
| Guardas | Sin destino por defecto; coincidencia privada de proyecto/API, development, aprobaciones, tareas remotas, no redirects/TLS inseguro, cuota GET por VU, 429/acceso/contrato abortan; errores >=5% tras 30 s. | Igualdad de variables no prueba configuración remota. CPU/RAM >=85% durante 30 s y costo/límites precisan monitor externo; no se automatizó ese control. |
| Presupuesto | MAX_REQUESTS obligatorio por proceso incluye setup; reparto conservador entre VUs limita GET del script. Cota temporal documentada: aproximadamente 2,7 millones potenciales a 2000 VU. | Sin presupuesto/capacidad real aprobados, cuota verificada ni cotización; estimación de proveedor no es límite duro. |
| Dataset 10000 cuentas | [README](../../../tests/load/README.md): propuesta 8000 habilitadas/1000 deshabilitadas/1000 sin membresía y productos visibles/ocultos/de dueño deshabilitado; preparación/limpieza separadas. | Solo diseño; no se crearon cuentas/fixtures/dataset/seed. Cantidades pendientes de aprobación; pool, población y VUs distintos. |
| Escalado | Medir consultas/índices T051, recursos API/generador y cuotas Supabase; revisar presupuesto antes de ampliar. | No demuestra 500 concurrentes, 2000 VU o capacidad para 10000 cuentas; se conserva monolito y PostgreSQL. |

## Herramienta y versión — bloqueo explícito

Comprobación local: `Get-Command k6 -CommandType Application` no encontró k6
en el PATH (`K6_LOCAL_NOT_AVAILABLE`). No se ejecutó k6, instaló binario,
descargó paquete ni consultó un proveedor. **Versión exacta sin fijar y
compatibilidad nativa pendiente**, no inferida de la versión Node.

El modo UNIMARKET_K6_OFFLINE_INSPECT=1 prepara una futura inspección nativa sin
cerrar puertas artificialmente, credenciales, proyecto o dataset. setup/default
abortan siempre antes de HTTP. Se probó esta propiedad con dobles, no con k6.
Cuando exista el binario, revisar localmente versión, configuración limpia,
imports/opciones/SharedArray/execution/encoding/metrics, inspección offline y
filtrado/telemetría antes de carga. No ejecutar un smoke para probar compatibilidad.

## Verificaciones ejecutadas, sin conexiones

```text
node --check tests/load/catalog.k6.js
node --test --test-isolation=none --test-reporter=spec tests/load-profile.test.mjs
```

Resultado final: **sintaxis salida 0; 9 pruebas correctas, 0 fallidas, salida 0**.
[Pruebas offline](../../../tests/load-profile.test.mjs): lógica pura y entrada
real k6 cargada con módulos sustituidos en memoria. No importan cliente HTTP
real, abren listener o envían peticiones. Los valores de prueba son ficticios,
no cuentas, tokens o productos reales ni archivos de datos para ejecutar carga.

Cobertura observada:

1. Ausencia de aprobación/configuración y cualquier puerta pendiente bloquean.
2. Referencia/URL/JWT discrepante, expirado, privilegiado o pool excesivo genera
   error por nombre/categoría sin imprimir los valores.
3. Calendarios, niveles aprobados y vigencia para la ventana completa.
4. Mezcla 36/9/5 por 50 selecciones, sin JWT público, sin rutas extra ni exceso
   del presupuesto conservador por VU.
5. DTO público exacto y sesión propia/habilitada; campos privados rechazados.
6. Montaje simulado: puerta pendiente hace cero llamadas; GET/pacing/bearer
   privado usan los parámetros esperados.
7. Abortos por cuota/perfil/429/contrato sin retry; resumen no filtra tokens,
   referencias, sujetos, IDs de producto o campos arbitrarios.
8. Opciones/threshold de catálogo a 500 y ausencia de imports HTTP/CDN y métodos
   de escritura en el script preparado.
9. Modo inspect sin gates/secretos, pero setup/default abortan y producen cero
   llamadas; el resumen no declara VUs o identidades aprobados.

No se probó rendimiento, conectividad, Auth, RLS, capacidad o comportamiento real
de k6. Sin SQL/dry-run, API/HTTP real, creación de datos o limpieza; sin lectura
de `.env`, `!.env.example` o credenciales. Fuentes RF/HU/CA, backlog, arquitectura,
aplicación comercial y migración sin cambios.

## Criterios pendientes y siguiente dependencia

- Obtener y fijar versión local compatible de k6 y validar nativamente modo
  offline, opciones y salida. No hay permiso implícito para descargarlo ahora.
- Aprobar mezcla, perfiles, reutilización del pool, límites de memoria/SO,
  generador, API, cuota/costo Supabase, observador y parada por recursos.
- Confirmar destinos/configuración reales privadamente y registrar decisiones
  de capacidad; aprobar pool/manifiesto de datos sintéticos en intervención
  separada, con lecturas y limpieza delimitadas. Aplicación no autoriza carga.
- T058 espera T057/T051/T038 y permiso expreso de smoke. T034/T035/T036/T037
  conservan su cadena funcional; no se omiten por existir este script.

**T057 sigue pendiente/parcial; conteo conservado 49/69.** No se inicia T058.
La siguiente tarea independiente que permite trabajo técnico local es T062
(bindings/recorrido de API en workerd, con sus límites); no se ejecuta aquí.
T063 conserva preparación local parcial y dependencias externas.
