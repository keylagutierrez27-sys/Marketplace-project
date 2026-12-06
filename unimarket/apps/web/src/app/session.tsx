import {createIncidentStorage} from '../infrastructure/incident-storage.js';
import {createReceiptStorage} from '../infrastructure/receipt-storage.js';
import {createAvatarStorage} from '../infrastructure/avatar-storage.js';
import type {AvatarStorage} from '../infrastructure/avatar-storage.js';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createWebAuth } from '../infrastructure/supabase-auth.js';
import { getPublicAuth } from '../infrastructure/public-auth.js';
import type { PublicAuth } from '../infrastructure/public-auth.js';
import { createPublicationStorage } from '../infrastructure/publication-storage.js';
import type { PublicationStorage } from '../infrastructure/publication-storage.js';
import { apiBaseUrl, createApiClient, ApiError } from '../infrastructure/api-client.js';
import type { ApiClient, SessionActor } from '../infrastructure/api-client.js';
import { createSyntheticRuntime } from '../infrastructure/synthetic-runtime.js';
import type { UiMode, WebRuntime } from '../infrastructure/web-runtime.js';
import type { LocalMarket } from '../features/experience/local-market.js';
interface SessionContext {
  actor: SessionActor | null; busy: boolean; notice: string; api: ApiClient; mode: UiMode;
  local: LocalMarket | undefined;
  publicAuth: PublicAuth | undefined; recovery: boolean;
  storage: PublicationStorage | undefined;
  incidentStorage:ReturnType<typeof createIncidentStorage>|undefined;
  receipts:ReturnType<typeof createReceiptStorage>|undefined;
  avatars: AvatarStorage | undefined;
  attempt(productId: string): string;
  login(email: string, password: string): Promise<void>; logout(): Promise<void>;
}
const Context = createContext<SessionContext | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [actor, setActor] = useState<SessionActor | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState(false);
  const generation = useRef(0);
  const mode = import.meta.env.UNIMARKET_UI_MODE as UiMode;
  const [runtime] = useState<WebRuntime>(() => {
    if (mode === 'synthetic') return createSyntheticRuntime();
    const auth = mode === 'substituted' ? createWebAuth() : getPublicAuth();
    const attempts = new Map<string, string>(); // Intent metadata only, not request DTO cache.
    const api = createApiClient({
      base: apiBaseUrl(import.meta.env.VITE_API_BASE_URL, import.meta.env.DEV), token: auth.token,
      unauthorized: () => { generation.current++; auth.clear(); attempts.clear(); setActor(null); setBusy(false); setNotice('La sesión ha caducado. Vuelve a iniciar sesión.'); },
    });
    return { auth, api, attempts, ...(mode === 'development' ? { publicAuth: auth as PublicAuth } : {}) };
  });
  const [storage] = useState(() => mode === 'development' ? createPublicationStorage(runtime.auth.token) : undefined);
  const [incidentStorage]=useState(()=>mode==='development'?createIncidentStorage(runtime.auth.token):undefined);
  const [receipts]=useState(()=>mode==='development'?createReceiptStorage(runtime.auth.token):undefined);
  const [avatars]=useState(()=>mode==='development'?createAvatarStorage(runtime.auth.token):undefined);
  useEffect(() => {
    const auth = runtime.publicAuth;
    if (!auth) return;
    let active = true, revision = 0;
    async function restore() {
      const current = ++revision;
      if (auth!.isRecovery()) { setRecovery(true); setActor(null); return; }
      if (!await auth!.initialize()) {
        if (active && current === revision) { setActor(null); if (location.pathname === '/auth/callback' && !auth!.isRecovery()) setNotice('El enlace no es válido o ha vencido. Solicita uno nuevo e inicia sesión.'); }
        return;
      }
      try { const next = await runtime.api.session(); if (active && current === revision && !auth!.isRecovery()) setActor(next); }
      catch { if (active && current === revision) { setActor(null); setNotice('No se pudo verificar la habilitación. Intenta iniciar sesión de nuevo.'); } }
    }
    const stop = auth.watch(event => {
      if (!active) return;
      if (event === 'SIGNED_OUT') { revision++; setActor(null); setRecovery(false); runtime.attempts.clear(); }
      else if (event === 'PASSWORD_RECOVERY') { revision++; setActor(null); setRecovery(true); }
      else setTimeout(() => { if (active) void restore(); }, 0);
    });
    void restore();
    return () => { active = false; stop(); };
  }, [runtime]);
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
      setNotice(error instanceof ApiError ? error.message : error instanceof Error && ['Credenciales inválidas.', 'Confirma tu correo antes de iniciar sesión.'].includes(error.message) ? error.message : 'Acceso temporalmente no disponible.');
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
  return <Context.Provider value={{ actor, busy, notice, api: runtime.api, mode, local: runtime.local, publicAuth: runtime.publicAuth, storage, avatars, receipts, incidentStorage, recovery, attempt, login, logout }}>{children}</Context.Provider>;
}
export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('Falta el proveedor de sesión.');
  return value;
}
