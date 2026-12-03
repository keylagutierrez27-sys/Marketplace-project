# T034/F03 — hook acotado y preservación del hook previo

Fecha: 2026-12-02. Solicitud: limitar el nuevo rechazo a **rol anon + métodos
POST/PATCH/DELETE + recurso unimarket_public_products**, dejando las demás
solicitudes a sus controles originales. Solo pruebas locales, sin Supabase.
**F03 failed, corrida blocked, T034 pendiente y 50/69.**

## Candidata ajustada

[Archivo](../../../supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql).
SHA-256 nuevo:

```text
85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd
```

El hash 5278dfee… pertenece a la versión amplia anterior, nunca aplicada
remotamente. Sus resultados siguen como [histórico](034-f03-alternativa-prerequest.md),
no como aprobación del archivo ajustado. La candidata de trigger anterior (4c0a32f…)
y la migración activa (1d799830…) no se modificaron.

El guard ahora requiere simultáneamente current_user=anon, método en esos tres
y ruta exacta del recurso. Considera la ruta interna y su prefijo /rest/v1 para
el mismo recurso. Decodifica escapes ASCII una sola vez: no interpreta + como
espacio ni vuelve a decodificar el resultado. No usa coincidencias parciales:
/rpc/unimarket_public_products y /unimarket_public_products_extra no son ese recurso.
GET, HEAD, PUT, otros roles y otras rutas retornan sin nuevas denegaciones.
Las ACL/RLS y las decisiones de hooks anteriores continúan aplicándose.

Solo concede USAGE del **esquema nuevo** y EXECUTE del guard a anon,
authenticated y service_role para no bloquear la llamada del pre-request en esos
roles API. No se concede escritura, CREATE o TRIGGER ni se usa una clave real
privilegiada. La función sigue SECURITY INVOKER con search_path vacío.

## Conservar un hook existente

El SQL de la candidata **no activa, sustituye ni modifica** la configuración
db-pre-request ni una función existente. Si hay hook previo, nunca se debe
apuntar la configuración directamente al guard nuevo omitiéndolo.

[compose_prerequest.py](../../../tools/f03-lab/compose_prerequest.py) genera solo
SQL revisable para una identidad previa **explícitamente identificada**; no
consulta servidores, ejecuta SQL o modifica configuración. Rechaza nombres
vacíos, no soportados o recursivos. No supone que el hook previo no exista.
Su precheck exige función sin argumentos de retorno void y verifica USAGE/EXECUTE
para los tres roles API modelados. Si falta información o autoridad se detiene;
otros roles/configuraciones requieren revisión específica antes de activar.

La cadena llama primero al hook anterior y después al guard acotado; no captura
ni transforma errores previos. Es SECURITY INVOKER y sus llamadas son totalmente
calificadas. **No fija search_path en la cadena**: así el hook anterior conserva
el contexto que tenía. El guard acotado sí fija su propio search_path vacío y lo
restaura al retornar. No cambia la definición, propietario o ACL del hook previo.

La prueba compuso un hook **sintético** identificado como f03_previous_guard.check_request,
no un nombre supuesto para Supabase. La huella del SQL de esa composición es
`9afa16df4eb6f5e1c9b74a3fad699150057fe2dd59ede26f086591b49f6cf6ae`;
no identifica una composición válida del proyecto real. La identidad/configuración
real del hook o de cadenas por rol debe inspeccionarse con autorización antes de
generar/aprobar el SQL real. Si no se puede conservar todo lo existente, **no activar**.

## Pruebas realizadas

PostgreSQL **17.12** y PostgREST **12.2.3**, imágenes fijadas ya presentes,
red Docker interna, fixtures y JWT sintéticos. Sin descargas, credenciales reales
o archivos .env. [Reporte sanitizado](034-f03-prerequest-acotado.json).

La línea base ya tenía el hook previo activo. Se comparó su comportamiento con
la cadena nueva en **20 casos HTTP**, todos correctos, con salida final 0:

