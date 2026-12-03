# T005 — vista previa manual desde PowerShell independiente

Estado: comando preparado y probado con dobles. **T005 pendiente de recibir
resultado manual**; no hay nuevo dry-run remoto ejecutado por Codex.

Abra PowerShell desde Windows, fuera del terminal de Codex/CI. Confirme
privadamente el project ref del proyecto exclusivo de desarrollo y prepare en
ese proceso `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`,
`SUPABASE_DB_PASSWORD` y `UNIMARKET_TARGET=development`.
No pegue secretos en comandos que queden en historial ni los envíe al chat.
El comando no abre `.env` y no obtiene variables de otros archivos.

Ejecute, sin argumentos:

```powershell
powershell.exe -NoProfile -File E:\UniMarket\scripts\preview-mvp-manual.ps1
```

También existe `npm run preview:mvp:manual` desde la raíz, en esa misma consola
humana. No ejecute las dos variantes: son la misma operación.

El comando valida las cuatro variables, `development` exacto y formato del ref.
La configuración local usa `[local_smtp]` para CLI v3, con `enabled=false`;
la sección antigua `[inbucket]` impedía cargar la copia temporal y fue corregida.
La copia corregida pasó `config validate` local sin red ni lectura de `.env`.
Antes de iniciar la operación compara en memoria el único argumento
`--remote=<ref>` construido con `SUPABASE_PROJECT_ID`; ConPTY repite la guarda.
El resumen muestra `argumento_destino_coincide=true`, sin depender de metadatos
de la salida de texto. Un argumento distinto, implícito o duplicado se rechaza.
Esto comprueba la construcción del comando, no certifica por sí solo que el
proyecto configurado sea el dedicado: confirme ese punto privadamente.
Reutiliza la preparación y limpieza temporal de `preview-mvp.mjs`: copia solo
config.toml y el SQL candidato, fija HOME/APPDATA/TEMP en ese temporal y transmite
un entorno mínimo al binario local. El formato de ref no prueba propiedad del
proyecto: la confirmación privada del operador es requisito previo.

La única operación remota construida es:

```text
supabase db push --dry-run --remote=<SUPABASE_PROJECT_ID> --workdir <temporal aislado>
```

No usa JSON, `--yes`, `--debug`, respuestas canalizadas ni `SUPABASE_YES`.
La CLI recibe una pseudoterminal ConPTY; su salida se captura en memoria con
límite de tamaño/tiempo y nunca se vuelca íntegra a pantalla o disco. Solo se
imprime un resultado sanitizado. No se inicia una ventana o sesión remota aparte.

**No confirme una aplicación.** La entrada nunca se reenvía a la CLI: `y`, Enter
y contraseñas no se transmiten. Ctrl+C cancela. Los prompts reconocidos de
confirmación/aplicación o contraseña provocan cierre del proceso, sin responder;
un prompt no reconocido tampoco puede aceptarse automáticamente y termina por
cancelación manual o timeout. La cancelación deja T005 pendiente. No hay fallback
automático a una operación distinta o sin `--dry-run`.

Requiere Node24 y la dependencia local `node-pty` 1.1.0 con soporte nativo Windows.
Se rechaza la ejecución sin terminal real o con marcadores de Codex/CI. No usar
este comando para evadir una solicitud de consentimiento del proveedor: si la
CLI la exige, se cancela y se revisa el bloqueo.

Al terminar, comunique **solo** categoría sanitizada, código de salida,
`argumento_destino_coincide` y si se
canceló. Incluso salida 0 queda pendiente de revisión del resultado manual;
no marca T005 ni habilita T006 automáticamente. No comparta logs, refs, tokens,
contraseñas o capturas de la sesión. No se ha aplicado ni autorizado SQL.

Verificación local sin conexión:

```text
npm run test:mvp-preview
```

[Evidencia T005](evidencias/002-dry-run.md).
