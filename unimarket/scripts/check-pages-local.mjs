// Synthetic static build only. No private env loader, provider call or deployment.
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseConfiguration, inspectRelease, checkRelease } from './pages-release.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const args=process.argv.slice(2);
if(args.length&&!(args[0]==='--browser'&&(args.length===1||(args.length===2&&args[1]==='--capture')))){console.error('PAGES_LOCAL_BLOCKED: unsupported_arguments');process.exit(2);}
const browserSmoke=args[0]==='--browser';
const capture=args[1]==='--capture';
const output = await mkdtemp(path.join(tmpdir(), 'unimarket-pages-smoke-'));
let answer = { scope: 'synthetic-pages-build', deployed: false, providerContacted: false };
try {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) if (/^(path|systemroot|windir|comspec|pathext|temp|tmp|home|userprofile|localappdata|appdata)$/i.test(key)) env[key] = value;
  Object.assign(env, { UNIMARKET_ENV_SOURCE: 'process', UNIMARKET_RELEASE_APPROVED: 'approved', GITHUB_SHA: 'a'.repeat(40),
    VITE_SUPABASE_URL: 'https://database.example.org', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_only',
    VITE_API_BASE_URL: 'https://api.example.org/api/v1', UNIMARKET_WEB_ORIGIN: 'https://web.example.org' });
  const config = releaseConfiguration(env);
  const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', 'apps/web', '--outDir', output], { cwd: root, env, encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error();
  const manifest = await inspectRelease(output, config);
  await writeFile(path.join(output, '_unimarket-release.json'), JSON.stringify(manifest));
  await checkRelease(output, config);
  if(browserSmoke){const {checkPagesBrowser}=await import('./pages-browser-smoke.mjs');answer.browser=await checkPagesBrowser(output,manifest,{capture});}
  if (!(await readFile(path.join(output, '_headers'), 'utf8')).includes('immutable')) throw new Error();
  answer = { ...answer, status: 'passed-local-static', files: Object.keys(manifest.files).length, publicConfiguration: 'fabricated-example-only' };
} catch(error) { answer.status = 'blocked-or-failed-local';answer.category=['local_edge_unavailable','local_pages_browser_failed'].includes(error.category)?error.category:'local_pages_build_failed';process.exitCode = 1; }
finally { await rm(output, { recursive: true, force: true }); answer.temporaryResourcesRemoved = true; console.info(JSON.stringify(answer)); }
