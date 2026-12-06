export type {Review,Reputation} from '../domain/review.js';
import type {AccessService} from '../../users/public.js';
import {rating,reviewId,reviewDto,reputationDto,ReviewFailure} from '../domain/review.js';
import type {Review,Reputation} from '../domain/review.js';
export interface ReviewRepository {own(id:string,jwt:string):Promise<Review|null>;save(id:string,stars:number,jwt:string):Promise<Review>;reputation(id:string):Promise<Reputation|null>}
export function createReviews(access:AccessService,repo:ReviewRepository){return {
 async own(id:string,jwt:string){await access.requireEnabled(jwt);reviewId(id);const raw=await repo.own(id,jwt);if(raw===null)return null;const r=reviewDto(raw);if(r.agreement_id!==id)throw new ReviewFailure('provider_unavailable');return r;},
 async save(id:string,input:unknown,jwt:string){await access.requireEnabled(jwt);reviewId(id);const stars=rating(input);const r=reviewDto(await repo.save(id,stars,jwt));if(r.agreement_id!==id||r.stars!==stars)throw new ReviewFailure('provider_unavailable');return r;},
 async reputation(id:string){reviewId(id);return reputationDto(await repo.reputation(id));}
 };}
