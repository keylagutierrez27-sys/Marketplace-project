// Standalone metadata-only diagnostic: no manifest, inventory rows, SDK or mutation path.
import { pathToFileURL } from 'node:url';
import path from 'node:path';

export const TABLES = Object.freeze(['unimarket_demo_members','unimarket_products','unimarket_purchase_requests']);
export const FLAGS = Object.freeze(['relrowsecurity','relforcerowsecurity','row_security_active','select']);
export const METADATA_SQL = `with expected(name) as (
 values ('unimarket_demo_members'),('unimarket_products'),('unimarket_purchase_requests'))
select current_user::text as current_user, session_user::text as session_user,
 r.rolbypassrls, e.name as table,
 c.relrowsecurity, c.relforcerowsecurity,
 case when c.oid is not null then pg_catalog.row_security_active(c.oid) end as row_security_active,
 case when c.oid is not null then pg_catalog.has_table_privilege(current_user,c.oid,'SELECT') end as select
from expected e
left join pg_catalog.pg_namespace n on n.nspname='public'
left join pg_catalog.pg_class c on c.relnamespace=n.oid and c.relname=e.name and c.relkind='r'
left join pg_catalog.pg_roles r on r.rolname=current_user
order by e.name;`;
const requireThat = (ok,category) => {if(!ok)throw Object.assign(new Error(category),{category});};
const validRole = v => typeof v==='string' && /^[A-Za-z_][A-Za-z0-9_$]{0,62}$/.test(v);
export function sanitizeMetadata(rows){
  requireThat(Array.isArray(rows)&&rows.length===3,'metadata_unconfirmed');
  const first=rows[0];
  requireThat(validRole(first?.current_user)&&validRole(first?.session_user)&&typeof first.rolbypassrls==='boolean','metadata_unconfirmed');
  requireThat(new Set(rows.map(r=>r.table)).size===3&&rows.every(r=>TABLES.includes(r.table)
    &&r.current_user===first.current_user&&r.session_user===first.session_user&&r.rolbypassrls===first.rolbypassrls
    &&FLAGS.every(f=>typeof r[f]==='boolean')),'metadata_unconfirmed');
  return {current_user:first.current_user,session_user:first.session_user,rolbypassrls:first.rolbypassrls,
    tables:rows.map(r=>Object.fromEntries([['table',r.table],...FLAGS.map(f=>[f,r[f]])])).sort((a,b)=>a.table.localeCompare(b.table))};
}
export async function diagnoseMetadata(env,fetcher=globalThis.fetch){
  let stage='local_validation';
  try{
    const ref=env.UNIMARKET_CONFIRMED_PROJECT_REF,origin=env.SUPABASE_URL,pat=env.SUPABASE_ACCESS_TOKEN;
    requireThat(typeof ref==='string'&&/^[a-z]{20}$/.test(ref)&&origin===`https://${ref}.supabase.co`
      &&typeof pat==='string'&&pat.trim().length>0&&env.UNIMARKET_TARGET==='development','invalid_input');
    const request=async(suffix,init={})=>{
      let response;
      try{response=await fetcher(`https://api.supabase.com/v1/projects/${ref}${suffix}`,{...init,
        headers:{Authorization:`Bearer ${pat}`,'Content-Type':'application/json'},
        redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});}catch{requireThat(false,'connection_failed');}
      requireThat(response.ok,'provider_rejected');
      try{return await response.json();}catch{requireThat(false,'invalid_response');}
    };
    stage='target';const project=await request('');
    requireThat(project?.name==='UniMarket Desarrollo'&&(project.ref??project.id)===ref&&project.status==='ACTIVE_HEALTHY','target_mismatch');
    stage='metadata';
    const rows=await request('/database/query',{method:'POST',body:JSON.stringify({query:METADATA_SQL,read_only:true})});
    return {category:'metadata_read',...sanitizeMetadata(rows)};
  }catch(error){
    const allowed=['invalid_input','target_mismatch','connection_failed','provider_rejected','invalid_response','metadata_unconfirmed'];
    return {category:allowed.includes(error?.category)?error.category:'diagnostic_stopped',stage};
  }finally{for(const key of ['SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF'])delete env[key];}
}
export async function main(args,env=process.env,fetcher=globalThis.fetch){
  if(args.length===1&&args[0]==='--check-only')return {category:'ready_readonly',remoteExecuted:false};
  if(args.length!==0)return {category:'invalid_input',stage:'local_validation'};
  return diagnoseMetadata(env,fetcher);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const result=await main(process.argv.slice(2));
  console.info(JSON.stringify(result));process.exitCode=['metadata_read','ready_readonly'].includes(result.category)?0:2;
}
