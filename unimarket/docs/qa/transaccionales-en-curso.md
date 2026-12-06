# Incremento transaccional en curso

Se instalaron las dependencias con npm ci --ignore-scripts. npm informó 22 vulnerabilidades (18 moderadas, 3 altas, 1 crítica); no se ejecutó audit fix ni se modificó el lockfile.

Se añadieron reglas puras de versiones/aceptaciones, cumplimiento/recepción/cancelación y un historial de eventos de pago manual. Dos pruebas Node locales pasaron y el build API pasó. Estas reglas todavía no están montadas: NO acreditan endpoints, persistencia, Storage, UI ni aceptación real. No hay migraciones nuevas ni operaciones remotas.

Pendiente: repositorio transaccional con bloqueo/versión esperada e idempotencia; RPC mínimas, RLS y comprobantes privados; endpoints/OpenAPI; React conectado y pruebas Jest/E2E. La configuración privada existente del receptor se conserva. No se cambia el esquema existente por conjetura.

No se debe presentar este incremento como M04/M05 terminados ni crear el commit final solicitado hasta completar y verificar esos recorridos.

Resultado de esta ejecución: npm run verify terminó con salida 0 y VERIFY_PASS offline-no-sql; Jest existente 741/741 en 16 suites; E2E 40/40; builds web/API aprobados. Cobertura API de líneas 92,35 % (870/942), ramas 89,52 % (564/630), funciones 93,7 % (119/127). La caída respecto al informe anterior incluye las reglas nuevas aún fuera de Jest; las dos pruebas nuevas se ejecutaron separadamente con Node y no deben contarse como Jest ni integración. No se creó el commit final porque el flujo vertical solicitado sigue incompleto.

## Incremento conectado del 06/12/2026 (aceptación remota pendiente)

Se montan GET /agreements, GET /agreements/:id y POST /agreements/:id/commands con guard existente, no-store global y repositorio de RPC por JWT. React usa esos contratos para crear desde solicitud aceptada, versiones, aceptación, entrega/recepción, cancelación e historial de pago. Reintento conserva clave por payload/revisión; objeto de comprobante privado reutiliza ruta por File y compara bytes antes de subir. Descargar usa JWT/Storage.download, nunca URL pública. Los errores no afirman éxito.

Candidata nueva 20261206000100_operations.sql: estado privado RLS sin grants de tabla, bloqueo de solicitud, CAS de revisión, idempotencia por actor/operación/clave, historial JSON append-only por RPC y bucket privado de comprobantes. Solo comprador sube; vendedor lee únicamente referencias enlazadas; tercero no lee. No se borran objetos. La candidata aborta al encontrar tabla existente para obligar a revisar la definición; NO es una migración reejecutable automáticamente ni se aplicó remotamente. Debe auditarse junto a políticas Storage ajenas (políticas permisivas se combinan por OR).

Contrato incremental: specs/003-complete-marketplace/contracts/operations.openapi.yaml. Todavía no integrado al Swagger principal ni a la concordancia completa. No se afirma M04/M05 terminados: faltan QR de receptor, campos estructurados completos del pago, enlace desde detalle de solicitud, E2E de los nuevos controles y auditoría/aceptación real. Banco usa Transferencia de la configuración vigente; no se añade un esquema de bancos inventado. La retirada/reembolso conserva dinero recibido y registra seguimiento externo, sin transferir fondos.

## Resultado estable y alcance del commit incremental

La corrida .tools-verify-operations-04.log terminó con salida 0, VERIFY_PASS offline-no-sql: 744 pruebas Jest en 18 suites, 41 E2E, builds API/web y arquitectura aprobados. Cobertura API: líneas/sentencias 96,72 % (944/976), ramas 88,84 % (621/699), funciones 94,44 % (136/144). SQL candidato: una prueba integrada PGlite aprobada, con múltiples verificaciones de roles, referencias privadas, versiones, repetición idempotente y revisión obsoleta. Ninguno de estos resultados acredita Supabase real.

Las corridas anteriores se conservan: fallos por codificación en textos y comparación entre contextos Jest, corregidos; el E2E nuevo pasó aislado y posteriormente dentro de la regresión completa. No se relajaron permisos ni se marcaron tareas persistentes como aceptadas.

Este commit es incremental, NO cierre de M04/M05. Siguen pendientes QR del receptor, integración del contrato incremental al Swagger principal/concordancia, campos estructurados completos del reporte de pago, E2E completo de comprador y receptor con Storage, prueba remota y revisión de idempotencia de aplicación de la candidata. No se aplicó SQL, no hubo push ni despliegue. Las tres candidatas previas conservan sus SHA-256; T034 no se modificó. Capturas regeneradas y k6 quedan fuera del commit.


## Estado vigente — confianza, administración y reservas (06/12/2026)

Las notas anteriores son históricas; quedan superadas solo en los puntos comprobados aquí. Reputación e incidencias privadas, rol/MFA y administración auditada/Excel, y protocolo de reservas sobre acuerdos existentes están implementados. Se aplicaron seis candidatas nuevas (20261206000200–00700) a UniMarket Desarrollo por CLI explícito tras pruebas SQL locales. Los seis archivos previos y T034 no se reaplicaron ni modificaron.

`npm run verify`: salida 0; 759 Jest/20 suites; 45 E2E; 38 operaciones OpenAPI/163 capturas HTTP; builds web/API. Cobertura API local de ocho módulos: líneas 96,52 % (1054/1092), ramas 85,78 % (851/992), funciones 89,77 % (202/225). Advertencia Vite: chunk minificado >500 kB; no fallo de build. No es ejecución CI.

Aceptación real: API compilada local conectada a Auth/JWT/RPC/Storage de Desarrollo, usuarios/operaciones/comprobantes expresamente TEST ONLY, administrador temporal con MFA real. Se probaron reserva condicionada a pago, carrera de dos confirmaciones, pago conservado, reprogramación de contraparte y conflicto conservando horario previo, evidencias privadas, moderación/categorías/auditoría/Excel, calificación única y promedio. Fixtures retirados con verificación; sin dinero ni cambios de usuarios existentes. UI E2E usa API interceptada y se identifica separadamente.

No se cierra M03 completo: falta catálogo/alta/solicitudes nativas de ofertas de servicios/tutorías. Tampoco QR/reporte P2P estructurado completo, avisos de todos los eventos/correo, aceptación de todas las rutas ni Railway/producción. Registro y matriz exactos: docs/qa/supabase-desarrollo-20261206.json y docs/qa/modulos-transaccionales-20261206.md. Nunca sustituir estos pendientes por la frase ocho módulos completos.
