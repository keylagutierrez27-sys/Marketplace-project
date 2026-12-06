# Lote local 003 — marca, avatar, disponibilidad y avisos

Fecha: 05/12/2026. Fuente de trabajo: E:/Marketplace-project-publication/unimarket, rama original development/cors-local, HEAD 69a24f9. Se conserva el incremento anterior 98405cf y todos los cambios locales. No se declara la aplicación completa ni integrada remotamente.

## Implementación de este lote

| Bloque | Acción real implementada localmente | Persistencia preparada | Estado |
| --- | --- | --- | --- |
| Marca/favicon | PNG original conservado, ICO 16/32/48, PNG 16/32/48/180/192/512, apple-touch y manifest; carga/decode comprobada por navegador | Assets propios /brand; sin CDN externa ni PWA inventada | T302 completada localmente; despliegue pendiente |
| Avatar de perfil | Selección/vista previa y JPEG/JFIF/PNG normalizado; subida no-upsert, referencia confirmada, recarga, retiro explícito de referencia; reintento reutiliza objeto exacto y comprueba bytes ante respuesta perdida | Bucket candidato unimarket-avatars privado, 5 MiB; profile_photos, unimarket_profile_avatar/unimarket_set_profile_avatar y helpers acotados | Implementado/probado con dobles y SQL local; no aplicado ni validado en Supabase |
| Disponibilidad propia | Pausar/retirar y reactivar desde Mis publicaciones con confirmación; actor/propiedad en aplicación y RPC; invalida caché, conserva datos y solicitudes | RPC unimarket_product_availability; cambia solo is_available | SQL candidato; falta aceptación remota y otros estados RF-09 |
| Notificaciones | Listar avisos propios, filtrar, abrir solicitud autorizada, leer uno/todos explícitamente; error de consulta no se muestra como lista vacía; lectura parcial no afirma éxito total | notices privada, RPC de lectura propia y trigger candidato de nuevas solicitudes/decisiones | Solo eventos de solicitudes de producto; no backfill, sin correo ni eventos de acuerdos/pagos/reservas aún implementados |
| CORS desarrollo | Solo origen http://127.0.0.1:5173 con opt-in development; vacío desactiva CORS, cualquier otro origen configurado se rechaza | Configuración de proceso, no cambió Railway | Diez pruebas locales enfocadas aprobadas; servicio real no verificado |
| SDD | Feature 003 con spec/plan/tasks/data-model/research/contracts/quickstart; 54 RF individuales trazados y 22 tareas sin ciclos | Ninguna operación comercial por redactarlo | Una tarea local completada; aceptación persistente pendiente |

Se reutiliza el Auth/cliente Supabase existente. No service_role comercial, no otro Auth, no pago automático. La proyección pública de productos no cambia sus siete campos ni sus filtros. El avatar público solo se puede leer cuando esté enlazado a un perfil de miembro confirmado/habilitado; objetos huérfanos siguen privados. Retirar/reemplazar foto no purga objetos: la retención/purga sigue pendiente y no se borra nada automáticamente.

## Pruebas reales ejecutadas localmente

| Comando / bloque | Resultado | Qué NO acredita |
| --- | --- | --- |
| npm run verify (final, verify-03.log) | salida 0; VERIFY_PASS offline-no-sql | No Supabase/Railway real |
| Técnicas dentro de verify | 97 aprobadas | No identidad/proyecto remoto |
| Clientes web dentro de verify | 41 aprobadas, incluidas 7 de avatar y 1 de marca | SDK transportado con dobles |
| Jest | 741/741 en 16 suites | No RLS/Auth/Storage del proveedor real |
| Cobertura API | líneas/sentencias 96,98 % (870/897); ramas 89,8 % (564/628); funciones 95,2 % (119/125) | No cobertura total del producto ni cierre de RF pendientes |
| OpenAPI | 19 operaciones, 14 rutas, 20 esquemas; 138 ejemplos, 121 fixtures; concordancia de 144 capturas HTTP | Contratos/router local y persistencia sustituida |
| Validador OpenAPI | 19 pruebas aprobadas | No esquemas remotos |
| E2E | 40 aprobadas con Edge local, móvil/escritorio | Salida externa interceptada, no integración real |
| node --test --test-isolation=none --test-reporter=dot tests/account-candidates.test.mjs | 5 pruebas aprobadas | PGlite efímero en memoria, sin conexión/almacenamiento persistente; no Supabase/PostgREST |
| node --test --test-isolation=none --test-reporter=dot tests/development-cors.test.mjs | 10 aprobadas | No confirma configuración desplegada |
| Builds web/API | aprobados; JS 624,18 kB/gzip 172,30; CSS 77,91 kB/gzip 19,64 | Advertencia >500 kB sigue abierta; sin carga ni escalabilidad acreditada |

El primer verify del lote falló en el test negativo de referencias externas por orden de esquemas. Se agregó una comprobación previa de referencias, sin acceder a URIs, y un test de orden invertido; no se relajó la guarda. Segundo verify pasó. La revisión final separó error de consulta de notificaciones de vacío confirmado y amplió el E2E; el tercer verify completo pasó. Logs locales de intentos en .tools/sdd003/ (ignorados, no evidencia de CI real). Antes de regenerar capturas se conservaron las 25 previamente modificadas en .tools/sdd003/pre-verify con hashes.

Las pruebas SQL verifican propietarios/terceros, bucket privado, ausencia de lectura de objetos no enlazados, retiro de referencia sin borrado, idempotencia y aborto por colisión. No se aplicó SQL remoto. Los privilegios efectivos heredados y cualquier política Storage ajena deben revisarse en el proyecto real; un REVOKE directo o un bucket privado no demuestran por sí solos el aislamiento.

