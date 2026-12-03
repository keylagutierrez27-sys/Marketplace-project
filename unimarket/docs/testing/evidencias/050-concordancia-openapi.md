# T050 — concordancia HTTP/OpenAPI local, completa

2026-11-26. T048/T049/T027 satisfechas. tests/openapi-contract.test.mjs ejecuta
routers/casos reales mediante montaje aislado; puertos externos dobles, sin SQL.
Captura método/ruta/cuerpo/status/DTO/cache-control y valida con el perfil Python
existente contra YAML canónico. Referencias externas rechazadas por Registry.

Resultado: test:jest salida 0, 650/650 pruebas, 13 suites.
OPENAPI_HTTP_PASS captures=133 operations=8. Recorre seis paths, ocho métodos/
operaciones, schemas de cuerpo, parámetros válidos, DTO/códigos y seguridad bearer
declarada. Matrices de productos/solicitudes incluyen entradas inválidas, estados
finales, privacidad y fallos; sesión se comprueba vía router/caso M01 reales.
Cada inválido de producto exige fields, cero INSERT y snapshot idéntico. Reintento
de producto oculto exige solo authorize/findOwnAttempt y snapshot sin cambios.
No se consulta disponibilidad ni escribe antes de devolver el intento previo.

Toda captura exige no-store. No se afirma bypass CDN real (T065). Tres controles
negativos mutan cache-control, status no documentado y DTO: validador sale 1.
No se toma una respuesta fabricada como evidencia del router: solo se sustituyen
fuentes externas y se ejecutan casos reales. JWT/PostgREST/RLS remotos pendientes.

check:openapi/test:openapi y verificaciones de CI/local se consolidan en T040/T041.
Esta evidencia posterior prevalece sobre bloqueos históricos de T027/Swagger.
