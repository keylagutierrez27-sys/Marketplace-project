# T034 — nueva línea base local de dependencias, puerta remota cerrada

2026-12-03. Alcance: resolver phase_hash_mismatch mediante revisión de base y
verificación offline, sin reanudar o alterar la corrida bloqueada. T034 pendiente,
52/69. No se ejecutaron SQL, conexiones, pruebas remotas, aprovisionamiento,
F03/F04–F11 o limpieza de recursos reales.

## Base revisada; no reconstrucción histórica

La huella antigua de package-lock.json no pudo reconstruirse ni atribuirse
exclusivamente a Wrangler. No se modifica ese hecho ni se afirma haber recuperado
la base antigua. La nueva base es el corte de manifiestos revisado y autorizado
que ya está versionado en el commit local:

```text
0dff65b21c1a91c678494aebd9737639996a9d34
```

Se contrastaron los cuatro manifiestos y la evidencia consolidada contra ese
commit: sin diferencias de contenido salvo la representación de finales de
línea de Git. Los manifiestos coinciden con sus entradas del lockfile en
dependencies/devDependencies/optionalDependencies/engines. La revisión acumulada
de dependencias está en [su evidencia](sprint2-dependencias-consolidacion-local.md):
SDK, Playwright, Jest, CLI, node-pty, Swagger y Wrangler incorporados en etapas
documentadas; ninguna alteración inesperada de los paquetes preexistentes en la
base Git disponible. No es una revisión de vulnerabilidades ni de tarballs.

Antes de editar se calcularon las 50 huellas del contrato: **49 coincidían**;
única discrepancia, quinta entrada package-lock.json. La migración y todos los
módulos fijados del ejecutor conservan sus hashes. Se guardó una copia del
contrato anterior únicamente en el área local de revisión .tools, fuera de la
corrida y de los artefactos propuestos para integración.

| Entrada | SHA-256 |
| --- | --- |
| package-lock anterior esperado, conservado como histórico | 4d80d800c945ea1d7a2428686a3dcec50748bf4619bb3750af8e8d10b5aa32c3 |
| package-lock del commit revisado, nueva base | 708e88bf291f026bc3d85fa822d5b5d365aa6a765e3ce2a69a2d26e9391d7bd0 |

## Cambio delimitado

- scripts/t034-phased.contract.json: solo cambia la huella de la quinta entrada;
  las otras 49 entradas quedan idénticas. Añade procedencia, commit, huella previa
  y tipo reviewed_current_snapshot_not_historical_reconstruction.
- localImplementationReady conserva true. remoteExecutionReady cambia de true a
  **false**: la revisión del lockfile no autoriza operaciones. reviewStatus y el
  motivo identifican la continuidad bloqueada y la pérdida de la sesión previa D.
- tests/t034-phased.test.mjs: expectativas de CheckOnly actualizadas a puerta
  cerrada, prueba de procedencia y cuatro casos que exigen rechazo antes de
  entradas/journal/red para new, continue, cleanup y auth-only. No se relajan las
  reglas de negocio, conteos, permisos, reanudación o limpieza.
- No se modifican los módulos de ejecución, la candidata, la migración ni el
  contrato del ejecutor legacy. Esta revisión solo renueva el contrato por fases;
  no se permite usar el legacy como alternativa ni se aprueba otro contrato.

[Diff del contrato y las pruebas](034-linea-base-dependencias-2026-12-03.diff),
contra las copias locales anteriores; incluye también el informe de revisión
previo a añadir esta referencia. Las anotaciones del expediente se conservan
como entradas nuevas, sin reemplazar historia.

## Comprobaciones reales exclusivamente locales

```powershell
node --test --test-isolation=none --test-reporter=spec tests/t034-phased.test.mjs
```

**49 pruebas correctas, cero fallidas/omitidas, salida 0.** SQL tratado únicamente
como texto; acciones de negocio/Auth/inventario con dobles independientes. La
suite bloquea fetch global y crea, escribe y retira exclusivamente temporales
sintéticos propios de sus tests; no abre la corrida conservada. La creación o
limpieza simulada no es una operación contra Supabase ni una prueba funcional RLS.

```powershell
& './scripts/t034-phased-manual.ps1' -Action Check -CheckOnly
```

Salida 0, sin prompts, sin abrir journal o ejecutar CLI/SQL/red:

```json
{"categoria":"local_ready_remote_review_required","salida":0,"remoteExecutionReady":false,"localImplementationReady":true}
```

phase_hash_mismatch queda resuelto **para este contrato por fases y la base
revisada actual**. Un archivo fijado diferente volverá a bloquear. No se fuerza
la guarda, se omite una entrada o se activa la operación remota. Las suites
anteriores de verify no se repiten ni se contabilizan como nuevas.

## Lo que falta antes de avanzar T034

La corrida sigue blocked/F03 histórico failed; el éxito aislado del catálogo se
mantiene separado. Continue no admite ese estado y abre/escribe journal antes de
rechazarlo: no se debe usar para comprobar el bloqueo. El finally del ejecutor
fallido llama close(), que vacía los JWT en memoria. El checkpoint no contiene
el token previo de D; un login posterior no acredita el escenario de revocación
con una sesión anterior. No reactivar D o modificar el checkpoint para fabricarlo.

Puede avanzarse localmente el diseño y pruebas con dobles de un ejecutor F04–F11
independiente: leer el snapshot sin alterarlo, expediente separado, sin F01–F03,
sin aprovisionamiento/limpieza, límite de una P_N/una R_N y registro durable de
sus UUID, decisiones F10 y errores inciertos. Debe detenerse si no puede cumplir
el escenario previo D; cualquier cobertura parcial debe quedar explícita, nunca
contabilizarse como validación integral. Ese ejecutor todavía no existe ni se
habilita por esta revisión.

Siguiente paso manual seguro, solo local:

```powershell
Set-Location E:\UniMarket
pwsh -NoProfile -File .\scripts\t034-phased-manual.ps1 -Action Check -CheckOnly
```

Debe informar salida 0, localImplementationReady=true y remoteExecutionReady=false.
Ante cualquier otro resultado, detenerse y compartir solo su diagnóstico
sanitizado. No seguir con New/Continue/ConfirmTechnical/Cleanup/AuthOnly.
La autorización previa no sustituye la revisión del nuevo procedimiento aislado.

La copia de integración Marketplace-project preparada anteriormente conserva su
snapshot previo y no se modificó en esta revisión. Si se propone integrar este
ajuste, debe regenerarse y revisarse su diff; no se considera incorporado allí.
No se hizo commit o push. Manifiesto, checkpoint, origen, lock y demás archivos
de la corrida se mantienen sin leer ni modificar; tareas y SQL protegidos intactos.
