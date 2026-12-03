import { createClient } from '@supabase/supabase-js';

export interface SupabaseRequestConfiguration {
  readonly url: string;
  readonly publishableKey: string;
}

// Composition supplies validated configuration; this module never reads env files.
// A bearer is not a verified actor: M01 must still call Auth and check membership.
export function createRequestSupabaseClient(
  configuration: SupabaseRequestConfiguration,
  jwt: string,
  dependencies: { createClient?: typeof createClient; fetch?: typeof globalThis.fetch } = {},
) {
  let url: URL;
  try {
    url = new URL(configuration.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error();
  } catch {
    throw new Error('Configuración inválida: SUPABASE_URL.');
  }
  // Only modern publishable keys; secret/service-role credentials cannot enter here.
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(configuration.publishableKey)) {
    throw new Error('Configuración inválida: SUPABASE_PUBLISHABLE_KEY.');
  }
  if (!jwt || /\s/.test(jwt)) throw new Error('Bearer ausente o inválido.');

  const clientFactory = dependencies.createClient ?? createClient;
  return clientFactory(url.origin, configuration.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: `Bearer ${jwt}` },
      ...(dependencies.fetch ? { fetch: dependencies.fetch } : {}),
    },
  });
}
