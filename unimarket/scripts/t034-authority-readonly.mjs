// Separate metadata diagnostic. No cleanup imports, SQL parameters or mutation path.
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const TABLES = Object.freeze(['unimarket_demo_members','unimarket_products','unimarket_purchase_requests']);
export const FLAGS = Object.freeze(['exists','schema_usage','plpgsql_usage','select','insert','update','delete','owner_authority','unfiltered_rls']);
export const AUTHORITY_DIAGNOSTIC_SQL = `with expected(name) as (
 values ('unimarket_demo_members'),('unimarket_products'),('unimarket_purchase_requests'))
select current_user::text as current_user, session_user::text as session_user,
 pg_catalog.json_agg(pg_catalog.json_build_object(
 'table', e.name, 'exists', c.oid is not null,
 'schema_usage', coalesce(pg_catalog.has_schema_privilege(current_user,n.oid,'USAGE'),false),
 'plpgsql_usage', coalesce(pg_catalog.has_language_privilege(current_user,(select oid from pg_catalog.pg_language where lanname='plpgsql'),'USAGE'),false),
 'select', coalesce(pg_catalog.has_table_privilege(current_user,c.oid,'SELECT'),false),
 'insert', coalesce(pg_catalog.has_table_privilege(current_user,c.oid,'INSERT'),false),
 'update', coalesce(pg_catalog.has_table_privilege(current_user,c.oid,'UPDATE'),false),
 'delete', coalesce(pg_catalog.has_table_privilege(current_user,c.oid,'DELETE'),false),
 'owner_authority', coalesce(r.rolsuper or pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'),false),
 'unfiltered_rls', coalesce(c.oid is not null and (not c.relrowsecurity or r.rolsuper or r.rolbypassrls
   or (not c.relforcerowsecurity and pg_catalog.pg_has_role(current_user,c.relowner,'USAGE'))),false)
 ) order by e.name) as tables
from expected e left join pg_catalog.pg_namespace n on n.nspname='public'
left join pg_catalog.pg_class c on c.relnamespace=n.oid and c.relname=e.name and c.relkind='r'
left join pg_catalog.pg_roles r on r.rolname=current_user;`;

const hash = value => createHash('sha256').update(value).digest('hex');
function requireThat(test, category) { if (!test) throw Object.assign(new Error(category),{category}); }
const role = value => typeof value === 'string' && /^[A-Za-z_][A-Za-z0-9_$]{0,62}$/.test(value);
export function sanitizeAuthority(rows) {
  requireThat(Array.isArray(rows) && rows.length === 1, 'unexpected_response');
  const row = rows[0];
  requireThat(role(row?.current_user) && role(row?.session_user) && Array.isArray(row.tables) && row.tables.length === 3, 'unexpected_response');
  requireThat(new Set(row.tables.map(t => t.table)).size === 3 && row.tables.every(t => TABLES.includes(t.table) && FLAGS.every(f => typeof t[f] === 'boolean')), 'unexpected_response');
  return {current_user:row.current_user,session_user:row.session_user,
    tables:row.tables.map(t => Object.fromEntries([['table',t.table],...FLAGS.map(f => [f,t[f]])])).sort((a,b)=>a.table.localeCompare(b.table))};
}
export async function checkLocalScope(manifestPath) {
  const dir=await realpath(path.dirname(manifestPath)),temp=await realpath(tmpdir());
  requireThat(path.dirname(dir)===temp && /^unimarket-t034-[A-Za-z0-9]+$/.test(path.basename(dir)) && path.basename(manifestPath)==='manifest.json','manifest_invalid');
  const raw=await readFile(path.join(dir,'manifest.json')),m=JSON.parse(raw);
  requireThat(/^[a-f0-9]{64}$/.test(m.targetHash) && typeof m.run==='string','manifest_invalid');
  const lockRaw=await readFile(path.join(temp,`unimarket-t034-${m.targetHash}.lock`)),lock=JSON.parse(lockRaw);
  requireThat(lock.run===m.run && lock.directory===path.basename(dir),'manifest_invalid');
  requireThat((await readFile(path.join(dir,'manifest.before-reconciliation.json'))).equals(raw),'manifest_invalid');
  return {targetHash:m.targetHash}; // no IDs leave this helper
}
export async function diagnoseAuthority(scope, env, fetcher = globalThis.fetch) {
  let stage='local_validation',httpStatus=null;
  const allowedCodes=new Set(['42501','42P01','42601','invalid_json','unauthorized','forbidden']);
  let providerCode=null;
  try {
    const ref=env.UNIMARKET_CONFIRMED_PROJECT_REF,origin=env.SUPABASE_URL,pat=env.SUPABASE_ACCESS_TOKEN;
    requireThat(typeof ref==='string' && /^[a-z]{20}$/.test(ref) && origin===`https://${ref}.supabase.co` && hash(origin)===scope.targetHash
      && typeof pat==='string' && pat.length>0 && env.UNIMARKET_TARGET==='development','missing_or_invalid_input');
    const request=async(suffix,init={})=>{
      const r=await fetcher(`https://api.supabase.com/v1/projects/${ref}${suffix}`,{...init,
        headers:{Authorization:`Bearer ${pat}`,'Content-Type':'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
      httpStatus=r.status;
      let body;try{body=await r.json();}catch{providerCode='invalid_json';requireThat(false,'provider_rejected');}
      if(!r.ok){const code=body?.code??body?.error?.code;providerCode=allowedCodes.has(code)?code:null;requireThat(false,'provider_rejected');}
      return body;
    };
    stage='target';const p=await request('');
    requireThat(p?.name==='UniMarket Desarrollo' && (p.ref??p.id)===ref && p.status==='ACTIVE_HEALTHY','target_mismatch');
    stage='sql_authority_readonly';
    // Exactly one fixed SELECT over catalogs. The caller cannot provide SQL or read_only.
    const rows=await request('/database/query',{method:'POST',body:JSON.stringify({query:AUTHORITY_DIAGNOSTIC_SQL,read_only:true})});
    return {category:'metadata_read',...sanitizeAuthority(rows)};
  }catch(error){return {category:['missing_or_invalid_input','target_mismatch','provider_rejected','unexpected_response'].includes(error?.category)?error.category:'diagnostic_stopped',stage,httpStatus,providerCode};}
  finally{for(const n of ['SUPABASE_ACCESS_TOKEN','SUPABASE_URL','UNIMARKET_CONFIRMED_PROJECT_REF'])delete env[n];}
}
export async function main(manifestPath,env=process.env,fetcher=globalThis.fetch) {
  try {
    const scope=await checkLocalScope(manifestPath);
    if(env.T034_AUTHORITY_CHECK_ONLY==='1')return {category:'ready_readonly',remoteExecuted:false};
    return await diagnoseAuthority(scope,env,fetcher);
  }catch{return {category:'local_scope_invalid'};}
  finally{for(const n of ['SUPABASE_ACCESS_TOKEN','SUPABASE_URL','UNIMARKET_CONFIRMED_PROJECT_REF'])delete env[n];}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const result=process.argv.length===3?await main(process.argv[2]):{category:'local_scope_invalid'};
  console.info(JSON.stringify(result));process.exitCode=['metadata_read','ready_readonly'].includes(result.category)?0:2;
}
