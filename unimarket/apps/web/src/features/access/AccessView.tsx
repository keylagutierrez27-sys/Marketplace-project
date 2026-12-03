import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
export function AccessView() {
  const { actor, login, logout, busy, notice } = useSession();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    const submitted = password; setPassword('');
    await login(email, submitted);
  }
  if (actor && !actor.enabled) return <section><h1>Cuenta sin habilitación</h1><p>Esta cuenta no está habilitada para el recorrido de desarrollo.</p><button disabled={busy} onClick={() => void logout()}>Cerrar sesión</button></section>;
  return <section className="access card">
    <h1>Iniciar sesión</h1><p>Usa una cuenta de prueba preparada para UniMarket.</p>
    {notice && <p role="status">{notice}</p>}
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="email">Correo de prueba</label>
      <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy} />
      <label htmlFor="password">Contraseña</label>
      <input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required disabled={busy} />
      <button disabled={busy}>{busy ? 'Verificando acceso…' : 'Entrar'}</button>
    </form>
  </section>;
}
