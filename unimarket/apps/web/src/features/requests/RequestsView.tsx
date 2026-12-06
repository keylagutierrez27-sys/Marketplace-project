import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { Decision, PurchaseRequest } from '../../infrastructure/api-client.js';
import { statusLabel } from './RequestAction.js';
export function RequestsView({ direction: chosen = 'sent', changeDirection, open }: { direction?: 'sent' | 'received'; changeDirection?(direction: 'sent' | 'received'): void; open?(id: string): void } = {}) {
  const { actor, api } = useSession();
  const [localDirection, setLocalDirection] = useState<'sent' | 'received'>(chosen);
  const direction = changeDirection ? chosen : localDirection;
  const setDirection = (value: 'sent' | 'received') => changeDirection ? changeDirection(value) : setLocalDirection(value);
  const [items, setItems] = useState<PurchaseRequest[]>([]); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''); const [revision, setRevision] = useState(0);
  const deciding = useRef(false); const [decisionBusy, setDecisionBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let current = true; setBusy(true); setError(''); setItems([]);
    api.requests(direction).then(result => { if (current) setItems(result.items); }).catch(error => {
      if (current) setError(error instanceof ApiError ? error.message : 'No se pudieron consultar las solicitudes.');
    }).finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [api, direction, revision]);
  async function decide(id: string, status: Decision) {
    if (deciding.current) return;
    deciding.current = true; setDecisionBusy(true); setError('');
    try {
      const row = await api.decide(id, status);
      if (mounted.current) setItems(previous => previous.map(item => item.id === row.id ? row : item));
    } catch (error) {
      if (!mounted.current) return;
      setError(error instanceof ApiError ? error.message : 'No se pudo confirmar la decisión.');
      // Read actual state after a conflict/uncertain write. Never show optimistic success.
      try {
        const row = await api.request(id);
        if (mounted.current) setItems(previous => previous.map(item => item.id === row.id ? row : item));
      } catch { if (mounted.current) setItems([]); }
    } finally { deciding.current = false; if (mounted.current) setDecisionBusy(false); }
  }
  return <section><div className="page-heading"><p className="eyebrow">TU ACTIVIDAD</p><h1>Mis solicitudes</h1><p>Consulta lo que enviaste y responde al interés en tus publicaciones.</p></div>
    <div className="heading-row"><div role="group" aria-label="Dirección de solicitudes">
      <button disabled={decisionBusy} aria-pressed={direction === 'sent'} onClick={() => setDirection('sent')}>Enviadas</button>{' '}
      <button disabled={decisionBusy} aria-pressed={direction === 'received'} onClick={() => setDirection('received')}>Recibidas</button>
    </div><button disabled={busy || decisionBusy} onClick={() => setRevision(n => n + 1)}>Actualizar solicitudes</button></div>
    {busy && <p role="status">Cargando solicitudes…</p>}{error && <p role="alert">{error}</p>}
    {!busy && !error && !items.length && <p>No hay solicitudes en esta lista.</p>}
    {!busy && !error && <div className="request-stats" aria-label="Resumen de esta lista">{(['pending', 'accepted', 'rejected'] as const).map(status => <div className="card" key={status}><span>{status === 'pending' ? 'Pendientes' : status === 'accepted' ? 'Aceptadas' : 'Rechazadas'}</span><strong>{items.filter(x => x.status === status).length}</strong><small>En esta lista</small></div>)}</div>}
    <div className="request-list">{items.map(item => <article className="card request-row" key={item.id}>
      <div className="request-emblem" aria-hidden="true">↗</div><div className="request-copy"><p className="category">Solicitud de compra</p><h2><span className={`status-badge ${item.status}`}>{statusLabel[item.status]}</span></h2><p className="reference">Producto: {item.product_id}</p>
      <p className="reference">Solicitud: {item.id}</p><p>Creada: <time dateTime={item.created_at}>{item.created_at}</time></p>
      {item.decided_at && <p>Decisión: <time dateTime={item.decided_at}>{item.decided_at}</time></p>}</div>
      <div className="request-actions">{open && <button className="secondary" onClick={() => open(item.id)}>Ver solicitud</button>}
      {item.seller_id === actor?.user_id && item.status === 'pending' && <>
        <button disabled={decisionBusy} onClick={() => void decide(item.id, 'accepted')}>Aceptar para continuar</button>{' '}
        <button disabled={decisionBusy} onClick={() => void decide(item.id, 'rejected')}>Rechazar solicitud</button>
      </>}</div>
    </article>)}</div>
  </section>;
}
