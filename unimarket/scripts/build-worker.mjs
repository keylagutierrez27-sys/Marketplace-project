// Local build only: no Wrangler, credential lookup, environment loader or network.
import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'apps/api/dist-worker');
try {
  const document = JSON.parse(await readFile(path.join(root, 'apps/api/generated/openapi.json'), 'utf8'));
  const assets = {};
  for (const name of ['swagger-ui.css', 'swagger-ui-bundle.js']) assets[name] = await readFile(path.join(root, 'node_modules/swagger-ui-dist', name), 'utf8');
  await mkdir(output, { recursive: true });
  const result = await build({ absWorkingDir: root, entryPoints: ['deploy/cloudflare/worker.ts'], bundle: true,
    platform: 'node', format: 'esm', target: 'es2023', logLevel: 'silent', write: false, metafile: true,
    external: ['cloudflare:*'], banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
    plugins: [{ name: 'embedded-api-docs', setup(builder) {
      builder.onResolve({ filter: /^t062:docs$/ }, () => ({ path: 'docs', namespace: 'embedded-api-docs' }));
      builder.onLoad({ filter: /.*/, namespace: 'embedded-api-docs' }, () => ({ loader: 'js',
        contents: `export const document=${JSON.stringify(document)};export const assets=${JSON.stringify(assets)};` }));
    } }],
  });
  const inputs = Object.keys(result.metafile.inputs);
  if (inputs.some(p => /config\/environment|composition\/server|node-docs|application-probe|socketless-tests|bounded-transport|local-supabase-double|worker-smoke|worker-local-measurement|(?:^|\/)\.env/.test(p))) throw new Error();
  const bytes = result.outputFiles[0]?.contents;
  if (!bytes || inputs.includes('spikes/t062-workers/worker.ts')) throw new Error();
  await writeFile(path.join(output, 'index.mjs'), bytes);
  const evidence = { scope: 'local-worker-package', deployed: false, inputs: inputs.length,
    bytes: bytes.length, gzipBytes: gzipSync(bytes).length, sha256: createHash('sha256').update(bytes).digest('hex') };
  await writeFile(path.join(output, 'build.json'), JSON.stringify({ ...evidence, sources: inputs }, null, 2));
  console.info(JSON.stringify(evidence));
} catch { console.error('WORKER_BUILD_BLOCKED: comprobar dependencias locales y OpenAPI generado; sin detalles privados.'); process.exitCode = 1; }
