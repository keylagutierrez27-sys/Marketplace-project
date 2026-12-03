// No process, network or filesystem effects. All effects are injected by run.mjs.
import {createHash,randomUUID} from 'node:crypto';
import {ACTIVATE_SQL,ROLLBACK_SQL} from './config-sql.mjs';
export const CANDIDATE_HASH='85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd';
export const MARKER='UNIMARKET_ANONYMOUS_CATALOG_READ_ONLY';
const M='unimarket_demo_members',P='unimarket_products',R='unimarket_purchase_requests',V='unimarket_public_products';
const aliases=['A','B','C','D','E'];
export function requireSafe(ok,category){if(!ok)throw Object.assign(new Error(category),{category});}
export const hash=value=>createHash('sha256').update(value).digest('hex');
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value);
const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const sameSet=(a,b)=>canonical([...a].sort())===canonical([...b].sort());
const literal=s=>`'${String(s).replaceAll("'","''")}'`;
const idList=ids=>{requireSafe(ids.length>0&&ids.every(uuid),'manifest_invalid');return ids.map(x=>`${literal(x)}::uuid`).join(',');};
export function validateManifest(data,origin,lock,ref){
 const m=data?.manifest,s=data?.state;
 requireSafe(m?.version===2&&s?.stage==='blocked'&&m.pending===null&&m.cleanup==='not_started','manifest_invalid');
 requireSafe(m.migrationHash==='1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4'&&uuid(m.run),'manifest_invalid');
 requireSafe(m.targetHash===hash(`https://${ref}.supabase.co`)&&s.targetHash===m.targetHash&&s.run===m.run,'target_mismatch');
 requireSafe(lock.run===m.run&&lock.directory==='unimarket-t034-woQ13f','lock_mismatch');
 requireSafe(origin?.manifest?.run===m.run&&origin.manifest.targetHash===m.targetHash,'manifest_invalid');
 requireSafe(sameSet(Object.keys(m.users??{}),aliases)&&aliases.every(a=>uuid(m.users[a].id)&&m.users[a].state==='created'&&origin.manifest.users?.[a]?.id===m.users[a].id),'manifest_invalid');
 requireSafe(new Set(aliases.map(a=>m.users[a].id)).size===5&&sameSet(m.members??[],aliases.slice(0,4).map(a=>m.users[a].id)),'manifest_invalid');
 requireSafe(sameSet(Object.keys(m.products??{}),['P_A','P_B','P_H','P_D'])&&sameSet(Object.keys(m.requests??{}),['R_A','R_R','R_H']),'manifest_invalid');
 requireSafe([...Object.values(m.products),...Object.values(m.requests)].every(x=>uuid(x.id))&&new Set([...Object.values(m.products),...Object.values(m.requests)].map(x=>x.id)).size===7,'manifest_invalid');
 requireSafe(['R_A','R_R','R_H'].every(k=>uuid(m.attempts?.[k]))&&Object.values(m.unexpected??{}).length===3&&Object.values(m.unexpected).every(x=>Array.isArray(x)&&x.length===0),'manifest_invalid');
 requireSafe(m.cases?.F03==='failed'&&['F01','F02'].every(k=>['observed','passed'].includes(m.cases[k]))&&Array.from({length:8},(_,i)=>`F${String(i+4).padStart(2,'0')}`).every(k=>m.cases[k]==='not_run'),'manifest_invalid');
 return m;
}
export const CONFIG_STATUS_SQL=`WITH t AS (SELECT oid FROM pg_catalog.pg_roles WHERE rolname='authenticator'),
 d AS (SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()),
 s AS (SELECT r.setrole,r.setdatabase,c.value FROM pg_catalog.pg_db_role_setting r
 CROSS JOIN LATERAL unnest(r.setconfig) c(value)
 WHERE (r.setrole=0 OR r.setrole=(SELECT oid FROM t)) AND (r.setdatabase=0 OR r.setdatabase=(SELECT oid FROM d))
 AND left(c.value,length('pgrst.db_pre_request='))='pgrst.db_pre_request=')
 SELECT count(*)::int AS entries,
 count(*) FILTER (WHERE setrole=(SELECT oid FROM t) AND setdatabase=(SELECT oid FROM d)
 AND value='pgrst.db_pre_request=unimarket_http_guard.require_anonymous_read_only')::int AS own_entries FROM s;`;
