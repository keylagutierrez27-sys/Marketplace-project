import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from '../../app/session.js';
import { ApiError } from '../../infrastructure/api-client.js';
import type { PublicProduct, ProductInput } from '../../infrastructure/api-client.js';
import { productLabels, validateProduct } from './product-validation.js';
const blank: ProductInput = { title: '', description: '', category: '', price_amount: '', condition_description: '' };
export function ProductForm() {
  const { api } = useSession();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductInput, string>>>({});
  const [busy, setBusy] = useState(false); const locked = useRef(false);
  const [notice, setNotice] = useState(''); const [saved, setSaved] = useState<PublicProduct | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (locked.current) return;
    const validated = validateProduct(values); setErrors(validated.errors); setNotice('');
    if (Object.keys(validated.errors).length) {
      document.getElementById(Object.keys(validated.errors)[0]!)?.focus();
      return;
    }
    locked.current = true; setBusy(true);
    try { const row = await api.createProduct(validated.input); setSaved(row); setValues(blank); setNotice('Publicación creada y confirmada por la API.'); }
    catch (error) {
      setNotice(error instanceof ApiError ? error.message : 'No se pudo confirmar la publicación. Consulta el catálogo antes de volver a enviarla.');
      if (error instanceof ApiError) setErrors(Object.fromEntries(error.fields.map(field => [field, 'Revisa este campo.'])));
    } finally { locked.current = false; setBusy(false); }
  }
  async function refreshSaved() {
    if (!saved) return;
    setBusy(true);
    try { setSaved(await api.product(saved.id)); setNotice('Publicación consultada de nuevo en la API.'); }
    catch (error) { setSaved(null); setNotice(error instanceof ApiError ? error.message : 'No se pudo consultar.'); }
    finally { setBusy(false); }
  }
  return <section><h1>Crear producto</h1><p>Completa los cinco campos. El propietario será tu cuenta autenticada.</p>
    <form noValidate onSubmit={event => void submit(event)} className="card">
      {(Object.keys(productLabels) as (keyof ProductInput)[]).map(field => <div key={field}>
        <label htmlFor={field}>{productLabels[field]}</label>
        {field === 'description' ? <textarea id={field} value={values[field]} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => setValues({ ...values, [field]: e.target.value })} /> :
          <input id={field} value={values[field]} inputMode={field === 'price_amount' ? 'decimal' : 'text'} disabled={busy} aria-invalid={!!errors[field]} aria-describedby={`${field}-error`} onChange={e => setValues({ ...values, [field]: e.target.value })} />}
        <p id={`${field}-error`} className="field-error">{errors[field]}</p>
      </div>)}
      <button disabled={busy}>{busy ? 'Guardando…' : 'Publicar producto'}</button>
    </form>
    {notice && <p role="status">{notice}</p>}
    {saved && <section className="card" aria-label="Publicación confirmada"><h2>{saved.title}</h2><p>Precio: {saved.price_amount}</p><p>{saved.description}</p><button disabled={busy} onClick={() => void refreshSaved()}>Consultar publicación guardada</button></section>}
  </section>;
}
