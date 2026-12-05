import {OwnPublicationsFrame} from '../../ui/ported/OwnPublicationsFrame';
import {ProfileFrame} from '../../ui/ported/ProfileFrame';
import { validateProduct } from '../catalog/product-validation.js';
import { PublicationArt } from '../catalog/PublicationArt.js';
import { PublishLayout, PublishTypes } from '../catalog/PublishLayout.js';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import type { Destination, Route } from '../../app/navigation.js';
import { localOnly } from './ExperiencePublic.js';
import type { Offer } from './local-market.js';
import { LocalImagePicker, LocalImages } from './LocalImages.js';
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
export function ProfileView({ id,onOwn }: {
    id?: string;onOwn?():void;
}) {
    const { local } = useSession();
    const [message, setMessage] = useState(''), [photo, setPhoto] = useState<File[]>(() => !id && local?.avatar() ? [local.avatar()!] : []);
    const [, refresh] = useState(0);
    const [editing,setEditing]=useState(false);
    if (!local)return <ProfileFrame title={id?'Perfil del oferente':'Mi perfil'} editable={false} reviewsAvailable={false} user={{first_name:'Perfil no integrado',last_name:'',school:'No se han consultado datos de perfil',email:'',rating_avg:null,completed_agreements:null}} publicationCount={null} myListings={[]} reviews={[]} onEdit={()=>{}} onOwn={()=>onOwn?.()} editor={<p className="callout">La API actual no incluye edición de perfil ni reputación. No se presentan datos o contadores inventados. Tus productos siguen disponibles en Mis publicaciones.</p>}/>;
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
    const own=id?[]:local.ownOffers();
    return <><ProfileFrame editable={!id} title={id?'Perfil del oferente':'Mi perfil'} user={{first_name:profile.name,last_name:'',school:profile.school,email:profile.verified?'Correo verificado en la demo':'Verificación pendiente',rating_avg:profile.average,completed_agreements:id?null:local.agreements().filter(a=>local.completed(a)).length}} publicationCount={id?null:own.length} myListings={own.map(o=>({id:o.id,title:o.title,price:o.price,status:o.available?'Disponible':'Pausada',image:local.ownPictures(o.id).length?<LocalImages files={local.ownPictures(o.id)} cover/>:undefined}))} reviews={profile.reviews.map(r=>({id:r.id,rating:r.stars,comment:r.comment,created_at:'',reviewer_name:'Participante de demo',reviewer_school:''}))} onEdit={()=>setEditing(v=>!v)} onOwn={()=>onOwn?.()} editor={!id&&editing?<form className="card" onSubmit={submit}><h2>Editar perfil</h2><label>Nombre visible<input name="name" defaultValue={profile.name} required/></label><label>Escuela profesional<input name="school" defaultValue={profile.school} required/></label><label>Descripción del perfil<textarea name="description" defaultValue={profile.description}/></label><LocalImagePicker label="Fotografía sintética opcional" files={photo} onChange={setPhoto} multiple={false}/><p>Solo previsualización en memoria. Integración y política de Storage pendientes; no uses fotos reales.</p><button>Guardar perfil</button>{message && <p role="status">{message}</p>}</form>:null}/><p className="text-xs text-[#6E5659]">Perfil sintético; no se exponen comprobantes, datos de pago ni enlaces privados.</p></>;

}
export function OwnPublications({ go }: {
    go(d: Destination): void;
}) {
    const { local } = useSession();
    const [revision, setRevision] = useState(0), [error, setError] = useState('');
    if (!local)
        return localOnly;
    const offers = local.ownOffers();
    return <section data-revision={revision}><div className="account-links"><button className="secondary" onClick={()=>go({page:'publishOffer',kind:'service'})}>Publicar servicio</button><button className="secondary" onClick={()=>go({page:'publishOffer',kind:'tutoring'})}>Publicar tutoría</button></div>{error&&<p role="alert">{error}</p>}<OwnPublicationsFrame myListings={offers.map(o=>({id:o.id,title:o.title,price:o.price,status:o.available?'disponible':'pausado',type:o.kind,category:o.category,image:local.ownPictures(o.id).length?<LocalImages files={local.ownPictures(o.id)} cover/>:undefined}))} create={()=>go({page:'publish'})} open={id=>go(offers.find(o=>o.id===id)?.kind==='product'?{page:'product',id}:{page:'offer',id})} edit={id=>go({page:'editOffer',id})} pause={id=>{try{const o=offers.find(x=>x.id===id)!;local.availability(id,!o.available);setRevision(x=>x+1);}catch(e){setError(e instanceof Error?e.message:'No se pudo cambiar.');}}}/><p className="callout">Cambios sintéticos en memoria. Pausar conserva solicitudes y acuerdos; no elimina el historial.</p></section>;
}

