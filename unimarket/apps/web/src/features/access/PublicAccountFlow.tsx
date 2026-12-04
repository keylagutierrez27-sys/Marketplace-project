import {AuthLayout} from '../../ui/ported/AuthLayout';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Route } from '../../app/navigation.js';
export function PublicAccountFlow({ kind, go }: { kind: 'register' | 'verify' | 'recover' | 'reset'; go(route: Route): void }) {
  const { publicAuth, recovery } = useSession();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy || !publicAuth) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (kind === 'register' || kind === 'reset') {
        if (password !== repeat) throw new Error('Las contraseñas no coinciden.');
        if (kind === 'register') await publicAuth.register(email, password, location.origin);
        else await publicAuth.resetPassword(password);
      } else if (kind === 'recover') await publicAuth.recover(email, location.origin);
      else await publicAuth.resend(email, location.origin);
      setMessage(kind === 'reset' ? 'Contraseña actualizada. Inicia sesión con la nueva contraseña.' : kind === 'register' ? 'Solicitud de registro recibida; cuenta pendiente de verificación si aún no confirmaste tu correo. Si la solicitud es válida, recibirás un enlace en tu correo. Revisa también spam. Todavía no se confirmó el acceso para publicar o comprar.' : 'Si la solicitud es válida, recibirás un enlace en tu correo. Revisa también spam.');
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la solicitud.'); }
    finally { setBusy(false); setPassword(''); setRepeat(''); }
  }
  return <AuthLayout mode={kind==='register'?'registro':'login'}><section className="account-flow card"><h1>{({ register: 'Crea tu cuenta', verify: 'Confirma tu correo', recover: 'Recupera tu acceso', reset: 'Nueva contraseña' })[kind]}</h1>
    <p>Registro público con Supabase Auth. Confirma tu correo para comprar y publicar. No se requiere correo institucional.</p>
    {kind === 'reset' && !recovery ? <p role="alert">Abre el enlace de recuperación válido en el mismo navegador que lo solicitó.</p> : <form onSubmit={event => void submit(event)}>
      {kind !== 'reset' && <><label htmlFor="public-email">Correo electrónico</label><input id="public-email" type="email" autoComplete="email" value={email} required disabled={busy} onChange={e => setEmail(e.target.value)} /></>}
      {(kind === 'register' || kind === 'reset') && <><label htmlFor="new-password">Contraseña (mínimo 8 caracteres)</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required disabled={busy} value={password} onChange={e => setPassword(e.target.value)} /><label htmlFor="repeat-password">Confirmar contraseña</label><input id="repeat-password" type="password" autoComplete="new-password" required disabled={busy} value={repeat} onChange={e => setRepeat(e.target.value)} /></>}
      <button disabled={busy || !publicAuth}>{busy ? 'Procesando…' : kind === 'register' ? 'Crear cuenta' : kind === 'reset' ? 'Guardar contraseña' : 'Enviar enlace'}</button>
    </form>}
    {message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}
    <div className="account-links">{kind==='register'&&<button type="button" className="text-button" disabled={busy||!email} onClick={async()=>{if(!publicAuth||busy)return;setBusy(true);setError('');try{await publicAuth.resend(email,location.origin);setMessage('Si la solicitud es válida, recibirás un nuevo enlace de confirmación. Revisa spam.');}catch(e){setError(e instanceof Error?e.message:'No se pudo reenviar.');}finally{setBusy(false);}}}>Reenviar confirmación</button>}<button className="text-button" onClick={() => go({ page: 'access', returnTo: { page: 'catalog' } })}>Iniciar sesión</button><button className="text-button" onClick={() => go({ page: 'catalog' })}>Volver al catálogo</button></div>
  </section></AuthLayout>;
}
