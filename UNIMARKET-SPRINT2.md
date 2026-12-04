# UniMarket — integración local propuesta del Sprint 2

Se conservan intactos los documentos existentes de Marketplace-project (Sprint 1)
y se añade el proyecto Sprint 2 bajo `unimarket/`. Es una copia para revisión,
sin commit de integración ni push. No acredita CI o despliegue.

## Entradas del proyecto

- [README](unimarket/README.md).
- [Informe Sprint 2](unimarket/docs/entregables/sprint2-informe-final-borrador.md).
- [Presentación](unimarket/docs/entregables/sprint2-presentacion-borrador.pptx).
- [Tareas SDD](unimarket/specs/002-first-delivery/tasks.md).
- [Constitución](unimarket/.specify/memory/constitution.md).

El directorio de trabajo de Node/npm es `unimarket/`, no la raíz documental.
No se copiaron dependencias instaladas ni se ejecutó instalación o pruebas.

## Límites conservados

React/TypeScript/Vite; una API Express/TypeScript como monolito modular con ocho
módulos y arquitectura limpia; Supabase Auth/PostgreSQL/RLS/Storage, sin D1.
Pages y Workers conservan preparación local; publicación, dominio, tokens y
GitHub Secrets quedan para Sprint 3. No hay despliegue acreditado.

El workflow se conserva en `unimarket/.github/workflows/ci.yml`. GitHub Actions
no lo descubre allí: trasladarlo/adaptarlo a la raíz requiere revisar por separado
working-directory, caché y artefactos. Esta integración no activa CI/CD.

T034 sigue pendiente; 52/69 tareas completas. Se conserva F03 failed histórico
y la evidencia aislada de catálogo por separado. El contrato por fases usa la nueva línea base revisada de dependencias, vinculada
al commit 0dff65b21c1a91c678494aebd9737639996a9d34 del repositorio local original.
phase_hash_mismatch quedó resuelto para ese corte, con remoteExecutionReady=false.
No se fusionaron historias ni se habilita una operación por copiar el contrato.
No cambiar checkpoint, manifiesto o lock para forzar continuidad.

No se incluyen .env, credenciales, node_modules, builds, herramientas instaladas,
resultados temporales ni archivos privados de corrida. .env.example es una
plantilla pública revisada. Candidatas y migración se copian sin alterar bytes;
copiarlas no autoriza aplicar SQL. Evidencias curadas no equivalen a CI o RLS real.


## Diseño posterior F04–F11, todavía no ejecutable

[Diseño y registro separado](unimarket/docs/testing/t034-f04-f11-diseno.md):
P_N/R_N con expediente propio, 16 guardas y 26 pruebas offline planificadas,
ninguna implementada/ejecutada. Perfil íntegro bloqueado por el JWT previo de D
no recuperable; un login nuevo no lo reemplaza. El perfil parcial solo se propone
para revisión. No hay comando remoto ni limpieza incluida. Se preservan los
resultados históricos y los archivos de la corrida original.
