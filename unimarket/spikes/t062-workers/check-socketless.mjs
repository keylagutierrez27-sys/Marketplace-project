import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const directory = fileURLToPath(new URL('./', import.meta.url));
const output = path.join(directory, 'dist/socketless');
const defaultExecutable = path.join(directory, 'node_modules/@cloudflare/workerd-windows-64/bin/workerd.exe');
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--workerd')) throw new Error('Uso: check-socketless.mjs [--workerd LOCAL_EXECUTABLE]');
const executable = args[1] ?? defaultExecutable;
const result = { scope: 'T062-socketless-workerd', runtime: 'not-run', deploymentAuthorized: false, technicalAcceptance: 'partial' };
const environment = {};
for (const name of ['PATH', 'Path', 'SystemRoot', 'WINDIR', 'ComSpec']) if (process.env[name]) environment[name] = process.env[name];
Object.assign(environment, { HOME: output, USERPROFILE: output, APPDATA: output, TEMP: output, TMP: output });
try {
  await mkdir(output, { recursive: true });
  const document = JSON.parse(await readFile(path.join(root, 'apps/api/generated/openapi.json'), 'utf8'));
  const assets = {};
  for (const name of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    assets[name] = await readFile(path.join(root, 'node_modules/swagger-ui-dist', name), 'utf8');
  }
  const hash = text => createHash('sha256').update(text).digest('hex');
  const manifest = { resources: {
    '/api/openapi.json': { sha256: hash(JSON.stringify(document)), type: 'application/json' },
    ...Object.fromEntries(Object.entries(assets).map(([name, text]) => [`/api/docs/assets/${name}`, {
      sha256: hash(text), type: name.endsWith('.css') ? 'text/css' : 'javascript',
    }])),
  } };
  const docsPlugin = { name: 't062-embedded-docs', setup(builder) {
    builder.onResolve({ filter: /^t062:docs(?:-manifest)?$/ }, args => ({ path: args.path, namespace: 't062' }));
    builder.onLoad({ filter: /.*/, namespace: 't062' }, args => ({
      contents: args.path.endsWith('-manifest') ? `export const manifest=${JSON.stringify(manifest)};`
        : `export const document=${JSON.stringify(document)}; export const assets=${JSON.stringify(assets)};`, loader: 'js',
    }));
  } };
  const common = { absWorkingDir: root, bundle: true, platform: 'node', format: 'esm', target: 'es2023',
    logLevel: 'silent', external: ['cloudflare:*'], metafile: true, plugins: [docsPlugin],
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } };
  const first = await build({ ...common, entryPoints: ['spikes/t062-workers/application-probe.ts'], outfile: path.join(output, 'application.mjs') });
  await build({ ...common, entryPoints: ['spikes/t062-workers/socketless-tests.ts'], outfile: path.join(output, 'tests.mjs') });
  const inputs = Object.keys(first.metafile.inputs);
  if (inputs.some(p => /config\/environment|composition\/server|node-docs|(^|\/)\.env/.test(p))) throw new Error('Forbidden bundle input');
  result.bundleInputs = inputs.length;
  result.bundleSha256 = createHash('sha256').update(await readFile(path.join(output, 'application.mjs'))).digest('hex');
  result.bundleBytes = (await readFile(path.join(output, 'application.mjs'))).length;
  result.bundleGzipBytes = gzipSync(await readFile(path.join(output, 'application.mjs'))).length;
  result.resources = Object.fromEntries(Object.entries(assets).map(([name, text]) => [name, {
    bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex'),
  }]));
  const service = (name, bindings = '') => `(name = "${name}", worker = (
    compatibilityDate = "2026-11-25", compatibilityFlags = ["nodejs_compat"],
    modules = [(name = "application.mjs", esModule = embed "application.mjs")],
    ${bindings} globalOutbound = (name = "deny") ))`;
  const good = 'bindings = [(name = "SUPABASE_URL", text = "https://worker-probe.invalid"), (name = "SUPABASE_PUBLISHABLE_KEY", text = "sb_publishable_workerd_probe")],';
  const invalid = 'bindings = [(name = "SUPABASE_URL", text = "http://invalid-probe"), (name = "SUPABASE_PUBLISHABLE_KEY", text = "sb_secret_probe")],';
  const config = `using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (
 services = [${service('first', good)}, ${service('second', good)}, ${service('missing')}, ${service('invalid', invalid)},
 (name = "tests", worker = (compatibilityDate = "2026-11-25", compatibilityFlags = ["nodejs_compat"],
 modules = [(name = "tests.mjs", esModule = embed "tests.mjs")],
 bindings = [(name = "FIRST", service = "first"), (name = "SECOND", service = "second"),
 (name = "MISSING", service = "missing"), (name = "INVALID", service = "invalid")], globalOutbound = (name = "deny"))),
 (name = "deny", worker = (compatibilityDate = "2026-11-25",
 modules = [(name = "deny.mjs", esModule = embed "deny.mjs")], globalOutbound = (name = "deny")))],
 sockets = []);
`;
  await writeFile(path.join(output, 'config.capnp'), config);
  await writeFile(path.join(output, 'deny.mjs'), 'export default {fetch(){return new Response("Blocked",{status:503});}};');
  const version = spawnSync(executable, ['--version'], { cwd: output, env: environment, encoding: 'utf8', timeout: 10000, windowsHide: true });
  if (version.error || version.status !== 0) throw new Error('Local runtime unavailable');
  result.workerdVersion = version.stdout.trim();
  for (let attempt = 0; attempt < 2; attempt++) {
    const run = spawnSync(executable, ['test', 'config.capnp', 'config:tests:*'], {
      cwd: output, env: environment, encoding: 'utf8', timeout: 45000, windowsHide: true,
    });
    result.exitCode = run.status;
    // Fixed-prefix JSON only; never forward entire runtime streams.
    const combined = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
    const match = combined.match(/\{"t062":"socketless-application"[^\r\n]*\}/);
    const checks = match ? JSON.parse(match[0]) : undefined;
    if (checks) {
      if (attempt === 0) result.checks = checks;
      else result.restartChecks = checks;
    }
    if (run.error || run.status !== 0 || !checks) {
      result.runtime = 'failed';
      // Diagnostics identify only the fixed assertion/line, never output values.
      result.category = /config.*(?:error|failed)|Parse error|not in schema/i.test(combined) ? 'runtime_configuration'
        : /AssertionError|assertion|ERR_ASSERTION/i.test(combined) ? 'local_assertion' : 'local_runtime';
      const locations = [...combined.matchAll(/(?:tests|application)\.mjs:(\d+)(?::(\d+))?/g)].map(m => `${m[0].split(':')[0]}:${m[1]}:${m[2] ?? ''}`);
      result.locations = [...new Set(locations)].slice(0, 4);
      process.exitCode = 1;
      break;
    } else result.runtime = 'pass-local-socketless-only';
  }
  result.freshRuntimeProcesses = result.restartChecks ? 2 : 1;
  if (result.runtime === 'pass-local-socketless-only' && result.restartChecks) {
    result.technicalAcceptance = 'local-viability-verified-cloud-unverified';
  }
} catch {
  result.runtime = 'blocked-or-failed';
  process.exitCode = 1;
} finally {
  await writeFile(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
  console.info(JSON.stringify(result, null, 2));
}
