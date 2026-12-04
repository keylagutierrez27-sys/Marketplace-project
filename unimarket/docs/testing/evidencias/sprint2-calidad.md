# Corte de calidad para entrega — 2026-12-04

23 E2E locales aprobadas, 676 Jest/14 suites y builds correctos dentro de verify.
Los nueve escenarios ESC/CQ siguientes siguen trazados, no todos aprobados.
ESC-09 tiene evidencia local; ESC-04 no tiene prueba a 500 concurrentes ni
medición válida de la progresión nueva. No se ejecutaron Wrangler/k6 o servicios.
canonical_loader_verified es evidencia de rutas/pins informada por la usuaria,
no causa acreditada del cierre histórico o prueba de capacidad.

[Resultados de esta ejecución](sprint2-entrega-pruebas-2026-12-04.json),
[paquete y límites de entrega](sprint2-entrega-2026-12-04.md).
Los resultados anteriores se conservan debajo como antecedentes fechados.

## Antecedente histórico

# T056 — matriz de calidad y medición local acotada

2026-11-27. **T056 completa como tarea de matriz y medición local; ningún cierre
global de calidad, RLS o aceptación remota.** Dependencias T041 y T069 completas
en alcance local. T034 y sus pruebas funcionales permanecen pendientes.

Fuentes: [trazabilidad original](../../sdd/00-trazabilidad.md),
[spec](../../../specs/002-first-delivery/spec.md),
[plan](../../../specs/002-first-delivery/plan.md),
[backlog](../../../specs/002-first-delivery/backlog.md) y
[tasks](../../../specs/002-first-delivery/tasks.md).
Se preservan AC/ESC/CQ originales; ACC y ACC-S2 son criterios adicionales del
recorrido y de Sprint 2, no escenarios originales renumerados. No se releyó el
PDF ni se sustituyó su transcripción SDD por una interpretación nueva.

## Nueve escenarios originales: cobertura parcial explícita

| Escenario → atributo → criterio | Estímulo y respuesta conservados | Prueba/evidencia o fase pendiente | Estado de calidad |
|---|---|---|---|
| ESC-01 → AC-03 → CQ-01 | Usuario sin sesión intenta reportar pago: rechazo, sin reporte ni evidencia privada expuesta. | F3: RF-35/HU-20/CA-35, junto con controles de acceso; ejecutar petición y comprobar ausencia de efectos cuando exista pagos. Los contratos actuales de sesión no prueban este escenario. | Pendiente; pagos fuera de F1. |
| ESC-02 → AC-04 → CQ-02 | Descarga de comprobante ajeno: denegación sin URL autorizada, incluso con ruta/identificador conocido. | F3: RF-36/HU-20/CA-36; necesita comprobantes privados y prueba del acceso al archivo. La vista pública de productos no equivale a protección de Storage. | Pendiente; comprobantes diferidos. |
| ESC-03 → AC-02 → CQ-03 | Confirmaciones concurrentes de reservas superpuestas del mismo tutor: como máximo una confirmada, conservando el pago de la otra para revisión. | F5: RF-18/HU-09/CA-18, con pagos/acuerdos de F3. T037 trata solicitudes de productos y no sustituye concurrencia de reservas. | Pendiente; tutorías/reservas diferidas. |
| ESC-04 → AC-06 → CQ-04 | 500 usuarios concurrentes consultan catálogo; medir p95 frente a 300 ms, errores y recursos con datos documentados. | T057 prepara perfil/datos/guardas; T058 smoke autorizado; T059 escalones y comparación a 500; T060 resultados y límites. RF-10/HU-06/CA-10. No se ejecutó k6 ni se midieron latencia o capacidad de Supabase. | Planificado; medición pendiente. |
| ESC-05 → AC-01 → CQ-05 | Cambiar proveedor de correo modificando adaptador/composición sin cambiar dominio/reglas. | F2: RF-48/HU-26/CA-48. La arquitectura y pruebas de límites T047 son apoyo, no una sustitución real del proveedor de correo. | Pendiente; correo diferido. |
| ESC-06 → AC-09 → CQ-06 | Falla correo tras confirmar pago: pago conservado y aviso pendiente de reintento. | F3: RF-37/HU-21/CA-37 con RF-46/RF-48 de F2. Inducir fallo del correo y comprobar pago/aviso persistentes al implementar esas funciones. Aceptar una solicitud no confirma dinero ni prueba este escenario. | Pendiente; pagos/avisos/correo diferidos. |
| ESC-07 → AC-07 → CQ-07 | Falla el proceso backend: medir recuperación frente a 2 minutos y disponibilidad mensual frente a 99,5%. | Medición de recomposición de proceso y salud técnica en memoria descrita abajo. Sin listener, transporte, proveedor, supervisor instalado ni observación mensual. | Parcial offline; CQ-07 global no validado. |
| ESC-08 → AC-08 → CQ-08 | Preparar producción: cotizar servicios, dominio, impuestos y límites frente a S/ 100 mensuales; ajustar antes de contratar. | Decisiones Cloudflare/Supabase documentadas; presupuesto original conservado como objetivo, no cotización actual. Faltan plan/volumen/precios/impuestos/límites y alertas. DNS/CDN: documentado; configuración real pendiente de dominio y despliegue. Pages/Workers no publicados. | Documental; costo y despliegue pendientes. |
| ESC-09 → AC-05 → CQ-09 | Operación desde celular: formularios utilizables, acciones conservadas, etiquetas/estados y teclado. | T033: verificación local de UI; T069: visitante/catálogo público con proveedores sustituidos. T039 exige ensayo integrado después de T038, con ambos desenlaces y negativos sin persistencia. RF-03/07/10/22/23/32 como soporte. | Parcial local; recorrido real móvil/usabilidad pendiente. |