export const METADATA_SQL=`WITH relations AS (SELECT c.oid,c.relname,c.relowner,c.relacl,c.reloptions,c.relrowsecurity,c.relforcerowsecurity
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relname IN ('${M}','${P}','${R}','${V}'))
 SELECT encode(sha256(convert_to(jsonb_build_object(
 'relations',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.relname) FROM relations r),
 'columns',(SELECT jsonb_agg(to_jsonb(a) ORDER BY a.attrelid,a.attnum) FROM pg_catalog.pg_attribute a WHERE a.attrelid IN (SELECT oid FROM relations) AND a.attnum>0 AND NOT a.attisdropped),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_catalog.pg_policy p WHERE p.polrelid IN (SELECT oid FROM relations)),
 'view',(SELECT pg_catalog.pg_get_viewdef(oid,true) FROM relations WHERE relname='${V}'),
 'memberships',(SELECT jsonb_agg(to_jsonb(a) ORDER BY a.roleid,a.member,a.grantor) FROM pg_catalog.pg_auth_members a)
 )::text,'UTF8')),'hex') AS fingerprint;`;
export const PREFLIGHT_SQL=`SELECT current_user::text AS current_user,session_user::text AS session_user,current_database() AS database,
 (SELECT ssl FROM pg_catalog.pg_stat_ssl WHERE pid=pg_backend_pid()) AS tls,
 pg_catalog.has_database_privilege(current_user,current_database(),'CREATE') AS can_create,
 pg_catalog.has_language_privilege(current_user,'plpgsql','USAGE') AS language_usage,
 COALESCE((SELECT i.rolsuper OR (i.rolcreaterole AND NOT t.rolsuper AND EXISTS(
 SELECT 1 FROM pg_catalog.pg_auth_members a WHERE a.roleid=t.oid AND a.member=i.oid AND a.admin_option))
 FROM pg_catalog.pg_roles i CROSS JOIN pg_catalog.pg_roles t WHERE i.rolname=current_user AND t.rolname='authenticator'),false) AS role_default_authority,
 (SELECT count(*)=5 FROM pg_catalog.pg_roles WHERE rolname IN ('postgres','authenticator','anon','authenticated','service_role')) AS roles_exist,
 pg_catalog.to_regnamespace('unimarket_http_guard') IS NULL AS namespace_absent,
 (SELECT count(*)=3 AND bool_and(pg_catalog.has_table_privilege(current_user,c.oid,'SELECT') AND NOT pg_catalog.row_security_active(c.oid))
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relkind='r' AND c.relname IN ('${M}','${P}','${R}')) AS unfiltered_visibility,
 EXISTS(SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relname='${V}' AND c.relkind='v' AND pg_catalog.pg_get_userbyid(c.relowner)='unimarket_public_reader') AS expected_view;`;
