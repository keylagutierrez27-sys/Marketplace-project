// Execute only workerd's socketless tests; all outbound dispatch denied locally.
import { build } from 'esbuild';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const directory = await mkdtemp(path.join(tmpdir(), 'unimarket-worker-smoke-'));
let report = { scope: 'deploy-worker-socketless', deployed: false, providerContacted: false };
try {
  await writeFile(path.join(directory, 'application.mjs'), await readFile(path.join(root, 'apps/api/dist-worker/index.mjs')));
  await build({ absWorkingDir: root, entryPoints: ['deploy/cloudflare/worker-smoke.ts'], outfile: path.join(directory, 'tests.mjs'),
    bundle: true, platform: 'node', format: 'esm', logLevel: 'silent' });
  await writeFile(path.join(directory,'provider.mjs'), await readFile(path.join(root,'deploy/cloudflare/local-supabase-double.mjs')));
  await writeFile(path.join(directory, 'deny.mjs'), 'export default {fetch(){return new Response("Blocked",{status:503});}};');
  await writeFile(path.join(directory, 'config.capnp'), `using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [
 (name="api", worker=(compatibilityDate="2026-11-25", compatibilityFlags=["nodejs_compat"],
  modules=[(name="application.mjs", esModule=embed "application.mjs")],
  bindings=[(name="SUPABASE_URL",text="https://worker.example.org"),(name="SUPABASE_PUBLISHABLE_KEY",text="sb_publishable_local_smoke"),(name="UNIMARKET_WEB_ORIGIN",text="https://unimarket-example.pages.dev")],globalOutbound=(name="provider"))),
 (name="tests", worker=(compatibilityDate="2026-11-25",compatibilityFlags=["nodejs_compat"],
  modules=[(name="tests.mjs",esModule=embed "tests.mjs")],bindings=[(name="API",service="api"),(name="PROVIDER",service="provider")],globalOutbound=(name="deny"))),
 (name="provider",worker=(compatibilityDate="2026-11-25",modules=[(name="provider.mjs",esModule=embed "provider.mjs")],globalOutbound=(name="deny"))),
 (name="deny",worker=(compatibilityDate="2026-11-25",modules=[(name="deny.mjs",esModule=embed "deny.mjs")],globalOutbound=(name="deny")))],sockets=[]);`);
  const env = {};
  for (const key of ['PATH','Path','SystemRoot','WINDIR','ComSpec']) if (process.env[key]) env[key] = process.env[key];
  Object.assign(env, { HOME: directory, USERPROFILE: directory, TEMP: directory, TMP: directory });
  const executable = path.join(root, 'spikes/t062-workers/node_modules/@cloudflare/workerd-windows-64/bin/workerd.exe');
  const result = spawnSync(executable, ['test','config.capnp','config:tests:*'], { cwd: directory, env, encoding: 'utf8', timeout: 45000, windowsHide: true });
  const text = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  const match = text.match(/\{"cloudflareSmoke":true[^\r\n]*\}/);
  if (result.error || result.status !== 0 || !match) throw new Error();
  report = { ...report, status: 'passed-local-workerd', ...JSON.parse(match[0]) };
} catch { report.status = 'blocked-or-failed-local'; process.exitCode = 1; }
finally { await rm(directory, { recursive: true, force: true }); report.temporaryResourcesRemoved = true; console.info(JSON.stringify(report)); }
