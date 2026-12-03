import {spawnSync} from 'node:child_process';
export const QUERY_NAMES=Object.freeze(['identityAndHistoryMetadata','historyVersion','candidateObjectsAndDefinition','objectPrivileges','hookSettings']);
export function stopped(category){throw Object.assign(new Error(category),{category});}
function assert(ok,category='reconciliation_response_invalid'){if(!ok)stopped(category);}
export function createReadOnlyChannel({program,connection,workspace,bundle,password,beforeRead,onAttempt=()=>{},run=spawnSync,parent=process.env}){
 const env={};for(const n of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT'])if(parent[n])env[n]=parent[n];
 for(const n of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[n]=workspace;
 Object.assign(env,connection.env,{PGPASSWORD:password});
 const safe=text=>assert(!text.includes(password)&&!text.includes(encodeURIComponent(password)),'secret_detected');
 return {async query(name){
  assert(QUERY_NAMES.includes(name)&&Object.hasOwn(bundle.queries,name),'query_not_allowed');
  await beforeRead();
  // No mode, raw SQL, extra argument or fallback supplied by the caller.
  const args=['db','query',`--remote=${connection.url}`,'--workdir',workspace,'--read-only','--output-format','json'];
  safe(args.join(' '));onAttempt();
  const r=run(program,args,{cwd:workspace,env,input:bundle.queries[name],encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:1024*1024});
  const out=r.stdout??'',err=r.stderr??'';safe(out);safe(err);
  if(r.error||r.status!==0){
   const text=out+'\n'+err;
   const category=r.error?.code==='ETIMEDOUT'?'read_timeout':/28P01|password authentication failed/i.test(text)?'authentication':
    /42501|permission denied/i.test(text)?'permissions':/certificate|hostname|TLS|SSL/i.test(text)?'tls_failure':'read_failed';
   stopped(category);
  }
  let rows;try{rows=JSON.parse(out);}catch{stopped('reconciliation_response_invalid');}
  assert(Array.isArray(rows)&&rows.length===1&&rows[0]&&typeof rows[0]==='object');return rows[0];
 },dispose(){for(const n of Object.keys(env))delete env[n];}};
}
const booleanFields=new Set(['database_matches','tls','authenticator_exists','history_exists','history_is_table','history_select','history_rls_active','history_version_supported',
 'namespace_exists','security_invoker','returns_void','language_matches','search_path_matches','body_matches_candidate','function_exists','schema_acl_uses_default','function_acl_uses_default',
 'grantable','role_exists','schema_usage','schema_create','function_execute','has_function_name','matches_candidate']);
const integerFields=new Set(['candidate_version_entries','named_routine_count','exact_function_count','schema_routine_count','schema_relation_count','configured_key_entries','candidate_hook_entries']);
const enums={current_user:['postgres'],session_user:['postgres'],schema_owner:['postgres','other_role'],function_owner:['postgres','other_role'],
 object_kind:['schema','function'],grantee:['PUBLIC','postgres','anon','authenticated','service_role','unimarket_public_reader','authenticator','other_role'],
 privilege:['USAGE','CREATE','EXECUTE'],role:['anon','authenticated','service_role'],scope:['global','database','role','role_database']};
const shapes={
 identityAndHistoryMetadata:['current_user','session_user','database_matches','tls','authenticator_exists','history_exists','history_is_table','history_select','history_rls_active','history_version_supported'],
 historyVersion:['candidate_version_entries'],
 candidateObjectsAndDefinition:['namespace_exists','named_routine_count','exact_function_count','schema_owner','function_owner','security_invoker','returns_void','language_matches','search_path_matches','body_matches_candidate','normalized_definition_sha256','schema_routine_count','schema_relation_count'],
 objectPrivileges:['namespace_exists','function_exists','schema_acl_uses_default','function_acl_uses_default','object_acl','api_effective_permissions'],
 hookSettings:['configured_key_entries','candidate_hook_entries','settings'],
 object_acl:['object_kind','grantee','privilege','grantable'],api_effective_permissions:['role','role_exists','schema_usage','schema_create','function_execute'],
 settings:['scope','has_function_name','matches_candidate']
};
function sanitize(row,shape){
 assert(row&&!Array.isArray(row)&&typeof row==='object');const fields=shapes[shape];
 assert(fields&&Object.keys(row).length===fields.length&&fields.every(k=>Object.hasOwn(row,k)));
 const result={};
 for(const k of fields){const v=row[k];
  if(v===null){assert(booleanFields.has(k)||['schema_owner','function_owner','normalized_definition_sha256'].includes(k));result[k]=null;continue;}
  if(booleanFields.has(k))assert(typeof v==='boolean');
  else if(integerFields.has(k))assert(Number.isSafeInteger(v)&&v>=0&&v<=1000000);
  else if(enums[k])assert(enums[k].includes(v));
  else if(k==='normalized_definition_sha256')assert(typeof v==='string'&&/^[a-f0-9]{64}$/.test(v));
  else if(['object_acl','api_effective_permissions','settings'].includes(k)){assert(Array.isArray(v)&&v.length<=256);result[k]=v.map(x=>sanitize(x,k));continue;}
  else stopped('reconciliation_response_invalid');
  result[k]=v;
 }
 return result;
}
export async function collectReconciliation(channel,onStage=()=>{}){
 const read=async name=>{onStage(name);return sanitize(await channel.query(name),name);};
 const identity=await read('identityAndHistoryMetadata');
 assert(identity.database_matches===true&&identity.tls===true&&identity.authenticator_exists===true,'reconciliation_context_mismatch');
 let history={status:'absent_or_not_observable',candidateVersionEntries:null};
 if(['history_exists','history_is_table','history_select','history_version_supported'].every(k=>identity[k]===true)&&identity.history_rls_active===false){
  history={status:'observed',candidateVersionEntries:(await read('historyVersion')).candidate_version_entries};
 }
 const objects=await read('candidateObjectsAndDefinition'),acl=await read('objectPrivileges'),hook=await read('hookSettings');
 const attributes=objects.namespace_exists&&objects.named_routine_count===1&&objects.exact_function_count===1&&objects.schema_routine_count===1&&objects.schema_relation_count===0&&
  objects.schema_owner==='postgres'&&objects.function_owner==='postgres'&&['security_invoker','returns_void','language_matches','search_path_matches','body_matches_candidate'].every(k=>objects[k]===true);
 const api=acl.api_effective_permissions;
 const apiMatch=api.length===3&&new Set(api.map(x=>x.role)).size===3&&api.every(x=>x.role_exists===true&&x.schema_usage===true&&x.schema_create===false&&x.function_execute===true);
 const directGrants=['anon','authenticated','service_role'].every(role=>acl.object_acl.some(x=>x.object_kind==='schema'&&x.grantee===role&&x.privilege==='USAGE'&&!x.grantable)&&
  acl.object_acl.some(x=>x.object_kind==='function'&&x.grantee===role&&x.privilege==='EXECUTE'&&!x.grantable));
 const aclMatch=acl.namespace_exists&&acl.function_exists&&apiMatch&&directGrants&&acl.object_acl.every(x=>['postgres','anon','authenticated','service_role'].includes(x.grantee)&&(!x.grantable||x.grantee==='postgres'));
 const matches=Boolean(attributes&&aclMatch);
 return {category:'hook_reconciliation_completed',exitCode:0,identity,history,objects,acl,hook,
  candidateObjectsMatch:matches,installationAssessment:matches?'objects_match_candidate':!objects.namespace_exists&&objects.exact_function_count===0?'objects_absent':'discrepancy',
  hookStillUnconfiguredInCatalog:hook.configured_key_entries===0,runtimeHook:'no observable',historyDoesNotProveFileHash:true,
  applicationEnabled:false,hookInvoked:false,F03Executed:false,remoteAttempted:true};
}