export function installationCheckSql(candidate){
 const body=candidate.match(/set search_path = '' as \$\$([\s\S]*?)\$\$;/)?.[1];requireSafe(body,'candidate_invalid');
 return `WITH f AS (SELECT p.*,n.oid AS schema_oid FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='unimarket_http_guard' AND p.proname='require_anonymous_read_only' AND p.pronargs=0 AND p.prokind='f')
 SELECT (SELECT count(*)=1 FROM f) AND COALESCE((SELECT pg_catalog.pg_get_userbyid(proowner)='postgres' AND NOT prosecdef
 AND prorettype='pg_catalog.void'::regtype AND proconfig=ARRAY['search_path=""'] AND prosrc=${literal(body)}
 AND (SELECT lanname='plpgsql' FROM pg_catalog.pg_language WHERE oid=prolang) FROM f),false) AS function_matches,
 COALESCE((SELECT bool_and(pg_catalog.has_schema_privilege(r.rolname,f.schema_oid,'USAGE') AND pg_catalog.has_function_privilege(r.rolname,f.oid,'EXECUTE')
 AND NOT pg_catalog.has_schema_privilege(r.rolname,f.schema_oid,'CREATE')) FROM f CROSS JOIN pg_catalog.pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')),false) AS api_acl_matches,
 NOT EXISTS(SELECT 1 FROM f CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(f.proacl,pg_catalog.acldefault('f',f.proowner))) a
 LEFT JOIN pg_catalog.pg_roles r ON r.oid=a.grantee WHERE a.grantee=0 OR r.rolname NOT IN ('postgres','anon','authenticated','service_role') OR a.is_grantable AND r.rolname<>'postgres') AS no_extra_function_acl,
 NOT EXISTS(SELECT 1 FROM pg_catalog.pg_namespace n CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a
 LEFT JOIN pg_catalog.pg_roles r ON r.oid=a.grantee WHERE n.nspname='unimarket_http_guard' AND (a.grantee=0 OR r.rolname NOT IN ('postgres','anon','authenticated','service_role'))) AS no_extra_schema_acl;`;
}
export function inventorySql(m){
 const users=idList(aliases.map(a=>m.users[a].id)),products=idList(Object.values(m.products).map(x=>x.id)),requests=idList(Object.values(m.requests).map(x=>x.id));
 return `SELECT jsonb_build_object(
 'members',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.user_id),'[]'::jsonb) FROM public.${M} t WHERE t.user_id IN (${users})),
 'products',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.${P} t WHERE t.owner_id IN (${users}) OR t.id IN (${products})),
 'requests',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.${R} t WHERE t.buyer_id IN (${users}) OR t.seller_id IN (${users}) OR t.product_id IN (${products}) OR t.id IN (${requests}))
 ) AS inventory;`;
}
export function validateInventory(m,inv){
 requireSafe(inv&&['members','products','requests'].every(k=>Array.isArray(inv[k])),'inventory_mismatch');
 requireSafe(sameSet(inv.members.map(x=>x.user_id),m.members)&&sameSet(inv.products.map(x=>x.id),Object.values(m.products).map(x=>x.id))&&sameSet(inv.requests.map(x=>x.id),Object.values(m.requests).map(x=>x.id)),'inventory_mismatch');
 for(const a of aliases.slice(0,4))requireSafe(inv.members.find(x=>x.user_id===m.users[a].id)?.enabled===(a!=='D'),'inventory_mismatch');
 for(const [name,record]of Object.entries(m.products)){
  const x=inv.products.find(x=>x.id===record.id),owner=({P_A:'A',P_H:'A',P_B:'B',P_D:'D'})[name];
  requireSafe(x.owner_id===m.users[owner].id&&x.title===`T034 ${name}`&&x.description==='Publicación sintética de comprobación'&&x.category==='Prueba'&&x.condition_description==='Prueba sintética'&&Number(x.price_amount)===1.23&&x.is_available===(name!=='P_H')&&Number.isFinite(Date.parse(x.created_at)),'fixture_identity_mismatch');
 }
 for(const [name,record]of Object.entries(m.requests)){
  const x=inv.requests.find(x=>x.id===record.id),product=name==='R_H'?'P_H':'P_A';
  requireSafe(x.buyer_id===m.users.B.id&&x.seller_id===m.users.A.id&&x.product_id===m.products[product].id&&x.idempotency_key===m.attempts[name]&&x.status==='pending'&&x.decided_at===null&&Number.isFinite(Date.parse(x.created_at)),'fixture_identity_mismatch');
 }
 return canonical(inv);
}
export function f03Requests(m){
 const reads=[M,P,R].flatMap((table,i)=>['*',i===0?'user_id':'id'].map(select=>({table,method:'GET',query:`select=${select}&${i===0?'user_id':'id'}=eq.${i===0?m.users.A.id:i===1?m.products.P_A.id:m.requests.R_A.id}`})));
 const product={title:'T034 P_A',description:'Publicación sintética de comprobación',category:'Prueba',price_amount:'1.23',condition_description:'Prueba sintética'};
 const targets=[[M,{user_id:m.users.E.id,enabled:true},`user_id=eq.${m.users.A.id}`,{enabled:true}],
 [P,product,`id=eq.${m.products.P_A.id}`,{title:'Denied'}],
 [R,{product_id:m.products.P_A.id,idempotency_key:randomUUID()},`id=eq.${m.requests.R_A.id}`,{status:'accepted'}],
 [V,product,`id=eq.${m.products.P_A.id}`,{title:'Denied'}]];
 return [...reads,...targets.flatMap(([table,body,query,patch])=>['POST','PATCH','DELETE'].map(method=>({table,method,query:method==='POST'?'':query,...(method==='DELETE'?{}:{body:method==='POST'?body:patch}),guardMarker:table===V})))];
}
export async function executeFlow({manifest:m,candidate,io}){
 const report={category:'stopped',stage:'preflight',candidateInstalled:false,hookConfigured:false,reloadNotified:false,F03:'not_run',httpChecksPassed:0,dataUnchanged:null,rollback:'not_needed',historicalRunUnchanged:null};
 let activationAttempted=false,baseline,metadata;
 const context=async initial=>{await io.local();const x=await io.read('context',PREFLIGHT_SQL);requireSafe(x.current_user==='postgres'&&x.session_user==='postgres'&&x.database==='postgres'&&x.tls===true&&x.unfiltered_visibility===true&&x.expected_view===true&&x.roles_exist===true&&x.can_create===true&&x.language_usage===true&&x.role_default_authority===true&&(!initial||x.namespace_absent===true),'preflight_mismatch');};
 const state=()=>io.read('configuration',CONFIG_STATUS_SQL);
 const snapshot=async()=>{const inv=(await io.read('inventory',inventorySql(m))).inventory;return validateInventory(m,inv);};
 const unchanged=async()=>{report.dataUnchanged=null;await context(false);requireSafe((await io.read('metadata',METADATA_SQL)).fingerprint===metadata,'metadata_changed');const value=await snapshot();requireSafe(value===baseline,'data_changed');report.dataUnchanged=true;};
 try{
  requireSafe(hash(candidate)===CANDIDATE_HASH,'candidate_hash_mismatch');await context(true);const cfg=await state();requireSafe(cfg.entries===0,'existing_hook');
  metadata=(await io.read('metadata',METADATA_SQL)).fingerprint;requireSafe(/^[a-f0-9]{64}$/.test(metadata),'metadata_invalid');baseline=await snapshot();
  report.stage='installation';await io.local();report.candidateInstalled='uncertain';await io.write('install',candidate);report.candidateInstalled='metadata_pending';
  const acl=await io.read('installation_metadata',installationCheckSql(candidate));requireSafe(['function_matches','api_acl_matches','no_extra_function_acl','no_extra_schema_acl'].every(k=>acl[k]===true),'installation_verification_failed');report.candidateInstalled=true;await unchanged();
  report.stage='activation';requireSafe((await state()).entries===0,'existing_hook');await io.local();activationAttempted=true;await io.write('activate',ACTIVATE_SQL);report.reloadNotified=true;
  const own=await state();requireSafe(own.entries===1&&own.own_entries===1,'configuration_mismatch');report.hookConfigured=true;await unchanged();
  report.stage='F03';report.F03='running';
  for(const request of f03Requests(m)){
   await io.local();let response,error;
   try{response=await io.http(request);}catch(e){error=e;}
   await unchanged();
   if(error)throw error;
   requireSafe([401,403].includes(response.status),'F03_http_failed');
   if(request.guardMarker)requireSafe(response.code==='42501'&&response.message===MARKER,'F03_guard_not_observed');
   report.httpChecksPassed++;
  }
  await unchanged();await io.local();report.historicalRunUnchanged=true;report.F03='passed';report.stage='completed';report.category='activation_F03_completed';return report;
 }catch(error){
  if(report.F03==='running')report.F03='failed';
  report.category=error?.category??'execution_failed';
  if(error?.diagnostic){
   const d=error.diagnostic;
   report.diagnostic={exitCode:Number.isSafeInteger(d.exitCode)&&d.exitCode>=0&&d.exitCode<=4294967295?d.exitCode:null,
    processCode:['ENOENT','EACCES','EPERM','EINVAL','ETIMEDOUT','ENOBUFS'].includes(d.processCode)?d.processCode:null,
    sqlstate:typeof d.sqlstate==='string'&&/^(?:08|22|23|25|28|40|42|53|54|55|57|58|F0|HV|P0|XX)[A-Z0-9]{3}$/.test(d.sqlstate)?d.sqlstate:null,
    signal:['SIGTERM','SIGKILL','SIGABRT','SIGINT'].includes(d.signal)?d.signal:null};
  }
  if(['data_changed','inventory_mismatch','fixture_identity_mismatch'].includes(report.category))report.dataUnchanged=false;
  try{await io.local();report.historicalRunUnchanged=true;}catch{report.historicalRunUnchanged=false;}
  if(activationAttempted){
   try{
    await io.local();const current=await state();
    if(current.entries===0){report.rollback='not_needed_configuration_absent';report.hookConfigured=false;}
    else if(current.entries===1&&current.own_entries===1){
     report.rollback='attempted';await io.write('rollback',ROLLBACK_SQL);const after=await state();requireSafe(after.entries===0,'rollback_unconfirmed');report.rollback='verified_catalog';report.hookConfigured=false;report.reloadNotified=true;
    }else {report.rollback='blocked_configuration_changed';report.hookConfigured=null;}
   }catch{report.rollback='unconfirmed';report.hookConfigured=null;}
  }
  return report;
 }
}
