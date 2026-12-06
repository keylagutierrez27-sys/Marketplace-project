import {RemoteIncidents} from './RemoteIncidents.js';
import {RemoteAgreements,RemoteAgreement} from './RemoteAgreements.js';
import {RemoteNotifications} from './RemoteNotifications.js';
import {AgreementsFrame} from '../../ui/ported/AgreementsFrame';
import {NotificationsFrame} from '../../ui/ported/NotificationsFrame';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination } from '../../app/navigation.js';
import type { Agreement } from './local-market.js';
import {PaymentPanel} from './PaymentPanel.js';
import {PaymentSettings} from './PaymentSettings.js';
const labels = { pending: 'Pendiente', accepted: 'Aceptada para continuar', rejected: 'Rechazada' };
export function ExtendedRequests({ direction, go }: {
    direction: 'sent' | 'received';
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [, refresh] = useState(0), [error, setError] = useState('');
    if (!local)
        return null;
    const rows = local.requests(direction);
    if (!rows.length)
        return null;
    return <section><h2>Solicitudes de servicios y tutorías — simuladas</h2>{error && <p role="alert">{error}</p>}<div className="request-list">{rows.map(r => <article className="card" key={r.id}><h3>{labels[r.status]}</h3><p>Referencia: {r.id}</p><p>{r.start ? `Sesión ${r.start.replace('T', ' ')} · ${r.modality}` : 'Servicio por acordar'}</p>{r.status === 'pending' && direction === 'received' ? <div className="account-links">{(['accepted', 'rejected'] as const).map(status => <button key={status} onClick={() => { try {
        local.decide(r.id, status);
        refresh(n => n + 1);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo resolver.');
    } }}>{status === 'accepted' ? 'Aceptar servicio o tutoría' : 'Rechazar servicio o tutoría'}</button>)}</div> : r.status === 'accepted' && <button onClick={() => go({ page: 'agreements' })}>Revisar acuerdo</button>}</article>)}</div></section>;
}
export function Agreements({ go }: {
    go(d: Destination): void;
}) {
    const { local } = useSession();
    if (!local)
        return <RemoteAgreements go={go}/>;
    const items = local.agreements();
    return <><AgreementsFrame agreements={items.map(a=>({id:a.id,reservation:a.reservation,status:local.completed(a)?'completado':a.approvals.length!==2?'conditions':a.payment==='none'?'pendiente_pago':a.payment==='received'?'confirmado':'en_revision',conditions:`Versión ${a.version} · Aceptaciones ${a.approvals.length}/2 · Pago: ${a.payment} · ${local.completed(a)?'Completado':'En curso'}`,role:a.buyer===local.profile().id?'buyer':'seller',listing_title:a.title,listing_type:a.kind==='tutoring'?'tutoria':a.kind==='service'?'servicio':'producto',amount:a.amount,buyer_name:local.publicProfile(a.buyer).name,seller_name:local.publicProfile(a.seller).name,scheduled_label:a.start,session_link:'',operation_number:'',review_id:null}))} open={id=>go({page:'agreement',id})} report={id=>go({page:'paymentReport',id})}/><p className="callout">Simulación: acuerdo, pago, entrega y reserva tienen estados separados; no se confirma dinero desde esta aplicación.</p><PaymentSettings embedded/></>;

}
export function AgreementDetail({ id }: {
    id: string;
}) {
    const { local, actor } = useSession();
    const [revision, setRevision] = useState(0), [message, setMessage] = useState(''), [error, setError] = useState('');
    if (!local)
        return <RemoteAgreement id={id}/>;
    let a: Agreement;
    try {
        a = local.agreement(id);
    }
    catch {
        return <p role="alert">Acuerdo no disponible.</p>;
    }
    const seller = a.seller === actor?.user_id, both = a.approvals.length === 2;
    function act(fn: () => void) { try {
        fn();
        setError('');
        setMessage('Cambio sintético registrado en memoria.');
        setRevision(x => x + 1);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo confirmar.');
    } }
    const submit = (fn: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget; act(() => fn(new FormData(form))); };

    return <section data-revision={revision}><h1>Acuerdo: {a.title}</h1><p className="callout">Simulación local. No se transfiere dinero ni se consulta una cuenta bancaria.</p>{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
 <div className="agreement-status"><div className="card"><strong>Acuerdo v{a.version}</strong><p>{both ? 'Aceptado por ambos' : `${a.approvals.length}/2 aceptaciones`}</p></div><div className="card"><strong>Pago</strong><p>{({ none: 'Sin reporte', reported: 'Reportado', observed: 'Observado', received: 'Recibido manualmente' })[a.payment]}</p></div><div className="card"><strong>Entrega</strong><p>{a.received ? 'Recepción confirmada' : a.fulfilled ? 'Cumplimiento informado' : 'Pendiente'}</p></div>{a.kind === 'tutoring' && <div className="card"><strong>Reserva</strong><p>{a.reservation ? 'Confirmada' : 'Sin confirmar'}</p></div>}</div>
 <div className="workspace-grid"><article className="card"><h2>Condiciones y versión</h2><p>Precio acordado: {a.amount || 'Por cotizar'} · {a.deadline || 'Plazo pendiente'}</p><p>{a.terms || 'Redacta las condiciones antes de aceptar.'}</p><p>Versiones anteriores: {a.versions.length}</p><details><summary>Consultar versiones conservadas</summary>{a.versions.map(v => <p key={v.version}>v{v.version}: {v.terms} · {v.amount} · {v.deadline} · {v.approvals.length} aceptaciones de esa versión</p>)}</details><form key={a.version} onSubmit={submit(f => local.terms(id, String(f.get('terms')), String(f.get('amount')), String(f.get('deadline'))))}><label>Condiciones del acuerdo<textarea name="terms" defaultValue={a.terms} required/></label><label>Monto acordado<input name="amount" inputMode="decimal" defaultValue={a.amount} required/></label><label>Plazo o fecha acordada<input name="deadline" defaultValue={a.deadline} required/></label><button disabled={a.payment !== 'none'}>Guardar nueva versión</button></form><button className="secondary" disabled={!a.terms || a.approvals.includes(actor!.user_id)} onClick={() => act(() => local.accept(id))}>Aceptar versión vigente</button><p>Editar crea una versión nueva y retira las aceptaciones previas; una aceptación no habilita el pago.</p></article>
 <PaymentPanel agreement={a} onChanged={()=>{setMessage('');setError('');setRevision(n=>n+1);}}/>
 <article className="card"><h2>Cumplimiento y recepción</h2>{seller ? <button disabled={!both || a.fulfilled} onClick={() => act(() => local.fulfill(id))}>Informar cumplimiento</button> : <button disabled={!a.fulfilled || a.received} onClick={() => act(() => local.receive(id))}>Confirmar recepción del producto o servicio</button>}<p>{local.completed(a) ? 'Acuerdo completado: acuerdo aceptado, dinero recibido y recepción confirmada.' : 'Aún no se cumplen todas las condiciones para completar.'}</p>{local.completed(a) && <form onSubmit={submit(f => local.review(id, Number(f.get('stars')), String(f.get('review'))))}><label>Calificación<select name="stars">{[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}</select></label><label>Reseña de la operación<textarea name="review" required/></label><button>Registrar valoración</button></form>}</article>
 {a.kind === 'tutoring' && <article className="card"><h2>Sesión y acceso privado</h2><p>{a.start} — {a.end} · {a.modality}</p>{a.reservation ? <p>Referencia privada de demo: {a.access || 'Tutor aún no registró acceso'}</p> : <p>El acceso está restringido hasta confirmar la reserva. Adjuntar un comprobante no la confirma.</p>}{seller && <form onSubmit={submit(f => local.access(id, String(f.get('access'))))}><label>Referencia externa sintética<input name="access" required placeholder="Referencia de sala o reunión ficticia"/></label><button>Registrar acceso privado</button></form>}<form onSubmit={submit(f => local.reschedule(id, String(f.get('reschedule')), String(f.get('newStart')), String(f.get('newEnd'))))}><label>Propuesta de reprogramación<textarea name="reschedule" required/></label><label>Nuevo inicio publicado<input type="datetime-local" name="newStart" required/></label><label>Nuevo fin publicado<input type="datetime-local" name="newEnd" required/></label><button>Registrar propuesta de horario</button></form><p>{a.reschedule || 'Sin propuesta'} · El horario actual se conserva hasta aceptar y comprobar disponibilidad. Cambios económicos pendientes de política.</p>{a.rescheduleProposal && a.rescheduleProposal.proposer !== actor?.user_id && <div className="account-links"><button onClick={() => act(() => local.resolveReschedule(id, true))}>Aceptar reprogramación sin cambio económico</button><button className="secondary" onClick={() => act(() => local.resolveReschedule(id, false))}>Rechazar reprogramación</button></div>}</article>}
 <article className="card"><h2>Cancelación y devolución externa</h2><form onSubmit={submit(f => local.cancellation(id, String(f.get('reason'))))}><label>Motivo de solicitud de cancelación<textarea name="reason" required/></label><button>Registrar solicitud de cancelación</button></form><p>{a.cancellation || 'Sin solicitud'}</p><form onSubmit={submit(f => local.refund(id, String(f.get('refund'))))}><label>Seguimiento de devolución externa<textarea name="refund" required/></label><button>Registrar seguimiento</button></form><p>{a.refund || 'Sin seguimiento'}</p><p>Ambos quedan pendientes de revisión de política; no cancelan ni transfieren/reembolsan automáticamente.</p></article></div></section>;
}
export function Notifications({ go }: {
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [, refresh] = useState(0);
    if (!local)
        return <RemoteNotifications go={go}/>;
    const rows = local.notices();
    return <NotificationsFrame notifications={rows.map(n=>({id:n.id,user_id:'',category:n.target==='/acuerdos'?'acuerdo':'solicitud',title:n.title,message:n.read?'Leída':'Sin leer',action_label:'Ver detalle relacionado',target_view:'notificaciones',related_id:'',is_read:n.read?1:0,created_at:''}))} read={id=>{local.readNotice(id);refresh(n=>n+1);window.dispatchEvent(new Event('unimarket-notices-changed'));}} readAll={()=>{rows.forEach(n=>local.readNotice(n.id));refresh(n=>n+1);window.dispatchEvent(new Event('unimarket-notices-changed'));}} open={id=>{const n=rows.find(x=>x.id===id);if(!n)return;local.readNotice(id);refresh(x=>x+1);go({page:n.target==='/acuerdos'?'agreements':'requests'});}}/>;

}
export function Incidents() { const { local } = useSession(); const [message, setMessage] = useState(''), [, refresh] = useState(0); if (!local)
    return <RemoteIncidents/>; return <section><h1>Mis incidencias</h1><form className="card" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); try {
    local.incident(String(f.get('target')), String(f.get('reason')), (f.get('evidence') as File)?.size ? f.get('evidence') as File : null);
    setMessage('Reporte sintético registrado, pendiente de revisión.');
    refresh(n => n + 1);
}
catch (e) {
    setMessage(e instanceof Error ? e.message : 'Revisa el reporte.');
} }}><label>Referencia del usuario, publicación u operación<input name="target" required/></label><label>Motivo de incidencia<textarea name="reason" required/></label><label>Evidencia sintética privada<input type="file" name="evidence"/></label><button>Registrar incidencia</button>{message && <p role="status">{message}</p>}</form>{local.incidents().map(i => <article className="card" key={i.id}><p>{i.target} · {i.reason}</p><p>Pendiente de revisión; evidencia visible solo al reportante en esta demo.</p></article>)}</section>; }
