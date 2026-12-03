// Pure scope/guards. No filesystem, process, installation, activation or cleanup imports.
import {createHash} from 'node:crypto';
export const CANDIDATE_HASH='85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd';
export const MARKER='UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY';
export const FIELDS=Object.freeze(['id','title','description','category','price_amount','condition_description','created_at']);
export const sha=x=>createHash('sha256').update(x).digest('hex');
export const check=(ok,category)=>{if(!ok)throw Object.assign(new Error(category),{category});};
const aliases=['A','B','C','D','E'];
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
export const canonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
export function validateRun(checkpoint,origin,lock,ref){
 const m=checkpoint?.manifest,s=checkpoint?.state;
 check(/^[a-z]{20}$/.test(ref),'target_mismatch');
 check(m?.version===2&&s?.stage==='blocked'&&m.pending===null&&m.cleanup==='not_started'&&uuid(m.run),'run_invalid');
 check(m.migrationHash==='1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4','run_invalid');
 check(m.targetHash===sha(`https://${ref}.supabase.co`)&&s.targetHash===m.targetHash&&s.run===m.run,'target_mismatch');
 check(lock?.run===m.run&&lock.directory==='unimarket-t034-woQ13f','lock_mismatch');
 check(origin?.manifest?.run===m.run&&origin.manifest.targetHash===m.targetHash,'run_invalid');
 check(same(Object.keys(m.users??{}),aliases)&&aliases.every(a=>uuid(m.users[a]?.id)&&m.users[a].state==='created'&&origin.manifest.users?.[a]?.id===m.users[a].id),'run_invalid');
 check(new Set(aliases.map(a=>m.users[a].id)).size===5&&same(m.members??[],aliases.slice(0,4).map(a=>m.users[a].id)),'run_invalid');
 check(same(Object.keys(m.products??{}),['P_A','P_B','P_H','P_D'])&&same(Object.keys(m.requests??{}),['R_A','R_R','R_H']),'run_invalid');
 const ids=[...Object.values(m.products),...Object.values(m.requests)].map(x=>x.id);
 check(ids.every(uuid)&&new Set(ids).size===7&&['R_A','R_R','R_H'].every(k=>uuid(m.attempts?.[k])),'run_invalid');
 check(same(Object.keys(m.unexpected??{}),['members','products','requests'])&&Object.values(m.unexpected).every(x=>Array.isArray(x)&&x.length===0),'run_invalid');
 check(m.cases?.F03==='failed'&&['F01','F02'].every(k=>['observed','passed'].includes(m.cases[k]))&&Array.from({length:8},(_,i)=>`F${String(i+4).padStart(2,'0')}`).every(k=>m.cases[k]==='not_run'),'run_invalid');
 return m;
}
const list=ids=>{check(ids.length>0&&ids.every(uuid),'run_invalid');return ids.map(x=>`'${x}'::uuid`).join(',');};
export const CONTEXT_SQL=`SELECT current_user::text AS actor,session_user::text AS session_actor,
 current_database()='postgres' AS database_matches,
 (SELECT ssl FROM pg_catalog.pg_stat_ssl WHERE pid=pg_backend_pid()) AS tls,
 (SELECT count(*)=3 AND bool_and(pg_catalog.has_table_privilege(current_user,c.oid,'SELECT') AND NOT pg_catalog.row_security_active(c.oid))
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relkind='r' AND c.relname IN ('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')) AS unfiltered_visibility,
 (SELECT count(*)=1 AND bool_and(s.setrole=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='authenticator')
 AND s.setdatabase=(SELECT oid FROM pg_catalog.pg_database WHERE datname='postgres')
 AND v.value='pgrst.db_pre_request=unimarket_http_guard.require_anonymous_read_only')
 FROM pg_catalog.pg_db_role_setting s CROSS JOIN LATERAL unnest(s.setconfig) v(value)
 WHERE s.setrole IN (0,(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='authenticator'))
 AND s.setdatabase IN (0,(SELECT oid FROM pg_catalog.pg_database WHERE datname='postgres'))
 AND left(v.value,length('pgrst.db_pre_request='))='pgrst.db_pre_request=') AS expected_hook_catalog;`;
