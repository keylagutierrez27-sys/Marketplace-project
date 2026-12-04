# Sprint 2 — ampliación local del recorrido de estudiantes

2026-12-03. Fuentes: línea base SDD, decisiones pendientes, constitución, contrato
UI vigente y doce capturas del chat. La petición posterior autoriza ampliar la
UI más allá del recorte anterior, conservando requisitos e integración pendientes.
Primero se creó la [matriz de 54 RF/HU/CA](../ui-sprint2-matriz-ampliada.md), con
texto de CA, pantallas, estado inicial y brecha actual por requisito. Contrato:
[ui-ampliada-local.md](../../../specs/002-first-delivery/contracts/ui-ampliada-local.md).

## Pantallas y recorridos implementados localmente

| Pantallas | Qué funciona en el proveedor sintético |
|---|---|
| Inicio; productos, servicios y tutorías | Lectura pública, navegación, búsqueda y filtros combinados; cotización no se interpreta como cero; estado sin resultados. |
| Detalles y oferente | Descripción, precios/modalidad, sesión seleccionada y perfil público sin datos privados. |
| Registro, verificación, recuperación y acceso | Registro local, duplicados, códigos válidos/usados/vencidos, cambio de contraseña, login/cierre y cuenta no habilitada. No correo ni Auth remoto. |
| Perfil | Nombre/escuela/descripción propios y fotografía opcional local; sin Storage. |
| Publicar producto/servicio/tutoría y publicaciones propias | Validación, cotización, vista previa, fotografías locales, varios horarios, edición/pausa/reactivación del titular. Pausar no elimina operaciones anteriores. |
| Solicitudes enviadas/recibidas y decisiones | Productos con cliente existente; servicios/tutorías con modelo local. Resolver crea acuerdo/avisos. Solicitud de reserva conserva sesión e intención al acceder, sin envío automático. |
| Acuerdos y versiones | Condiciones/monto/plazo, aceptaciones vinculadas a versión e historial conservado. Cambios invalidan aceptaciones actuales; dos participantes aceptan antes del pago. |
| Pago externo y comprobante | Datos sintéticos del receptor después de aceptar; reportar, observar, aclarar con historial, y confirmar dinero solo receptor. Comprobante en memoria de participantes. Sin transferencia ni verificación bancaria. |
| Cumplimiento y valoración | Oferente informa; comprador confirma después. Completar requiere acuerdo aceptado, dinero recibido y recepción. Valoración única y promedio de esas reseñas. |
| Reserva/acceso/reprogramación | Confirmar tras dinero recibido y disponibilidad; referencia externa privada; contraparte resuelve cambio sin diferencia económica. Regla secuencial no acredita concurrencia. |
| Avisos e incidencias | Bandeja propia, lectura individual/todas; reporte propio con archivo sintético y seguimiento pendiente de resolución administrativa. |

Las ventanas funcionan **como UI local**, no como RF completos integrados. Los
valores de las capturas y de las tarjetas precargadas son ilustrativos. No se
declaran aceptados los CA reales con este simulador.

## Reglas y límites verificados

- Público: explorar sin cuenta; no datos de pago, comprobantes o acceso privado.
- Acciones privadas: sesión habilitada; destino/acción internos validados y
  confirmación explícita al volver. La sesión elegida de tutoría queda en memoria.
- Titular/participante: editar publicaciones, resolver solicitudes, datos privados,
  avisos y reportes no se obtienen por un identificador arbitrario.
- Dinero, reserva y entrega independientes. El reporte no confirma dinero/reserva.
  Un conflicto de horario conserva dinero recibido y deja reserva sin confirmar.
- Versiones anteriores incluyen sus aceptaciones; una aceptación no permite pago.
- Las fotografías son Blob locales con revocación al desmontar. La CSP de la demo
  permite esos Blob para imágenes; no amplía conexiones a servicios remotos.
- Estado efímero: recargar reinicia el escenario, sin localStorage/sessionStorage.

El modelo corre en el navegador: **no es una frontera de seguridad ni prueba de
RLS**. La integración futura debe repetir autorización en API y PostgreSQL. El
modo real conserva sus clientes/adaptadores; una pantalla ampliada sin proveedor
local muestra integración pendiente, sin fallback oculto a datos falsos.

## Pruebas y resultados reales

| Comando | Resultado |
|---|---|
| `node node_modules/typescript/bin/tsc --noEmit -p apps/web/tsconfig.json` | Salida 0 |
| `node node_modules/typescript/bin/tsc -p tsconfig.playwright.json` | Salida 0 |
| `node node_modules/typescript/bin/tsc -p tsconfig.web-tests.json` | Salida 0 |
| `node --test --test-isolation=none --test-reporter=spec tests/ui-expanded-market.test.mjs tests/ui-navigation-demo.test.mjs tests/web-clients.test.mjs tests/pages-browser-smoke.test.mjs` | 54 pasan, 0 fallan, salida 0. Última repetición equivalente con reporter dot también salida 0. |
| `node scripts/run-tests.mjs e2e` | 22 pasan, 0 fallan, salida 0; última pasada 46.2 s (anterior 44.1 s). Incluye las 18 anteriores y cuatro recorridos agrupados nuevos, sin reintentos. |
| Playwright con `offlineEnvironment()`, filtro `ui-expanded-journeys` | Tras últimos ajustes de versiones/perfil/horarios: 4 pasan, 0 fallan, salida 0; 13.4 s. |
| `node scripts/check-pages-local.mjs --browser` | Build y navegador locales aprobados; dos tamaños/dos lecturas de detalle, cero peticiones inesperadas; proveedor interceptado, temporales retirados. |