| Caso | Resultado con la cadena | Comprobación |
| --- | --- | --- |
| anon POST/PATCH/DELETE al catálogo | 401/42501 | Mensaje exclusivo del nuevo guard. Antes: 500/55000. |
| anon POST con ruta codificada del catálogo | 401/42501 | Mismo alcance tras una decodificación. |
| GET/HEAD del catálogo | 200/200 | Igual que antes, siete campos y filtros preservados. |
| POST RPC anónimo | 200 | No se bloquea; el RPC confirma que se ejecutó el hook anterior. |
| POST /rpc/unimarket_public_products | 200 | El mismo nombre no convierte un RPC en la ruta del catálogo. |
| POST RPC authenticated y service_role sintéticos | 200/200 | Sin bloqueo nuevo; el hook anterior se ejecuta en ambos roles. |
| POST/PATCH/DELETE de otra tabla | 401/42501 de ACL originales | Misma respuesta de antes, sin mensaje del nuevo guard ni efectos. Pasar el guard no concede escritura. |
| Otra ruta inexistente / barra final | 404 | Misma respuesta del router, no una denegación nueva. |
| PUT del catálogo con cuerpo de control | 400/42703 | Respuesta original conservada: PUT está fuera del alcance solicitado. |
| POST authenticated al catálogo | 500/55000 | La vista sigue no actualizable; ese error original queda fuera del alcance anónimo. No se cuenta como corrección. |
| Denegación anterior en RPC, catálogo y GET | 401/42501 anterior | Mismo mensaje anterior; el nuevo guard no lo oculta ni lo sustituye. |

Además se ejecutaron **15 contextos SQL locales** del guard: los tres métodos
protegidos dan 42501; GET/HEAD/PUT, RPC, otra ruta, nombre parecido y roles no anon
dan 00000 (retorno normal). El prefijo de gateway y escape simple se protegen;
no hay doble decodificación ni eliminación de barra final. No son consultas remotas.

Los RPC del fixture son de lectura, sin datos personales. Uno depende de una
variable transaccional que establece el hook anterior: no basta con obtener 200,
se comprueba que ese hook realmente se ejecutó. El hook anterior llama además a
un helper sin calificar para detectar una alteración indebida de su search_path.
Las denegaciones previas se probaron incluso en el catálogo protegido para
verificar el orden. Se compararon definición, propietario, ACL y configuración
del hook anterior sin cambios.

La instalación del guard y la composición se autenticaron como postgres ordinario,
no superusuario. No se otorgó TRIGGER ni se cambiaron propietarios/membresías
después de tomar la línea base del fixture. La consulta de metadatos para resolver
el hook previo evita conceder al instalador acceso a su esquema privado.

Datos **4/4/3** y estado completo iguales; definición/ACL/RLS de objetos existentes,
membresías y migrador sin cambios; postgres conserva TRIGGER=false. Guard y cadena
no expuestos como RPC. SQL directo a la vista sigue denegado con 55000; no se la
convierte en modificable. El fixture se retiró al finalizar.

## Comandos y límites

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/f03-lab -p test_prerequest_alternative.py
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/f03-lab/validate_prerequest_alternative.py
```

**10 pruebas offline correctas**, más la ejecución local descrita. Dos intentos
anteriores se detuvieron en la creación de la cadena, antes de activarla; el
segundo registró 42501. No se amplió la ACL del hook previo para resolverlo: se
cambió su identificación a consulta de pg_proc/pg_namespace, conservando las
comprobaciones de permisos de los roles invocantes. La candidata acotada no cambió
entre esos intentos y la ejecución final. Todos retiraron sus recursos.

No se conoce aún el hook efectivo real del proveedor y no se adivina. Antes de
cualquier activación debe revisarse su identidad, definición, contexto, permisos,
roles y configuración efectiva, y aprobar por separado la composición exacta.
Sin esa revisión no se autoriza sustituir configuración. El ensayo local no
demuestra equivalencia de gateway/versiones o todos los consumidores de Supabase.
No hubo operaciones remotas, reanudación/limpieza de la corrida bloqueada o tareas
marcadas completas. T034 permanece pendiente, 50/69.
