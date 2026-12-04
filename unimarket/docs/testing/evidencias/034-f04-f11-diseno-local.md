# T034 — evidencia de diseño local del suplemento F04–F11

2026-12-03. Solo diseño, sin implementación de un ejecutor remoto ni ejecución
de casos. [Diseño](../t034-f04-f11-diseno.md) y
[contrato descriptivo](../t034-f04-f11-diseno.json).

Se define expediente privado separado para P_N/R_N y decisiones de R_A/R_R,
intenciones durables antes de HTTP, presupuesto total máximo 5 productos/4
solicitudes, snapshots, parada ante incertidumbre y ausencia de reintentos,
aprovisionamiento o limpieza. No importa ni reanuda el journal original. La
limpieza futura tendrá que revisar la unión de IDs padre/suplemento, sin fusionar
el suplemento escribiendo el padre ni usar el manifiesto antiguo incompleto.

JWT previo D: no recuperable, no persistido. Un login nuevo no demuestra aquel
escenario; perfil íntegro bloqueado antes de login/red. Un perfil parcial con
sesiones actuales es solo una alternativa de diseño pendiente de revisión de
alcance, no cobertura aprobada ni T034 completa. No se habilita operación.

## Comprobación realmente realizada

Lectura/validación local del JSON y enlaces, salida 0:

- status=design_only_not_implemented, entrypoint=null y ambas puertas false.
- O01–O26 únicos y ordenados: **26 pruebas planificadas, cero ejecutadas**.
- Cada F04–F11 y cada G01–G16 tiene cobertura propuesta en la matriz.
- Presupuestos 4+1=5 productos y 3+1=4 solicitudes; lock padre nunca liberado.
- Enlaces del diseño válidos; 50 hashes del contrato por fases coincidentes y
  remoteExecutionReady=false. No se volvió a ejecutar CheckOnly ni la suite de
  fases, que ya pasaron en la revisión de línea base sin cambios de su código.

No son 26 pruebas de comportamiento pasadas. No se instanció un transporte,
motor SQL, cuenta, fixture, journal o expediente de ejecución. No se inspeccionaron
archivos de la corrida ni secretos. T034 pendiente, 52/69; F03 failed histórico
y resultado catálogo aislado separados, sin alterar sus JSON o estados.

## Copia de integración

El alcance incluye actualizar la copia local de revisión Marketplace-project con
la línea base revisada, esta documentación y su diff/inventario. No se configura CI, no se
modifica documentación original Sprint 1 y no se hace commit o push. El informe
de integración bajo .tools/marketplace-integration-review documenta el resultado
de la sincronización y sus verificaciones estáticas, no una prueba del proveedor.

Siguiente paso: revisar diseño/perfil parcial/custodia del suplemento antes de
implementar el harness offline. No hay comando F04–F11 ejecutable; solo permanece
disponible CheckOnly local del contrato por fases, con puerta remota cerrada.
