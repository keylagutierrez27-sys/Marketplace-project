import type {SupabaseClient} from '@supabase/supabase-js';
import type {ReceiverRepository} from '../application/receiver.js';
import {receiverInput,ReceiverFailure} from '../domain/receiver.js';
export function createSupabaseReceiver(client:(jwt:string)=>SupabaseClient):ReceiverRepository {
 return {
  async read(jwt){try{const {data,error}=await client(jwt).rpc('unimarket_own_receiver');if(error)throw new Error();return data===null?null:receiverInput(data);}catch{throw new ReceiverFailure('provider_unavailable');}},
  async save(input,jwt){try{const {data,error}=await client(jwt).rpc('unimarket_save_receiver',{p_method:input.method,p_holder:input.holder,p_destination:input.destination});if(error)throw new Error();return receiverInput(data);}catch{throw new ReceiverFailure('provider_unavailable');}},
 };
}
