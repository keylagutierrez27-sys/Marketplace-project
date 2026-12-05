import {RequestsFrame} from '../../ui/ported/RequestsFrame';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { Decision, PurchaseRequest } from '../../infrastructure/api-client.js';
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
  return <section>{busy?<h1 className="text-3xl font-extrabold">Mis solicitudes</h1>:<RequestsFrame reqTab={direction} setReqTab={setDirection} busy={decisionBusy} open={id=>open?.(id)} decide={(id,status)=>void decide(id,status)} displayedRequests={items.map(item=>({id:item.id,canDecide:item.seller_id===actor?.user_id&&item.status==='pending',status:item.status==='pending'?'pendiente':item.status==='accepted'?'aceptada':'rechazada',listing_title:`Producto: ${item.product_id}`,listing_price:null,counterpart_name:'Perfil no disponible',counterpart_school:'',selected_date:item.created_at,selected_slot:'',notes:`Solicitud: ${item.id}${item.decided_at?' · Decisión: '+item.decided_at:''}`}))}/>}<button disabled={busy||decisionBusy} className="secondary" onClick={()=>setRevision(n=>n+1)}>Actualizar solicitudes</button>{busy&&<p role="status">Cargando solicitudes…</p>}{error&&<p role="alert">{error}</p>}</section>;
}
