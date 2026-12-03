import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { request } from 'node:http';
import { createServer as createTcpServer } from 'node:net';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { build, version as esbuildVersion } from 'esbuild';

const directory = fileURLToPath(new URL('./', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = path.join(directory, 'dist');
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--workerd')) {
  console.error('Usage: node spikes/t062-workers/check.mjs [--workerd LOCAL_EXECUTABLE]');
  process.exit(1);
}
const executable = args[1] ?? 'workerd';
const result = {
  node: process.version,
  esbuild: esbuildVersion,
  compatibilityDate: '2026-11-25',
  express: null,
  nodeSmoke: 'not-run',
  workerBundle: 'not-run',
  workerRuntime: 'not-run',
  targetDecisionApproved: true, // User decision, 2026-11-26; not deployment permission.
  deploymentAuthorized: false,
  technicalAcceptance: 'partial',
};

// No host credentials or Node injection options are inherited by the runtime.
function runtimeEnvironment() {
  const env = {};
  for (const name of ['PATH', 'Path', 'SystemRoot', 'WINDIR', 'ComSpec']) {
    if (process.env[name]) env[name] = process.env[name];
  }
  return { ...env, HOME: output, USERPROFILE: output, APPDATA: output, TEMP: output, TMP: output };
}

function get(port, pathname, headers = {}) {
  return new Promise((resolve, reject) => {
    // Explicit loopback and agent:false: no external proxy or DNS lookup.
    const req = request({ hostname: '127.0.0.1', port, path: pathname, headers, agent: false }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (part) => { body += part; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.setTimeout(1500, () => req.destroy(new Error('Local timeout')));
    req.on('error', reject);
    req.end();
  });
}

async function assertApi(port) {
  const health = await get(port, '/api/v1/health');
  assert.equal(health.status, 200);
  assert.deepEqual(JSON.parse(health.body), { status: 'ok' });
  assert.equal(health.headers['cache-control'], 'no-store');
  assert.equal(health.headers['x-powered-by'], undefined);
  const missing = await get(port, '/api/v1/not-implemented');
  assert.equal(missing.status, 404);
  assert.equal(JSON.parse(missing.body).error.code, 'not_found');
  assert.equal(missing.headers['cache-control'], 'no-store');
}

async function freePort() {
  const server = createTcpServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function writeRuntimeConfig(port, secondPort, missingPort, invalidPort) {
  await copyFile(path.join(directory, 'deny-egress.mjs'), path.join(output, 'deny-egress.mjs'));
  // Relative embedded modules only. No filesystem/network/external service bindings.
  const config = `using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (
  services = [
    (name = "probe", worker = (
      compatibilityDate = "2026-11-25",
      compatibilityFlags = ["nodejs_compat"],
      modules = [(name = "worker.mjs", esModule = embed "worker.mjs")],
      bindings = [(name = "UNIMARKET_VIABILITY", text = "synthetic")],
      globalOutbound = (name = "deny-egress")
    )),
    (name = "second", worker = (
      compatibilityDate = "2026-11-25",
      compatibilityFlags = ["nodejs_compat"],
      modules = [(name = "worker.mjs", esModule = embed "worker.mjs")],
      bindings = [(name = "UNIMARKET_VIABILITY", text = "synthetic")],
      globalOutbound = (name = "deny-egress")
    )),
    (name = "missing", worker = (
      compatibilityDate = "2026-11-25",
      compatibilityFlags = ["nodejs_compat"],
      modules = [(name = "worker.mjs", esModule = embed "worker.mjs")],
      globalOutbound = (name = "deny-egress")
    )),
    (name = "invalid", worker = (
      compatibilityDate = "2026-11-25",
      compatibilityFlags = ["nodejs_compat"],
      modules = [(name = "worker.mjs", esModule = embed "worker.mjs")],
      bindings = [(name = "UNIMARKET_VIABILITY", text = "invalid-synthetic")],
      globalOutbound = (name = "deny-egress")
    )),
    (name = "deny-egress", worker = (
      compatibilityDate = "2026-11-25",
      modules = [(name = "deny-egress.mjs", esModule = embed "deny-egress.mjs")],
      globalOutbound = (name = "deny-egress")
    ))
  ],
  sockets = [
    (name = "http", address = "127.0.0.1:${port}", http = (), service = "probe"),
    (name = "second", address = "127.0.0.1:${secondPort}", http = (), service = "second"),
    (name = "missing", address = "127.0.0.1:${missingPort}", http = (), service = "missing"),
    (name = "invalid", address = "127.0.0.1:${invalidPort}", http = (), service = "invalid")
  ]
);
`;
  await writeFile(path.join(output, 'workerd.capnp'), config);
}

let stage = 'build';
try {
  await mkdir(output, { recursive: true });
  result.express = JSON.parse(await readFile(path.join(root, 'node_modules/express/package.json'), 'utf8')).version;
  const common = {
    absWorkingDir: root,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'es2023',
    logLevel: 'silent',
    metafile: true,
    external: ['cloudflare:*'],
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  };
  await build({ ...common, entryPoints: ['apps/api/src/composition/app.ts'], outfile: path.join(output, 'node-app.mjs') });
  const bundle = await build({ ...common, entryPoints: ['spikes/t062-workers/worker.ts'], outfile: path.join(output, 'worker.mjs') });
  const inputs = Object.keys(bundle.metafile.inputs);
  assert.ok(!inputs.some((name) => /(^|\/)\.env(?:\.|$)|config\/environment|composition\/server/.test(name)));
  result.bundledInputs = inputs.length;
  result.externalImports = [...new Set(Object.values(bundle.metafile.outputs).flatMap((entry) => entry.imports.filter((item) => item.external).map((item) => item.path)))].sort();
  result.workerSha256 = createHash('sha256').update(await readFile(path.join(output, 'worker.mjs'))).digest('hex');
  result.workerBundle = 'pass-not-runtime-validation';
  console.info('T062 BUNDLE: PASS; existing Express factory bundled; server/file configuration excluded.');

  stage = 'node-smoke';
  const { createApp } = await import(pathToFileURL(path.join(output, 'node-app.mjs')).href);
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  try { await assertApi(server.address().port); }
  finally { await new Promise((resolve) => server.close(resolve)); }
  result.nodeSmoke = 'pass';
  console.info('T062 NODE_SMOKE: PASS; loopback health/404 and privacy headers. Not a Workers result.');

  stage = 'workerd';
  const ports = new Set();
  while (ports.size < 4) ports.add(await freePort());
  const [port, secondPort, missingPort, invalidPort] = [...ports];
  await writeRuntimeConfig(port, secondPort, missingPort, invalidPort);
  const version = spawnSync(executable, ['--version'], {
    cwd: output, env: runtimeEnvironment(), encoding: 'utf8', timeout: 10000, windowsHide: true,
  });
  if (version.error || version.status !== 0) {
    result.workerRuntime = 'blocked-runtime-unavailable';
    process.exitCode = 2;
    console.error('T062 WORKERS_RUNTIME: BLOCKED; local workerd unavailable. No download, deployment, external connection or SQL.');
  } else {
    // Do not forward runtime logs or inherit host environment values.
    result.workerdVersion = version.stdout.trim().slice(0, 100);
    const child = spawn(executable, ['serve', 'workerd.capnp'], {
      cwd: output, env: runtimeEnvironment(), stdio: 'ignore', windowsHide: true,
    });
    let spawnError = false;
    child.on('error', () => { spawnError = true; });
    try {
      let ready = false;
      for (let attempt = 0; attempt < 80; attempt++) {
        if (spawnError || child.exitCode !== null) break;
        try { const health = await get(port, '/api/v1/health'); if (health.status === 200) { ready = true; break; } } catch { /* Local readiness only. */ }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      result.workerLastCheck = 'readiness';
      assert.ok(ready, 'Worker did not become ready locally');
      await assertApi(port);
      result.workerLastCheck = 'egress';
      const egress = await get(port, '/__viability/egress');
      assert.equal(egress.status, 200);
      assert.equal(egress.headers['cache-control'], 'no-store');
      assert.deepEqual(JSON.parse(egress.body), { denied: true });
      const dependencies = await get(port, '/__viability/dependencies');
      result.workerLastCheck = 'dependencies';
      assert.equal(dependencies.status, 200);
      assert.equal(dependencies.headers['cache-control'], 'no-store');
      assert.deepEqual(JSON.parse(dependencies.body), { sdkMockTransport: true, webCrypto: true });
      result.workerLastCheck = 'bindings-negative';
      for (const badPort of [missingPort, invalidPort]) {
        const denied = await get(badPort, '/api/v1/health');
        assert.equal(denied.status, 503);
        assert.equal(denied.headers['cache-control'], 'no-store');
        assert.equal(denied.body, 'Viability binding required');
      }
      result.workerLastCheck = 'sdk-failure-doubles';
      const failures = await get(port, '/__viability/failures');
      assert.equal(failures.status, 200);
      assert.equal(failures.headers['cache-control'], 'no-store');
      assert.deepEqual(JSON.parse(failures.body), { invalidAuthDenied: true, connectionFailureNotSuccess: true });
      result.workerLastCheck = 'two-isolate-bypass';
      for (const [index, revision] of ['before', 'after'].entries()) {
        for (const instancePort of [port, secondPort]) {
          const bypass = await get(instancePort, '/__viability/bypass', { 'x-synthetic-revision': revision });
          assert.equal(bypass.status, 200);
          assert.equal(bypass.headers['cache-control'], 'no-store');
          assert.deepEqual(JSON.parse(bypass.body), { revision, sourceReads: index + 1, cacheLookups: 0 });
        }
      }
      result.workerBindingsNegative = 'pass';
      result.workerLastCheck = 'composed-catalog-cache';
      for (const instancePort of [port, secondPort]) {
        for (const [index, revision] of ['before', 'before', 'after'].entries()) {
          const response = await get(instancePort, '/__viability/composed-catalog', {
            Authorization: 'Bearer synthetic-enabled', 'x-synthetic-revision': revision,
          });
          assert.equal(response.status, 200);
          assert.equal(response.headers['cache-control'], 'no-store');
          assert.equal(JSON.parse(response.body).items[0].title, revision);
          assert.equal(Number(response.headers['x-probe-source-reads']), index + 1);
        }
        for (const [token, expected] of [['synthetic-disabled', 403], ['synthetic-invalid', 401]]) {
          const denied = await get(instancePort, '/__viability/composed-catalog', { Authorization: `Bearer ${token}` });
          assert.equal(denied.status, expected);
          assert.equal(Number(denied.headers['x-probe-source-reads']), 3);
        }
      }
      result.workerComposedCatalog = 'pass-real-composition-cache-with-port-doubles';
      result.workerSdkFailureDoubles = 'pass';
      result.workerTwoIsolateBypassProbe = 'pass-not-production-cache-validation';
      result.workerEgressDenied = 'pass';
      result.workerSdkMockTransport = 'pass';
      result.workerWebCrypto = 'pass';
      result.workerRuntime = 'pass-technical-probe-only';
      console.info('T062 WORKERS_RUNTIME: PASS technical probes and actual composed catalog/cache in two isolates; real bindings/full acceptance pending.');
    } finally {
      if (child.exitCode === null) child.kill();
    }
  }
} catch {
  result.failureStage = stage;
  if (stage === 'workerd') result.workerRuntime = 'failed-local-runtime';
  console.error(`T062: local check failed at ${stage}; no raw provider logs or environment values shown.`);
  process.exitCode = 1;
} finally {
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'result.json'), `${JSON.stringify(result, null, 2)}\n`);
}