## Candidatas nuevas, NO aplicadas

- `supabase/candidates/20261205000300_product_owner_availability.sql` — SHA-256 `49357fa237b19eeb99e9ad24c64edeab33c18bbce2c88566b038536e456ded06`.
- `supabase/candidates/20261205000400_private_profile_avatars.sql` — SHA-256 `399bd963d2ad2396c118af04eb855df0ddb39f321c6ccd6ad2c8faa7405ab456`.
- `supabase/candidates/20261205000500_request_notifications.sql` — SHA-256 `9ec855d8944921bb2f3a9b2f7d79e01f3b512322e38540b3c0cd7d2d75020843`.

003: solo RPC de disponibilidad del dueño, sin DELETE ni permiso directo de UPDATE. 004: tabla privada de referencia de avatar, bucket separado y sus tres políticas por nombre; sin eliminar políticas de otros buckets. 005: tabla privada de avisos y trigger nuevo para eventos futuros, sin backfill ni lectura de fixtures históricos. Cada archivo es transaccional y debe abortar ante conflictos detectados. Es obligatorio auditar metadatos y definiciones antes de aplicarlos, incluyendo restricciones, propietarios, ACL efectivas y políticas ajenas; sus pruebas locales no sustituyen esa inspección.

Se conservan las candidatas previas 001/002 para RPC owner/detach y perfil/receptor, sin afirmar que faltan o se aplicaron en remoto. No se reejecutó la candidata grande.

## Herramientas SDD y conservación

Se ejecutaron los comandos disponibles: specify --help, resolve-template.ps1 spec-template -Json, setup-plan.ps1 -Json, setup-tasks.ps1 -Json y check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks, con SPECIFY_FEATURE_DIRECTORY para 003. No se instalaron herramientas ni se inventaron comandos CLI speckit-*. El primer setup-tasks detectó correctamente spec.md ausente; después de crearlo se repitió y el prerequisito pasó. .specify/feature.json apunta a 003. No había extensions.yml/hook registrado.

Se revisaron estáticamente las dependencias: 22 tareas, sin ciclos ni referencias inexistentes. 54 RF únicos trazados, 29 HU/54 CA conservados en línea base. No se marca aceptación de persistencia por pruebas con dobles. T034 conserva 52/69 y estado pendiente, sin cambiar corrida, checkpoint, manifiesto, lock, hook, SQL aplicado ni candidatas históricas. No New/Continue/F04–F11 ni limpieza. El JWT previo de D sigue irrecuperable.

## Límites y trabajo pendiente

- Sin variables operativas de Supabase en el proceso y sin destino confirmado privadamente: no se hicieron conexiones, consultas, cuentas, fixtures, limpieza ni aplicaciones. No se leyó .env ni se utilizó el valor mostrado por el IDE. La inspección de metadatos propuesta está en specs/003-complete-marketplace/contracts/metadata-audit.sql y NO se ejecutó.
- Producción confirmada por usuaria: marketplace-project-production-91a162e6.up.railway.app, frontend y /api/v1, rama principal. API de desarrollo: marketplace-dev-f294643e.up.railway.app; rama conectada aún sin confirmar, frontend de desarrollo no confirmado. Root Directory esperado /unimarket, Dockerfile. Una rama no es una carpeta. No se cambió Railway, producción ni variables de CORS remotas. Ningún dominio actualizado por este lote.
- Sigue sin implementarse el backend persistente completo de servicios/tutorías/horarios, acuerdos versionados, reportes/comprobantes/revisión P2P, reservas/enlaces/reprogramación, reputación, incidencias y administración. No se atribuye todo ese trabajo pendiente exclusivamente a credenciales; también faltan contratos/modelos detallados, implementación y pruebas. Los simuladores existentes permanecen identificados y no satisfacen esos RF.
- QR de receptor, compartición de datos tras acuerdo aceptado, correo comercial y eventos adicionales de avisos pendientes. El receptor privado y una notificación de solicitud no acreditan pago, reserva ni acuerdo completado.
- Cancelación/reembolso, bloqueo temporal/expiración de solicitudes, cambios económicos, retención/purga y alta/MFA administrativa requieren sus decisiones/configuración; no se fijaron multas/plazos/automatismos.

Próxima acción segura: confirmar privadamente el Project URL/proyecto y el servicio/rama de desarrollo, ejecutar solo la auditoría de metadatos revisada, comparar objetos reales y aplicar únicamente lo ausente autorizado. Las pruebas reales deben usar manifiesto nuevo de IDs sintéticos, distinto de T034, y limpieza limitada/verificada. Continuar en paralelo con T307 y contratos de acuerdos sin fingir aceptación real.

## Archivos y commit

[Lista exacta de archivos de esta continuación](003-archivos.json), comparada contra el commit local de revisión 98405cf. [Matriz individual RF/HU/CA](../../../specs/003-complete-marketplace/traceability.md), [tareas](../../../specs/003-complete-marketplace/tasks.md) e [inventario actualizado de controles/módulos](2026-12-05-cobertura-integral/inventario.md).

La rama original y su índice se conservan. El commit local de revisión de este lote, si se crea, se informa en el chat para evitar autorreferencia de hash en el archivo. No se publica ni despliega por faltar confirmación del servicio de desarrollo. Los cambios previos ajenos y capturas regeneradas no se incorporan al commit de código.
