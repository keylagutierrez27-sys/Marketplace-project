import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination, Route } from '../../app/navigation.js';
export function AccessView({ returnTo, back, go }: { returnTo?: Destination; back?(): void; go?(route:Route):void }) {
  const { actor, login, busy, notice, mode } = useSession();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const submitted = password; setPassword('');
    await login(email, submitted);
  }
  if (actor && !actor.enabled) return <section className="access card"><h1>Cuenta sin habilitación</h1><p>Esta cuenta no está habilitada para publicar, solicitar o consultar solicitudes privadas. Puedes seguir explorando el catálogo.</p><button className="secondary" onClick={back}>Explorar catálogo</button><p>Usa Cerrar sesión en la cabecera para acceder con otra cuenta.</p></section>;
  return <div className="access-layout"><aside className="access-story"><span className="eyebrow">HECHO PARA TU COMUNIDAD</span><h2>Tu comunidad.<br />Tu <span>mercado.</span></h2><p>Encuentra materiales para aprender y da una nueva vida a lo que ya no usas.</p><div className="campus-art" aria-hidden="true"><i /><i /><i /><i /><i /></div><p className="story-caption">Explora sin cuenta. Participa con acceso habilitado.</p></aside><section className="access card">
    <span className="gold-rule" /><h1>Iniciar sesión</h1><p>Bienvenido de nuevo a UniMarket.</p>
    {returnTo && returnTo.page !== 'catalog' && <p className="callout">{returnTo.page === 'publish' ? 'Vuelve a tu publicación después de acceder.' : returnTo.page === 'product' ? 'Conservamos esta publicación para volver después del acceso. El envío requerirá tu confirmación.' : 'Accede para consultar tus solicitudes.'}</p>}
    {notice && <p role="status">{notice}</p>}
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="email">{mode === 'development' ? 'Correo electrónico' : 'Correo de prueba'}</label>
      <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy} />
      <label htmlFor="password">Contraseña</label>
      <div className="password-row"><input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required disabled={busy} /><button className="secondary" type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>{visible ? 'Ocultar' : 'Ver'}</button></div>
      <button className="full-width" disabled={busy}>{busy ? 'Verificando acceso…' : 'Entrar'}</button>
    </form>
    {go&&<div className="account-links"><button className="text-button" onClick={()=>go({page:'register'})}>Registrarme</button><button className="text-button" onClick={()=>go({page:'recover'})}>Olvidé mi contraseña</button><button className="text-button" onClick={()=>go({page:'verify'})}>Reenviar confirmación</button></div>}
    {mode === 'synthetic' ? <details className="demo-help"><summary>Cuentas sintéticas de esta demo</summary><p>Comprador: comprador@demo.invalid<br />Vendedor: vendedor@demo.invalid<br />Sin habilitación: deshabilitado@demo.invalid</p><p>Contraseña ilustrativa común: <code>demo-local</code>. No uses credenciales reales.</p></details> : <p className="muted">Crea una cuenta con tu correo y confírmalo antes de participar. La sesión persiste en este navegador; ciérrala en equipos compartidos.</p>}
    <button className="text-button" onClick={back}>Volver al catálogo</button>
  </section></div>;
}
