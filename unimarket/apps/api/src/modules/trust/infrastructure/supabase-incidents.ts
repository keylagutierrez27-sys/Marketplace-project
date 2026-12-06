import type {SupabaseClient} from '@supabase/supabase-js';
import type {IncidentRepository} from '../application/incidents.js';
import {incidentDto,IncidentFailure} from '../domain/incident.js';
export function createSupabaseIncidents(client:(jwt:string)=>SupabaseClient):IncidentRepository{
 async function rpc(name:string,args:Record<string,unknown>,jwt:string){try{const{data,error}=await client(jwt).rpc(name,args);if(error)throw new IncidentFailure(error.code==='42501'?'forbidden':error.code==='PT409'?'conflict':error.code==='22023'?'validation_failed':'provider_unavailable');return data;}catch(e){if(e instanceof IncidentFailure)throw e;throw new IncidentFailure('provider_unavailable');}}
 return{async list(jwt){const rows=await rpc('unimarket_own_incidents',{},jwt);if(!Array.isArray(rows))throw new IncidentFailure('provider_unavailable');return rows.map(incidentDto);},async detail(id,jwt){const r=await rpc('unimarket_incident',{p_id:id},jwt);return r===null?null:incidentDto(r);},async report(input,jwt){return incidentDto(await rpc('unimarket_report_incident',{p_target_type:input.target_type,p_target_id:input.target_id,p_reason:input.reason,p_key:input.key},jwt));},async attach(id,path,jwt){return incidentDto(await rpc('unimarket_attach_incident_file',{p_id:id,p_path:path},jwt));}};
}
