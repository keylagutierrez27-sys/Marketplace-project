import type {AccessService} from '../../users/public.js';
import {receiverInput,ReceiverFailure} from '../domain/receiver.js';
import type {Receiver} from '../domain/receiver.js';
export type {Receiver} from '../domain/receiver.js';
export interface ReceiverRepository {read(jwt:string):Promise<Receiver|null>;save(input:Receiver,jwt:string):Promise<Receiver>}
export function createReceiver(access:AccessService,repo:ReceiverRepository) {
 const decode=(row:unknown)=>{try{return receiverInput(row);}catch{throw new ReceiverFailure('provider_unavailable');}};
 return {
  async read(jwt:string){await access.requireEnabled(jwt);const row=await repo.read(jwt);return row?decode(row):null;},
  async save(raw:unknown,jwt:string){await access.requireEnabled(jwt);return decode(await repo.save(receiverInput(raw),jwt));},
 };
}
