export const receiverMethods=['Yape','Plin','Transferencia'] as const;
export interface Receiver {method:typeof receiverMethods[number];holder:string;destination:string}
export class ReceiverFailure extends Error {readonly safe=true;constructor(readonly code:'validation_failed'|'provider_unavailable'='validation_failed'){super('Configuración del receptor no disponible.');}}
export function receiverInput(raw:unknown):Receiver {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new ReceiverFailure();
 const input=raw as Record<string,unknown>;
 if(Object.keys(input).some(k=>!['method','holder','destination'].includes(k)))throw new ReceiverFailure();
 const output:Record<string,string>={};
 for(const [key,max] of Object.entries({method:20,holder:160,destination:200})) {
  if(typeof input[key]!=='string')throw new ReceiverFailure();
  const value=(input[key] as string).replace(/^ +| +$/g,'');
  if(!value||[...value].length>max||/[\u0000-\u001f]/.test(value))throw new ReceiverFailure();output[key]=value;
 }
 if(!(receiverMethods as readonly string[]).includes(output.method!))throw new ReceiverFailure();
 return output as unknown as Receiver;
}
