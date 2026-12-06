import type {SupabaseClient} from '@supabase/supabase-js';
import type {NoticeRepository} from '../application/notices.js';
import {noticeDto,NoticeFailure} from '../domain/notice.js';
export function createSupabaseNotices(client:(jwt:string)=>SupabaseClient):NoticeRepository {return{
 async list(jwt){try{const{data,error}=await client(jwt).rpc('unimarket_own_notices');if(error||!Array.isArray(data))throw Error();return data.map(noticeDto);}catch{throw new NoticeFailure('provider_unavailable');}},
 async read(id,jwt){try{const{data,error}=await client(jwt).rpc('unimarket_read_notice',{p_notice_id:id});if(error)throw Error();return data===null?null:noticeDto(data);}catch{throw new NoticeFailure('provider_unavailable');}},
};}