export function inventorySql(m){
 const users=list(aliases.map(a=>m.users[a].id)),products=list(Object.values(m.products).map(x=>x.id)),requests=list(Object.values(m.requests).map(x=>x.id));
 return `SELECT jsonb_build_object(
 'members',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.user_id),'[]'::jsonb) FROM public.unimarket_demo_members t WHERE t.user_id IN (${users})),
 'products',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.unimarket_products t WHERE t.owner_id IN (${users}) OR t.id IN (${products})),
 'requests',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.unimarket_purchase_requests t WHERE t.buyer_id IN (${users}) OR t.seller_id IN (${users}) OR t.product_id IN (${products}) OR t.id IN (${requests}))
 ) AS inventory;`;
}
export function validateInventory(m,inv){
 check(inv&&['members','products','requests'].every(k=>Array.isArray(inv[k])),'inventory_mismatch');
 check(same(inv.members.map(x=>x.user_id),m.members)&&inv.members.length===4&&inv.products.length===4&&inv.requests.length===3&&same(inv.products.map(x=>x.id),Object.values(m.products).map(x=>x.id))&&same(inv.requests.map(x=>x.id),Object.values(m.requests).map(x=>x.id)),'inventory_mismatch');
 for(const a of aliases.slice(0,4))check(inv.members.find(x=>x.user_id===m.users[a].id)?.enabled===(a!=='D'),'fixture_mismatch');
 for(const [name,p]of Object.entries(m.products)){
  const x=inv.products.find(x=>x.id===p.id),owner=({P_A:'A',P_B:'B',P_H:'A',P_D:'D'})[name];
  check(x.owner_id===m.users[owner].id&&x.title===`T034 ${name}`&&x.description==='Publicación sintética de comprobación'&&x.category==='Prueba'&&x.condition_description==='Prueba sintética'&&Number(x.price_amount)===1.23&&x.is_available===(name!=='P_H')&&Number.isFinite(Date.parse(x.created_at)),'fixture_mismatch');
 }
 for(const [name,r]of Object.entries(m.requests)){
  const x=inv.requests.find(x=>x.id===r.id);
  check(x.product_id===m.products[name==='R_H'?'P_H':'P_A'].id&&x.buyer_id===m.users.B.id&&x.seller_id===m.users.A.id&&x.idempotency_key===m.attempts[name]&&x.status==='pending'&&x.decided_at===null&&Number.isFinite(Date.parse(x.created_at)),'fixture_mismatch');
 }
 return canonical(inv);
}
export function requests(m){
 const ids=Object.values(m.products).map(x=>x.id);check(ids.every(uuid),'run_invalid');
 const reads=`select=${FIELDS.join(',')}&id=in.(${ids.join(',')})&order=id.asc`;
 const product={title:'T034 P_A',description:'Publicación sintética de comprobación',category:'Prueba',price_amount:'1.23',condition_description:'Prueba sintética'};
 return [
  {method:'GET',query:reads}, {method:'HEAD',query:reads},
  {method:'POST',query:'',body:product},
  {method:'PATCH',query:`id=eq.${m.products.P_A.id}`,body:{title:'Denied'}},
  {method:'DELETE',query:`id=eq.${m.products.P_A.id}`}
 ];
}
export function validateHttp(req,res,m,baseline){
 check(res&&Number.isInteger(res.status),'http_response_invalid');
 if(req.method==='GET'){
  check(res.status===200&&Array.isArray(res.data)&&res.data.length===2,'public_read_failed');
  check(same(res.data.map(x=>x?.id),[m.products.P_A.id,m.products.P_B.id]),'public_projection_failed');
  for(const row of res.data){
   check(row&&same(Object.keys(row),FIELDS),'public_projection_failed');
   const expected=baseline.products.find(x=>x.id===row.id);
   check(FIELDS.every(k=>k==='price_amount'?Number(row[k])===Number(expected[k]):k==='created_at'?Date.parse(row[k])===Date.parse(expected[k]):row[k]===expected[k]),'public_projection_failed');
  }
 }else if(req.method==='HEAD')check(res.status===200&&res.empty===true&&/^0-1\/2$/.test(res.contentRange??''),'public_head_failed');
 else {
  check([401,403].includes(res.status),'anonymous_denial_failed');
  check(res.code==='42501'&&res.marker===true,'hook_marker_missing');
 }
}
const CATEGORIES=new Set(['target_mismatch','run_invalid','lock_mismatch','context_mismatch','inventory_mismatch','fixture_mismatch','data_changed',
 'http_response_invalid','public_read_failed','public_projection_failed','public_head_failed','anonymous_denial_failed','hook_marker_missing',
 'http_timeout','http_connection','read_failed','read_timeout','tls_failure','authentication','permissions','secret_detected','local_artifacts_changed','controller_busy']);
export const safeCategory=e=>CATEGORIES.has(e?.category)?e.category:'local_failure';
export async function runF03Only({manifest,io}){
 const report={category:'stopped',stage:'context',scope:'catalog_only',F03Historical:'failed',catalogChecks:'not_run',httpAttempted:0,httpChecksPassed:0,denialsPassed:0,dataUnchanged:null,artifactsUnchanged:null,checks:[],applicationEnabled:false,T034Complete:false};
 let baseline,fingerprint;
 const snapshot=async()=>{await io.local();return (await io.read('inventory')).inventory;};
 try{
  await io.local();const c=await io.read('context');
  check(c.actor==='postgres'&&c.session_actor==='postgres'&&['database_matches','tls','unfiltered_visibility','expected_hook_catalog'].every(k=>c[k]===true),'context_mismatch');
  report.stage='fixtures_before';baseline=await snapshot();fingerprint=validateInventory(manifest,baseline);
  report.catalogChecks='running';
  for(const req of requests(manifest)){
   report.stage=req.method;await io.local();report.dataUnchanged=null;
   let response,error;report.httpAttempted++;
   try{response=await io.http(req);}catch(e){error=e;}
   // Even a failed HTTP attempt must be followed by a read-only fixture check.
   const after=await snapshot();
   report.dataUnchanged=canonical(after)===fingerprint;
   check(report.dataUnchanged,'data_changed');validateInventory(manifest,after);
   if(error)throw error;
   report.checks.push({method:req.method,status:Number.isInteger(response?.status)?response.status:null,sqlstate:response?.code==='42501'?'42501':null,category:'pending'});
   validateHttp(req,response,manifest,baseline);
   report.checks.at(-1).category=['GET','HEAD'].includes(req.method)?'public_read_allowed':'anonymous_write_denied';
   report.httpChecksPassed++;if(!['GET','HEAD'].includes(req.method))report.denialsPassed++;
  }
  await io.local();report.artifactsUnchanged=true;report.category='F03_catalog_only_completed';report.catalogChecks='passed';report.stage='completed';
 }catch(e){
  report.category=safeCategory(e);if(report.catalogChecks==='running')report.catalogChecks='failed';
  if(report.checks.at(-1)?.category==='pending')report.checks.at(-1).category=report.category;
  try{await io.local();report.artifactsUnchanged=true;}catch{report.artifactsUnchanged=false;}
 }
 return report;
}
