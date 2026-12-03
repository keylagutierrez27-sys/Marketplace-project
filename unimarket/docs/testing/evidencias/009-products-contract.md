> Estado vigente del lote local 2026-11-26: T020 ejecutada con 73 contratos HTTP reales de productos correctos; T017/T018/T019 verificados localmente. Ver [evidencia del lote](014-lote-local.md). Los estados previos que siguen son históricos.

# T009 — preparación de contratos de productos

Fecha: 2026-11-26. Estado: **completa como preparación de contratos/fixtures y
aserciones; verificación HTTP comercial pendiente en T020**. La regla vigente
de tasks.md distingue T009/T010 preparatorias de sus verificaciones con routers
reales. No se ejecutó T020 ni se implementó createProductRouter.

Dependencia T007 completa; Jest disponible por T045. Prerrequisitos Spec Kit
identifican 002-first-delivery. Checklist requirements.md: 16/16, sin pendientes
ni cambios. Hooks before/after ausentes (.specify/extensions.yml no existe).

## Archivos preparados y alcance real

| Archivo | Contenido |
|---|---|
| tests/fixtures/products.mjs | 73 casos inmutables: 11 creaciones válidas, 54 entradas inválidas, 3 listados y 5 detalles. Datos/identidades/bearer exclusivamente sintéticos. Matriz por caso a ACC/RF/HU/CA. Repositorio doble aislado con snapshots/captura de INSERT y resultado fijo opcional; sin validar, filtrar, ordenar o redondear productos. |
| tests/helpers/product-assertions.mjs | Aserciones reutilizables de DTO mínimo, propietario derivado, precio exacto sin pérdida, texto con recorte ASCII y límites por puntos Unicode, errores/no-store, orden estable y visibilidad. Cada inválido exige mensaje/campo, cero INSERT y estado completo idéntico. Creación válida exige un INSERT de campos permitidos, un registro nuevo correspondiente al DTO y registros anteriores intactos. |
| tests/products-contract.test.mjs | 150 comprobaciones de preparación: matriz/fixtures/doble, observaciones sintéticas y alteraciones deliberadas para comprobar sensibilidad de las aserciones. Declara 73 TODO expresamente reservados a T020, sin importar router/harness/SDK/cargador ni hacer HTTP. |

Las observaciones esperadas son entradas para probar las aserciones; no son
respuestas observadas de una API ni se montó un router comercial falso. Los
helpers pertenecen solo a pruebas; no implementan validadores de dominio T011/T017
ni casos de uso T018. El repositorio doble registra exactamente los datos enviados;
su resultado opcional fijo simula el puerto de persistencia, sin reglas comerciales.

## Matriz y reglas aprobadas conservadas

| Casos | Expectativa preparada | ACC |
|---|---|---|
| 11 creaciones | Cinco campos válidos; cero; 1.230 equivalente a 1.23; máximo del tipo candidato; recorte U+0020; conservar tabs/NBSP; límites exactos Unicode 160/5000/80/200 | 04,06,20 |
| 20 obligatorios | Cada uno de los cinco omitido, vacío, solo espacios ASCII y nulo | 05,20 |
| 16 de texto | Por cada texto: límite +1 ASCII, límite +1 Unicode no BMP, número y arreglo | 05,20 |
| 12 de precio | Negativo, negativo pequeño -0.001, 1.231, fracción de centavo, precisión/rango excesivos, NaN/Infinity/no decimal/coma/símbolo monetario y tipo numérico en lugar de cadena | 05,20 |
| 5 protegidos | id, owner_id, image_paths, is_available, created_at enviados por cliente | 05,06,20 |
| 1 desconocido | unknown_input sintético, rechazado con diagnóstico sin valores | 05,20 |
| 3 listados | Disponible con empate temporal y orden repetible; vacío; exclusión de propios ocultos y oferente deshabilitado | 07,08,20 |
| 5 detalles | Disponible; oculto, oferente deshabilitado e inexistente con mismo 404; UUID inválido con 400 | 07,08,20 |

Todos los casos de entrada inválida exigen simultáneamente error/campo e igualdad
de registros antes/después y cero llamadas a INSERT. Las comprobaciones alteran
por separado llamadas, filas añadidas, contenido de una fila existente y diagnóstico;
las aserciones detectan cada incumplimiento. Creación válida tampoco puede pasar
solo devolviendo un DTO sin insertar. No se acredita persistencia real por ello.

