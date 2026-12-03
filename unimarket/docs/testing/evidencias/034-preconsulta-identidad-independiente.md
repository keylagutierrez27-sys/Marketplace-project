# T034 — revisión estática y preconsulta independiente

Fecha: 2026-12-02. **Sin ejecución remota ni CLI.** F03 failed, corrida blocked,
T034 pendiente y 50/69. RF/HU/CA y backlog sin cambios.

El diff anterior se revisó y confirmó un acoplamiento: su diagnóstico usaba el
despachador con modo de aplicación y requería inspeccionar SQL temporal. Se
preparó otra ruta, sin alterar el SELECT: constructor de conexión neutral,
plan/puente exclusivos de identidad, transporte neutral y módulo/entrada
PowerShell independientes. El helper de aplicación no se importa. Su operación
remota conserva el bloqueo anterior; no se habilitó ninguna aplicación.

La función de transporte se extrajo sin cambiar su comportamiento. La fachada
previa reutiliza ahora conexión/SELECT/plan de identidad, conservando la API de
sus pruebas offline. La ruta nueva no importa esa fachada. No se vuelven a
ejecutar los ensayos de migración del laboratorio de la fase anterior.

## Verificaciones ejecutadas

| Verificación | Resultado y alcance |
| --- | --- |
| `node --test --test-reporter=spec tools/explicit-db-channel/identity-plan.test.mjs tools/explicit-db-channel/channel.test.mjs` | **48 pruebas pasaron, 0 fallos, salida 0**: 38 de regresión y 10 nuevas. Sin CLI/conexiones. |
| `pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/identity-prequery.test.ps1` | **20 controles, salida 0**. CLI y salida simuladas; constructor Node real con perfil sintético. |
| `pwsh -NoLogo -NoProfile -File tools/explicit-db-channel/windows-helper.test.ps1 -OfflineOnly` | **Salida 0**, regresión del transporte y guardas anteriores; sin CLI/conexiones. |
| `pwsh -NoLogo -NoProfile -File scripts/prequery-identity-manual.ps1 -CheckOnly` | `identity_prequery_prepared`, hash CLI coincide, consentimiento requerido, aplicación deshabilitada y remoteExecuted=false. No pide secretos. |

## Cobertura de separación y seguridad

- Grafo transitivo Node cerrado en prepare-identity-plan → identity-plan →
  connection-profile/identity-query; excluye la fachada de aplicación.
- Cadena PowerShell solo entrada → identity-prequery → explicit-process; no
  importa el helper de aplicación, su despachador, selector de modo o copias SQL.
- Se comprueba en tiempo de prueba que el módulo de aplicación no fue cargado.
  Trampas de aplicación/copia nunca se alcanzan y no se crean archivos SQL.
- Inyección de push, SQL distinto, otro destino, PGSERVICE, --read-only=false,
  --yes o parámetro de modo: **rechazada antes del doble de CLI**, sin aumento de
  su contador de llamadas. El bridge tampoco admite modo, SQL o argv libres.
- SELECT exacto de hash
  `3f02a987e34247039fe91c6eb7585aed3f6c347670a7d84fa4111d3fbe50b7aa`.
  Se conserva por extracción literal, sin cambiar su SQL ni tocar candidatas.
- Lectura estática del binario fijado comprueba BEGIN READ ONLY/SET LOCAL/ROLLBACK;
  no se ejecuta ni extrae código del binario para simular el cliente.
- Se preservan false y NULL; rol distinto se informa como discrepancia, sin
  sustituirlo por postgres. Respuestas inesperadas o con campos extra se rechazan.
- Secreto sintético en stdout simulado: detenido con categoría fija, sin imprimirlo.
  Salida de permisos denegados: categoría/código sanitizados, sin respuesta completa.
- La CA de prueba es un stub público, no una cadena TLS validada: solo verifica
  forma/hash y los parámetros. Su nombre incluye espacios y signo + para comprobar
  decodificación de URL. No se abre ninguna conexión TLS en estas pruebas.

Los 20 controles son aserciones de un ejecutor PowerShell, no 20 consultas ni
resultados reales de permisos. La garantía de no alcanzar aplicación se apoya en
dependencias excluidas, comando completo permitido y hash de SELECT, con pruebas
de rechazo; no pretende impedir que un administrador modifique archivos o ejecute
otra herramienta por separado. El binario de CLI contiene otros comandos, pero
esta ruta solo puede despachar query con los argumentos fijados.

## Pendientes y procedimiento

[Comando, entradas ocultas y autorización requerida](../t034-preconsulta-identidad.md).
No se ejecutó -ExecuteReadOnly, no se verificaron todavía identidad/autoridad
reales ni CA/hostname del proyecto. CheckOnly confirma preparación local y hash,
no acceso ni autorización. La aplicación remota continúa deshabilitada; una
preconsulta correcta tampoco aprobaría la candidata o completaría T034.
