import {test} from '@jest/globals';
import assert from 'node:assert/strict';
import {reviseAgreement,acceptAgreement,fulfillAgreement,receiveAgreement,completed,cancelAgreement} from '../apps/api/dist/modules/agreements/domain/agreement.js';
import {appendPaymentEvent} from '../apps/api/dist/modules/payments/domain/payment-ledger.js';
const initial=()=>({buyer:'b',seller:'s',versions:[],approvals:[],fulfilled:false,received:false,paymentReceived:false,cancelled:false,history:[]});
test('same current version, immutable history and role gates',()=>{
 const a=reviseAgreement(initial(),'s','Entrega en campus',1000);
 const b=acceptAgreement(a,'b',1);assert.equal(a.approvals.length,0);
 assert.throws(()=>acceptAgreement(b,'outsider',1));
 const c=reviseAgreement(b,'b','Otra fecha',1000);assert.equal(c.approvals.length,0);assert.equal(c.versions.length,2);assert.throws(()=>acceptAgreement(c,'s',1));
 const d=acceptAgreement(acceptAgreement(c,'b',2),'s',2);
 assert.throws(()=>fulfillAgreement(d,'b'));assert.throws(()=>receiveAgreement(d,'b'));
 const e=receiveAgreement(fulfillAgreement(d,'s'),'b');assert.equal(completed(e),false);assert.equal(completed({...e,paymentReceived:true}),true);
 assert.throws(()=>cancelAgreement(e,'s',''));assert.equal(cancelAgreement(d,'b','Cambio de necesidad').history.at(-1),'cancelled:Cambio de necesidad');
});
test('manual receiver review and immutable observations',()=>{
 const a={buyer:'b',receiver:'s',agreementAccepted:true,events:[]};
 const report={kind:'reported',actor:'b',reason:'Pago externo reportado',receiptPath:'private/test.jpg'};
 const b=appendPaymentEvent(a,report);assert.equal(a.events.length,0);
 assert.throws(()=>appendPaymentEvent(b,{kind:'received',actor:'b',reason:'Auto confirmar'}));
 const c=appendPaymentEvent(b,{kind:'observed',actor:'s',reason:'No coincide'});
 const d=appendPaymentEvent(c,{kind:'clarified',actor:'b',reason:'Adjunto aclaración'});
 const e=appendPaymentEvent(d,{kind:'received',actor:'s',reason:'Revisado manualmente'});
 assert.equal(e.events.length,4);assert.equal(appendPaymentEvent(e,{kind:'refund_reported',actor:'s',reason:'Reembolso externo reportado'}).events.length,5);
});
