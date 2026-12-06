export interface AgreementVersion {readonly number:number;readonly terms:string;readonly amountCents:number}
export interface Agreement {buyer:string;seller:string;versions:readonly AgreementVersion[];approvals:readonly string[];fulfilled:boolean;received:boolean;paymentReceived:boolean;cancelled:boolean;history:readonly string[]}
export class AgreementFailure extends Error {}
function participant(a:Agreement,actor:string){if(actor!==a.buyer&&actor!==a.seller)throw new AgreementFailure('forbidden');if(a.cancelled)throw new AgreementFailure('cancelled');}
export function accepted(a:Agreement){return a.approvals.includes(a.buyer)&&a.approvals.includes(a.seller);}
export function completed(a:Agreement){return !a.cancelled&&accepted(a)&&a.fulfilled&&a.received&&a.paymentReceived;}
export function reviseAgreement(a:Agreement,actor:string,terms:string,amountCents:number):Agreement {
 participant(a,actor);if(a.fulfilled||a.received||a.paymentReceived)throw new AgreementFailure('operation_started');
 if(!terms.trim()||terms.length>5000||!Number.isSafeInteger(amountCents)||amountCents<0)throw new AgreementFailure('invalid_terms');
 const number=(a.versions.at(-1)?.number??0)+1;
 return {...a,versions:[...a.versions,{number,terms:terms.trim(),amountCents}],approvals:[],history:[...a.history,'version_created']};
}
export function acceptAgreement(a:Agreement,actor:string,version:number):Agreement {
 participant(a,actor);if(a.versions.at(-1)?.number!==version)throw new AgreementFailure('stale_version');
 if(a.approvals.includes(actor))return a;
 return {...a,approvals:[...a.approvals,actor],history:[...a.history,'version_accepted']};
}
export function fulfillAgreement(a:Agreement,actor:string):Agreement {
 participant(a,actor);if(actor!==a.seller||!accepted(a))throw new AgreementFailure('forbidden');
 return a.fulfilled?a:{...a,fulfilled:true,history:[...a.history,'seller_fulfilled']};
}
export function receiveAgreement(a:Agreement,actor:string):Agreement {
 participant(a,actor);if(actor!==a.buyer||!accepted(a)||!a.fulfilled)throw new AgreementFailure('forbidden');
 return a.received?a:{...a,received:true,history:[...a.history,'buyer_received']};
}
export function cancelAgreement(a:Agreement,actor:string,reason:string):Agreement {
 participant(a,actor);if(completed(a)||!reason.trim()||reason.length>1000)throw new AgreementFailure('invalid_cancellation');
 return {...a,cancelled:true,history:[...a.history,`cancelled:${reason.trim()}`]};
}
