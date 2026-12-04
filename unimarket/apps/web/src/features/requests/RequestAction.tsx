import { useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct, PurchaseRequest } from '../../infrastructure/api-client.js';
export const statusLabel = { pending: 'Pendiente', accepted: 'Aceptada para continuar', rejected: 'Rechazada' } as const;
export function RequestAction({ product, requireAccess, openRequest }: { product: PublicProduct; requireAccess?(): void; openRequest?(id: string): void }) {
  const { actor, api, attempt, mode } = useSession();
  const [key] = useState(() => attempt(product.id));
  const [result, setResult] = useState<PurchaseRequest | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const lock = useRef(false);
  async function send() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { setResult(await api.send(product.id, key)); }
    catch (error) { setError(error instanceof ApiError ? error.message : 'No se pudo confirmar. Reintenta el mismo envío.'); }
    finally { lock.current = false; setBusy(false); }
  }
  if (!actor?.enabled) return <section className="request-box"><p>Inicia sesión con una cuenta habilitada para enviar una solicitud. La lectura del catálogo es pública.</p>{requireAccess && <button className="full-width" onClick={requireAccess}>Iniciar sesión para solicitar</button>}</section>;
  return <section className="request-box" aria-label="Solicitar compra"><h2 id="request-intent" tabIndex={-1}>Solicitar compra</h2><p>Se enviará una solicitud al propietario. Aceptar permite continuar; no confirma una venta ni un pago.</p>
    {result ? <><p role="status">{mode === 'synthetic' ? 'Solicitud confirmada en la demo' : 'Solicitud confirmada'}: {statusLabel[result.status]}</p>{openRequest && <button className="secondary" onClick={() => openRequest(result.id)}>Ver mi solicitud</button>}</> : <button className="full-width" disabled={busy} onClick={() => void send()}>{busy ? 'Enviando…' : error ? 'Reintentar el mismo envío' : 'Enviar solicitud'}</button>}
    {error && <p role="alert">{error} El reintento conserva la misma referencia.</p>}
  </section>;
}
