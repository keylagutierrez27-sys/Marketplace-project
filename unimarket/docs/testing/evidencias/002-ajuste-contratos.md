# Corrección documental del ciclo de acceso

Fecha: 2026-11-26. Autoridad: instrucción expresa del solicitante. Solo planificación
y referencias; no implementación o aceptación funcional. El bloqueo histórico
de [T008](008-session-contract.md) queda resuelto mediante separación de entregables.

## Preparación y verificación separadas

| Tarea | Entregable/aceptación prevista | Dependencias |
|---|---|---|
| T008 | Matriz caso/ACC/RF/HU/CA, fixtures sintéticos y aserciones de contrato preparadas; sintaxis/discovery verificables sin importar router real. No prueba denegaciones HTTP ni cierra ACC. | T007 |
| T014 | Actor y puertos M01; consume solo preparación de T008. | T008 |
| T015 | Adaptadores M01 verificables con dobles. | T014, T007 |
| T016 | Caso de acceso, router/guard reales con dependencias inyectables; no exige T066 como entrada. | T015, T008, T007 |
| T066 | Suite T008 completa contra router/guard reales, mediante harness T007 y puertos dobles; todos los positivos/negativos ejecutados sin omisiones, con errores/no-store y denegación antes del puerto comercial. | T008, T016, T007 |
| T017 | Reglas de producto tras acceso HTTP verificado. | T011, T066 |
| T027 | Composición final tras contratos de los tres routers; no primera ejecución del contrato. | T016, T066, T020, T026, T013 |

T066 es nueva solo como separación del trabajo de verificación ya previsto. Se
conservan T001–T065 y se añade T066, sin renumerar, ampliar negocio, duplicar horas
o prometer fecha. Ningún checkbox cambia. T008/T066 están pendientes. T009/T010
siguen siendo preparación y T020/T026 mantienen su ejecución final con router real.
El siguiente trabajo es T008; no se realiza en esta corrección documental.

## Cobertura conservada: planificada, no ejecutada

| ACC | Implementación / verificación local | Verificación del recorrido real |
|---|---|---|
| 01–03 | T014–T016/T066; T028–T029 para Auth/logout de interfaz | T035/T036/T038 |
| 04–06 | T017–T020, T009/T011 y T030 | T035/T036/T039; mensaje y cero registros por cada entrada inválida |
| 07–08 | T018–T020/T009 y T031 | T035/T036/T038 |
| 09–12 | T021–T022/T025–T026, T010/T012 y T032 | T035/T036/T037 |
| 13–16 | T023/T025–T026, T010/T012 y T032 | T035/T036/T037/T038 |
| 17–19 | T024–T026, T010/T012/T013 y T032 | T035/T036/T037/T038 |
| 20 | T007/T066/T020/T026/T028 y pruebas de errores/DTO | T036/T038/T039 |
| 21 | T029–T033 | T039 |

Los nueve FR y seis SC se mantienen asociados a estos ACC. ACC-S2-05 explicita
T008 como preparación, T066 como acceso HTTP y T054 como prueba de caché con
espía/integración. Los diez ACC-S2 conservan tareas. Un guard en ruta técnica de
prueba no reemplaza pruebas de catálogo/caché ni demuestra RLS remoto.

Los veinte campos propios del modelo mantienen citas canónicas explícitas:

| Definición canónica en data-model.md | Tarea implementadora |
|---|---|
| public.unimarket_demo_members.user_id, enabled | T014 |
| public.unimarket_products.title, description, category, price_amount, condition_description | T017 |
| public.unimarket_products.id, owner_id, image_paths, is_available, created_at | T019 |
| public.unimarket_purchase_requests.id, product_id, buyer_id, seller_id, idempotency_key, status, created_at, decided_at | T021 |

Las abreviaturas de campos en esta tabla usan el prefijo de su misma fila; las
citas de tareas conservan cada identidad completa y enlaces canónicos. No cambian
campos, tipos, restricciones SQL ni las políticas aprobadas en T006.

## Comprobaciones documentales previas al análisis final

Recorrido local del grafo extraído exclusivamente de las cláusulas Depende:
66 IDs únicos, 111 aristas, cero referencias a tareas inexistentes y cero ciclos.
Diez tareas ya completas, sin cambio de estados. Inspección semántica de T008:
su aceptación ya no requiere T016, y T066 no es dependencia de T014–T016.

Los 21 ACC tienen citas explícitas en tareas además de los cierres globales;
los 20 campos tienen citas en tareas implementadoras. Backlog conserva 54 RF,
29 HU, 54 CA y 47 RF posteriores (F2/F3/F4/F5: 15/16/7/9). El primer conteo
por búsqueda general de F2–F5 incluyó menciones residuales en filas F1 y falló;
se corrigió el método a la sección canónica de 47 filas, con conteos correctos.

Hash de candidata sin cambio:
62BAD80A1611F22DF8BE8DE02E9553361B90960926A5387734C050984F625708.
Sin SQL ejecutado/modificado, lectura de archivos privados o conexión. T005/T006
no autorizan aplicar; T034/T062 pendientes. Las observaciones técnicas SQL-R01–R04
no se cierran con este ajuste de dependencias. El análisis final speckit-analyze
se informa en la respuesta, en modo de solo lectura tras estas correcciones.