Resultado: **9 escenarios trazados, no 9 escenarios aprobados**. ESC-01/02/03/05/06
conservan sus estímulos de pagos/comprobantes/tutorías/correo; no se completan con
analogías del MVP. Los 47 RF posteriores y los residuos de los siete activos
permanecen en el backlog.

## Medición de recuperación local — ESC-07/CQ-07

Artefactos: [script reproducible](../../../scripts/measure-local-recovery.mjs)
y [reporte medido](056-recuperacion-local.json).

Comandos ejecutados:

```text
node node_modules/typescript/bin/tsc -p apps/api/tsconfig.json
node scripts/measure-local-recovery.mjs
```

Ambos terminaron con **salida 0**. Entorno: Node v24.19.0, Windows x64. El arranque
de subprocesos desde el entorno restringido fue bloqueado con EPERM; la ejecución
local posterior permitió únicamente compilación y procesos propios de medición.
No se instalaron dependencias ni se invocaron CLI de proveedores.

Método: iniciar proceso Node con la composición real `createApp` y sus adaptadores
perezosos, evaluar salud técnica con IncomingMessage/ServerResponse en un Duplex
de memoria, terminar **ese hijo propio** con SIGKILL y lanzar otro proceso. El
controlador mide con reloj monotónico desde la solicitud de terminación hasta
la respuesta técnica válida del reemplazo. Se comprueban status 200, cuerpo de
salud y no-store. Se bloquean fetch, conexiones TCP, listen y clientes HTTP;
cualquier intento en el trabajador invalida la medición. La configuración
técnica ficticia se proporciona en memoria con modo process, nunca desde `.env`.

| Ensayo final | Arranque inicial ms | Terminación observada ms | Arranque del reemplazo hasta salud ms | Fallo → salud técnica ms |
|---|---:|---:|---:|---:|
| 1 | 447,580 | 9,468 | 367,256 | 376,725 |
| 2 | 390,897 | 8,297 | 431,391 | 439,690 |
| 3 | 401,905 | 6,613 | 404,746 | 411,360 |

Mínimo 376,725 ms; mediana 411,360 ms; máximo 439,690 ms. Tres muestras,
seis evaluaciones de salud en memoria, cero puertos TCP abiertos, cero solicitudes
HTTP de red y cero intentos de red observados en los trabajadores. Se conserva
el hash de composición/fuente en el reporte para identificar lo medido.

Una primera ejecución de desarrollo también pasó: recuperaciones 475,988 /
476,609 / 438,573 ms; su primer arranque inicial fue 6106,091 ms. La ejecución
final añade bloqueo explícito de listen y nombres de métricas que distinguen
mensajes HTTP simulados de tráfico de red; la tabla corresponde solo a ella.
No se excluye el arranque lento de la interpretación: caché de archivos y carga
del equipo pueden alterar los tiempos; no son una estimación productiva.

Todas las recuperaciones técnicas locales medidas son menores que la referencia
de 120000 ms, **pero no prueban recuperación completa en dos minutos**: no se
ejecutó `server.ts`, no se abrió listener, no se verificó transporte/red,
persistencia, Auth, disponibilidad de Supabase, recuperación de sesiones ni flujo
comercial. El controlador reinicia explícitamente; no existe aquí prueba de un
supervisor o failover desplegado. No es prueba de Workers ni una validación T062.
Tampoco es latencia de catálogo CQ-04 ni una garantía RTO/SLA.

Disponibilidad mensual **no medida**: harían falta ventana mensual definida,
monitor autorizado del servicio/recorrido, intervalos observados y tiempos de
caída acumulados. Tres reinicios locales no demuestran 99,5% mensual. No se
promete observación o monitorización automática adicional.

## ACC-S2-01–11: CI/CD, caché, runtime y capacidad

