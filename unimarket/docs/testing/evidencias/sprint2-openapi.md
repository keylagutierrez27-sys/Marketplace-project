# T048 — contrato OpenAPI validado localmente

**Estado posterior vigente:** T049 y T050 completas; Swagger UI 5.36.0 sirve
assets/esquema locales y las ocho operaciones pasan 133 capturas HTTP reales con
infraestructura doble. Ver [T049](049-swagger-local.md) y [T050](050-concordancia-openapi.md).
Los bloqueos siguientes se conservan como historia, no estado actual.

Fecha: 2026-11-26. **T048 completa**. Dependencias T006/T044 satisfechas. No se
inician T049/T050: dependen además de T027, bloqueada por T013/SQL prohibido.
No se implementa Swagger UI ni se afirma que esté servido el documento.

## Artefactos y herramienta realmente utilizada

- specs/002-first-delivery/contracts/openapi.yaml: OpenAPI 3.0.3, seis paths,
  ocho operaciones, diez schemas. Sesión/productos/solicitudes/decisión; bearer
  obligatorio, UUID, cuerpos mínimos cerrados, precio string exacto, errores y
  no-store. Sin endpoint Auth propio o catálogo anónimo.
- tools/openapi/validator.py, versión 1.0.0: validador estricto del perfil usado
  por UniMarket, implementado en el repositorio. PyYAML analiza YAML; jsonschema
  Draft 4 valida esquemas adaptados/ejemplos, con resolución solo interna y
  Registry que deniega recuperación externa. Características desconocidas fallan.
- tools/openapi/requirements.txt fija las versiones ya instaladas: PyYAML 6.0.3,
  jsonschema 4.26.0, referencing 0.37.0, attrs 26.1.0,
  jsonschema-specifications 2025.9.1 y rpds-py 2026.6.3. Se verifican al ejecutar;
  no se instalaron paquetes ni se consultó el registro.
- scripts/check-openapi.mjs y scripts npm check:openapi/test:openapi: proceso
  aislado con entorno filtrado y fixtures sintéticos por stdin UTF-8. Sin cargar
  archivos privados, SDK o código SQL. No hay descubrimiento de archivos externos.
- tools/openapi/test_validator.py: pruebas positivas/negativas del validador.
  Alcance y límites en tools/openapi/README.md.

**Límite explícito:** no se usó Swagger Parser ni un validador universal de OAS.
Esta herramienta valida íntegramente el perfil declarado que usa este contrato;
no certifica todas las funcionalidades posibles de OpenAPI. Rechaza, en lugar de
ignorar, características no soportadas. Tampoco sustituye concordancia HTTP T050,
pruebas RLS, autenticación real, propiedad o comportamiento transaccional.

Las extensiones x-unimarket-ascii-trim y x-unimarket-max-codepoints expresan y
validan el límite tras recortar U+0020; un consumidor genérico puede ignorarlas.
No se puso maxLength sobre la cadena original para rechazar indebidamente espacios
que la API recorta. Precio acepta 1.230 como 1.23 y rechaza 1.231/negativos sin
redondeo. Null/estado de decisión son coherentes; 201 de solicitud exige pending
sin fecha, 200 de decisión exige accepted/rejected con fecha. Comparaciones entre
campos e identidad siguen en casos de uso, no se atribuyen al esquema.

## Resultados reales

| Comando | Resultado observado |
|---|---|
| npm run check:openapi, primera ejecución restringida | No pudo iniciar Python: EPERM; no se atribuyó éxito |
| Primera ejecución local permitida | Fixture mismatch; el pipe de Windows no tenía UTF-8 explícito |
| Tras fijar PYTHONUTF8/PYTHONIOENCODING y completar ejemplos | **PASS: 6 paths, 8 operaciones, 10 schemas, 60 ejemplos y 118 fixtures SDD** |
| npm run test:openapi | **18/18 pruebas correctas** |

Las ejecuciones finales se realizaron con permiso de ejecución local fuera de la
restricción de inicio de Python; no se cambió a servicio web ni se usó red. Se
conservan versión/resultado, no credenciales o payloads en logs. Los 118 fixtures
son los inputs válidos/inválidos de producto y solicitudes, más DTOs sintéticos
ya existentes. Las denegaciones de negocio no se interpretan como invalidez del
cuerpo: por ejemplo, autocompra tiene cuerpo válido pero regla prohibida.

Las 18 pruebas comprueban contrato/versiones, referencias externas/inexistentes,
operación ausente, claves YAML duplicadas, operationId duplicado, security pública,
cabecera cacheable, parámetro ausente, feature/tipo no soportado, ejemplo inválido,
precio/ceros, texto Unicode/recorte, nullable/estado, campos extra/UUID, expectativa
de fixture incorrecta y errores sin contenido privado. Todas sin SQL o proveedores.

Traza de soporte conservada: ACC-01–20, RF-03/HU-02/CA-03, RF-06/HU-03/CA-06,
RF-07/HU-04/CA-07, RF-10/HU-06/CA-10, RF-22/HU-13/CA-22, RF-23/HU-14/CA-23,
RF-32/HU-17/CA-32. Ningún CA se cierra por publicar una especificación. 54 RF,
29 HU, 54 CA y backlog de 47 RF conservados; candidato SQL sin cambio.

No se ejecutaron SQL, PGlite, migraciones, CLI Supabase, servidor o despliegue.
No se leyeron .env/!.env.example ni se conectaron servicios. Se inspeccionó
T013 solo en texto; [alcance SQL antes de pedir autorización](013-alcance-sql-local.md).

## Historial previo: bloqueo por paquete especializado ausente

# T048 — bloqueada por validador local ausente

Fecha: 2026-11-26. Dependencias T006/T044 satisfechas. No se marca completa:
requiere contrato OpenAPI 3.0.3 y validación de referencias/esquemas mediante
herramienta local fijada. No se presenta una comprobación parcial como validación.

Comprobaciones locales: no existen node_modules/@apidevtools/swagger-parser ni
node_modules/@apidevtools/openapi-schemas; Python no tiene openapi_spec_validator.
npm cache ls @apidevtools/swagger-parser devolvió cero entradas. No se ejecutó
instalación ni se consultó registro/red. La tarea se omite bajo la restricción
de no conectar servicios; no se crea contrato sin su verificación de aceptación.

Para otro lote: proporcionar/fijar un validador compatible disponible localmente,
o autorizar su obtención del registro, y ejecutar la tarea completa. Esto no
requiere Supabase o SQL, pero el recurso de validación no está disponible ahora.
No se cancela ni elimina el entregable; T049/T050 siguen además bloqueadas por
T027. Sin valores privados, .env, SQL o servicios externos.
