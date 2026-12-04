# Sprint 2 — consolidación verificable de entrega

2026-12-04. Trabajo en la copia integrada bajo Marketplace-project/unimarket;
HEAD local 11fdb4b. Sin commit/push, retoques visuales o operaciones remotas.
[Informe](../../entregables/sprint2-informe-final-borrador.md) y
[ficha](../../entregables/sprint2-ficha-revision-entrega.md) son revisables,
con campos personales/docentes pendientes, no documentos aprobados por el equipo.

## Resultado nuevo de pruebas y cobertura

npm run verify, ejecutado desde copy/unimarket: **salida 0**, 12 etapas.
96 pruebas técnicas, 10 clientes, 676 Jest/14 suites, cobertura/gates correctos,
OpenAPI/18 pruebas, 23 E2E Edge (1.0m reportado), builds web/API.
[JSON medido](sprint2-entrega-pruebas-2026-12-04.json).

| Cobertura backend | Porcentaje | Numerador/denominador |
|---|---|---|
| Statements | 97.68 % | 633/648 |
| Branches | 88.29 % | 332/376 |
| Functions | 97.46 % | 77/79 |
| Lines | 97.68 % | 633/648 |

Cobertura limitada a users/catalog/agreements; no se generaliza al sistema
completo. La UI usa navegador real y proveedores sustituidos; el backend se
prueba también por separado con dobles. HTTP autorizado solo dentro de verify
y en loopback. No Wrangler, k6, SQL o conexión a Supabase. Avisos no bloqueantes:
chunk Vite 513.42 kB y VM Modules experimental. No se relajaron criterios.

## Auditoría nueva y reproducible, no aceptación automática

~~~powershell
node --test --test-isolation=none tests/sprint2-deliverables.test.mjs
node scripts/audit-sprint2-deliverables.mjs --check-only
~~~

Ocho pruebas sin red correctas: inventario consistente, RF/CA perdido o inventado,
puerta remota abierta, T034 marcada, sustitución indebida de D, caso/prueba
ausente, nombres/números de 8 actividades/16 criterios y rechazo de .env/escapes.
La auditoría lee una lista fija de fuentes; no importa ejecutores, abre sockets
o consulta registros de la corrida.
[Manifiesto curado y hashes](sprint2-entrega-auditoria-2026-12-04.json): 54 RF,
29 HU, 54 CA, 69 tareas, 52 marcadas/17 pendientes, 16 guardas/26 pruebas
offline previstas. Verifica existencia e integridad de artefactos, no cobertura
remota, resultados de negocio o aprobación de un requisito.

## Entregables revisados y separación de fuentes

| Entregable | Qué se presenta | Clasificación y límite |
|---|---|---|
| Código/esquema en GitHub | Base 11fdb4b comunicada en main; código bajo unimarket, documentación Sprint 1 separada | Remoto según usuaria/CI; cambios locales posteriores no publicados; no filas de BD |
| Primera versión | Código React/Express, demo pública/privada, retorno explícito, solicitudes | Local real como interfaz/código; proveedor sintético, sin persistencia real acreditada |
| OpenAPI/Swagger | Ocho operaciones y assets locales | Validación/Swagger E2E comprobados dentro de verify |
| Pruebas/cobertura | Datos del reporte nuevo y código de pruebas | Local con dobles; límites de cobertura explícitos |
| Calidad | Nueve ESC/CQ trazados y evidencia por escenario | Parcial; no nueve escenarios aprobados, no capacidad real |
| CI | main/11fdb4b, verify success, 146 s | Ejecución real compartida por usuaria; no consulta independiente ni CD |
| Informe/ficha/material | Informe actualizado, ficha con 17 pendientes, PPTX/PDF/guion existentes | Borradores; sin ensayo/aprobación humana, sin regenerar deck |

[Matriz C1–C8](sprint2-matriz.md) y
[16 criterios del chat](../../sdd/05-arquitectura-evaluacion.md) se mantienen
separados. Documentar no completa una actividad/criterio.

## CI aprobada y despliegue pendiente

Se registra sin alteración el resultado proporcionado: **11fdb4b, main, verify
aprobado, 2 min 26 s**. [Procedencia](sprint2-ci-11fdb4b-reportada.json).
El workflow raíz solo define verify; no contiene release/deploy ni upload-artifact.
Faltan URL/run y detalles/artefactos/gate según T055 integral; no inventarlos.
La plantilla anidada con jobs Pages es histórica, no workflow activo.
No se configuran tokens/Secrets/dominios ni despliegue.

## T034 y k6: preparación offline, sin repetir operaciones

[Checklist por fase y F04–F11](../sprint2-operaciones-manuales-pendientes.md).
Se revisaron diseño, planes, CLI y código del núcleo independiente. No se
modificaron sus fuentes protegidas ni se repitieron casos. La auditoría confirma
executionEnabled/remoteExecutionReady=false y 26 identificadores de pruebas;
la ejecución previa con dobles permanece como antecedente.

El JWT previo D no se puede recuperar ni sustituir por login nuevo. El perfil
íntegro sigue bloqueado antes de red. Faltan decisiones de cobertura, destino/
identidades/inventario privado por IDs, expediente separado, adaptadores
aprobados y verificación funcional/disposición final autorizadas. No New,
Continue, SQL, escrituras o limpieza. No se abre checkpoint/manifiesto/lock.

canonical_loader_verified se recibe de la usuaria como comprobación de rutas/pins;
[registro específico](sprint2-loader-comprobacion-reportada.json), sin JSON completo
aportado o reejecución independiente. No confirma la causa de la terminación
histórica de Wrangler. No se ejecuta otro diagnóstico o preparación.
La progresión 1/2/5 VU sigue sin medición válida; 2/5 VU no iniciados. Se mantiene
separado el antecedente mínimo anterior de 1 VU. No hay métricas nuevas ni prueba
de capacidad para 2 000 usuarios.

## Cierre permitido y bloqueos restantes

Puede revisarse la entrega local de arquitectura/código, primera versión
sintética, contrato/API/Swagger, pruebas y cobertura. La CI positiva queda
registrada para su SHA. No se cierra ninguna de las 17 tareas pendientes por
inferencia: T034–T039/T051/T054 requieren entorno real; T058/T059 carga
autorizada; T055 detalle de CI; T063–T065 pipeline/despliegue; T042/T043/T061
aceptación integral/humana. Contador intacto: **52/69**.

Campos de autores/códigos, curso/sección/docente, fecha oficial/formato y firma
quedan pendientes. El PPTX/PDF conserva el corte anterior y requiere revisión
antes de exponer; no se declara ensayo realizado.
