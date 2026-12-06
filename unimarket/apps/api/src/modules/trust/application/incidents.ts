import type {AccessService} from '../../users/public.js';
import {incidentInput,incidentDto,incidentId,IncidentFailure} from '../domain/incident.js';
import type {Incident} from '../domain/incident.js';
export interface IncidentRepository {list(jwt:string):Promise<Incident[]>;detail(id:string,jwt:string):Promise<Incident|null>;report(input:ReturnType<typeof incidentInput>,jwt:string):Promise<Incident>;attach(id:string,path:string,jwt:string):Promise<Incident>}
export function createIncidents(access:AccessService,repo:IncidentRepository){return{
 async list(jwt:string){const actor=await access.requireEnabled(jwt);const rows=await repo.list(jwt);return rows.map(raw=>{const r=incidentDto(raw);if(r.reporter_id!==actor.user_id)throw new IncidentFailure('provider_unavailable');return r;});},
 async detail(id:string,jwt:string){await access.requireEnabled(jwt);incidentId(id);const raw=await repo.detail(id,jwt);if(raw===null)throw new IncidentFailure('not_found');const r=incidentDto(raw);if(r.id!==id)throw new IncidentFailure('provider_unavailable');return r;},
 async report(raw:unknown,jwt:string){const actor=await access.requireEnabled(jwt);const input=incidentInput(raw),r=incidentDto(await repo.report(input,jwt));if(r.reporter_id!==actor.user_id||r.target_type!==input.target_type||r.target_id!==input.target_id)throw new IncidentFailure('provider_unavailable');return r;},
 async attach(id:string,raw:unknown,jwt:string){const actor=await access.requireEnabled(jwt);incidentId(id);if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==1||typeof (raw as {path?:unknown}).path!=='string')throw new IncidentFailure('validation_failed');const path=(raw as {path:string}).path;if(!path.startsWith(id+'/'+actor.user_id+'/')||!/^([a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\/){2}[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(png|jpg)$/.test(path))throw new IncidentFailure('validation_failed');const r=incidentDto(await repo.attach(id,path,jwt));if(r.id!==id||r.reporter_id!==actor.user_id||!r.evidence_paths.includes(path))throw new IncidentFailure('provider_unavailable');return r;}
};}

export type {Incident} from '../domain/incident.js';
