import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isIP } from 'node:net';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestName = '_unimarket-release.json';
const hash = value => createHash('sha256').update(value).digest('hex');

function publicUrl(value, name, api = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash
      || isIP(url.hostname) || url.hostname.startsWith('[')
      || /(^|\.)(localhost|local|invalid|test)$/.test(url.hostname)
      || url.pathname !== (api ? '/api/v1' : '/')) throw new Error();
    return api ? `${url.origin}/api/v1` : url.origin;
  } catch { throw new Error(`Configuración release inválida: ${name}.`); }
}

export function releaseConfiguration(env) {
  const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_API_BASE_URL', 'UNIMARKET_WEB_ORIGIN', 'GITHUB_SHA'];
  const missing = required.filter(name => !env[name]?.trim());
  if (missing.length) throw new Error(`Faltan variables release: ${missing.join(', ')}.`);
  if (env.UNIMARKET_ENV_SOURCE !== 'process' || env.UNIMARKET_RELEASE_APPROVED !== 'approved'
    || env.UNIMARKET_TEST_MODE || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA)) {
    throw new Error('Release bloqueado: aprobación, modo process y SHA requeridos; sin modo de pruebas.');
  }
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.VITE_SUPABASE_PUBLISHABLE_KEY)
    || /synthetic|fixture|not-a-credential/i.test(env.VITE_SUPABASE_PUBLISHABLE_KEY)) {
    throw new Error('Configuración release inválida: VITE_SUPABASE_PUBLISHABLE_KEY.');
  }
  return Object.freeze({
    sha: env.GITHUB_SHA,
    supabaseUrl: publicUrl(env.VITE_SUPABASE_URL, 'VITE_SUPABASE_URL'),
    publishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
    apiBaseUrl: publicUrl(env.VITE_API_BASE_URL, 'VITE_API_BASE_URL', true),
    webOrigin: publicUrl(env.UNIMARKET_WEB_ORIGIN, 'UNIMARKET_WEB_ORIGIN'),
  });
}

async function inventory(directory) {
  const files = {};
  async function visit(relative = '') {
    for (const entry of await readdir(path.join(directory, relative), { withFileTypes: true })) {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.name.startsWith('.') || entry.isSymbolicLink()) throw new Error('Artefacto rechazado: archivo privado o enlace.');
      if (entry.isDirectory() && name === 'assets') { await visit(name); continue; }
      if (!entry.isFile() || !(name === 'index.html' || name === '_headers' || name === manifestName
        || /^assets\/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8,}\.(js|css|svg|png|webp|woff2)$/.test(name))) {
        throw new Error('Artefacto rechazado: archivo no aprobado.');
      }
      if (name === manifestName) continue;
      const content = await readFile(path.join(directory, name));
      const text = content.toString('utf8');
      // The public SDK itself contains the bare prefix "sb_secret_" to reject
      // privileged keys. Reject a value after that prefix, not the SDK guard.
      if (/sb_secret_[A-Za-z0-9_-]{8,}|service_role|SUPABASE_ACCESS_TOKEN|SUPABASE_DB_PASSWORD|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|unimarket-development\.invalid|synthetic-public|not-a-credential|\/tests\/fixtures\//i.test(text)) {
        throw new Error('Artefacto rechazado: contenido privado o de pruebas.');
      }
      files[name] = hash(content);
    }
  }
  if ((await lstat(directory)).isSymbolicLink()) throw new Error('Artefacto rechazado: enlace.');
  await visit();
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
}

export async function inspectRelease(directory, configuration) {
  const files = await inventory(directory);
  if (!files._headers || (await readFile(path.join(directory, '_headers'), 'utf8')).replaceAll('\r\n', '\n') !==
    (await readFile(path.join(root, 'apps/web/public/_headers'), 'utf8')).replaceAll('\r\n', '\n')) throw new Error('Artefacto rechazado: política de cabeceras ausente o alterada.');
  if (!files['index.html']) throw new Error('Smoke estático: falta index.html.');
  const html = await readFile(path.join(directory, 'index.html'), 'utf8');
  if (!/<html\b[^>]*lang="es"/.test(html) || !/<div\b[^>]*id="root"/.test(html)) throw new Error('Smoke estático: entrada no válida.');
  const resources = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]);
  if (!resources.some(name => name.endsWith('.js')) || resources.some(name => !name.startsWith('/assets/') || !files[name.slice(1)])) {
    throw new Error('Smoke estático: recursos ausentes o externos.');
  }
  const scripts = await Promise.all(Object.keys(files).filter(name => name.endsWith('.js')).map(name => readFile(path.join(directory, name), 'utf8')));
  const bundle = scripts.join('\n');
  for (const expected of [configuration.apiBaseUrl, configuration.supabaseUrl, configuration.publishableKey]) {
    if (!bundle.includes(expected)) throw new Error('Smoke estático: configuración pública no coincide.');
  }
  return { version: 1, sha: configuration.sha, configuration: hash(JSON.stringify(configuration)), files };
}

export async function checkRelease(directory, configuration) {
  const recorded = JSON.parse(await readFile(path.join(directory, manifestName), 'utf8'));
  const actual = await inspectRelease(directory, configuration);
  if (JSON.stringify(recorded) !== JSON.stringify(actual)) throw new Error('Artefacto rechazado: SHA, configuración o checksum no coincide.');
  return hash(JSON.stringify(actual));
}

async function main() {
  const mode = process.argv[2];
  if (!['build', 'check'].includes(mode) || process.argv.length !== 3) throw new Error('Uso: pages-release.mjs build|check.');
  const configuration = releaseConfiguration(process.env);
  const directory = path.join(root, 'apps/web/dist');
  if (mode === 'build') {
    const env = {};
    for (const [name, value] of Object.entries(process.env)) {
      if (/^(path|systemroot|windir|comspec|pathext|temp|tmp|home|userprofile|localappdata|appdata)$/i.test(name)) env[name] = value;
    }
    Object.assign(env, { NODE_ENV: 'production', UNIMARKET_ENV_SOURCE: 'process', VITE_SUPABASE_URL: configuration.supabaseUrl,
      VITE_SUPABASE_PUBLISHABLE_KEY: configuration.publishableKey, VITE_API_BASE_URL: configuration.apiBaseUrl });
    for (const args of [['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'apps/web/tsconfig.json'], ['node_modules/vite/bin/vite.js', 'build', 'apps/web']]) {
      const result = spawnSync(process.execPath, args, { cwd: root, env, encoding: 'utf8' });
      if (result.error || result.status !== 0) throw new Error('Build release fallido; salida del compilador omitida.');
    }
    await writeFile(path.join(directory, manifestName), JSON.stringify(await inspectRelease(directory, configuration)));
  }
  console.info(`PAGES_RELEASE_CHECK_PASS sha=${configuration.sha} checksum=${await checkRelease(directory, configuration)}; static-only.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message?.startsWith('Configuración') || error.message?.startsWith('Faltan') || error.message?.startsWith('Release bloqueado') ? error.message : 'Release bloqueado: build o artefacto no válido.'); process.exitCode = 1; });
}
