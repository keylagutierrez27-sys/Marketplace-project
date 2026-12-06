import type {AccessService} from '../../users/public.js';
export class OperationFailure extends Error {readonly safe=true;constructor(readonly code:'validation_failed'|'forbidden'|'not_found'|'conflict'|'provider_unavailable'){super('Operación no disponible.');}}
export interface OperationRecord {id:string;request_id:string;buyer_id:string;seller_id:string;revision:number;state:Record<string,unknown>}
export interface OperationRepository {list(jwt:string):Promise<OperationRecord[]>;detail(id:string,jwt:string):Promise<OperationRecord|null>;command(id:string,input:Record<string,unknown>,jwt:string):Promise<OperationRecord>}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createOperations(access:AccessService,repo:OperationRepository){
 const own=(row:OperationRecord,actor:string)=>{if(!row||![row.buyer_id,row.seller_id].includes(actor)||!uuid.test(row.id)||!Number.isSafeInteger(row.revision)||row.revision<0||!row.state||typeof row.state!=='object')throw new OperationFailure('provider_unavailable');return row;};
 const id=(v:string)=>{if(!uuid.test(v))throw new OperationFailure('validation_failed');return v;};
 return {
 async list(jwt:string){const actor=await access.requireEnabled(jwt);return (await repo.list(jwt)).map(r=>own(r,actor.user_id));},
 async detail(value:string,jwt:string){const actor=await access.requireEnabled(jwt);const row=await repo.detail(id(value),jwt);if(!row)throw new OperationFailure('not_found');if(row.id!==value)throw new OperationFailure('provider_unavailable');return own(row,actor.user_id);},
 async command(value:string,raw:unknown,jwt:string){const actor=await access.requireEnabled(jwt);id(value);if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new OperationFailure('validation_failed');const input=raw as Record<string,unknown>;
 if(Object.keys(input).some(k=>!['action','revision','key','terms','amount_cents','reason','receipt_path'].includes(k))||typeof input.action!=='string'||!['create','revise','accept','fulfill','receive','cancel','report','observe','clarify','confirm_payment','refund'].includes(input.action)||!Number.isSafeInteger(input.revision)||Number(input.revision)<0||typeof input.key!=='string'||!uuid.test(input.key))throw new OperationFailure('validation_failed');
 const row=await repo.command(value,input,jwt);if(row.id!==value)throw new OperationFailure('provider_unavailable');return own(row,actor.user_id);}
 };
}
