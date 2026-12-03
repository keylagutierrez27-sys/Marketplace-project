# T041 — control final local sin SQL

2026-11-26. T033 y T040 completas antes de este control. Comando:
PLAYWRIGHT_CHANNEL=msedge seguido de npm run verify. **Salida 0** y
VERIFY_PASS profile=offline-no-sql. Log sintético local conservado en
test-results/t041-verify.txt (ignorado por Git, sin valores privados).

| Verificación | Resultado |
|---|---|
| Arquitectura | 8 módulos, 32 capas, 32 TS; límites y pruebas correctos |
| Tipos | API/web/tooling correctos |
| Regresión técnica sin SQL | 96/96 |
| Clientes web/validación | 10/10 |
| Jest con cobertura | 650/650, 13 suites |
| Puertas negativas | Test y umbral imposible salen 1; comprobador sale 0 |
| OpenAPI | 133 capturas HTTP/8 operaciones; perfil 118 fixtures, 60 ejemplos, 10 schemas; validador 18/18 |
| Navegador | 11/11, incluidos Swagger UI y flujo con contratos sustituidos |
| Build | Vite y API correctos, JSON regenerado desde YAML validado |

Se revisan DTO/errores/no-store mediante contratos y smoke de composición:
sesión solo user_id/enabled, producto sin campos privados de otras fases,
solicitud por participante, errores cerrados sin valores de proveedor. Las rutas
privadas no almacenan respuestas en CDN/navegador. No se demuestra CDN alojada.
Las pruebas de sanitización usan errores sintéticos y nunca logs reales remotos.

El perfil usa variables sintéticas filtradas y modo process, no entorno privado.
Las pruebas de cargador usan archivos temporales sintéticos, no el .env del
repositorio. Las pruebas de dry-run simulan CLI; no ejecutan operación remota.
PGlite queda fuera de verify/npm test: test:sql es opt-in separado y no se ejecutó.
Candidata sin cambios: SHA-256
fd1cc09d6fc1fe75634c7405d9073eb3c9ffe7e1242b4542bea9f8128b548396.

T041 completa solo como control local. No acredita CI en GitHub, persistencia,
JWT/PostgREST/RLS reales, revisión humana del nuevo SQL, nuevo preview ni permiso
de aplicación. T034 permanece pendiente y no se inició. Ver
[faltantes remotos](002-entorno-remoto.md). Sin nuevos RF o alteración del backlog.
