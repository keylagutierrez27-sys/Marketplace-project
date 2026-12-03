# UniMarket — guion de presentación del Sprint 2 (borrador)

2026-12-03. Propuesta de **unos 9 minutos**, no ensayo ejecutado ni duración
medida. Presentadores/roles por asignar por el equipo. Solo usa evidencias ya
registradas. El [informe borrador](sprint2-informe-final-borrador.md) conserva
**52/69** y T034/RLS pendientes.

## Preparación de material, sin operaciones nuevas

Tener abiertos el informe, las matrices separadas
[C1–C8](../testing/evidencias/sprint2-matriz.md) y
[1–16 del chat](../sdd/05-arquitectura-evaluacion.md),
[verify registrado](../testing/evidencias/sprint2-verify-2026-12-03.md),
[k6 local](../testing/evidencias/sprint2-worker-estable-edge.md) y
[las cuatro capturas](../testing/evidencias/063-capturas-presentacion/README.md).
No abrir .env, consola de credenciales, cuentas reales o archivos privados.

La demo visible existente es automatizada y usa proveedores sustituidos:

```powershell
# Referencia para la operadora; no ejecutado al redactar este guion.
npm run demo:sprint2:visible
```

No necesita iniciar dev:api/dev:web ni conectar Supabase. Seguir
[la guía local](../sdd/06-cierre-sprint2-local.md) y pulsar Resume en Playwright
Inspector. El modo visible **no se declara ensayado** por haber pasado las E2E
headless. Para una presentación sin ejecutar comandos, utilizar las capturas y
los reportes guardados. No lanzar k6, SQL, migraciones, limpieza o despliegues
durante la presentación para intentar obtener evidencia adicional.

## Secuencia sugerida

| Tiempo propuesto | Mostrar | Explicación sugerida y límite |
| --- | --- | --- |
| 0:00–0:45 | Problema y alcance | “UniMarket conserva su alcance completo. Esta primera entrega se concentra en publicaciones y solicitudes. Los 47 RF posteriores siguen trazados.” |
| 0:45–1:45 | Arquitectura de cuatro capas | “Una sola API Express, ocho módulos y dominio independiente de proveedores. Pages/Workers son los destinos previstos; Supabase aporta Auth/PostgreSQL/RLS/Storage. No son microservicios ni D1.” |
| 1:45–3:00 | Catálogo/detalle, escritorio y móvil | “Estas imágenes salen del frontend compilado. La interfaz es real; el producto y las respuestas de API son sintéticos. El visitante consulta, pero no compra sin cuenta habilitada.” |
| 3:00–4:30 | Recorrido de la UI automatizada o evidencia E2E | “Las 12 pruebas de Edge cubren estados de acceso, publicación, catálogo y solicitudes/decisiones con Auth/API interceptados. No es persistencia PostgreSQL. Aceptar no significa pago o venta confirmada.” |
| 4:30–5:30 | Informe verify | “Verify completo terminó con salida 0: 676 Jest/14 suites, tipos, cobertura, OpenAPI, 12 E2E y builds. Esto es verificación local, no GitHub Actions.” |
| 5:30–6:30 | Tabla k6 existente | “Una ejecución válida: 1 VU, 10 segundos, loopback, 18 GET medidos/19 totales, checks 100 %, errores 0 %, p95 236,50 ms. Supabase está simulado; no inferimos capacidad productiva.” |
| 6:30–7:45 | Separación local/simulado/remoto | “El Worker y HTTP locales son reales, pero su proveedor es un doble. La operadora reportó base aplicada y metadatos; F03 falló y RLS funcional sigue pendiente. Un hook documentado no está por eso activo.” |
| 7:45–9:00 | Matrices y pendientes | “52 de 69 tareas completas. No cerramos integración, CI o despliegue por pasar pruebas locales. Falta revisar T034, validar los casos funcionales y limpieza, y aceptación del equipo. Publicación en Sprint 3.” |

Si no se ejecuta la demo visible, sustituir ese tramo por las capturas y el
resultado E2E guardado; **no afirmar que se mostró un login, solicitud o decisión
real en vivo**. Si la demo se detiene, mostrar la evidencia registrada y describir
el fallo, sin recurrir al proyecto remoto ni reintentar pruebas de carga.

## Qué señalar al mostrar las capturas

1. Catálogo de escritorio: jerarquía, paleta granate/dorada y tarjeta pública.
2. Móvil: disposición y controles sin desbordamiento horizontal.
3. Detalle: descripción, precio ilustrativo y condición; no hay owner_id visible.
4. Mensaje de cuenta habilitada para solicitar; acciones privadas ausentes como
   visitante. El formulario de acceso está vacío, no demuestra autenticación.

Son datos ilustrativos: no convertir precio o título del producto de ejemplo en
requisito. Las capturas no demuestran pagos, chat, disponibilidad productiva o
RLS. [Índice de SHA-256](../testing/evidencias/063-capturas-presentacion/index.json).

## Respuestas breves a preguntas previsibles

| Pregunta | Respuesta respaldada |
| --- | --- |
| ¿Ya está todo conectado a Supabase? | Los adaptadores y la configuración previstos existen; las pruebas locales usan dobles. Hay antecedentes remotos de aplicación/metadatos, pero la integración funcional y RLS no están aceptadas. |
| ¿Por qué sigue pendiente T034? | La corrida está bloqueada en F03; faltan validación funcional completa y limpieza comprobada. Corregir solo el hook no certifica F01–F11. |
| ¿Qué es real en la demo? | React y su build, acciones de navegador y, en su prueba separada, la composición Express/Worker. Las respuestas de Auth/API de las E2E y el proveedor del Worker local son simulados. |
| ¿El p95 mide Supabase? | No. Mide HTTP al Worker de loopback en esta laptop, con un producto sintético y proveedor en memoria. |
| ¿Soporta 10000 usuarios? | No hay medición que lo demuestre; cuentas registradas y usuarios concurrentes son magnitudes distintas. |
| ¿CI está verde? | Verify local pasó. Falta evidencia de un run real de GitHub Actions en el repositorio autorizado. |
| ¿Dónde está publicado? | No hay publicación verificada. El proyecto Pages vacío reportado no es un despliegue; la publicación se reserva para Sprint 3. |
| ¿Cuál es el siguiente paso? | Incorporar la inspección de la operadora, revisar las puertas de T034 y completar las validaciones autorizadas con limpieza, sin saltar dependencias ni modificar el fallo histórico. |

## Datos que debe completar el equipo antes de presentar

- Presentadores y reparto real del tiempo; curso/docente y fecha/formato.
- Elegir capturas o demo automatizada; realizar ensayo y registrar su resultado.
- Confirmar cuáles resultados nuevos de la inspección remota se han documentado;
  si no hay evidencia nueva, conservar el estado pendiente sin improvisar.
- Revisar decisiones por ACC/SC y aceptación integral con el equipo; este guion
  no completa T042, T043 o T061 ni otorga una calificación a los 16 puntos.

No se ejecutó ningún comando o prueba al preparar estos documentos; no se
modificaron estados de tareas ni archivos de la corrida bloqueada.
