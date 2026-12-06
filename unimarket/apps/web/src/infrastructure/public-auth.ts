import type {SupabaseClient} from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfiguration } from './supabase-configuration.js';
interface Session { access_token: string; user: { id: string; email_confirmed_at?: string } }
export interface PublicAuthProvider {
  mfa?:SupabaseClient['auth']['mfa'];
  signInWithPassword(input: { email: string; password: string }): Promise<{ data: { session: Session | null }; error: unknown }>;
  signOut(options: { scope: 'local' }): Promise<{ error: unknown }>;
  signUp(input: { email: string; password: string; options: { emailRedirectTo: string } }): Promise<{ error: unknown }>;
  resetPasswordForEmail(email: string, options: { redirectTo: string }): Promise<{ error: unknown }>;
  resend(input: { type: 'signup'; email: string; options: { emailRedirectTo: string } }): Promise<{ error: unknown }>;
  updateUser(input: { password: string }): Promise<{ error: unknown }>;
  getSession(): Promise<{ data: { session: Session | null }; error: unknown }>;
  getUser(): Promise<{ data: { user: Session['user'] | null }; error: unknown }>;
  onAuthStateChange(callback: (event: string, session: Session | null) => void): { data: { subscription: { unsubscribe(): void } } };
}
export const browserAuthOptions = Object.freeze({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' as const });
export const authStorageKey = 'unimarket:auth:v1';
export function authReturnUrl(origin: string, recovery = false) {
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) throw new Error('Origen de retorno no permitido.');
  return `${url.origin}/auth/callback${recovery ? '?flow=recovery' : ''}`;
}
export function createPublicAuth(provider?: PublicAuthProvider) {
  const auth: PublicAuthProvider = provider ?? (() => {
    const config = getSupabaseConfiguration();
    return createClient(config.url, config.publishableKey, {
      auth: { ...browserAuthOptions, storageKey: authStorageKey },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    }).auth;
  })();
  let session: Session | null = null, generation = 0, recovery = false, acceptSession = true;
  const safe = 'Acceso temporalmente no disponible.';
  function forgetBrowserCredentials() {
    if (!provider && typeof localStorage !== 'undefined') {
      try { localStorage.removeItem(authStorageKey); localStorage.removeItem(`${authStorageKey}-code-verifier`); } catch { /* No access to other applications' storage. */ }
    }
  }
  const emailInput = (email: string) => {
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+$/.test(value)) throw new Error('Introduce un correo válido.');
    return value;
  };
  const passwordInput = (password: string) => { if (password.length < 8) throw new Error('Usa al menos 8 caracteres.'); return password; };
  const authErrors: Record<string,string> = {
    signup_disabled: 'El registro está deshabilitado en Supabase. Revisa la configuración de registro público.',
    email_provider_disabled: 'El acceso por correo está deshabilitado en Supabase.',
    over_email_send_rate_limit: 'Espera antes de reenviar el correo. Supabase limitó temporalmente los envíos.',
    over_request_rate_limit: 'Espera antes de volver a intentarlo. Se alcanzó el límite temporal de solicitudes.',
    email_address_invalid: 'Introduce un correo válido.',
    email_address_not_authorized: 'El proveedor de correo no permite enviar a esta dirección. Revisa SMTP de desarrollo.',
    weak_password: 'La contraseña no cumple la política de seguridad de Supabase.',
    user_already_exists: 'Si ya tienes cuenta, inicia sesión o solicita recuperar el acceso.',
    unexpected_failure: 'No se pudo crear la cuenta. Revisa la configuración de registro y su aprovisionamiento en Supabase.',
    email_not_confirmed: 'Confirma tu correo antes de iniciar sesión.',
    otp_expired: 'El enlace ha vencido o no es válido. Solicita uno nuevo.',
  };
  async function command(operation: () => Promise<{ error: unknown }>) {
    let result: {error:unknown};
    try { result = await operation(); } catch { throw new Error(safe); }
    if (result.error) {
      const code=(result.error as {code?:unknown})?.code;
      if((result.error as {status?:unknown})?.status===429)throw new Error('Espera antes de volver a intentarlo. Se alcanzó el límite temporal de solicitudes.');
      throw new Error(typeof code==='string' && Object.hasOwn(authErrors,code) ? authErrors[code] : safe);
    }
  }
  return {
    token: () => session?.access_token ?? null,
    async mfaFactors(){if(!auth.mfa||!session)throw new Error(safe);const current=generation;const r=await auth.mfa.listFactors();if(r.error||current!==generation||!session)throw new Error(safe);return r.data.totp.filter(f=>f.status==='verified').map(f=>({id:f.id}));},
    async mfaEnroll(){if(!auth.mfa||!session)throw new Error(safe);const current=generation;const r=await auth.mfa.enroll({factorType:'totp',friendlyName:'UniMarket administración'});if(r.error||current!==generation||!session)throw new Error(safe);return {id:r.data.id,qr:r.data.totp.qr_code};},
    async mfaVerify(factorId:string,code:string){
      if(!auth.mfa||!session||!/^\d{6}$/.test(code))throw new Error('Introduce el código de seis dígitos.');
      const current=generation,actor=session.user.id;
      const r=await auth.mfa.challengeAndVerify({factorId,code});
      if(current!==generation||!acceptSession||!session){if(!acceptSession)forgetBrowserCredentials();throw new Error(safe);}
      if(r.error)throw new Error('No se pudo verificar el segundo factor.');
      const result=await auth.getSession();
      if(current!==generation||!acceptSession||!session){if(!acceptSession)forgetBrowserCredentials();throw new Error(safe);}
      if(result.error||!result.data.session?.user.email_confirmed_at||result.data.session.user.id!==actor)throw new Error(safe);
      session=result.data.session;
    },
    async initialize() {
      if (!acceptSession) return false;
      const current = generation;
      try {
        const result = await auth.getSession();
        if (!result.data.session || result.error) return false;
        const verified = await auth.getUser();
        if (current !== generation || verified.error || !verified.data.user?.email_confirmed_at || verified.data.user.id !== result.data.session.user.id) return false;
        session = result.data.session; return true;
      } catch { return false; }
    },
    watch(callback: (event: string) => void) {
      const { data } = auth.onAuthStateChange((event, next) => {
        if (event === 'SIGNED_OUT') { generation++; session = null; recovery = false; }
        else if (acceptSession) session = next?.user.email_confirmed_at ? next : null;
        else return;
        if (event === 'PASSWORD_RECOVERY') recovery = true;
        // No asynchronous SDK operations inside the callback (Auth lock).
        callback(event);
      });
      return () => data.subscription.unsubscribe();
    },
    async login(email: string, password: string) {
      const current = ++generation; session = null; acceptSession = true;
      try {
        const result = await auth.signInWithPassword({ email: emailInput(email), password });
        if (current !== generation) throw new Error();
        if (result.error || !result.data.session) {
          const code = (result.error as { code?: unknown } | null)?.code;
          if (code === 'invalid_credentials') throw new Error('Credenciales inválidas.');
          if (code === 'email_not_confirmed') throw new Error('Confirma tu correo antes de iniciar sesión.');
          throw new Error(safe);
        }
        if (!result.data.session.user.email_confirmed_at) throw new Error('Confirma tu correo antes de iniciar sesión.');
        session = result.data.session;
      } catch (error) {
        if (current === generation) session = null;
        if (error instanceof Error && ['Credenciales inválidas.', safe, 'Confirma tu correo antes de iniciar sesión.'].includes(error.message)) throw error;
        throw new Error(safe);
      }
    },
    async register(email: string, password: string, origin: string) {
      const input = { email: emailInput(email), password: passwordInput(password), options: { emailRedirectTo: authReturnUrl(origin) } };
      acceptSession = true;
      await command(() => auth.signUp(input));
    },
    async resend(email: string, origin: string) {
      const input = { type: 'signup' as const, email: emailInput(email), options: { emailRedirectTo: authReturnUrl(origin) } };
      await command(() => auth.resend(input));
    },
    async recover(email: string, origin: string) {
      const value = emailInput(email), redirectTo = authReturnUrl(origin, true);
      acceptSession = true;
      await command(() => auth.resetPasswordForEmail(value, { redirectTo }));
    },
    isRecovery: () => recovery,
    async resetPassword(password: string) {
      passwordInput(password);
      if (!recovery || !session) throw new Error('Abre un enlace de recuperación válido y vigente.');
      await command(() => auth.updateUser({ password }));
      recovery = false; generation++; session = null; acceptSession = false;
      try { await command(() => auth.signOut({ scope: 'local' })); } finally { forgetBrowserCredentials(); }
    },
    clear() { generation++; session = null; acceptSession = false; },
    async logout() {
      generation++; session = null; recovery = false; acceptSession = false;
      try { const result = await auth.signOut({ scope: 'local' }); return { confirmed: !result.error }; }
      catch { return { confirmed: false }; }
      finally {
        // Clear only this application's persisted SDK credentials even on provider failure.
        forgetBrowserCredentials();
      }
    },
  };
}
export type PublicAuth = ReturnType<typeof createPublicAuth>;
let browserAuth: PublicAuth | undefined;
// React StrictMode may call state initializers twice. Do not exchange a PKCE code twice.
export function getPublicAuth(): PublicAuth { return browserAuth ??= createPublicAuth(); }
