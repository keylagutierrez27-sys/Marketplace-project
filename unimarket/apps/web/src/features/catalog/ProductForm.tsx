import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct, ProductInput } from '../../infrastructure/api-client.js';
import { productLabels, validateProduct } from './product-validation.js';
import { PublicationArt } from './PublicationArt.js';
import { LocalImagePicker } from '../experience/LocalImages.js';
import {validateDemoImages} from '../experience/demo-files.js';
const blank: ProductInput = { title: '', description: '', category: '', price_amount: '', condition_description: '' };
export function ProductForm() {
  const { api, mode, local, storage, actor } = useSession();
  const [photos,setPhotos]=useState<File[]>([]);
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductInput, string>>>({});
  const [busy, setBusy] = useState(false); const locked = useRef(false);
  const [notice, setNotice] = useState(''); const [saved, setSaved] = useState<PublicProduct | null>(null);
  function change(field: keyof ProductInput, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => { const next = { ...previous }; delete next[field]; return next; });
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (locked.current) return;
    const validated = validateProduct(values); setErrors(validated.errors); setNotice('');
    if (Object.keys(validated.errors).length) {
      document.getElementById(Object.keys(validated.errors)[0]!)?.focus();
      return;
    }
    if(local){try{validateDemoImages(photos);}catch(e){setNotice(e instanceof Error?e.message:'Imágenes inválidas.');return;}}
    locked.current = true; setBusy(true);
    try { const row = await api.createProduct(validated.input); setSaved(row); if(local&&photos.length)local.setPictures(row.id,photos); if(storage&&actor&&photos.length)await storage.upload(actor.user_id,row.id,photos); setValues(blank); setPhotos([]); setNotice(mode === 'synthetic' ? 'Publicación guardada en la demo (memoria local).' : 'Publicación creada y confirmada por la API.'); }
    catch (error) {
      setNotice(error instanceof ApiError ? error.message : 'No se confirmó el guardado completo. Si aparece la publicación confirmada, el producto ya existe: no lo vuelvas a publicar; las fotos pueden seguir pendientes.');
      if (error instanceof ApiError) setErrors(Object.fromEntries(error.fields.map(field => [field, 'Revisa este campo.'])));
    } finally { locked.current = false; setBusy(false); }
  }
  async function refreshSaved() {
    if (!saved) return;
    setBusy(true);
    try { setSaved(await api.product(saved.id)); setNotice(mode === 'synthetic' ? 'Publicación consultada de nuevo en la demo.' : 'Publicación consultada de nuevo en la API.'); }
    catch (error) { setSaved(null); setNotice(error instanceof ApiError ? error.message : 'No se pudo consultar.'); }
    finally { setBusy(false); }
  }
  return <section><div className="page-heading"><p className="eyebrow">COMPARTE CON TU COMUNIDAD</p><h1>Crear producto</h1><p>Completa los cinco campos. El propietario será tu cuenta autenticada.</p></div><div className="publish-layout">
    <form noValidate onSubmit={event => void submit(event)} className="card">
      {(Object.keys(productLabels) as (keyof ProductInput)[]).map(field => <div key={field}>
        <label htmlFor={field}>{productLabels[field]}</label>
        {field === 'description' ? <textarea id={field} value={values[field]} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => change(field, e.target.value)} /> :
          <input id={field} value={values[field]} inputMode={field === 'price_amount' ? 'decimal' : 'text'} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => change(field, e.target.value)} />}
        <p id={`${field}-error`} className="field-error">{errors[field]}</p>
      </div>)}
      {(local||storage)&&<LocalImagePicker label={storage?"Fotos de la publicación":"Fotos sintéticas locales"} files={photos} onChange={setPhotos} disabled={busy||!!saved} persistent={!!storage}/>}
      <button className="full-width" disabled={busy||!!saved}>{busy ? 'Guardando…' : 'Publicar producto'}</button>
    </form>
    <aside className="card preview-card"><h2>Vista previa</h2><p className="muted">Así se presentará el texto. Aún no se ha publicado.</p><PublicationArt category={values.category || 'Producto'} title={values.title || 'Tu próxima publicación'} /><h3>{values.title || 'Tu próxima publicación'}</h3><p className="price">Precio: {values.price_amount || '—'}</p><p className="description">{values.description || 'Añade una descripción para tu comunidad.'}</p></aside></div>
    {notice && <p role="status">{notice}</p>}
    {saved && <section className="card" aria-label="Publicación confirmada"><h2>{saved.title}</h2><p>Precio: {saved.price_amount}</p><p>{saved.description}</p><button disabled={busy} onClick={() => void refreshSaved()}>Consultar publicación guardada</button></section>}
  </section>;
}
