import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfiguration } from './supabase-configuration.js';
interface LocalSession { access_token: string; user: { id: string } }
interface AuthResult { data: { session: LocalSession | null }; error: unknown }
export interface AuthProvider {
  signInWithPassword(input: { email: string; password: string }): Promise<AuthResult>;
  signOut(options: { scope: 'local' }): Promise<{ error: unknown }>;
}
export function createWebAuth(provider?: AuthProvider) {
  // In-memory session only; no localStorage, persisted bearer or URL callback.
  const auth = provider ?? (() => {
    const config = getSupabaseConfiguration();
    return createClient(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    }).auth;
  })();
  let session: LocalSession | null = null;
  let generation = 0;
  return {
    token: () => session?.access_token ?? null,
    async login(email: string, password: string) {
      const current = ++generation;
      session = null;
      try {
        const result = await auth.signInWithPassword({ email, password });
        if (current !== generation) throw new Error();
        if (result.error || !result.data.session) {
          const code = (result.error as { code?: unknown } | null)?.code;
          if (code === 'invalid_credentials') throw new Error('Credenciales inválidas.');
          throw new Error('Acceso temporalmente no disponible.');
        }
        session = result.data.session;
      } catch (error) {
        if (current === generation) session = null;
        if (error instanceof Error && ['Credenciales inválidas.', 'Acceso temporalmente no disponible.'].includes(error.message)) throw error;
        throw new Error('Acceso temporalmente no disponible.');
      }
    },
    clear() { generation++; session = null; },
    async logout() {
      generation++; session = null;
      try { const result = await auth.signOut({ scope: 'local' }); return { confirmed: !result.error }; }
      catch { return { confirmed: false }; }
    },
  };
}
export type WebAuth = ReturnType<typeof createWebAuth>;