| ACC-S2 | Evidencia existente / trabajo | Estado y pendiente real |
|---|---|---|
| 01 CI bloquea publicación | T040/T041: verify local; T063: pruebas del gate y release separados. | Preparado/probado localmente; ejecución GitHub T055 y gate efectivo remoto pendientes. |
| 02 Artefacto Pages | T063: SHA/manifiesto/checksums, sin reconstruir al publicar. | Preparación local parcial; T064 sin deployment/URL/evidencia real. Build ficticio no publicable. |
| 03 CDN estática | T065 prevista para assets versionados/HTML revalidado. | Pendiente de despliegue/reglas/cabeceras reales; no se configura CDN en T056. |
| 04 API fuera de CDN | T050/T069: no-store local y separación del catálogo público de la caché autenticada. | Parcial; cabeceras de origen no demuestran bypass efectivo Cloudflare. T054/T065 pendientes. |
| 05 Acceso antes de lookup | T066 y nueve pruebas locales de caché; T069 comprueba exclusión de GET públicos. | Local con puertos dobles; JWT/habilitación y aislamiento reales requieren T034/T036/T054. |
| 06 Proyección y RLS | T069 preparada/probada localmente; T034 reporta aplicación/metadatos de la vista y permisos. | Metadatos no prueban comportamiento: fixtures y matriz funcional T036 pendientes. No se usa service_role para probar acceso. |
| 07 Invalidación coherente | T053/T054: generación y revalidación de fuente en nueve pruebas locales. | Parcial; cambios externos reales e invalidación integrada pendientes. RF-09 no se habilita. |
| 08 TTL y fallos | Pruebas locales T054: 15 s, 100 entradas/10 MiB, fallos sin stale sensible. | Parcial; fuente/proveedor real y coherencia completa Workers no acreditados. No caché de sesiones, solicitudes, comprobantes o enlaces privados. |
| 09 Viabilidad Workers | T062: evidencia workerd técnica y catálogo compuesto, conservada sin repetir. | Parcial: bindings comerciales/recorrido completo/SDK/escrituras/fallos y coherencia integral pendientes; decisión de destino no equivale a aceptación técnica. |
| 10 Frontend remoto/API | T028 configura API base; T063 prepara release con HTTPS/orígenes explícitos. | Orígenes/CORS/Auth reales y recorrido publicado T064 pendientes; proxy Vite local no sirve al visitante remoto. |
| 11 Capacidad y crecimiento | T069 conserva objetivo de 10000 cuentas registradas; T057 prepara dataset/perfil y T058–T061 medirán tras autorización. | No se crearon cuentas/datasets ni se demostró capacidad. 10000 cuentas ≠ 500 concurrentes CQ-04 ≠ objetivo de rúbrica de 2000 VU. |

Fuentes de evidencia local conservadas, no reejecutadas en T056:
[UI T033](033-interfaz-local.md), [catálogo público T069](069-catalogo-publico.md),
[caché T053/T054](sprint2-cache.md), [pipeline T063](sprint2-pages-pipeline.md),
[Workers T062](sprint2-workers-viabilidad.md),
[T034](002-entorno-remoto.md). Las entradas históricas de esas fuentes mantienen
su fecha/alcance; esta matriz no convierte dobles o metadatos en pruebas reales.

## Aceptación de T056 y siguiente paso

- Completada matriz de los nueve ESC→AC/CQ, evidencia existente y fase pendiente.
- Vinculados T039 a ESC-09 y T057–T060 a ESC-04, sin escenarios sustitutos.
- Medida recuperación técnica local con límites explícitos; disponibilidad
  mensual/costo/DNS/CDN/despliegue permanecen sin validar.
- Vinculados los once ACC-S2 a CI/CD/caché/Workers/capacidad con sus pendientes.
- Sin cuentas, fixtures de negocio, SQL, conexiones, dry-run o pruebas remotas.

Traza de soporte de la tarea, sin cierre de sus CA originales:
RF-03→HU-02→CA-03; RF-07→HU-04→CA-07; RF-10→HU-06→CA-10;
RF-22→HU-13→CA-22; RF-23→HU-14→CA-23; RF-32→HU-17→CA-32;
ACC-18/21 y ACC-S2-11. No se modificaron RF/HU/CA, backlog, migración o T069.

Solo T056 se marca completa. T034 sigue pendiente de pruebas funcionales con
fixtures autorizados. Queda habilitada T057 (dependencias T044/T056/T069),
limitada a preparación y guardas offline; no se inicia aquí. La carga real T058
seguirá esperando T051/T038, perfil aprobado y permiso expreso de carga.

Comprobación documental final: nueve ESC originales y nueve filas ESC/CQ en
esta matriz, once ACC-S2, 54 RF/29 HU/54 CA originales y 47 RF posteriores;
13 enlaces locales existentes. Migración con hash autorizado intacto.
**Conteo al cerrar T056: 49/69; T034 permanece pendiente.**
