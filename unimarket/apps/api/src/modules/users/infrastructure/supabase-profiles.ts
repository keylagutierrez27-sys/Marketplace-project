import type {SupabaseClient} from '@supabase/supabase-js';
import type {ProfileRepository} from '../application/profiles.js';
import {profileDto,ProfileFailure} from '../domain/profile.js';
export function createSupabaseProfiles(client:(jwt?:string)=>SupabaseClient):ProfileRepository {
 return {
  async read(id,jwt){try{const {data,error}=await client(jwt).rpc('unimarket_public_profile',{p_user_id:id});if(error)throw new Error();return data===null?null:profileDto(data);}catch{throw new ProfileFailure('provider_unavailable');}},
  async save(input,jwt){try{const {data,error}=await client(jwt).rpc('unimarket_save_profile',{p_name:input.name,p_school:input.school,p_description:input.description});if(error)throw new Error();return profileDto(data);}catch{throw new ProfileFailure('provider_unavailable');}},
 };
}
