# T013 — ejecución histórica con fallos

**Estado posterior:** T067 corrigió la candidata y T068/T013 pasaron con salida 0,
67 resultados correctos y cero fallidos. Véase [evidencia de la nueva revisión](067-068-correccion-validacion-sql.md).
Los resultados fallidos de abajo se conservan como historia de otro hash.

## Repetición expresamente autorizada — 2026-11-26

Se confirmó nuevamente `new PGlite()` sin argumentos, sin URL ni almacenamiento
persistente. El SHA-256 de la candidata coincidió antes y después con el indicado
abajo. Se ejecutó una sola vez en esta intervención:

```text
node --test --test-isolation=none --test-reporter=dot tests/mvp-migration.test.mjs
```

**Código de salida: 1. Resultado: 41 pasaron y 8 fallaron, 49 resultados en total.**
Conteo obtenido de los símbolos `.`/`X` del reporter, antes de `Failed tests`;
incluye los grupos padres. Son **6 casos concretos fallidos y 2 grupos padres
fallidos por sus subtests**, no ocho defectos independientes. Sin contar los tres
grupos padres: 40 casos pasaron y 6 fallaron (46 casos).

| Fallo observado | Resultado |
|---|---|
| `1.231` | No se rechazó como dato inválido y el snapshot cambió: persistencia indebida. |
| `-0.001` | No se rechazó como dato inválido y el snapshot cambió: persistencia indebida. |
| Recorte U+0020 de `title`, `description`, `category`, `condition_description` | Fallaron las cuatro comprobaciones del valor almacenado recortado. |
| Grupos precio y texto | Fallaron como consecuencia de sus dos/cuatro subtests fallidos. |

La salida completa de esta ejecución local con datos sintéticos se conserva en
[013-pglite-dot.txt](013-pglite-dot.txt). No sustituye la salida perdida anterior.
Las comprobaciones de permisos efectivos y la regresión original no figuran
entre los fallos; esto no acredita JWT, PostgREST o permisos remotos.

Se detuvo el trabajo tras registrar el resultado: **T013 no completada** y T027
continúa bloqueada. No se corrigieron pruebas ni SQL, no se leyó entorno privado,
no hubo conexiones a servicios ni aplicación remota. Resolver estos fallos exige
una tarea/autorización posterior; no se inició aquí.

## Registro histórico de la primera invocación

Fecha: 2026-11-26. Alcance autorizado: una ejecución local de T013, sin servicios,
archivos de entorno, cambios de candidata ni aplicación remota.

## Comprobaciones anteriores a la invocación

- El constructor del motor es `new PGlite()`, sin argumentos: no recibe URL,
  `dataDir` ni ruta de almacenamiento persistente. La versión local 0.6.0
  documenta esta forma como motor en memoria.
- Cada contexto registra `context.after(() => db.close())`.
- El test no importa un cargador de entorno, SDK Supabase ni CLI. Usa roles e
  identidades sintéticos. No se leyó `.env` ni `!.env.example`.
- SHA-256 de la candidata, igual al hash fijado por el test antes de crear el
  motor: `62bad80a1611f22df8be8de02e9553361b90960926a5387734c050984f625708`.
  Una comprobación posterior de archivo confirmó el mismo hash. No se modificó SQL.

## Invocación y límite de evidencia

Se invocó exactamente una vez:

```text
node --test --test-isolation=none tests/mvp-migration.test.mjs
```

La respuesta de la herramienta quedó truncada durante la compactación del
contexto y no se conserva un resultado recuperable: faltan el código de salida,
el resumen y los detalles de las pruebas. Por ello **no se acredita éxito ni
fallo de ninguna aserción**, ni se dan por ejecutados todos los casos. Las
diferencias de precio y normalización descritas en la preparación son riesgos
conocidos, no resultados observados de esta invocación.

No se repitió el comando, no se corrigió SQL y no se inició otra tarea. T013
permanece pendiente de evidencia verificable; T027 conserva su dependencia.
Para cerrar T013 hace falta recuperar el resultado original o una nueva
ejecución expresamente autorizada que conserve su salida y código de salida.
No se conectó ningún servicio ni se aplicó SQL remotamente.
