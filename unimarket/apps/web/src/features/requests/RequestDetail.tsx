import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { Decision, PurchaseRequest } from '../../infrastructure/api-client.js';
import { statusLabel } from './RequestAction.js';
export function RequestDetail({ id, back }: { id: string; back(): void }) {
  const { api, actor, mode } = useSession();
  const [item, setItem] = useState<PurchaseRequest | null>(null), [error, setError] = useState('');
  const [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const lock = useRef(false), current = useRef(true);
  useEffect(() => { current.current = true; return () => { current.current = false; }; }, []);
  useEffect(() => {
    let live = true;setItem(null);setError('');
    api.request(id).then(x => { if (live) setItem(x); }).catch(e => { if (live) setError(e instanceof ApiError ? e.message : 'No se pudo consultar la solicitud.'); });
    return () => { live = false; };
  }, [id, api, revision]);
  async function decide(status: Decision) {
    if (lock.current || !item) return;lock.current = true;setBusy(true);setError('');
    try { const next = await api.decide(item.id, status);if (current.current) setItem(next); }
    catch (e) {
      if (!current.current) return;
      setError(e instanceof ApiError ? e.message : 'No se pudo confirmar la decisión.');
      try { const observed = await api.request(id);if (current.current) setItem(observed); }
      catch { if (current.current) setItem(null); }
    } finally { lock.current = false;if (current.current) setBusy(false); }
  }
  return <section><button className="text-button back-button" onClick={back}>Volver a mis solicitudes</button><div className="heading-row"><h1>Detalle de solicitud</h1><button className="secondary" disabled={busy} onClick={() => setRevision(n => n + 1)}>Actualizar detalle</button></div>
    {error && <p role="alert">{error}</p>}
    {!item && !error && <p role="status">Cargando solicitud…</p>}
    {item && <article className="card request-detail"><span className={`status-badge ${item.status}`}>{statusLabel[item.status]}</span><h2>{item.seller_id === actor?.user_id ? 'Interés en tu publicación' : 'Tu solicitud de compra'}</h2>
      <p>{item.status === 'pending' ? 'La solicitud está pendiente de respuesta del propietario.' : item.status === 'accepted' ? 'El propietario aceptó continuar. No hay pago ni venta confirmada.' : 'El propietario rechazó la solicitud.'}</p>
      {mode === 'synthetic' && <p className="callout">Resultado sintético en memoria. No es una operación real.</p>}
      <dl><dt>Referencia de solicitud</dt><dd>{item.id}</dd><dt>Publicación vinculada</dt><dd>{item.product_id}</dd><dt>Creación</dt><dd><time dateTime={item.created_at}>{item.created_at}</time></dd>{item.decided_at && <><dt>Decisión registrada</dt><dd><time dateTime={item.decided_at}>{item.decided_at}</time></dd></>}</dl>
      {mode!=='synthetic'&&item.status==='accepted'&&<a className="button" href={`#/acuerdos/${item.id}`}>Gestionar acuerdo y pago P2P</a>}
      <p className="muted">La referencia permite consultar la solicitud aunque la publicación deje de estar visible.</p>
      {item.seller_id === actor?.user_id && item.status === 'pending' && <div className="request-actions"><button disabled={busy} onClick={() => void decide('accepted')}>Aceptar para continuar</button><button className="secondary" disabled={busy} onClick={() => void decide('rejected')}>Rechazar solicitud</button></div>}
    </article>}
  </section>;
}
