import { useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct, PurchaseRequest } from '../../infrastructure/api-client.js';
export const statusLabel = { pending: 'Pendiente', accepted: 'Aceptada para continuar', rejected: 'Rechazada' } as const;
export function RequestAction({ product }: { product: PublicProduct }) {
  const { actor, api, attempt } = useSession();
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
  if (!actor?.enabled) return <p>Inicia sesión con una cuenta habilitada para enviar una solicitud. La lectura del catálogo es pública.</p>;
  return <section aria-label="Solicitar compra"><h2>Solicitar compra</h2><p>Se enviará una solicitud al propietario. Aceptar permite continuar; no confirma una venta ni un pago.</p>
    {result ? <p role="status">Solicitud confirmada: {statusLabel[result.status]}</p> : <button disabled={busy} onClick={() => void send()}>{busy ? 'Enviando…' : error ? 'Reintentar el mismo envío' : 'Enviar solicitud'}</button>}
    {error && <p role="alert">{error} El reintento conserva la misma referencia.</p>}
  </section>;
}
