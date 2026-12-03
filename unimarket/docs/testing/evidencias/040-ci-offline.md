# T040 — verificación y configuración CI sin SQL

2026-11-26. T027/T046/T047/T050 completas. Integración local completa; no se
ejecutó GitHub ni se preparó despliegue. Su ejecución real sigue en T055/T063.

verify usa offlineEnvironment filtrado, valores sintéticos y modo process.
Comprueba arquitectura, TOML, tipos API/web/tooling, regresión técnica, clientes
web, Jest/cobertura/puertas negativas, OpenAPI/validador, UI local y builds.
Las llamadas Auth/API en pruebas son dobles/interceptadas; no datos ni cuentas
remotos. npm test ahora ejecuta test:technical; SQL PGlite se conserva aparte
en test:sql y no se ejecuta por verify/CI. No se borra ni declara repetida T068.

.github/workflows/ci.yml conserva push/PR, permissions contents:read, Node de
.nvmrc y Python 3.13. Instala dependencias y Chromium como preparación del runner;
las pruebas usan entorno sintético. npm ci --ignore-scripts evita postinstall.
Sin secretos en PR, jobs de deploy, k6 o suites remotas. Artefactos explícitos de
build/JSON OpenAPI/cobertura son de prueba, no release aprobado para Pages.
La instalación futura en GitHub no se ejecutó desde este turno.

Validación estructural YAML local, permisos/job/comando verify y ausencia de
comandos remotos/SQL: correcta. Pin/lock Swagger 5.36.0 e integridad sha512
comprobados; no se fabrican integridades. Primer npm run verify: salida 0,
VERIFY_PASS profile=offline-no-sql. 96 técnicas, 10 web, 650 Jest/13 suites,
18 del validador y 11 navegador correctas; perfil OpenAPI 118 fixtures/60 ejemplos/
8 operaciones. Tipos/build y ocho módulos/32 capas/32 TS correctos.
Cobertura actual backend activo: líneas/sentencias 97 %, ramas 88,44 % y funciones
95,58 %. Propuesta de umbral T046 sigue pendiente; pruebas negativas de test y
umbral imposible salieron 1 y su comprobador 0. No es un mínimo docente aprobado.

T040 completa como integración/configuración y ejecución local. No equivale a
CI verde alojada, Auth/RLS reales, aprobación de candidata o aplicación remota.
T041 realizará el control final después de este cierre; T034 no se inicia.
