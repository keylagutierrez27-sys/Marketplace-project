import { createContext, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createWebAuth } from '../infrastructure/supabase-auth.js';
import { apiBaseUrl, createApiClient, ApiError } from '../infrastructure/api-client.js';
import type { ApiClient, SessionActor } from '../infrastructure/api-client.js';
import { createSyntheticRuntime } from '../infrastructure/synthetic-runtime.js';
import type { UiMode, WebRuntime } from '../infrastructure/web-runtime.js';
import type { LocalMarket } from '../features/experience/local-market.js';
interface SessionContext {
  actor: SessionActor | null; busy: boolean; notice: string; api: ApiClient; mode: UiMode;
  local: LocalMarket | undefined;
  attempt(productId: string): string;
  login(email: string, password: string): Promise<void>; logout(): Promise<void>;
}
const Context = createContext<SessionContext | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [actor, setActor] = useState<SessionActor | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const generation = useRef(0);
  const mode = import.meta.env.UNIMARKET_UI_MODE as UiMode;
  const [runtime] = useState<WebRuntime>(() => {
    if (mode === 'synthetic') return createSyntheticRuntime();
    const auth = createWebAuth();
    const attempts = new Map<string, string>(); // Intent metadata only, not request DTO cache.
    const api = createApiClient({
      base: apiBaseUrl(import.meta.env.VITE_API_BASE_URL, import.meta.env.DEV), token: auth.token,
      unauthorized: () => { generation.current++; auth.clear(); attempts.clear(); setActor(null); setBusy(false); setNotice('La sesión ha caducado. Vuelve a iniciar sesión.'); },
    });
    return { auth, api, attempts };
  });
  async function login(email: string, password: string) {
    const current = ++generation.current;
    runtime.attempts.clear();
    setActor(null); setBusy(true); setNotice('');
    try {
      await runtime.auth.login(email, password);
      const next = await runtime.api.session();
      if (current !== generation.current) return;
      if (typeof next.user_id !== 'string' || typeof next.enabled !== 'boolean') throw new ApiError('provider_unavailable');
      setActor(next);
    } catch (error) {
      if (current !== generation.current) return;
      runtime.auth.clear();
      setNotice(error instanceof ApiError ? error.message : error instanceof Error && error.message === 'Credenciales inválidas.' ? error.message : 'Acceso temporalmente no disponible.');
    } finally { if (current === generation.current) setBusy(false); }
  }
  async function logout() {
    const current = ++generation.current;
    runtime.attempts.clear(); setActor(null); setBusy(true); setNotice('');
    const result = await runtime.auth.logout();
    if (current !== generation.current) return;
    setBusy(false);
    setNotice(result.confirmed ? 'Sesión local cerrada.' : 'Acceso local eliminado. No se pudo confirmar el cierre en Auth.');
  }
  function attempt(productId: string) {
    let key = runtime.attempts.get(productId);
    if (!key) { key = crypto.randomUUID(); runtime.attempts.set(productId, key); }
    return key;
  }
  return <Context.Provider value={{ actor, busy, notice, api: runtime.api, mode, local: runtime.local, attempt, login, logout }}>{children}</Context.Provider>;
}
export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('Falta el proveedor de sesión.');
  return value;
}
