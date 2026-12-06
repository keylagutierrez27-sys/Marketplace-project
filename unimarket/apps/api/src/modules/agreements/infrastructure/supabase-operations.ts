import type {SupabaseClient} from '@supabase/supabase-js';
import {OperationFailure} from '../application/operations.js';
import type {OperationRepository,OperationRecord} from '../application/operations.js';
export function createSupabaseOperations(client:(jwt:string)=>SupabaseClient):OperationRepository {
 async function rpc(name:string,args:Record<string,unknown>,jwt:string){const {data,error}=await client(jwt).rpc(name,args);if(error){const code=error.code==='42501'?'forbidden':error.code==='40001'?'conflict':error.code==='22023'?'validation_failed':'provider_unavailable';throw new OperationFailure(code);}return data;}
 return {async list(jwt){const data=await rpc('unimarket_operations',{},jwt);if(!Array.isArray(data))throw new OperationFailure('provider_unavailable');return data as OperationRecord[];},
 async detail(id,jwt){return await rpc('unimarket_operation',{p_id:id},jwt) as OperationRecord|null;},
 async command(id,input,jwt){return await rpc('unimarket_operation_command',{p_id:id,p_input:input},jwt) as OperationRecord;}};
}
