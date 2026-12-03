# T034 — cierre de corrida y ruta propuesta por SQL Editor

**Revisión estática posterior 2026-11-28:** ver
[hallazgos corregidos y procedimiento operativo](t034-revision-estatica-fases.md).
La continuación técnica se inicia antes de aplicar SQL y conserva el JWT de D
en memoria; requiere señal local de preparación y acuse después del COMMIT.
Se mantiene remoteExecutionReady=false y no se ejecutó una corrida real.

**Estado vigente 2026-11-28:** controlador por fases, checkpoints v2, pausas SQL
Editor, continuación de F01–F11 y limpieza separada implementados y probados
localmente. [Procedimiento vigente](t034-flujo-por-fases.md). El contrato nuevo
mantiene remoteExecutionReady=false para revisión; no se inició ninguna corrida.
El modo histórico sigue bloqueado y la corrida aborted_clean no se reabre.
Las secciones siguientes conservan el análisis y el plan del 27; los puntos
de implementación entonces pendientes se actualizan mediante ese procedimiento.

2026-11-27. Estado: pendiente de implementación de pausas/continuación y revisión;
arranque remoto bloqueado. No nueva corrida, SQL o conexiones en esta preparación.

## 1. Corrida anterior cerrada, no reabrir

Manifiesto local: phase=completed, outcome=aborted_clean, cleanup=complete,
pending=null, cinco cuentas deleted. Reconciliación AuthOnly: accountsDeleted=5,
accountsAbsenceVerified=5. Progreso: las cinco absent y cleanup_verified. Lock
asociado ausente. SHA del original conservado coincide con el de la reconciliación;
la copia sigue registrando el fallo y cinco created. F01–F11 continúan not_run.
Esta es confirmación de los registros locales de los GET/404 del ejecutor y de
la salida comunicada; no una nueva inspección remota.

Las cuentas anteriores fueron eliminadas: no existe una sesión que reanudar para
F01–F11 en esa corrida. No recrear esos UUID, no reutilizar su manifest ni copiar
su confirmación de SQL Editor a otra corrida. Archivar el historial sin alterarlo.
Una corrida posterior tendrá su propio manifiesto y presupuesto, y solo podrá
iniciarse tras revisar e implementar la ruta completa descrita aquí.

## 2. Qué demuestra el HTTP 400 histórico

El código real de prepareMembers envía POST /v1/projects/<ref>/database/query con
Authorization PAT, Content-Type application/json y cuerpo:

```text
query: BEGIN; SET LOCAL lock_timeout='5s';
       INSERT INTO public.unimarket_demo_members(user_id, enabled)
       VALUES (<A>,true),(<B>,true),(<C>,true),(<D>,true);
       SELECT ... WHERE user_id IN (<A>,<B>,<C>,<D>); COMMIT;
read_only: false
```

La clave Admin Auth no se utiliza para ese INSERT. El error conservado es HTTP_400
en members_prepare; el cuerpo original y SQLSTATE no se conservaron. No se puede
reconstruir retrospectivamente si el rechazo fue por permisos, validación del
endpoint, multisentencias u otra causa. No se repetirá la escritura para probarlo.

El diagnóstico observado usó read_only=true y mostró supabase_read_only_user,
SELECT=true, DELETE=false, owner_authority=false. No midió INSERT y no demuestra
la identidad de read_only=false. Por ello el permiso INSERT del canal histórico
es **no confirmado**, no false demostrado. DELETE=false no implica INSERT=false.
Tampoco service_role determina ese resultado: PAT/Management y Admin Auth son
vías distintas y no se ampliarán permisos de ninguna de ellas.

Se añadió INSERT al diagnóstico de metadatos preparado, sin ejecutarlo. Una futura
consulta de solo lectura puede medir has_table_privilege(current_user, tabla,
'INSERT') para su propia sesión. Otra inspección estática propuesta en SQL Editor:

```sql
select pg_catalog.has_table_privilege(
  'supabase_read_only_user', 'public.unimarket_demo_members', 'INSERT'
) as observed_readonly_role_has_insert;
```

Esta consulta no se ejecutó; mide ese rol, no prueba qué rol usaría una petición
de escritura de Management API. No usar SET ROLE, concesiones ni un INSERT de
prueba para diagnosticar. La ruta propuesta no depende de escribir por ese canal.

## 3. Artefactos locales disponibles y límite de preparación

scripts/t034/sql-editor-membership-setup.mjs contiene un generador puro de SQL y
otro SELECT de verificación. No asigna UUID ni crea cuentas, manifiestos o filas.
Acepta solo un futuro manifiesto preparation/pending, pending=members, las cinco
cuentas created, cero fixtures y F01–F11 not_run. Rechaza aborted_clean.

El SQL generado exigirá sesión postgres, autoridad y visibilidad suficientes;
verificará las cinco identidades sintéticas por UUID/correo; bloqueará brevemente
las tres tablas y rechazará dependencias o negocio inesperado. Si hay cero
membresías A–D, insertará exactamente cuatro habilitadas. Si ya existen las cuatro
y son exactamente correctas, no insertará otra vez. Ante 1–3 o una membresía E/
deshabilitada, detendrá sin completar silenciosamente el conjunto. No usa ON
CONFLICT DO NOTHING para ocultar discrepancias. No toca cuentas Auth o permisos.

La verificación posterior exige COMMIT confirmado, expected_session y visibilidad
true, cuatro miembros habilitados/scoped, E/productos/solicitudes=0 y Auth=5.
Los SQL con UUID reales solo se generarán en el temporal privado de un manifiesto
nuevo una vez autorizada esa etapa; no se generaron usando las cuentas eliminadas.

