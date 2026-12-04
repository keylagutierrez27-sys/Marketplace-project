import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination, Route } from '../../app/navigation.js';
import { localOnly } from './ExperiencePublic.js';
import type { Offer } from './local-market.js';
import { LocalImagePicker } from './LocalImages.js';
import {validateDemoImages} from './demo-files.js';
export function AccountFlow({ kind, go }: {
    kind: 'register' | 'verify' | 'recover';
    go(d: Route): void;
}) {
    const { local } = useSession();
    const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [repeat, setRepeat] = useState(''), [code, setCode] = useState(''), [issued, setIssued] = useState(''), [message, setMessage] = useState(''), [error, setError] = useState('');
    function submit(e: FormEvent) {
        e.preventDefault();
        if (!local)
            return;
        setError('');
        try {
            if (kind === 'register') {
                if (password !== repeat)
                    throw new Error('Las contraseñas no coinciden.');
                setIssued(local.register(name, email, password));
                setPassword('');
                setRepeat('');
                setMessage('Cuenta sintética pendiente de verificación. No se envió correo.');
            }
            else if (code) {
                if (kind === 'recover' && password !== repeat)
                    throw new Error('Las contraseñas no coinciden.');
                local.completeChallenge(code, kind === 'verify' ? 'verify' : 'recover', password);
                setIssued('');
                setPassword('');
                setRepeat('');
                setCode('');
                setMessage(kind === 'verify' ? 'Cuenta sintética verificada. Ya puedes iniciar sesión.' : 'Contraseña de demo restablecida.');
            }
            else {
                setIssued(local.challenge(email, kind === 'verify' ? 'verify' : 'recover'));
                setMessage('Si existe la cuenta sintética, el simulador genera un código local; no se envía correo.');
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo completar.');
        }
    }
    return <section className="account-flow card"><h1>{kind === 'register' ? 'Crea tu cuenta' : kind === 'verify' ? 'Verifica tu cuenta' : 'Recupera tu acceso'}</h1><p>Simulación local sin correo ni registro en Supabase. Solo identidades @demo.invalid. El dominio institucional y la política real siguen pendientes.</p>{!local ? localOnly : <><form onSubmit={submit}>{kind === 'register' && <label>Nombre sintético<input value={name} onChange={e => setName(e.target.value)} required/></label>}<label>Correo sintético<input type="email" value={email} onChange={e => setEmail(e.target.value)} required={!code}/></label>{kind !== 'register' && <label>Código de demo<input value={code} onChange={e => setCode(e.target.value)}/></label>}{(kind === 'register' || kind === 'recover' && code) && <><label>Nueva contraseña de demo<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete="new-password"/></label><label>Confirmar contraseña de demo<input type="password" value={repeat} onChange={e => setRepeat(e.target.value)} required minLength={8}/></label><p className="muted">Mínimo de ocho caracteres solo para esta simulación; no se presenta como política institucional aprobada.</p></>}<button>{kind === 'register' ? 'Crear cuenta de demo' : code ? 'Validar código de demo' : 'Generar código de demo'}</button></form>{issued && <aside className="callout"><p>Código sintético, uso único y vigencia de laboratorio de diez minutos; no es un correo enviado.</p><output aria-label="Código generado">{issued}</output><button className="secondary" onClick={() => { if (kind === 'register')
        go({ page: 'verify' });
    else
        setCode(issued); }}>Continuar verificación local</button></aside>}{message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}</>}<div className="account-links"><button className="text-button" onClick={() => go({ page: 'access', returnTo: { page: 'catalog' } })}>Iniciar sesión</button><button className="text-button" onClick={() => go({ page: 'verify' })}>Verificar cuenta</button><button className="text-button" onClick={() => go({ page: 'recover' })}>Recuperar acceso</button></div></section>;
}
export function ProfileView({ id }: {
    id?: string;
}) {
    const { local } = useSession();
    const [message, setMessage] = useState(''), [photo, setPhoto] = useState<File[]>(() => !id && local?.avatar() ? [local.avatar()!] : []);
    const [, refresh] = useState(0);
    if (!local)
        return localOnly;
    let profile;
    try {
        profile = local.publicProfile(id ?? local.profile().id);
    }
    catch {
        return <p role="alert">Perfil no disponible.</p>;
    }
    function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget); try {
        local!.setAvatar(photo[0]??null);
        local!.saveProfile(String(f.get('name')), String(f.get('school')), String(f.get('description')));
        refresh(n => n + 1);
        setMessage('Perfil sintético actualizado en memoria.');
    }
    catch (e) {
        setMessage(e instanceof Error ? e.message : 'No se pudo guardar.');
    } }
    return <section><h1>{id ? 'Perfil del oferente' : 'Mi perfil'}</h1><article className="card profile-summary"><div className="avatar large-avatar" aria-hidden="true">{profile.name.slice(0, 1)}</div><div><h2>{profile.name}</h2><p>{profile.school}</p><p>{profile.verified ? 'Correo verificado en la demo' : 'Verificación pendiente'}</p><p>{profile.description}</p></div></article>{!id && <form className="card" onSubmit={submit}><h2>Editar perfil</h2><label>Nombre visible<input name="name" defaultValue={profile.name} required/></label><label>Escuela profesional<input name="school" defaultValue={profile.school} required/></label><label>Descripción del perfil<textarea name="description" defaultValue={profile.description}/></label><LocalImagePicker label="Fotografía sintética opcional" files={photo} onChange={setPhoto} multiple={false}/><p>Solo previsualización en memoria. Integración y política de Storage pendientes; no uses fotos reales.</p><button>Guardar perfil</button>{message && <p role="status">{message}</p>}</form>}<article className="card"><h2>Reseñas verificadas en la demo</h2><p>{profile.average === null ? 'Sin promedio todavía' : `Promedio de operaciones completadas: ${profile.average.toFixed(1)}/5`}</p>{!profile.reviews.length ? <p>No hay valoraciones de operaciones completadas.</p> : profile.reviews.map(r => <div key={r.id}><strong>{r.stars}/5</strong><p>{r.comment}</p></div>)}<p className="muted">No se exponen datos de pago, comprobantes ni enlaces privados.</p></article></section>;
}
export function OwnPublications({ go }: {
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [revision, setRevision] = useState(0), [error, setError] = useState('');
    if (!local)
        return localOnly;
    const offers = local.ownOffers();
    return <section data-revision={revision}><h1>Mis publicaciones</h1><div className="account-links"><button onClick={() => go({ page: 'publish' })}>Crear producto</button><button onClick={() => go({ page: 'publishOffer', kind: 'service' })}>Publicar servicio</button><button onClick={() => go({ page: 'publishOffer', kind: 'tutoring' })}>Publicar tutoría</button></div>{error && <p role="alert">{error}</p>}{offers.length === 0 && <p>No tienes publicaciones.</p>}<div className="request-list">{offers.map(o => <article className="card" key={o.id}><h2>{o.title}</h2><p>{o.available ? 'Disponible' : 'Pausada / no disponible'} · {o.price ?? 'Por cotizar'}</p><div className="account-links"><button className="secondary" onClick={() => go({ page: 'editOffer', id: o.id })}>Editar {o.title}</button><button className="secondary" onClick={() => { try {
        local.availability(o.id, !o.available);
        setRevision(x => x + 1);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo cambiar.');
    } }}>{o.available ? 'Pausar' : 'Reactivar'} {o.title}</button></div></article>)}</div><p className="callout">Pausar conserva las solicitudes y acuerdos anteriores; no elimina su historial.</p></section>;
}
export function OfferEditor({ kind = 'service', id, go }: {
    kind?: 'service' | 'tutoring';
    id?: string;
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const existing = id ? local?.ownOffers().find(x => x.id === id) : undefined;
    const [error, setError] = useState(''), [message, setMessage] = useState(''), [photos, setPhotos] = useState<File[]>(()=>existing?local!.ownPictures(existing.id):[]);
    const [extraSlots, setExtraSlots] = useState<{
        start: string;
        end: string;
    }[]>(existing?.slots.slice(1) ?? []);
    const [values, setValues] = useState({ title: existing?.title ?? '', description: existing?.description ?? '', category: existing?.category ?? '', price: existing?.price ?? '', condition: existing?.condition ?? 'Por encargo', modality: existing?.modality ?? 'Virtual', course: existing?.course ?? '', duration: String(existing?.duration || 60), start: existing?.slots[0]?.start ?? '', end: existing?.slots[0]?.end ?? '' });
    if (!local)
        return localOnly;
    if (id && !existing)
        return <p role="alert">Publicación no disponible para esta cuenta.</p>;
    const type = existing?.kind ?? kind;
    function submit(e: FormEvent) { e.preventDefault(); try {
        const input: Omit<Offer, 'id' | 'owner' | 'available' | 'rating' | 'faculty'> = { ...values, kind: type, price: values.price || null, duration: Number(values.duration), slots: type === 'tutoring' ? [{ start: values.start, end: values.end }, ...extraSlots] : [] };
        validateDemoImages(photos);
        const savedId = local!.saveOffer(input, id);
        local!.setPictures(savedId, photos);
        setError('');
        setMessage('Publicación sintética guardada.');
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } }
    return <section><h1>{id ? 'Editar publicación' : type === 'tutoring' ? 'Publicar tutoría' : 'Publicar servicio'}</h1><div className="publish-layout"><form className="card" onSubmit={submit}>{(['title', 'description', 'category', 'price', 'condition'] as const).map((field, i) => <label key={field}>{['Título', 'Descripción', 'Categoría', 'Precio o cotización', 'Conservación / condiciones'][i]}<input value={values[field]} onChange={e => setValues({ ...values, [field]: e.target.value })} required={field !== 'price'}/></label>)}{type !== 'product' && <label>Modalidad<select value={values.modality} onChange={e => setValues({ ...values, modality: e.target.value })}><option>Virtual</option><option>Presencial</option></select></label>}{type === 'tutoring' && <><label>Curso<input value={values.course} onChange={e => setValues({ ...values, course: e.target.value })} required/></label><label>Duración en minutos<input type="number" min="1" value={values.duration} onChange={e => setValues({ ...values, duration: e.target.value })}/></label><label>Inicio de sesión<input type="datetime-local" value={values.start} onChange={e => setValues({ ...values, start: e.target.value })} required/></label><label>Fin de sesión<input type="datetime-local" value={values.end} onChange={e => setValues({ ...values, end: e.target.value })} required/></label></>}{type === 'tutoring' && <div><h2>Más horarios</h2>{extraSlots.map((slot, index) => <div className="form-pair" key={index}><label>Inicio adicional {index + 1}<input type="datetime-local" value={slot.start} onChange={e => setExtraSlots(old => old.map((s, i) => i === index ? { ...s, start: e.target.value } : s))} required/></label><label>Fin adicional {index + 1}<input type="datetime-local" value={slot.end} onChange={e => setExtraSlots(old => old.map((s, i) => i === index ? { ...s, end: e.target.value } : s))} required/></label><button type="button" className="text-button" onClick={() => setExtraSlots(old => old.filter((_, i) => i !== index))}>Retirar horario {index + 1}</button></div>)}<button type="button" className="secondary" onClick={() => setExtraSlots(old => [...old, { start: '', end: '' }])}>Añadir horario</button></div>}<LocalImagePicker label="Fotos sintéticas de la oferta" files={photos} onChange={setPhotos}/><p>Solo imágenes locales en memoria. Deja el precio vacío si el servicio requiere cotización; política real de archivos y Storage pendiente.</p><button>Guardar publicación</button>{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}</form><aside className="card"><h2>Vista previa</h2><h3>{values.title || 'Título de tu oferta'}</h3><p>{values.description}</p><p className="price">{values.price || 'Por cotizar'}</p><p>{values.modality}</p><p className="callout">Datos sintéticos, sin persistencia remota.</p><button className="text-button" onClick={() => go({ page: 'own' })}>Ver mis publicaciones</button></aside></div></section>;
}
