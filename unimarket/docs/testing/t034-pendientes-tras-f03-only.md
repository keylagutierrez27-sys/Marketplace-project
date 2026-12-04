# T034 — revisión de pendientes tras una comprobación aislada del catálogo

2026-12-03. Revisión exclusivamente documental. **JSON recibido posteriormente
de la operadora**: [resultado aislado](evidencias/034-f03-only-resultado-reportado-2026-12-03.json),
F03_catalog_only_completed, cinco checks correctos y tres denegaciones, datos y
artefactos sin cambios según el ejecutor. No es una nueva ejecución de Codex.
T034 pendiente; 52/69. F03 failed histórico y corrida blocked sin cambios.

Actualización local de integridad: [contrato por fases renovado tras revisión de
la base de dependencias](evidencias/034-linea-base-dependencias-2026-12-03.md).
CheckOnly salida 0, localImplementationReady=true y remoteExecutionReady=false;
phase_hash_mismatch resuelto para ese corte. Esto no resuelve la continuidad
desde blocked ni recupera el JWT previo de D; no habilita F04–F11.

Diseño local posterior: [suplemento F04–F11](t034-f04-f11-diseno.md), con registro
separado, 16 guardas y 26 pruebas offline planificadas, ninguna implementada o
ejecutada. No hay entrypoint ni perfil remoto habilitado. El perfil íntegro sigue
bloqueado por el JWT previo D; un perfil parcial requiere revisar su cobertura.

Fuentes: [plan F01–F11](t034-plan-rls-fixtures.md),
[procedimiento manual vigente](t034-hook-sql-editor-manual.md),
[alcance F03-only](t034-f03-only.md) y
[T034–T039](../../specs/002-first-delivery/tasks.md).
Las entradas antiguas de preparación no sustituyen los estados posteriores del
expediente ni autorizan iniciar New o recrear fixtures.

## Qué aporta el resultado aislado recibido

El JSON reporta GET/HEAD 200, POST/PATCH/DELETE 401 con SQLSTATE 42501,
httpAttempted=httpChecksPassed=5, denialsPassed=3, dataUnchanged=true y
artifactsUnchanged=true. Conserva applicationEnabled=false, T034Complete=false,
F03Historical=failed y remoteAttempted=true. Se registra como evidencia aportada,
no inferida de la preparación local o de la instalación del hook.
Solo cubre GET/HEAD y las tres denegaciones de la vista con el inventario acotado:
no acredita tablas base, actores autenticados, otras rutas/RPC o todas las
propiedades de RLS. No se debe repetir F03-only para producir otra evidencia.

## Pendientes de T034 que requieren Supabase

No se propone repetir resultados válidos ya registrados. Donde hay observaciones
históricas se debe primero revisar su cobertura e integridad, no promoverlas a
passed ni volver a ejecutar automáticamente.

| Caso o control | Estado documentado y verificación pendiente |
| --- | --- |
| Instalación/configuración del hook | Consolidar resultados actuales de definición/firma/propietario, INVOKER, search_path, ACL efectivas y exposición. La diferencia LF/CRLF del cuerpo ya está explicada en el expediente; no cambia el hash del archivo ni prueba por sí sola esos controles. Q6 posterior debe mostrar solo el hook esperado en authenticator/base postgres, otros ajustes intactos. El resultado HTTP aislado no inventa esas observaciones de catálogo. |
| F01 — identidad | Histórico observed. Revisar evidencia de login e identidad A/B/C, cuenta deshabilitada D, E sin membresía y rechazo privado por sesión ausente/inválida; no basta crear las cuentas. El caso de JWT previo de D necesita la sesión original retenida, no un token nuevo obtenido después. |
| F02 — vista pública | Histórico observed. Consolidar V y actores autenticados: P_A/P_B visibles, P_H/P_D excluidos y siete campos; F03-only solo comprueba anon y sus cuatro UUID, no todos los actores o todo el contrato de listado/detalle. |
| F03 — tablas base y vista | Histórico failed, sin sobrescribir. JSON aislado recibido y registrado aparte: catálogo passed con cinco checks, tres denegaciones y datos sin cambios. Revisar evidencia ya existente de seis lecturas anónimas de tablas base (* y columna conocida) y POST/PATCH/DELETE a cada una de las tres bases, con cero efectos. El subconjunto catálogo no acredita esos controles ni debe repetirse para suplirlos. |
| F04 — membresía | not_run: cada actor ve solo su membresía; E ninguna, D su fila disabled; alta propia, cambio enabled y acceso ajeno no habilitan negocio ni alteran datos. |
| F05 — productos visibles | not_run: A/B/C disponibles de propietarios habilitados; A accede a su P_H por tabla, B/C no; vista pública lo oculta incluso a A; D/E sin lectura base. |
| F06 — creación y columnas | not_run: una creación P_N por A con cinco campos permitidos y propietario/disponibilidad/fechas derivados; D/E denegados; campos protegidos, UPDATE y DELETE sin efectos. Contrastar API y Data API. |
| F07 — validaciones | not_run: P_N creado con 1.230 y leído 1.23; conservar evidencia de 1.23 en productos iniciales; rechazar 1.231, negativos, vacío/espacios sin registros nuevos. No añadir otra creación positiva fuera del presupuesto. |
| F08 — solicitudes | not_run: una R_N por B sobre P_A con partes/estado derivados; denegar autocompra A/P_A y B/P_B, nuevos intentos sobre P_H/P_D, D/E y campos falsificados, sin efectos inesperados. |
| F09 — privacidad histórica | not_run: A/B ven R_A/R_R/R_H; C/D/E no. R_H sigue accesible a sus partes pese al producto oculto; API da 404 uniforme a ajeno/inexistente. |
| F10 — decisiones | not_run: negativos B/C/D/E antes de modificar R_A/R_R; A acepta R_A y rechaza R_R con fecha, preservando partes/fechas iniciales. Repetición sin reescribir decided_at, conflicto incompatible y denegación de reapertura/campos protegidos/borrado. |
| F11 — idempotencia | not_run: API de B devuelve el mismo resultado con clave/producto de R_N y R_H oculto; nueva clave para P_H no crea, clave de R_H/P_B da conflicto sin sustitución. Secuencial, no prueba concurrencia. |
| Otros efectos del hook | Según la fase C del plan, comportamiento preservado en GET/HEAD y otras rutas/roles/RPC de lectura previamente delimitados. F03-only no ejecuta RPC ni prueba actores autenticados. Revisar cobertura antes de ampliar comprobaciones; no escribir para demostrar que una ruta pasa. |
| Inventario y limpieza final | Verificar destino/identidades/UUID y dependencias actuales. Solo al llegar a la fase revisada: solicitudes → productos → cuatro membresías mediante SQL Editor y comprobación de ausencia; después cinco cuentas por Auth-only y nueva verificación completa. Solo entonces cierre y liberación del lock correspondiente por el ejecutor. No se ejecuta ni prepara SQL de limpieza en esta revisión. |

