import type {AccessService} from './access-ports.js';
import {profileInput,profileDto,ProfileFailure} from '../domain/profile.js';
import type {Profile,ProfileInput} from '../domain/profile.js';
export type {Profile,ProfileInput} from '../domain/profile.js';
export interface ProfileRepository {
  read(id:string,jwt?:string):Promise<Profile|null>;
  save(input:ProfileInput,jwt:string):Promise<Profile>;
}
export function createProfiles(access:AccessService,repo:ProfileRepository) {
  return {
    async public(id:string) {
      if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))throw new ProfileFailure('not_found');
      const row=await repo.read(id.toLowerCase());
      if(!row)throw new ProfileFailure('not_found');
      const dto=profileDto(row);if(dto.user_id!==id.toLowerCase())throw new ProfileFailure('provider_unavailable');return dto;
    },
    async own(jwt:string) {const actor=await access.requireEnabled(jwt);const row=await repo.read(actor.user_id,jwt);if(!row)return null;const dto=profileDto(row);if(dto.user_id!==actor.user_id)throw new ProfileFailure('provider_unavailable');return dto;},
    async save(raw:unknown,jwt:string) {const actor=await access.requireEnabled(jwt);const row=profileDto(await repo.save(profileInput(raw),jwt));if(row.user_id!==actor.user_id)throw new ProfileFailure('provider_unavailable');return row;},
  };
}
