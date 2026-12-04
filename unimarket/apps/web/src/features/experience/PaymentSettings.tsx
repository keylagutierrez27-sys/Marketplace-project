import {PaymentSettingsFrame} from '../../ui/ported/PaymentSettingsFrame';
import {useState} from 'react';
import type {FormEvent} from 'react';
import {useSession} from '../../app/session.js';
import {paymentMethods} from './payment-methods.js';
export function PaymentSettings({embedded=false}:{embedded?:boolean}) {
 const {local}=useSession();
 const initial=local?.ownPaymentDetails();
 const [method,setMethod]=useState(initial?.method??''),[holder,setHolder]=useState(initial?.holder??''),[destination,setDestination]=useState(initial?.destination??''),[message,setMessage]=useState(''),[error,setError]=useState('');
 if(!local)return <PaymentSettingsFrame method="" holder="" destination="" form={<div className="card"><h2>Mis datos de receptor</h2><p role="note">No hay endpoint de configuración P2P integrado. No se enviarán datos bancarios ni se simulará un guardado real.</p><button disabled>Guardar configuración · integración pendiente</button></div>}/>;
 function save(e:FormEvent){e.preventDefault();try{local!.setPaymentDetails(method,holder,destination);setMessage('Datos del receptor sintéticos guardados; solo se muestran en acuerdos aceptados.');setError('');}catch(e){setError(e instanceof Error?e.message:'Revisa los campos.');setMessage('');}}
 return <div className="payment-settings"><PaymentSettingsFrame method={method} holder={holder} destination={destination} form={<form className="card receiver-card" onSubmit={save}><h2>Mis datos de receptor</h2><p>Solo datos de ejemplo. No se solicitan PIN, claves bancarias ni credenciales de billeteras.</p><label>Medio acordado<select name="method" required value={method} onChange={e=>setMethod(e.target.value)}><option value="">Selecciona el medio previsto</option>{paymentMethods.map(m=><option key={m}>{m}</option>)}</select></label><label>Titular sintético<input name="holder" required value={holder} onChange={e=>setHolder(e.target.value)}/></label><label>Referencia de destino sintética<input name="destination" required placeholder="Identificador ficticio, nunca un número real" value={destination} onChange={e=>setDestination(e.target.value)}/></label><p className="privacy-note">Estos datos solo se muestran a participantes cuando ambos aceptan las condiciones del acuerdo.</p><button>Guardar datos del receptor</button>{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}</form>}/>{embedded&&<p className="text-xs text-[#6E5659]">Configuración sintética del receptor, compartida con la ventana de pagos.</p>}</div>;
}
