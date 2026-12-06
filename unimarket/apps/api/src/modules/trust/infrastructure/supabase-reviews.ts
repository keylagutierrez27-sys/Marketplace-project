import type {SupabaseClient} from '@supabase/supabase-js';
import type {ReviewRepository} from '../application/reviews.js';
import {ReviewFailure,reviewDto,reputationDto} from '../domain/review.js';
export function createSupabaseReviews(client:(jwt?:string)=>SupabaseClient):ReviewRepository {
 async function rpc(name:string,args:Record<string,unknown>,jwt?:string){try{const{data,error}=await client(jwt).rpc(name,args);if(error)throw new ReviewFailure(error.code==='42501'?'forbidden':['40001','PT409'].includes(error.code)?'conflict':error.code==='22023'?'validation_failed':'provider_unavailable');return data;}catch(e){if(e instanceof ReviewFailure)throw e;throw new ReviewFailure('provider_unavailable');}}
 return {async own(id,jwt){const r=await rpc('unimarket_own_review',{p_operation_id:id},jwt);return r===null?null:reviewDto(r);},async save(id,stars,jwt){return reviewDto(await rpc('unimarket_review',{p_operation_id:id,p_stars:stars},jwt));},async reputation(id){return reputationDto(await rpc('unimarket_reputation',{p_user_id:id}));}};
}