Este generador no es aún un controlador de reanudación. El código histórico de
prepareMembers sigue documentando el intento fallido; no debe ejecutarse.
El contrato tiene remoteExecutionReady=false y ambos puntos de entrada nuevos
(PowerShell y main Node) paran antes de pedir entradas/conectar/crear una corrida
con sql_editor_plan_pending. No hay opción de terminal para saltar esa guarda.
No basta con cambiar el booleano: primero implementar y revisar las fases restantes.

## 4. Continuación futura sin duplicar identidades ni fixtures

| Fase | Entrada y acción prevista | Condición para continuar |
|---|---|---|
| Revisión previa | Implementar controlador por fases y transportes administrativos separados; revisión humana de esta ruta. | Pruebas con dobles correctas, ruta completa incluida limpieza, aprobación de la revisión. Aún bloqueado. |
| Preparación nueva | Una sola corrida nueva, un run, cinco UUID y cinco cuentas sintéticas; registrar planned/inflight/created antes/después de cada llamada. | UUID e identidad exactos, destino dedicado, presupuestos y ausencia previa comprobados. No reutilizar corrida cerrada. |
| Pausa membresías | Guardar pending=members; generar SQL privado para esos mismos UUID; detener antes de productos y solicitudes. | La operadora confirma proyecto/ref en Dashboard, sesión postgres y revisa SQL completo. |
| SQL Editor | Ejecutar manualmente la transacción de membresías y su verificación SELECT. | COMMIT y flags/conteos exactos, sin errores. Registrar resultado sanitizado ligado a run, hash de manifiesto y SQL. |
| Continuación | En la misma corrida, reconocer membresías verificadas y pasar a cuatro productos/tres solicitudes iniciales. | No volver a ensureEmpty/createAccount/prepareMembers ni reasignar UUID; usar sesiones vigentes de esas identidades. |
| Cambios técnicos | Tras conocer y registrar los IDs, pausar para SQL Editor que oculte P_H y deshabilite D. | Verificación exacta del producto/propietario, membresía D y conteos; no usar technicalChanges de Management API. |
| F01–F11 | Continuar solo después de todas las comprobaciones anteriores; API/Data API con clave pública/JWT por actor. | Registrar observaciones, efectos y IDs de P_N/R_N una vez. No sustituir RLS funcional por verificaciones administrativas. |
| Limpieza comercial | SQL Editor con requests → products → members, exclusivamente IDs confirmados; controles de dependencias/conteos y verificación posterior. | Ninguna escritura administrativa de cleanupBusiness por Management API; reconciliación específica si fallo parcial. |
| Limpieza Auth | Modo Auth-only adecuado al nuevo manifiesto y al resultado de limpieza ligado a él. | Validar cinco identidades/ausencias, preservar originales y cerrar solo con limpieza completa; no reutilizar el modo ligado a la corrida vieja. |

Presupuesto sin ampliaciones: cinco cuentas, cuatro membresías, cuatro productos y
tres solicitudes iniciales, hasta P_N/R_N (máximos cinco productos/cuatro solicitudes).
Ninguna carga, concurrencia o E2E queda habilitada por esta propuesta.

## 5. Decisiones de reanudación que debe implementar el controlador

- Separar prepareAccounts de continueAfterMemberships. executePreflight actual
  siempre empieza creando cuentas y no es un comando de continuación seguro.
- La pausa manual debe mantener vivo el proceso y las sesiones solo en memoria;
  comprobar identidad y vigencia al continuar, sin serializar JWT ni contraseñas.
  Los passwords actuales se generan y no se conservan. Si se pierde el proceso/
  sesión, no prometer reanudación: detener, inspeccionar y reconciliar. Un login
  explícito solo será posible con credenciales sintéticas conocidas introducidas
  ocultamente; no inventarlas, restablecerlas automáticamente ni crear sustitutos.
- Persistir checkpoints antes de cada posible escritura. Un estado inflight o
  pendiente ambiguo requiere lectura/reconciliación por IDs, nunca repetir POST
  de productos sin una garantía de idempotencia que hoy no existe en su contrato.
- Registrar claves de idempotencia de solicitudes antes del envío y reutilizar
  únicamente el intento del mismo comprador/clave cuando esté comprobado.
- Un fallo a mitad de F01–F11 no autoriza reiniciar la suite completa: puede haber
  P_N/R_N o decisiones ya persistidas. Registrar y detener antes de duplicar.
- La inspección administrativa de inventario requiere visibilidad completa
  demostrada; SELECT por sí solo no descarta filtrado RLS. Si el canal de lectura
  no lo acredita, usar verificaciones SQL Editor revisadas, sin ampliar privilegios.
- Adaptar generalizadamente la limpieza por fases al manifiesto nuevo. El Auth-only
  actual es para la corrida vieja, fallida antes de fixtures; no acepta borrar
  registros de manifiesto para eludir sus validaciones.

## 6. Verificaciones y revisión pendiente

37 pruebas Node correctas: 7 de generador/puertas, 9 de diagnóstico con INSERT
preparado y 21 regresiones del ejecutor con dobles. 23 controles PowerShell locales
correctos. Se inspeccionan cadenas SQL; no se ejecuta SQL, ni siquiera PGlite.
La prueba de arranque usa entradas ficticias y verifica parada previa a red/journal.

Antes de iniciar otra corrida falta revisar esta ruta e implementar/probar las
pausas, acuses vinculados, continuidad de sesiones, cambios técnicos y limpieza
final por SQL Editor, además de la generalización Auth por manifiesto. No se
declara esa integración completada ni se ofrece un comando de reanudación falso.
T034 permanece pendiente; cierre de la corrida anterior no acredita F01–F11.
