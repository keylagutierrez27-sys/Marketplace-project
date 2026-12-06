import type {AccessService} from '../../users/public.js';
import {noticeDto,noticeId,NoticeFailure} from '../domain/notice.js';
import type {Notice} from '../domain/notice.js';
export type {Notice} from '../domain/notice.js';
export interface NoticeRepository {list(jwt:string):Promise<Notice[]>;read(id:string,jwt:string):Promise<Notice|null>}
export function createNotices(access:AccessService,repo:NoticeRepository){return{
 async list(jwt:string){await access.requireEnabled(jwt);const rows=await repo.list(jwt);if(!Array.isArray(rows)||rows.length>100)throw new NoticeFailure('provider_unavailable');return{items:rows.map(noticeDto)};},
 async read(id:string,body:unknown,jwt:string){await access.requireEnabled(jwt);noticeId(id);if(body!==undefined&&(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length))throw new NoticeFailure('bad_request');const raw=await repo.read(id,jwt);if(!raw)throw new NoticeFailure('not_found');const row=noticeDto(raw);if(row.id!==id||!row.is_read)throw new NoticeFailure('provider_unavailable');return row;},
};}
