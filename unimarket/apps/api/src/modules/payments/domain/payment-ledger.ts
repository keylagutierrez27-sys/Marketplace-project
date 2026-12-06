export interface PaymentEvent {kind:'reported'|'observed'|'clarified'|'received'|'refund_reported';actor:string;reason:string;receiptPath?:string}
export interface PaymentLedger {buyer:string;receiver:string;agreementAccepted:boolean;events:readonly PaymentEvent[]}
export function appendPaymentEvent(ledger:PaymentLedger,event:PaymentEvent):PaymentLedger {
 const last=ledger.events.at(-1);
 if(!ledger.agreementAccepted||!event.reason.trim()||event.reason.length>1000)throw new Error('invalid_payment_event');
 if(event.kind==='reported'){
  if(event.actor!==ledger.buyer||last||!event.receiptPath)throw new Error('invalid_report');
 }else if(event.kind==='clarified'){
  if(event.actor!==ledger.buyer||last?.kind!=='observed')throw new Error('invalid_clarification');
 }else if(event.kind==='received'||event.kind==='observed'){
  if(event.actor!==ledger.receiver||!last||!['reported','clarified'].includes(last.kind))throw new Error('invalid_review');
 }else if(event.kind==='refund_reported'){
  if(event.actor!==ledger.receiver||!ledger.events.some(e=>e.kind==='received'))throw new Error('invalid_refund');
 }
 return {...ledger,events:[...ledger.events,{...event,reason:event.reason.trim()}]};
}