Los límites se cuentan por puntos de código, no unidades UTF-16 ni bytes; se usan
caracteres no BMP en frontera/exceso. El precio se compara exactamente en centavos
con BigInt únicamente en las aserciones de prueba, sin redondeo ni cálculo float.
El formato de salida no impone una cantidad nueva de ceros finales: admite precios
equivalentes exactos. No se inventa moneda ni política de redondeo.

El contrato fija creación descendente y desempate por id, sin indicar dirección
del id: las aserciones admiten dirección monótona consistente y exigen repetir el
mismo orden sin cambios. No se incorpora silenciosamente una nueva regla asc/desc.

| ACC | RF/HU/CA canónicos comprobados |
|---|---|
| 04,05 | RF-07/HU-04/CA-07 |
| 06 | RF-07/HU-04/CA-07; RF-06/HU-03/CA-06 |
| 07 | RF-10/HU-06/CA-10; RF-06/HU-03/CA-06 |
| 08 | RF-10/HU-06/CA-10; RF-22/HU-13/CA-22; RF-06/HU-03/CA-06 |
| 20 | RF-06/HU-03/CA-06; RF-10/HU-06/CA-10; RF-32/HU-17/CA-32 |

## Verificaciones ejecutadas

| Comando/comprobación | Resultado real |
|---|---|
| node --check tests/fixtures/products.mjs | Correcto, repetido tras ajustes |
| node --check tests/helpers/product-assertions.mjs | Correcto, repetido tras ajustes |
| node --check tests/products-contract.test.mjs | Correcto, repetido tras ajustes |
| npm run test:jest:list | Descubre cuatro suites, incluida products-contract, sin router |
| Primera ejecución npm run test:jest | 208 correctas, 3 fallos de preparación, 96 TODO; diferencias de prototipo entre arreglos de contextos Jest/structuredClone en comprobación de orden repetido |
| Segunda ejecución tras corrección | 211 correctas, cero fallos, 96 TODO |
| Ejecución tras reforzar efectos de creación válida | **211 correctas, cero fallos, 96 TODO, 4 suites correctas** |
| Comprobación local de matriz y traza | 11 create + 54 invalid + 3 list + 5 detail = 73; seis ACC coinciden con la matriz canónica RF/HU/CA de spec.md |

Se corrigió la comparación de IDs por valores y la comparación de snapshots
normalizando ambos mediante structuredClone; se mantienen comparaciones completas,
sin rebajar el requisito de cero cambios. Los 211 resultados correctos incluyen
150 de preparación T009 y 61 anteriores. Los 96 TODO son 73 contratos T020 más
23 de acceso T066: **no son pruebas funcionales ejecutadas o aprobadas**.
El wrapper Jest compila API/fixture TS y utiliza configuración sintética; regresión
T007 usa solo dobles y HTTP técnico de loopback. Ningún acceso externo.

## Integración futura y límites

T020 deberá ejecutar estos casos mediante el harness T007 y createProductRouter
real, con casos de uso/puertos dobles apropiados, sin sustituir respuestas del
router. Deberá recoger respuesta, snapshots e INSERT reales del doble y repetir
lecturas sin cambios. No cerrar su aceptación con TODO, errores de importación o
los resultados sintéticos de preparación. No se ejecuta ni modifica T020 aquí.

Compatibilidad a comprobar en T020: el traductor común actual filtra algunos
nombres de campos protegidos/desconocidos. Esta matriz exige diagnóstico de campo
con nombres fijos seguros (incluido el unknown_input de fixture), sin valores ni
eco arbitrario de claves recibidas. Será necesario compatibilizar esa traducción
con las aserciones al integrar; T009 no cambia el helper de producción ni afirma
que ya satisface estos contratos. El requisito de mensaje/campo permanece íntegro.

La candidata SQL sigue requiriendo corrección/verificación de precio y texto y
revisión de permisos antes de aplicar; no se modifica ni ejecuta. No se probaron
RLS, persistencia, caché comercial o Supabase reales. No se ejecutan npm test/verify,
CLI, navegador, migraciones, SQL ni conexión externa. No se leen .env/!.env.example,
no se instalan paquetes y no se inicia T014 u otra tarea. Se conservan 54 RF,
29 HU, 54 CA y backlog de 47 RF. Solo T009 cambia de estado; siguiente pendiente
habilitada en orden: T010.
