> Estado vigente del lote local 2026-11-26: T011 completa: sus 61 casos ejecutados contra dominio y creación reales T017/T018; cero INSERT para cada inválido. Ver [evidencia del lote](014-lote-local.md). Los estados previos que siguen son históricos.

# T011 — pruebas de reglas preparadas; aceptación pendiente

Fecha: 2026-11-26. **T011 permanece sin marcar**. Dependencia declarada T007
completa; se preparó únicamente el trabajo de pruebas posible sin implementar
dominio. El criterio «para cada dato inválido comprobar rechazo de regla» no se
ha demostrado contra reglas reales. Un resultado correcto de preparación no lo
sustituye.

## Alcance realizado

| Artefacto | Contenido real |
|---|---|
| tests/helpers/product-rule-contract.mjs | Inventario de 61 casos, aserciones y función de registro Jest para un enlace futuro al dominio real. Reutiliza fixtures sintéticos existentes de T009, sin modificarlos. No implementa validadores, autorización o persistencia. |
| tests/product-rules.test.mjs | 64 comprobaciones de preparación de matriz/fixtures/aserciones; 61 TODO explícitos de reglas reales. No importa modelo inexistente ni usa un validador falso para aprobar una regla. |

Casos preparados: 48 inválidos del modelo (obligatorios omitidos/vacíos/blancos,
tipos, límites de texto y precio negativo/no representable/formato/rango), 11
válidos y 2 variantes de propietario procedente del contexto verificado. Los
campos protegidos/desconocidos HTTP conservan sus pruebas T009/T020; no se
trasladan a dominio reglas de transporte o acceso a base.

Se conservan las decisiones T006: U+0020 al inicio/final, no vacíos, límites
160/5000/80/200 por puntos Unicode; precios no negativos exactos en centavos,
1.230 equivalente a 1.23 y rechazo de 1.231/negativos antes de redondear. Las
aserciones comparan expectativas; no calculan el resultado que un dominio aún
inexistente debería producir. La comparación exacta de centavos pertenece solo
a pruebas, sin implementar una función comercial.

Traza: ACC-04/05 → RF-07/HU-04/CA-07; ACC-06 → RF-07/HU-04/CA-07 y
RF-06/HU-03/CA-06. Cada caso conserva sus referencias. Ningún ACC/CA se aprueba.
El contexto de propietario se presupone previamente verificado por M01; estas
pruebas futuras comprueban su propagación al producto, no verifican identidad
Auth ni habilitación remota.

El enlace futuro puede proyectar valores/errores reales a un vocabulario de
prueba accepted/value/fields. No puede validar, recortar, elegir propietario ni
fabricar respuestas esperadas por su cuenta. Errores inesperados o de importación
deben propagarse, no convertirse en «entrada rechazada». La función de registro
no se invoca en esta intervención y no se ejecutan reglas reales.

## Verificaciones realmente ejecutadas

| Comando/comprobación | Resultado |
|---|---|
| Prerrequisitos Spec Kit | Feature activa 002-first-delivery |
| Checklist requirements.md | 16/16, cero pendientes, sin modificar |
| Existencia de apps/api/src/modules/catalog/domain/product.ts | No existe |
| Existencia de apps/api/dist/modules/catalog/domain/product.js | No existe |
| node --check tests/helpers/product-rule-contract.mjs | Correcto |
| node --check tests/product-rules.test.mjs | Correcto |
| npm run test:jest:list | Descubre seis suites, incluida product-rules, sin importar dominio |
| npm run test:jest | **340 correctas, cero fallos, 215 TODO; seis suites correctas** |

De las 340 comprobaciones ejecutadas, 64 pertenecen a preparación T011 y 276
son regresión anterior. Los 215 TODO son 61 reglas de producto, 58 contratos
T026, 73 T020 y 23 T066: **no ejecutados ni aprobados**. Las muestras positivas
y alteradas usadas para verificar las aserciones no son resultados del dominio.
Jest conserva la advertencia esperada de VM Modules experimental. El wrapper
compila API/fixture TS con configuración sintética; la regresión T007 solo usa
dobles y HTTP técnico en loopback, sin proveedor externo.

## Bloqueo concreto y parada

T011 exige demostrar rechazo real. Ese modelo se implementa en T017, que depende
de T011 y T066. Por tanto, persiste una dependencia semántica circular para el
cierre de T011: necesita reglas de T017, pero T017 exige T011 completa. T066
tampoco está completada. La separación aprobada para T008/T009/T010 no cambió
expresamente el criterio de rechazo de T011; no se extiende esa aprobación de
forma implícita ni se modifica la lista de dependencias aquí.

Para cerrar el bloqueo hará falta separar expresamente preparación T011 de su
verificación con dominio real, conservando todos los casos y la puerta T066, o
revisar el orden/criterio con autorización. Esta intervención no lo resuelve
implementando T017 ni marcando preparación como regla probada.

La ausencia de persistencia permanece en T009/T018/T035; no se atribuye a una
prueba de dominio o a snapshots sintéticos. No se inicia otra tarea. T012 sigue
habilitada de forma independiente por T007; no se ha desbloqueado ninguna nueva
tarea mediante un cierre ficticio de T011.

Sin lectura de .env/!.env.example, servicios externos, paquetes, navegador,
CLI, SQL o migraciones. No se ejecutan npm test/verify. No se modifica código
productivo, SQL, dependencias, constitución, requisitos o backlog; 54 RF/29 HU/
54 CA y los 47 RF posteriores conservados. Hooks before/after ausentes:
.specify/extensions.yml no existe. T011/T017/T034/T062/T066 pendientes.
