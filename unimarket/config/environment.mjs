import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const environmentFile = fileURLToPath(new URL('../.env', import.meta.url));
const names = {
  web: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
  api: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
};

// No side effects on import, no network, and no mutation of process.env.
export function readSupabaseConfiguration(target, options = {}) {
  const variables = names[target];
  if (!variables) throw new Error('Destino de configuración no permitido.');
  const env = options.env ?? process.env;
  const source = env.UNIMARKET_ENV_SOURCE ?? 'file';
  if (!['file', 'process'].includes(source)) {
    throw new Error('UNIMARKET_ENV_SOURCE debe ser file o process.');
  }

  let fileVariables = {};
  if (source === 'file') {
    try {
      fileVariables = parseEnv((options.readFile ?? readFileSync)(options.envFile ?? environmentFile, 'utf8'));
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        // Do not forward filesystem/parser errors that could include file contents.
        throw new Error('No se pudo cargar el archivo de configuración de entorno.');
      }
    }
  }

  const selected = variables.map((name) => env[name] ?? fileVariables[name]);
  const missing = variables.filter((_name, index) => !selected[index]?.trim());
  if (missing.length) throw new Error(`Faltan variables requeridas: ${missing.join(', ')}.`);

  let url;
  try {
    url = new URL(selected[0]);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error();
  } catch {
    throw new Error(`Configuración inválida: ${variables[0]} debe ser una URL HTTPS de proyecto, sin credenciales ni parámetros.`);
  }
  if (selected[1].startsWith('sb_secret_')) {
    throw new Error(`Configuración inválida: ${variables[1]} requiere una clave publicable.`);
  }
  return Object.freeze({ url: url.origin, publishableKey: selected[1] });
}

export function publicEnvironmentDefinitions(configuration) {
  // Never embed a privileged modern key or any legacy JWT (including service_role).
  // Modern publishable keys and the non-credential offline fixtures are opaque.
  if (configuration.publishableKey.startsWith('sb_secret_') || configuration.publishableKey.split('.').length === 3) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY requiere una clave publicable; no se admiten claves secretas ni JWT.');
  }
  return {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(configuration.url),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(configuration.publishableKey),
  };
}
