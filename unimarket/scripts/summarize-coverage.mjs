import { readFileSync, writeFileSync } from 'node:fs';
const summary = JSON.parse(readFileSync('coverage/jest/coverage-summary.json', 'utf8'));
const groups = new Map();
for (const [file, value] of Object.entries(summary)) {
  const match = /[\\/]modules[\\/](users|catalog|agreements)[\\/](domain|application|infrastructure|presentation|public\.ts)/.exec(file);
  if (!match) continue;
  for (const key of [`module:${match[1]}`, `layer:${match[2] === 'public.ts' ? 'public' : match[2]}`]) {
    const totals = groups.get(key) ?? { lines: [0, 0], branches: [0, 0], functions: [0, 0], statements: [0, 0] };
    for (const metric of Object.keys(totals)) { totals[metric][0] += value[metric].covered; totals[metric][1] += value[metric].total; }
    groups.set(key, totals);
  }
}
const rows = ['| Grupo | Líneas | Ramas | Funciones | Sentencias |', '|---|---:|---:|---:|---:|'];
for (const [key, value] of groups) rows.push(`| ${key} | ${Object.values(value).map(([covered, total]) => total ? `${(100 * covered / total).toFixed(2)}% (${covered}/${total})` : 'sin unidades').join(' | ')} |`);
const report = rows.join('\n') + '\n';
writeFileSync('coverage/jest/by-module-layer.md', report); console.info(report);
