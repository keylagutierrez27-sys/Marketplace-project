// RF-33 defines these external methods; no integration with any of them.
export const paymentMethods=['Yape','Plin','Transferencia'] as const;
export function isPaymentMethod(value:string):boolean{return (paymentMethods as readonly string[]).includes(value);}
export function paymentInstruction(method:string):string {
 if(method==='Yape'||method==='Plin')return `Fuera de esta demo, el pago se realiza directamente al receptor por ${method}, según los datos acordados. Aquí no abras la billetera ni uses dinero real.`;
 return 'Fuera de esta demo, la transferencia se realiza directamente al receptor por el medio bancario acordado. Aquí no uses una cuenta real ni realices transferencias.';
}