Cada denegación exige comparación autorizada antes/después de los IDs/valores
relevantes, no solo un error HTTP. Las comprobaciones funcionales usan anon o JWT
de los actores; lecturas administrativas no demuestran RLS. El presupuesto sigue
siendo cinco cuentas/cuatro membresías/cuatro productos/tres solicitudes iniciales,
con como máximo P_N/R_N adicionales (cinco productos/cuatro solicitudes totales).

## Trabajo que sí puede hacerse localmente

1. Completado documentalmente: recibir y validar el JSON aislado, registrado por
   separado con procedencia de la operadora, sin promover el F03 histórico ni
   cambiar archivos de corrida. Esto no completa una tarea funcional.
2. Consolidar esperado/observado/evidencia por actor y canal para F01–F03; identificar
   huecos concretos y evitar repetir comprobaciones válidas por defecto.
3. Revisar una ruta de continuación: el procedimiento vigente indica que Continue
   rechaza blocked y no hay un modo revisado de pasar a cases_ready/F04. Auditar
   guardas y la prueba de disponibilidad del JWT técnico de D con dobles, sin
   editar estados ni afirmar que el token exista por tener checkpoint.
4. Si la continuidad de esa sesión no puede acreditarse, preparar una propuesta
   de reconciliación/cierre abortado por IDs y un plan posterior independiente,
   conservando historia y presupuestos. No iniciar limpieza ni una corrida nueva.
5. Revisar estáticamente el orden de casos, conteos, condiciones de parada y
   futura limpieza. Una revisión o un doble correcto no completa la parte remota.

No hay un cierre funcional adicional de T034 que pueda demostrarse solo con
evidencia local. El bloqueo de reanudación debe resolverse mediante diseño y
revisión; un éxito aislado de catálogo no permite cambiar el checkpoint a mano.

## Orden futuro, sujeto a resolver la continuidad

El JSON aislado ya está registrado; el siguiente paso es resolver localmente
continuidad y sesión D. Solo por una ruta revisada y bajo el alcance vigente, revisar evidencias
F01–F03 y completar los huecos autorizados sin repetir el catálogo aislado;
continuar F04/F05 → F06/F07 (una P_N) → F08 (una R_N) → F09 → F10 → F11.
Tras cada acción, verificar el resultado antes de seguir; cualquier discrepancia
detiene y conserva manifiesto/lock. Al final, limpieza por fases y ausencias
verificadas. Esta secuencia es una propuesta, no un comando habilitado.

T035–T039 siguen siendo posteriores: integración completa y todas las entradas
inválidas (T035), matriz RLS completa (T036), concurrencia real (T037), E2E y
usabilidad con proveedor real (T038/T039). No son requisitos adicionales de T034
ni se ejecutan dentro de F01–F11. Necesitan sus propias dependencias y preparación;
la limpieza de esta corrida no deja fixtures disponibles para ellas.

No se ejecutaron SQL, CLI, conexiones, HTTP, pruebas, carga o limpieza. No se
leyeron ni modificaron checkpoint, manifiesto, origin, lock o datos de corrida.
