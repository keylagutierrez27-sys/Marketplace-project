import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct, ProductInput } from '../../infrastructure/api-client.js';
import { productLabels, validateProduct } from './product-validation.js';
import { OwnerImages } from './OwnerImages.js';
import { PublishLayout, PublishTypes } from './PublishLayout.js';
import type { PublishKind } from './PublishLayout.js';
import { LocalImages } from '../experience/LocalImages.js';
import { PublicationArt } from './PublicationArt.js';
import { LocalImagePicker } from '../experience/LocalImages.js';
import {validateDemoImages} from '../experience/demo-files.js';
const drafts = new Map<string, {values:ProductInput;photos:File[];step:number}>();
const blank: ProductInput = { title: '', description: '', category: '', price_amount: '', condition_description: '' };
export function ProductForm({id,choose}:{id?:string;choose?(kind:PublishKind):void} = {}) {
  const { api, mode, local, storage, actor } = useSession();
  const draftKey = `${mode}:${actor?.user_id ?? 'visitor'}:${id ?? 'new'}`;
  const initial = drafts.get(draftKey);
  const [step,setStep]=useState(initial?.step??0);
  const [photos,setPhotos]=useState<File[]>(initial?.photos??[]);
  const [preparingPhotos,setPreparingPhotos]=useState(false);
  const [values, setValues] = useState(initial?.values??blank);
  useEffect(()=>{if(actor&&!id)drafts.set(draftKey,{values:{...values},photos:[...photos],step});},[values,photos,step,draftKey,actor,id]);
  const [loading,setLoading]=useState(!!id),[loadError,setLoadError]=useState('');
  const [persisted,setPersisted]=useState<PublicProduct|null>(null);
  useEffect(()=>{if(!id)return;let current=true;setLoading(true);setLoadError('');if(!api.ownedProduct){setLoadError('No está disponible el contrato de edición.');setLoading(false);return;}void api.ownedProduct(id).then(row=>{if(current)setValues({title:row.title,description:row.description,category:row.category,price_amount:row.price_amount,condition_description:row.condition_description});}).catch(()=>{if(current)setLoadError('No se pudo consultar el producto propio o no tienes permiso.');}).finally(()=>{if(current)setLoading(false);});return()=>{current=false;};},[api,id]);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductInput, string>>>({});
  const [busy, setBusy] = useState(false); const locked = useRef(false);
  const [notice, setNotice] = useState(''); const [saved, setSaved] = useState<PublicProduct | null>(null);
  function change(field: keyof ProductInput, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => { const next = { ...previous }; delete next[field]; return next; });
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (locked.current || preparingPhotos || loading || loadError || persisted) return;
    const validated = validateProduct(values); setErrors(validated.errors); setNotice('');
    if (Object.keys(validated.errors).length) {
      document.getElementById(Object.keys(validated.errors)[0]!)?.focus();
      return;
    }
    if(local){try{validateDemoImages(photos);}catch(e){setNotice(e instanceof Error?e.message:'Imágenes inválidas.');return;}}
    if(!actor?.enabled){setNotice('Inicia sesión con una cuenta habilitada antes de publicar.');return;}
    if(photos.length&&!local&&!storage){setNotice('Storage no está disponible: no se enviará una publicación con fotos sin guardar.');return;}
    locked.current = true; setBusy(true);
    try { const row = id ? await (api.updateProduct?api.updateProduct(id,validated.input):Promise.reject(new Error())) : await api.createProduct(validated.input); setPersisted(row); if(local&&photos.length)local.setPictures(row.id,photos); if(storage&&actor&&photos.length)await storage.upload(actor.user_id,row.id,photos); setSaved(row); drafts.delete(draftKey); setValues(blank); setPhotos([]); setNotice(mode === 'synthetic' ? 'Publicación guardada en la demo (memoria local).' : id?'Cambios confirmados por la API.'+(photos.length?' Nuevas imágenes confirmadas por Storage.':' No se añadieron imágenes.'):'Publicación creada y confirmada por la API.'+(photos.length?' Imágenes confirmadas por Storage.':'')); }
    catch (error) {
      setNotice(error instanceof ApiError ? error.message : error instanceof Error && error.message.startsWith('El producto existe,') ? error.message : 'No se confirmó el guardado completo. Si aparece la publicación confirmada, el producto ya existe: no lo vuelvas a publicar; las fotos pueden seguir pendientes.');
      if (error instanceof ApiError) setErrors(Object.fromEntries(error.fields.map(field => [field, 'Revisa este campo.'])));
    } finally { locked.current = false; setBusy(false); }
  }
  async function retryPhotos() {
    if(!persisted||!storage||!actor?.enabled||locked.current||preparingPhotos)return;
    locked.current=true;setBusy(true);setNotice('');
    try{await storage.upload(actor.user_id,persisted.id,photos);setSaved(persisted);drafts.delete(draftKey);setPhotos([]);setNotice('Imágenes confirmadas por Storage y referencias consultadas para el mismo producto.');}
    catch(error){setNotice(error instanceof Error?error.message:'No se confirmó el guardado de imágenes.');}
    finally{locked.current=false;setBusy(false);}
  }
  async function refreshSaved() {
    if (!saved) return;
    setBusy(true);
    try { setSaved(await api.product(saved.id)); setNotice(mode === 'synthetic' ? 'Publicación consultada de nuevo en la demo.' : 'Publicación consultada de nuevo en la API.'); }
    catch (error) { setSaved(null); setNotice(error instanceof ApiError ? error.message : 'No se pudo consultar.'); }
    finally { setBusy(false); }
  }
  if(loading)return <p role="status">Cargando producto propio…</p>;
  if(loadError)return <p role="alert">{loadError}</p>;
  function next() {
    if(preparingPhotos)return;
    const validated=validateProduct(values);setErrors(validated.errors);setNotice('');
    if(Object.keys(validated.errors).length){setStep(0);setTimeout(()=>document.getElementById(Object.keys(validated.errors)[0]!)?.focus(),0);return;}
    setStep(old=>Math.min(2,old+1));
  }
  const preview=<>{photos.length?<LocalImages files={photos} cover synthetic={!storage}/>:<PublicationArt category={values.category || 'Producto'} title={values.title || 'Tu próxima publicación'} />}<h3>{values.title || 'Tu próxima publicación'}</h3><p className="price">S/ {values.price_amount || '—'}</p><p>{values.category} · {values.condition_description}</p><p className="description">{values.description || 'Añade una descripción para tu comunidad.'}</p><p className="muted">Oferente: tu cuenta autenticada. Sin valoración disponible.</p></>;
  return <><PublishLayout backTo={next=>{if(!busy&&!persisted)setStep(next);}} step={id?0:step} title={id?'Editar producto':'Crear producto'} preview={preview}>
    <form noValidate onSubmit={event=>{event.preventDefault();if(id||step===2)void submit(event);else next();}} className="card product-wizard" aria-label="Publicar en UniMarket">
      <fieldset disabled={busy||preparingPhotos||!!persisted} hidden={!id&&step!==0}><legend>Tipo de publicación</legend>{!id&&<PublishTypes kind="product" choose={choose} disabled={busy}/>}
      <div className="product-fields">{(['title','category','condition_description','price_amount','description'] as (keyof ProductInput)[]).map(field => <div key={field} className={`field-${field}`}>
        <label htmlFor={field}>{productLabels[field]}</label>
        {field === 'description' ? <textarea id={field} value={values[field]} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => change(field, e.target.value)} /> :
          <input id={field} value={values[field]} inputMode={field === 'price_amount' ? 'decimal' : 'text'} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => change(field, e.target.value)} />}
        <p id={`${field}-error`} className="field-error">{errors[field]}</p>
      </div>)}</div>
      </fieldset>
      <div hidden={!id&&step!==1}><h2>Fotos de tu publicación</h2><LocalImagePicker label={storage?"Fotos de la publicación":"Fotos sintéticas locales"} files={photos} onChange={setPhotos} onBusyChange={setPreparingPhotos} disabled={busy||preparingPhotos||!!persisted} persistent={!!storage}/>{!local&&!storage&&<p role="note">Storage no está disponible. Las fotos no se guardarán hasta configurar la integración.</p>}</div>
      {!id&&step===2&&<section aria-label="Revisión antes de publicar"><h2>Revisa tu publicación</h2><dl>{(Object.keys(productLabels) as (keyof ProductInput)[]).map(field=><div key={field}><dt>{productLabels[field]}</dt><dd>{values[field]}</dd></div>)}</dl><p>{photos.length} fotos seleccionadas</p><p>Publicar requiere confirmación explícita. {local?'Demo sintética: solo memoria, sin subida real.':'El éxito se mostrará solo tras confirmar API e imágenes en Storage.'}</p></section>}
      <div className="wizard-actions">{!id&&step>0&&<button type="button" className="secondary" disabled={busy||preparingPhotos||!!persisted} onClick={()=>setStep(old=>old-1)}>Volver</button>}{!id&&<button type="button" className="text-button" disabled={busy||preparingPhotos||!!persisted} onClick={()=>{drafts.set(draftKey,{values:{...values},photos:[...photos],step});setNotice('Borrador conservado solo en esta pestaña para tu cuenta. No se ha publicado; al recargar se pierden las fotos.');}}>Guardar borrador</button>}<button disabled={busy||preparingPhotos||!!persisted}>{busy?'Guardando…':id?'Guardar cambios':step===2?'Publicar producto':step===0?'Continuar a fotos':'Revisar publicación'}</button></div>
    </form></PublishLayout>
    {id&&storage&&<OwnerImages key={saved?'saved':'edit'} id={id}/>}
    {persisted&&!saved&&!busy&&<section><p role="alert">El registro de producto existe, pero sus imágenes no están confirmadas. Reintenta solo las fotos de este registro.</p><button type="button" className="secondary" disabled={preparingPhotos} onClick={()=>void retryPhotos()}>Reintentar imágenes del producto existente</button></section>}
    {notice && <p role="status">{notice}</p>}
    {saved && <section className="card" aria-label="Publicación confirmada"><h2>{saved.title}</h2><p>Precio: {saved.price_amount}</p><p>{saved.description}</p><button disabled={busy} onClick={() => void refreshSaved()}>Consultar publicación guardada</button></section>}
  </>;
}
