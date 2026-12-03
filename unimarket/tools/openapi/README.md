# Validador local OpenAPI de UniMarket — 1.0.0

Herramienta del repositorio, sin red ni instalación automática. Versiones fijadas
en requirements.txt: PyYAML 6.0.3 y jsonschema 4.26.0; se comprueban al ejecutarla.
Ya estaban disponibles localmente al preparar T048. No se instala nada aquí.

Comandos desde la raíz:

```text
npm run check:openapi
npm run test:openapi
```

El primer comando carga únicamente el contrato conocido y fixtures sintéticos
existentes. Su proceso Python recibe un entorno filtrado y datos JSON por stdin;
no descubre archivos privados, consulta servicios ni ejecuta SQL. Si el sandbox
bloquea iniciar Python (EPERM), se registra ese resultado y se necesita una ejecución
local permitida del mismo comando. No se sustituye el validador por un resultado falso.

El perfil soporta las funcionalidades usadas por este contrato OpenAPI 3.0.3:
GET/POST en las ocho operaciones de fase 1, JSON, parámetros path/query, bearer HTTP, respuestas no-store,
referencias internas a schemas, objetos cerrados, arrays, enum/pattern/format,
límites, allOf/anyOf/oneOf y nullable. Comprueba referencias, tipos/esquemas,
ejemplos y fixtures. Rechaza características no soportadas y toda referencia
externa; Registry también deniega recuperación de recursos. No usa validador web.

Los esquemas se adaptan a JSON Schema Draft 4: nullable añade null al tipo y las
referencias pasan a definitions locales. Los nombres de propiedades no se alteran.
Los campos de texto de entrada usan dos extensiones explícitas:
x-unimarket-ascii-trim y x-unimarket-max-codepoints. Permiten describir el límite
después de recortar U+0020, sin confundirlo con el largo de la cadena original o
con unidades UTF-16. El validador las comprueba; una herramienta OpenAPI genérica
puede ignorarlas. La descripción del contrato explica también estas reglas.

**Límite:** es un validador estricto del perfil de UniMarket, no Swagger Parser,
Swagger UI ni una certificación universal de cualquier documento OpenAPI 3.0.3.
No soporta por omisión callbacks, multipart, OAuth, referencias de archivos/remotas
o PUT/PATCH/DELETE; si se incorporan, hay que ampliar/revisar la herramienta.
No prueba RLS, identidad, propiedad, idempotencia, orden de puertos ni coherencia
temporal entre dos campos: esas reglas requieren las pruebas de casos de uso.
T050 conserva la concordancia HTTP real y T049 la publicación de Swagger UI.

La salida normal contiene versión, conteos y categoría de fallo; no imprime
ejemplos, variables, tokens o excepciones del proveedor. Los tests de la propia
herramienta usan solo documentos copiados y datos sintéticos.
