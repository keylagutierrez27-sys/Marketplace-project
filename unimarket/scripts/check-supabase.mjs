import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { readSupabaseConfiguration } from '../config/environment.mjs';

const failure = (code, message) => ({ ok: false, code, message });

export async function checkSupabase({ env = process.env, envFile, readFile, fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
  let configuration;
  try {
    // Same root-file loader as Vite/API; process variables retain precedence.
    configuration = readSupabaseConfiguration('api', {
      env, envFile, readFile,
    });
  } catch (error) {
    return failure('configuration', error.message);
  }

  // Never send a key to an arbitrary host, custom redirect, or plain HTTP.
  const hostname = new URL(configuration.url).hostname;
  if (!/^[a-z0-9-]+\.supabase\.co$/.test(hostname)) {
    return failure('configuration', 'Variables inválidas: SUPABASE_URL.');
  }
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(configuration.publishableKey)) {
    return failure('configuration', 'Variables inválidas: SUPABASE_PUBLISHABLE_KEY.');
  }

  try {
    const response = await fetchImpl(new URL('/auth/v1/health', configuration.url), {
      method: 'GET',
      headers: { apikey: configuration.publishableKey, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
    if (response.status === 401 || response.status === 403) {
      return failure('credentials', 'Auth rechazó la clave publicable (HTTP 401/403). Revisa que pertenezca al proyecto de desarrollo y esté habilitada.');
    }
    if (response.status >= 300 && response.status < 400) {
      return failure('redirect', 'Auth devolvió una redirección; se detuvo la consulta sin reenviar la clave.');
    }
    if (response.status === 429) return failure('rate_limit', 'Auth limitó las solicitudes (HTTP 429). Espera antes de reintentar.');
    if (response.status >= 500) return failure('service', 'Auth no está disponible (HTTP 5xx). Comprueba el estado del proyecto y reintenta después.');
    if (response.status !== 200) return failure('http', 'Auth devolvió un estado HTTP inesperado. Revisa el endpoint y el estado del proyecto.');

    let body;
    try {
      body = await response.json();
    } catch (error) {
      if (['TimeoutError', 'AbortError'].includes(error?.name)) throw error;
      return failure('response', 'Auth no devolvió una respuesta JSON de salud válida.');
    }
    if (!body || typeof body !== 'object' || typeof body.version !== 'string' || !body.version.trim()) {
      return failure('response', 'La respuesta no tiene la estructura de salud esperada de Auth.');
    }
    return { ok: true, code: 'success', message: 'Conectividad Auth correcta: endpoint accesible y clave publicable aceptada. PostgreSQL y Storage no verificados.' };
  } catch (error) {
    if (['TimeoutError', 'AbortError'].includes(error?.name)) {
      return failure('timeout', 'Tiempo de espera agotado al consultar Auth. Revisa red y disponibilidad del proyecto.');
    }
    // Never print underlying errors, request headers, URLs or response bodies.
    return failure('connection', 'No se pudo conectar con Auth. Revisa conexión de red, DNS, TLS o restricciones de salida.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = await checkSupabase();
  console.info(result.message);
  process.exitCode = result.ok ? 0 : result.code === 'configuration' ? 2 : 1;
}
