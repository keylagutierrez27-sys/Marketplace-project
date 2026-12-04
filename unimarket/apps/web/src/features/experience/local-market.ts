// Isolated presentation simulator. No transport, persistence, privileged key or provider SDK.
import type { Product, PurchaseRequest, SessionActor } from '../../infrastructure/api-client.js';
import { validateProduct } from '../catalog/product-validation.js';
import {validateDemoImages,validateDemoReceipt} from './demo-files.js';
import {isPaymentMethod} from './payment-methods.js';
export type OfferKind = 'product' | 'service' | 'tutoring';
export interface Offer {
    id: string;
    owner: string;
    kind: OfferKind;
    title: string;
    description: string;
    category: string;
    price: string | null;
    modality: string;
    faculty: string;
    rating: number;
    available: boolean;
    condition: string;
    course: string;
    duration: number;
    slots: {
        start: string;
        end: string;
    }[];
}
export interface Profile {
    id: string;
    name: string;
    school: string;
    description: string;
    verified: boolean;
}
interface Account {
    id: string;
    email: string;
    password: string;
    verified: boolean;
    enabled: boolean;
}
export interface LocalRequest {
    id: string;
    offer: string;
    buyer: string;
    seller: string;
    status: 'pending' | 'accepted' | 'rejected';
    start: string;
    end: string;
    modality: string;
    key: string;
}
export interface Agreement {
    id: string;
    request: string;
    offer: string;
    title: string;
    buyer: string;
    seller: string;
    kind: OfferKind;
    version: number;
    terms: string;
    amount: string;
    deadline: string;
    approvals: string[];
    versions: {
        version: number;
        terms: string;
        amount: string;
        deadline: string;
        approvals: string[];
    }[];
    payment: 'none' | 'reported' | 'observed' | 'received';
    fulfilled: boolean;
    received: boolean;
    reservation: boolean;
    access: string;
    cancellation: string;
    reschedule: string;
    rescheduleProposal: {
        proposer: string;
        start: string;
        end: string;
    } | null;
    payments: {
        amount: string;
        date: string;
        method: string;
        reference: string;
        note: string;
        file: File | null;
        reportedBy?: string;
        reportedAt?: string;
        review?: {actor:string;date:string;result:'observed'|'received';note:string}|null;
    }[];
    refund: string;
    start: string;
    end: string;
    modality: string;
}
export interface Notice {
    id: string;
    user: string;
    title: string;
    target: string;
    read: boolean;
}
export interface Filters {
    query: string;
    category: string;
    modality: string;
    faculty: string;
    min: string;
    max: string;
    rating: string;
}
const copy = <T,>(x: T): T => structuredClone(x);
function need(ok: unknown, message: string): asserts ok { if (!ok)
    throw new Error(message); }