No se generó una E2E por captura. Los cuatro nuevos recorridos agrupan:
exploración/filtros/reserva con retorno; cuenta/perfil/gestión y fotografías;
solicitud/acuerdo/pago observado y aclarado/recepción/avisos; y adaptación de las
pantallas a 390 y 1280 px. La regresión previa conserva teclado/foco, etiquetas,
texto seguro, errores, reintento, decisiones y aislamiento de actores; también
incluye 768 px. Todas las peticiones fuera de los servidores loopback y las API
no sustituidas se bloquean en el navegador de pruebas.

Las reglas puras incluyen: duplicados/códigos usados/vencidos, centavos exactos,
propiedad, autocompra, filtros de cotización, aceptaciones de versiones,
confirmación secuencial incompatible de reservas, conservación de dinero recibido,
acceso privado antes/después de confirmar, reprogramación por contraparte,
valoración única y avisos propios. No son ensayos de carga ni concurrencia.

## Capturas nuevas inspeccionadas

Carpeta [ui-sprint2-ampliacion-2026-12-03](ui-sprint2-ampliacion-2026-12-03/):
`inicio.png`, `tutorias.png`, `perfil.png`, `acuerdo-pago.png`,
`notificaciones.png`, `servicios-390.png`, `servicios-1280.png`.
Solo datos sintéticos; no formularios de contraseña o códigos capturados.
Las capturas T034 y sus evidencias no se modificaron.

## Brechas explícitas, sin requisitos omitidos

- RF-18: no concurrencia/transacción real; solo comprobación secuencial en memoria.
- RF-31/40: solicitud y seguimiento disponibles; resolución integral de cancelación,
  devolución, evidencia económica y cierre pendientes DP-04/05. No se inventan multas.
- RF-21: solo cambio sin diferencia económica; DP-06 conserva cambios de precio pendientes.
- RF-36/45: archivos en memoria; Storage, ACL, tipos/tamaños/retención/expiración reales pendientes.
- RF-46/48: eventos/bandeja y códigos locales no prueban envío de correo, todos los
  eventos de negocio, entrega persistente ni reintentos de un proveedor real.
- RF-49–54: administración, moderación, auditoría persistente y dashboard/Excel
  pendientes de contratos/roles/segundo factor; no se permite a un estudiante
  adjudicarse autoridad administrativa en esta UI.
- Las ampliaciones requieren futuros contratos/adaptadores de API, pruebas de
  integración y persistencia. No se cambió SQL ni el backend para simular cumplimiento.
- DP-01: dominio institucional pendiente; @demo.invalid es solo aislamiento local.
  Ocho caracteres/diez minutos y PNG/JPEG son parámetros de simulación, no políticas aprobadas.

## Archivos de la intervención

Nuevos: `apps/web/src/features/experience/` (modelo local, área pública, cuentas,
operaciones y previsualizador de imágenes), `tests/ui-expanded-market.test.mjs`,
`tests/e2e/offline/ui-expanded-journeys.spec.ts`, contrato UI ampliado, matriz,
esta evidencia y sus siete capturas.

Modificados: `apps/web/src/app/{App.tsx,navigation.ts,session.tsx}`;
`apps/web/src/infrastructure/{synthetic-runtime.ts,web-runtime.ts}`;
`apps/web/src/features/access/AccessView.tsx`;
`apps/web/src/features/catalog/{ProductForm.tsx,ProductDetail.tsx}`;
`apps/web/src/shared/styles.css`; `apps/web/vite.config.ts`;
contrato UI anterior, alcance MVP (nota de prioridad local), mapa anterior
(antecedente) y guía de demo. No dependencias nuevas ni cambios de manifiestos.

T034 permanece pendiente y el conteo **52/69**. No se leen ni alteran checkpoint,
manifiesto, copia original, lock o resultados históricos. No se ejecutaron SQL,
CLI Supabase, consultas/conexiones remotas, dry-run, F03, cuentas o fixtures
remotos, limpieza, carga, instalaciones, push o despliegues. No se leyeron .env
ni secretos. No se ejecutó verify global; se registra la regresión local de UI
pertinente, sin atribuirle aprobación de CI o seguridad remota.

## Comprobación final de integridad

SHA-256 de los nueve archivos protegidos comparado contra la referencia local
tomada al iniciar: nueve coinciden, cero cambios. Incluye tasks/backlog, contrato
de fases T034, migración aplicada, candidata, resultado F03-only histórico, diseño
F04–F11 y package.json/package-lock.json. Conteo leído: 52 tareas marcadas de 69,
T034 pendiente. `git diff --check` en archivos rastreados de esta intervención:
salida 0, sin errores de espacios; solo avisos de conversión LF/CRLF de Git.
