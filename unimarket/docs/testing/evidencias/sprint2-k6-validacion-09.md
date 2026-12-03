# Preparación 09 — ACK inicial sin reemplazo; carga no iniciada

2026-12-03. Se ejecutó una sola vez:

```powershell
node scripts/check-wrangler-local.mjs --prepare-only
```

[Salida sanitizada del arnés](sprint2-k6-validacion-09-preparacion.json) y
[evaluación de la puerta solicitada](sprint2-k6-validacion-09-puerta.json).

## Revisión y resultado

Antes de ejecutar, el diff de pre-ACK coincidió exactamente con los archivos
actuales. Coincidieron los hashes fijados de dependencias y del ejecutable local
k6 2.4.0, sin ejecutarlo ni descargar nada. Las 78 pruebas offline ya aprobadas
no se repitieron porque no hubo cambios de código.

La preparación devolvió **salida 0**, prepared-no-load. Se observaron:

- Un único evento bundle_callback, usado para construir la aplicación.
- Proxy ordinal 1 y aplicación ordinal 2, generación 0, observados vivos antes
  del cierre propio del arnés.
- runtime_ready, Ready de Wrangler, play_requested y play_acknowledged de
  generación 0. El observador solo emite esa confirmación tras HTTP 204 interno,
  época vigente y runtime vigente vivo.
- **Cero reemplazos y cero llamadas setOptions observadas**. No hubo
  update_started ni update_completed. No se generó un bundle artificial ni se
  forzó una actualización para hacer pasar la condición.

La guarda ordinaria del arnés aceptó este arranque sin reemplazo. Sin embargo,
la autorización de carga requería confirmar específicamente el reemplazo único
pre-ACK y la finalización de setOptions. Esos hechos **no quedaron observados**,
por lo que la evaluación adicional se detuvo como
required_initial_replacement_not_observed. Esta categoría pertenece a la revisión
del resultado, no se atribuye falsamente al código de salida del arnés.

## Alcance final

No se inició k6 ni hubo marcador, lecturas de catálogo o llamadas de negocio.
Solo hubo control interno local de Wrangler/proxy, con proveedor simulado.
No se contactó Supabase ni ningún servicio remoto. No hay métricas nuevas.
Los temporales propios se retiraron; el cierre de Wrangler con código 1 aparece
en fase cleanup y no cambia la salida 0 del comando de preparación.

No se reintentó la preparación ni se inició una segunda ejecución para intentar
obtener el reemplazo. No se modificó código, timeout, perfil, umbrales ni tareas.
Los hashes de scripts, pruebas, perfil, pins, tasks.md y todas las evidencias
históricas incluidas en la instantánea coincidieron después. El diff de este
trabajo añade únicamente los dos JSON y este informe; conserva los intentos
anteriores. T057 no se declara medición completada, y T034/F03 no cambian.

La ruta de reemplazo continúa cubierta por pruebas offline, pero no ha sido
demostrada en esta preparación real. Una eventual decisión de aceptar también
un arranque válido sin reemplazo para la carga requiere aclarar esa condición;
no se asumió como autorización en esta ejecución.