export function amount(value: string) { const r = validateProduct({ title: 'x', description: 'x', category: 'x', condition_description: 'x', price_amount: value }); need(!r.errors.price_amount, 'Precio no negativo y exacto en centavos requerido.'); return r.input.price_amount; }
const text = (value: string) => value.replace(/^ +| +$/g, '');
export const normalizeSearch=(value:string)=>value.toLocaleLowerCase('es-PE').normalize('NFD').replace(/([aeiou])[\u0300-\u036f]+/g,'$1').normalize('NFC');
export function filterOffers(rows: Offer[], f: Filters) {
    const min = f.min === '' ? null : Number(amount(f.min)), max = f.max === '' ? null : Number(amount(f.max));
    need(min === null || max === null || min <= max, 'El mínimo no puede superar el máximo.');
    return rows.filter(x => x.available && (!f.query || normalizeSearch(`${x.title} ${x.description} ${x.course}`).includes(normalizeSearch(f.query.trim()))) && (!f.category || x.category === f.category) && (!f.modality || x.modality === f.modality) && (!f.faculty || x.faculty === f.faculty) && (!f.rating || x.rating >= Number(f.rating)) && (min === null || (x.price !== null && Number(x.price) >= min)) && (max === null || (x.price !== null && Number(x.price) <= max)));
}
export function createLocalMarket(ports: {
    actor(): SessionActor | null;
    products: Product[];
    requests: PurchaseRequest[];
}) {
    const seller = '00000000-0000-4000-8000-000000000001', buyer = '00000000-0000-4000-8000-000000000002', disabled = '00000000-0000-4000-8000-000000000003';
    const accounts: Account[] = [{ id: seller, email: 'vendedor@demo.invalid', password: 'demo-local', verified: true, enabled: true }, { id: buyer, email: 'comprador@demo.invalid', password: 'demo-local', verified: true, enabled: true }, { id: disabled, email: 'deshabilitado@demo.invalid', password: 'demo-local', verified: true, enabled: false }];
    const profiles: Profile[] = accounts.map((a, i) => ({ id: a.id, name: ['Estudiante vendedor', 'Estudiante comprador', 'Cuenta sin habilitación'][i]!, school: i === 0 ? 'Ingeniería' : 'Ciencias', description: 'Perfil sintético de presentación.', verified: true }));
    const tokens = new Map<string, {
        user: string;
        kind: 'verify' | 'recover';
        expires: number;
    }>();
    const offers: Offer[] = [
        { id: '40000000-0000-4000-8000-000000000001', owner: seller, kind: 'service', title: 'Diseño de presentaciones', description: 'Servicio sintético de comunicación visual.', category: 'Diseño', price: '30.00', modality: 'Virtual', faculty: 'Ingeniería', rating: 4.8, available: true, condition: 'Por encargo', course: '', duration: 0, slots: [] },
        { id: '40000000-0000-4000-8000-000000000002', owner: seller, kind: 'service', title: 'Desarrollo de páginas web', description: 'Alcance y precio sujetos a cotización.', category: 'Programación', price: null, modality: 'Virtual', faculty: 'Ingeniería', rating: 4.8, available: true, condition: 'Cotización', course: '', duration: 0, slots: [] },
        { id: '40000000-0000-4000-8000-000000000003', owner: seller, kind: 'tutoring', title: 'Tutoría de Cálculo I', description: 'Límites, derivadas e integrales con ejercicios sintéticos.', category: 'Matemática', price: '25.00', modality: 'Virtual', faculty: 'Ingeniería', rating: 4.8, available: true, condition: 'Sesión individual', course: 'Cálculo I', duration: 60, slots: [{ start: '2026-12-10T16:00', end: '2026-12-10T17:00' }, { start: '2026-12-10T17:00', end: '2026-12-10T18:00' }] },
        { id: '40000000-0000-4000-8000-000000000004', owner: buyer, kind: 'tutoring', title: 'Tutoría de Física', description: 'Práctica de mecánica, sin reunión real.', category: 'Física', price: '20.00', modality: 'Presencial', faculty: 'Ciencias', rating: 0, available: true, condition: 'Sesión individual', course: 'Física', duration: 60, slots: [{ start: '2026-12-11T10:00', end: '2026-12-11T11:00' }] },
    ];
    const requests: LocalRequest[] = [], agreements: Agreement[] = [], notices: Notice[] = [];
    const reviews: {
        id: string;
        agreement: string;
        author: string;
        recipient: string;
        stars: number;
        comment: string;
    }[] = [], incidents: {
        id: string;
        author: string;
        target: string;
        reason: string;
        file: File | null;
    }[] = [];
    const paymentDetails = new Map<string, {
        method: string;
        holder: string;
        destination: string;
    }>();
    const pictures = new Map<string, File[]>(), avatars = new Map<string, File>();
    const sessionDrafts = new Map<string, string>();
    const member = () => { const a = ports.actor(); need(a?.enabled, 'Acceso habilitado requerido.'); return a.user_id; };
    const participant = (id: string) => { const user = member(), a = agreements.find(x => x.id === id); need(a && [a.buyer, a.seller].includes(user), 'Acuerdo no disponible.'); return a; };
    const notify = (user: string, title: string, target: string) => { notices.push({ id: crypto.randomUUID(), user, title, target, read: false }); };
    function all(): Offer[] { return [...[...ports.products].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id)).map(p => ({ id: p.id, owner: p.owner_id, kind: 'product' as const, title: p.title, description: p.description, category: p.category, price: p.price_amount, modality: 'Presencial', faculty: profiles.find(x => x.id === p.owner_id)?.school ?? 'Sin especificar', rating: 0, available: p.is_available, condition: p.condition_description, course: '', duration: 0, slots: [] })), ...offers]; }
    function makeAgreement(r: {
        id: string;
        buyer: string;
        seller: string;
        offer: string;
        start?: string;
        end?: string;
        modality?: string;
    }) {
        const old = agreements.find(x => x.request === r.id);
        if (old)
            return old;
        const o = all().find(x => x.id === r.offer);
        need(o, 'Oferta no disponible.');
        const a: Agreement = { id: crypto.randomUUID(), request: r.id, offer: o.id, title: o.title, buyer: r.buyer, seller: r.seller, kind: o.kind, version: 1, terms: '', amount: o.price ?? '', deadline: '', approvals: [], versions: [], payment: 'none', fulfilled: false, received: false, reservation: false, access: '', cancellation: '', reschedule: '', rescheduleProposal: null, payments: [], refund: '', start: r.start ?? '', end: r.end ?? '', modality: r.modality ?? o.modality };
        agreements.push(a);
        notify(r.buyer, 'Solicitud aceptada; revisa las condiciones', '/acuerdos');
        return a;
    }
    const completed = (a: Agreement) => a.approvals.length === 2 && a.payment === 'received' && a.fulfilled && a.received;
    const visibleAgreement = (a: Agreement) => { const result = copy(a); if (!a.reservation)
        result.access = ''; return result; };
    return {
        sessionDraft: (id: string) => sessionDrafts.get(id) ?? '',
        saveSessionDraft(id: string, value: string) { sessionDrafts.set(id, value); },
        setPictures(id: string, files: File[]) { const u = member(); need(all().some(x => x.id === id && x.owner === u), 'Publicación propia requerida.'); validateDemoImages(files); pictures.set(id, [...files]); },
        pictures(id: string) { need(all().some(x => x.id === id && x.available), 'Publicación no disponible.'); return [...pictures.get(id) ?? []]; },
        ownPictures(id:string){const u=member();need(all().some(x=>x.id===id&&x.owner===u),'Publicación propia requerida.');return [...pictures.get(id)??[]];},
        avatar() { const u = member(); return avatars.get(u); },
        setAvatar(file: File|null) { const u = member();if(file){validateDemoImages([file]);avatars.set(u,file);}else avatars.delete(u); },
        authenticate(email: string, password: string) { const a = accounts.find(x => x.email === email.toLowerCase() && x.password === password); need(a, 'Credenciales inválidas.'); need(a.verified, 'Verifica la cuenta de demo antes de acceder.'); return { user_id: a.id, enabled: a.enabled }; },
        register(name: string, email: string, password: string) { need(text(name), 'Introduce un nombre sintético.'); need(/^[a-z0-9._+-]+@demo\.invalid$/i.test(email), 'Usa únicamente un correo sintético @demo.invalid; dominio institucional pendiente.'); need(password.length >= 8, 'Usa al menos ocho caracteres para esta simulación.'); need(!accounts.some(x => x.email === email.toLowerCase()), 'Cuenta sintética ya registrada.'); const id = crypto.randomUUID(); accounts.push({ id, email: email.toLowerCase(), password, verified: false, enabled: true }); profiles.push({ id, name: text(name), school: 'Sin especificar', description: '', verified: false }); return this.challenge(email, 'verify'); },
        challenge(email: string, kind: 'verify' | 'recover') { const a = accounts.find(x => x.email === email.toLowerCase()); if (!a)
            return ''; const token = crypto.randomUUID(); tokens.set(token, { user: a.id, kind, expires: Date.now() + 600000 }); return token; },
        completeChallenge(token: string, kind: 'verify' | 'recover', password = '') { const c = tokens.get(token); need(c && c.kind === kind && c.expires > Date.now(), 'Código inválido, usado o vencido.'); const a = accounts.find(x => x.id === c.user)!; if (kind === 'recover') {
            need(password.length >= 8, 'Usa al menos ocho caracteres para esta simulación.');
            a.password = password;
        }
        else {
            a.verified = true;
            profiles.find(x => x.id === a.id)!.verified = true;
        } tokens.delete(token); },
        offers: () => copy(all().filter(x => x.available)),
        offer(id: string) { const o = all().find(x => x.id === id && x.available); need(o, 'Publicación no disponible.'); return copy(o); },
        publicProfile(id: string) { const p = profiles.find(x => x.id === id); need(p, 'Perfil no disponible.'); const received = reviews.filter(x => x.recipient === id); return { ...copy(p), reviews: copy(received), average: received.length ? received.reduce((n, r) => n + r.stars, 0) / received.length : null }; },
        profile() { return copy(profiles.find(x => x.id === member())!); },
        saveProfile(name: string, school: string, description: string) { need(text(name) && text(school), 'Nombre y escuela requeridos.'); const p = profiles.find(x => x.id === member())!; Object.assign(p, { name: text(name), school: text(school), description: text(description) }); },
        ownOffers() { const u = member(); return copy(all().filter(x => x.owner === u)); },
        saveOffer(input: Omit<Offer, 'id' | 'owner' | 'available' | 'rating' | 'faculty'>, id?: string) {
            const u = member();
            need(input.kind === 'service' || input.price !== null, 'Precio requerido para producto o tutoría.');
            const validation = validateProduct({ title: input.title, description: input.description, category: input.category, price_amount: input.price ?? '0', condition_description: input.condition });
            need(Object.keys(validation.errors).length === 0, 'Revisa título, descripción, categoría, precio y conservación.');
            need(input.kind === 'product' || ['Virtual', 'Presencial'].includes(input.modality), 'Selecciona modalidad.');
            if (input.kind === 'tutoring') {
                need(text(input.course) && Number.isInteger(input.duration) && input.duration > 0 && input.slots.length, 'Curso, duración y al menos un horario requeridos.');
                for (const s of input.slots)
                    need(Number.isFinite(Date.parse(s.start)) && Number.isFinite(Date.parse(s.end)) && s.start < s.end, 'El inicio debe ser anterior al fin.');
            }
            if (id) {
                const old = all().find(x => x.id === id);
                need(old?.owner === u, 'Solo el propietario modifica la publicación.');
                need(!agreements.some(a => a.offer === id && a.reservation), 'Horario de reserva confirmada: requiere reprogramación.');
                if (old.kind === 'product') {
                    const p = ports.products.find(x => x.id === id)!;
                    Object.assign(p, validation.input);
                    return p.id;
                }
                const o = offers.find(x => x.id === id)!;
                Object.assign(o, input, { title: validation.input.title, price: input.price === null ? null : validation.input.price_amount });
                return o.id;
            }
            need(input.kind !== 'product', 'Usa el formulario de productos.');
            const o: Offer = { ...copy(input), id: crypto.randomUUID(), owner: u, available: true, rating: 0, faculty: profiles.find(x => x.id === u)!.school, title: validation.input.title, price: input.price === null ? null : validation.input.price_amount };
            offers.push(o);
            return o.id;
        },
        availability(id: string, available: boolean) { const u = member(), o = all().find(x => x.id === id); need(o?.owner === u, 'Solo el propietario cambia disponibilidad.'); if (o.kind === 'product')
            ports.products.find(x => x.id === id)!.is_available = available;
        else
            offers.find(x => x.id === id)!.available = available; },
        request(id: string, key: string, start = '', end = '', modality = '') { const u = member(), previous = requests.find(x => x.buyer === u && x.key === key); if (previous) {
            need(previous.offer === id, 'Referencia de intento incompatible.');
            return copy(previous);
        } const o = this.offer(id); need(o.owner !== u, 'No puedes solicitar tu propia oferta.'); if (o.kind === 'tutoring')
            need(o.slots.some(s => s.start === start && s.end === end) && modality === o.modality, 'Selecciona una sesión y su modalidad.'); const r: LocalRequest = { id: crypto.randomUUID(), offer: id, buyer: u, seller: o.owner, status: 'pending', start, end, modality: modality || o.modality, key }; requests.push(r); notify(r.seller, 'Nueva solicitud recibida', '/solicitudes'); return copy(r); },
        requests(direction: 'sent' | 'received') { const u = member(); return copy(requests.filter(x => (direction === 'sent' ? x.buyer : x.seller) === u)); },
        decide(id: string, status: 'accepted' | 'rejected') { const u = member(), r = requests.find(x => x.id === id); need(r && r.seller === u, 'Solicitud no disponible.'); need(r.status === 'pending' || r.status === status, 'Solicitud ya resuelta.'); r.status = status; if (status === 'accepted')
            makeAgreement(r);
        else
            notify(r.buyer, 'Solicitud rechazada', '/solicitudes'); },
        productDecision(r: PurchaseRequest) { if (r.status === 'accepted')
            makeAgreement({ id: r.id, buyer: r.buyer_id, seller: r.seller_id, offer: r.product_id });
        else if (r.status === 'rejected')
            notify(r.buyer_id, 'Solicitud rechazada', '/solicitudes'); },
        productRequested(r: PurchaseRequest) { notify(r.seller_id, 'Nueva solicitud de producto', '/solicitudes'); },
        agreements() { const u = member(); return agreements.filter(x => [x.buyer, x.seller].includes(u)).map(visibleAgreement); },
        agreement(id: string) { return visibleAgreement(participant(id)); },
        terms(id: string, terms: string, value: string, deadline: string) { const a = participant(id); need(a.payment === 'none', 'El pago reportado requiere revisión antes de cambiar condiciones.'); need(text(terms) && deadline, 'Condiciones y plazo requeridos.'); const price = amount(value); if (a.terms) {
            a.versions.push({ version: a.version, terms: a.terms, amount: a.amount, deadline: a.deadline, approvals: [...a.approvals] });
            a.version++;
        } Object.assign(a, { terms: text(terms), amount: price, deadline, approvals: [] }); notify(a.buyer, 'Condiciones actualizadas', '/acuerdos'); },
        accept(id: string) { const a = participant(id), u = member(); need(a.terms && a.deadline && a.amount !== '', 'Completa las condiciones antes de aceptar.'); if (!a.approvals.includes(u))
            a.approvals.push(u); notify(u === a.buyer ? a.seller : a.buyer, 'Aceptación registrada para la versión vigente', '/acuerdos'); },
        setPaymentDetails(method: string, holder: string, destination: string) { const u = member(); need(text(method) && text(holder) && text(destination), 'Medio, titular y dato de destino sintéticos requeridos.');need(isPaymentMethod(method),'Selecciona Yape, Plin o Transferencia según RF-33.'); paymentDetails.set(u, { method: text(method), holder: text(holder), destination: text(destination) }); },
        ownPaymentDetails(){return copy(paymentDetails.get(member())??null);},
        paymentDetails(id: string) { const a = participant(id); need(a.approvals.length === 2, 'Ambos deben aceptar la misma versión.'); return copy(paymentDetails.get(a.seller) ?? null); },
        reportPayment(id: string, p: Pick<Agreement['payments'][number],'amount'|'date'|'method'|'reference'|'note'|'file'>) { const a = participant(id); need(member() === a.buyer && a.approvals.length === 2 && ['none','observed'].includes(a.payment), 'Solo comprador del acuerdo aceptado puede reportar; espera la revisión del reporte pendiente.');need(Object.keys(p).every(k=>['amount','date','method','reference','note','file'].includes(k)),'Campos de reporte no permitidos.');const details=paymentDetails.get(a.seller);need(details&&isPaymentMethod(p.method)&&p.method===details.method,'El receptor debe indicar el medio acordado antes de reportar.');need(/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(Date.parse(p.date))&&new Date(p.date).toISOString().slice(0,10)===p.date,'Fecha válida requerida.');validateDemoReceipt(p.file);a.payments.push({...p,amount:amount(p.amount),reportedBy:member(),reportedAt:new Date().toISOString(),review:null}); a.payment = 'reported'; notify(a.seller, 'Pago externo reportado; requiere revisión manual', '/acuerdos'); },
        reviewPayment(id: string, received: boolean, note: string) { const a = participant(id); need(member() === a.seller && a.payment === 'reported', 'Solo receptor revisa pago reportado.'); need(received || text(note), 'Motivo de observación requerido.'); if (received && a.kind === 'tutoring') {
            a.payment = 'received';a.payments.at(-1)!.review={actor:member(),date:new Date().toISOString(),result:'received',note:''};
            need(!agreements.some(x => x.id !== a.id && x.seller === a.seller && x.reservation && x.start < a.end && a.start < x.end), 'Dinero recibido conservado; horario en conflicto, reserva sin confirmar y pendiente de revisión.');
            a.reservation = true;
        } a.payment = received ? 'received' : 'observed';a.payments.at(-1)!.review={actor:member(),date:new Date().toISOString(),result:received?'received':'observed',note:received?'':text(note)};notify(a.buyer, received ? 'Recepción de dinero confirmada manualmente' : 'Pago observado; puedes aclararlo', '/acuerdos'); },
        access(id: string, value: string) { const a = participant(id); need(a.kind === 'tutoring' && a.seller === member(), 'Solo tutor registra el acceso.'); need(text(value), 'Referencia de acceso requerida.'); a.access = text(value); },
        readAccess(id: string) { const a = participant(id); need(a.reservation, 'Acceso disponible solo tras confirmar reserva.'); return a.access; },
        fulfill(id: string) { const a = participant(id); need(a.seller === member() && a.approvals.length === 2, 'Solo vendedor de acuerdo aceptado informa cumplimiento.'); a.fulfilled = true; notify(a.buyer, 'Cumplimiento informado por el oferente', '/acuerdos'); },
        receive(id: string) { const a = participant(id); need(a.buyer === member() && a.fulfilled, 'Solo comprador confirma después del cumplimiento informado.'); a.received = true; notify(a.seller, 'Recepción confirmada por el comprador', '/acuerdos'); },
        completed,
        cancellation(id: string, reason: string) { const a = participant(id); need(text(reason), 'Motivo requerido.'); a.cancellation = text(reason); },
        refund(id: string, note: string) { const a = participant(id); need(text(note), 'Seguimiento requerido.'); a.refund = text(note); },
        reschedule(id: string, note: string, start = '', end = '') { const a = participant(id); need(a.kind === 'tutoring' && text(note), 'Propuesta requerida.'); if (start || end) {
            const o = all().find(x => x.id === a.offer);
            need(o?.slots.some(s => s.start === start && s.end === end), 'Selecciona un horario publicado válido.');
            a.rescheduleProposal = { proposer: member(), start, end };
        } a.reschedule = text(note); notify(member() === a.buyer ? a.seller : a.buyer, 'Propuesta de reprogramación', '/acuerdos'); },
        resolveReschedule(id: string, accept: boolean) { const a = participant(id), p = a.rescheduleProposal; need(p && p.proposer !== member(), 'Solo la contraparte resuelve la propuesta.'); if (accept) {
            need(!agreements.some(x => x.id !== id && x.seller === a.seller && x.reservation && x.start < p.end && p.start < x.end), 'Nuevo horario en conflicto.');
            a.start = p.start;
            a.end = p.end;
            a.reschedule += ' · Aceptada sin cambio económico';
        }
        else
            a.reschedule += ' · Rechazada'; a.rescheduleProposal = null; },
        review(id: string, stars: number, comment: string) { const a = participant(id), u = member(); need(completed(a), 'Solo acuerdos completados admiten valoración.'); need(Number.isInteger(stars) && stars >= 1 && stars <= 5 && text(comment), 'Valoración de 1 a 5 y comentario requeridos.'); need(!reviews.some(x => x.agreement === id && x.author === u), 'Ya valoraste este acuerdo.'); reviews.push({ id: crypto.randomUUID(), agreement: id, author: u, recipient: u === a.buyer ? a.seller : a.buyer, stars, comment: text(comment) }); },
        incident(target: string, reason: string, file: File | null) { const u = member(); need(text(target) && text(reason), 'Objetivo y motivo requeridos.'); incidents.push({ id: crypto.randomUUID(), author: u, target: text(target), reason: text(reason), file }); },
        incidents() { const u = member(); return copy(incidents.filter(x => x.author === u)); },
        notices() { const u = member(); return copy(notices.filter(x => x.user === u)); },
        readNotice(id: string) { const u = member(), n = notices.find(x => x.id === id && x.user === u); need(n, 'Aviso no disponible.'); n.read = true; },
    };
}
export type LocalMarket = ReturnType<typeof createLocalMarket>;