type OfferDraftValues = Record<'title'|'description'|'category'|'price'|'condition'|'modality'|'course'|'duration'|'start'|'end',string>;
const offerDrafts=new Map<string,{values:OfferDraftValues;photos:File[];step:number;extraSlots:{start:string;end:string}[]}>();
export function OfferEditor({ kind = 'service', id, go }: {
    kind?: 'service' | 'tutoring';
    id?: string;
    go(d: Destination): void;
}) {
    const { local,actor } = useSession();
    const draftKey=`${actor?.user_id??'visitor'}:${kind}`;
    const draft=!id?offerDrafts.get(draftKey):undefined;
    const [step,setStep]=useState(draft?.step??0);
    const existing = id ? local?.ownOffers().find(x => x.id === id) : undefined;
    const [error, setError] = useState(''), [message, setMessage] = useState(''), [photos, setPhotos] = useState<File[]>(()=>existing?local!.ownPictures(existing.id):draft?.photos??[]);
    const [extraSlots, setExtraSlots] = useState<{
        start: string;
        end: string;
    }[]>(existing?.slots.slice(1) ?? draft?.extraSlots ?? []);
    const [values, setValues] = useState<OfferDraftValues>(draft?.values??{ title: existing?.title ?? '', description: existing?.description ?? '', category: existing?.category ?? '', price: existing?.price ?? '', condition: existing?.condition ?? 'Por encargo', modality: existing?.modality ?? 'Virtual', course: existing?.course ?? '', duration: String(existing?.duration || 60), start: existing?.slots[0]?.start ?? '', end: existing?.slots[0]?.end ?? '' });
    useEffect(()=>{if(actor&&!id)offerDrafts.set(draftKey,{values:{...values},photos:[...photos],step,extraSlots});},[local,actor,id,draftKey,values,photos,step,extraSlots]);

    if (id && !existing)
        return <p role="alert">Publicación no disponible para esta cuenta.</p>;
    const type = existing?.kind ?? kind;
    function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault();if(!local&&(id||step===2)){setError('No hay endpoint para guardar este tipo. No se ha publicado ni subido imágenes.');return;} if(!id&&step<2){
        const validation=validateProduct({title:values.title,description:values.description,category:values.category,price_amount:values.price||(type==='service'?'0':''),condition_description:values.condition});
        if(Object.keys(validation.errors).length){setError('Revisa título, descripción, categoría, precio exacto en centavos y condiciones.');setStep(0);return;}
        if(type==='tutoring'&&(!values.course.trim()||!Number.isInteger(Number(values.duration))||Number(values.duration)<=0||[{start:values.start,end:values.end},...extraSlots].some(slot=>!Number.isFinite(Date.parse(slot.start))||!Number.isFinite(Date.parse(slot.end))||slot.start>=slot.end))){setError('Curso, duración y horarios válidos requeridos: el inicio debe ser anterior al fin.');setStep(0);return;}
        if(e.currentTarget.reportValidity()){setStep(step+1);setError('');}return;
    } try {
        const input: Omit<Offer, 'id' | 'owner' | 'available' | 'rating' | 'faculty'> = { ...values, kind: type, price: values.price || null, duration: Number(values.duration), slots: type === 'tutoring' ? [{ start: values.start, end: values.end }, ...extraSlots] : [] };
        validateDemoImages(photos);
        const savedId = local!.saveOffer(input, id);
        local!.setPictures(savedId, photos);
        setError('');
        offerDrafts.delete(draftKey);setMessage('Publicación sintética guardada.');
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } }
    return <PublishLayout backTo={setStep} step={id?0:step} title={id ? 'Editar publicación' : type === 'tutoring' ? 'Publicar tutoría' : 'Publicar servicio'} preview={<>{photos.length?<LocalImages files={photos} cover/>:<PublicationArt title={values.title||'Tu publicación'} category={values.category||'Oferta'}/>} <h3>{values.title||'Título de tu oferta'}</h3><p className="price">{values.price||'Por cotizar'}</p><p>{values.description}</p><p>{values.modality} · Solo demo sintética</p><button type="button" className="text-button" onClick={()=>go({page:'own'})}>Ver mis publicaciones</button></>}><form className="card" onSubmit={submit}><fieldset hidden={!id&&step!==0}><legend>Tipo y detalles</legend>{!id&&<PublishTypes kind={type} choose={kind=>go(kind==='product'?{page:'publish'}:{page:'publishOffer',kind})}/>}<p className="callout">{local?'Demo sintética: no se guarda en Supabase.':'Vista previa sin backend: no hay endpoint ni tabla para guardar servicios o tutorías. No se publicará como producto.'}</p>{(['title', 'description', 'category', 'price', 'condition'] as const).map((field, i) => <label key={field}>{['Título', 'Descripción', 'Categoría', 'Precio o cotización', 'Conservación / condiciones'][i]}<input value={values[field]} onChange={e => setValues({ ...values, [field]: e.target.value })} required={field !== 'price'}/></label>)}{type !== 'product' && <label>Modalidad<select value={values.modality} onChange={e => setValues({ ...values, modality: e.target.value })}><option>Virtual</option><option>Presencial</option></select></label>}{type === 'tutoring' && <><label>Curso<input value={values.course} onChange={e => setValues({ ...values, course: e.target.value })} required/></label><label>Duración en minutos<input type="number" min="1" value={values.duration} onChange={e => setValues({ ...values, duration: e.target.value })}/></label><label>Inicio de sesión<input type="datetime-local" value={values.start} onChange={e => setValues({ ...values, start: e.target.value })} required/></label><label>Fin de sesión<input type="datetime-local" value={values.end} onChange={e => setValues({ ...values, end: e.target.value })} required/></label></>}{type === 'tutoring' && <div><h2>Más horarios</h2>{extraSlots.map((slot, index) => <div className="form-pair" key={index}><label>Inicio adicional {index + 1}<input type="datetime-local" value={slot.start} onChange={e => setExtraSlots(old => old.map((s, i) => i === index ? { ...s, start: e.target.value } : s))} required/></label><label>Fin adicional {index + 1}<input type="datetime-local" value={slot.end} onChange={e => setExtraSlots(old => old.map((s, i) => i === index ? { ...s, end: e.target.value } : s))} required/></label><button type="button" className="text-button" onClick={() => setExtraSlots(old => old.filter((_, i) => i !== index))}>Retirar horario {index + 1}</button></div>)}<button type="button" className="secondary" onClick={() => setExtraSlots(old => [...old, { start: '', end: '' }])}>Añadir horario</button></div>}</fieldset><div hidden={!id&&step!==1}><LocalImagePicker label="Fotos sintéticas de la oferta" files={photos} onChange={setPhotos}/><p>Solo imágenes locales en memoria. Deja el precio vacío si el servicio requiere cotización; política real de archivos y Storage pendiente.</p></div>{!id&&step===2&&<section aria-label="Revisión antes de publicar"><h2>Revisa tu oferta</h2><p>{values.title} · {values.category} · {values.price||'Por cotizar'}</p><p>{values.description}</p><p>{values.modality} · {photos.length} fotos en memoria</p><p>No hay persistencia real de tutorías/servicios.</p></section>}<div className="wizard-actions">{!id&&step>0&&<button type="button" className="secondary" onClick={()=>setStep(step-1)}>Volver</button>}<button disabled={!local&&(!!id||step===2)}>{id||step===2?'Guardar publicación':step===0?'Continuar a fotos':'Revisar publicación'}</button></div>{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}</form></PublishLayout>;
}
