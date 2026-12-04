# Cobertura vigente para entrega — 2026-12-04

Medida por la ejecución actual de verify; salida 0.

| Métrica | Porcentaje | Cubiertos/total |
|---|---|---|
| statements | 97.68 % | 633/648 |
| branches | 88.29 % | 332/376 |
| functions | 97.46 % | 77/79 |
| lines | 97.68 % | 633/648 |

Scope: JS emitido/remapeado del backend users/catalog/agreements. No representa
cobertura de frontend, composición/shared, scripts o cinco módulos reservados.
Los gates locales pasaron; no se inventa una aprobación docente o cobertura integral.

[Resultados de esta ejecución](sprint2-entrega-pruebas-2026-12-04.json),
[paquete y límites de entrega](sprint2-entrega-2026-12-04.md).
Los resultados anteriores se conservan debajo como antecedentes fechados.

## Antecedente histórico

# T046 — cobertura backend local

2026-11-26. Dependencias T027/T045 completas. npm run test:coverage: salida 0,
648/648 pruebas, 11 suites. V8 instrumenta JS emitido por tsc y remapea con sus
source maps a TS; no es instrumentación directa de TS. collectCoverageFrom incluye
todos los JS de users/catalog/agreements, incluso no importados (21 archivos).
Los public/ports no ejercitados permanecen en el denominador; no se ocultan.
Excluye frontend, composición/shared, scripts/tests y cinco módulos reservados;
no se presenta esa cobertura parcial como todo el sistema.

| Métrica | Resultado |
|---|---:|
| Líneas/sentencias | 95,94 % (544/567) |
| Ramas | 87,87 % (290/330) |
| Funciones | 92,85 % (65/70) |

Líneas/ramas por módulo: agreements 91,40/88,49 %, catalog 98,29/85,07 %,
users 100/92,98 %. Por capa: application 93,98/88,08 %, domain 100/91,67 %,
infrastructure 98,82/85,15 %, presentation 100/96,43 %, public 25/0 %.
Detalle reproducible de las cuatro métricas por módulo/capa:
node scripts/summarize-coverage.mjs → coverage/jest/by-module-layer.md.
Artefactos generados: coverage/jest/lcov.info, index.html, coverage-final.json
y coverage-summary.json; ignorados por Git y reproducibles con el comando.

Propuesta pendiente de aprobación: mínimos globales 90 % líneas/sentencias,
80 % ramas y 90 % funciones para este alcance backend. No se configura ni se
inventa mínimo docente. La propuesta no eleva a aprobado el resultado de CI.
npm run test:coverage:gates verifica un test deliberadamente fallido y un umbral
imposible de 101 %: ambos hijos salen 1; el comprobador sale 0. El 101 % es solo
probe negativo, nunca umbral del proyecto. Primer intento tuvo spawn EPERM y
no sirvió de evidencia; ejecución local permitida posterior confirmó ambos.
T046 completa con aprobación de umbral pendiente expresamente registrada.
Sin archivos privados, servicios, SQL o modificación de requisitos.
