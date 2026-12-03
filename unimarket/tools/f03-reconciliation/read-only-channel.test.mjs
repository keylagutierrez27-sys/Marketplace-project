import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildReconciliationQueries} from '../f03-activation/reconciliation-queries.mjs';
import {buildExplicitConnection} from '../explicit-db-channel/connection-profile.mjs';
import {createReadOnlyChannel,collectReconciliation,QUERY_NAMES} from './read-only-channel.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const bundle=buildReconciliationQueries(readFileSync(path.join(ROOT,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql')));
const workspace='C:/synthetic/reconciliation',password='SYNTHETIC_ONLY_RECONCILIATION_!123';
const connection=buildExplicitConnection({target:'development',projectRef:'a'.repeat(20),host:`db.${'a'.repeat(20)}.supabase.co`,port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/public.crt',caSha256:'b'.repeat(64)},workspace);
function transport(result={status:0,stdout:'[{"ok":true}]',stderr:''}){
 const calls=[];let local=0;
 const channel=createReadOnlyChannel({program:'SIMULATED_CLI',connection,workspace,bundle,password,beforeRead:async()=>{local++;},
 parent:{PATH:'synthetic',PGHOST:'forbidden',PGSERVICE:'forbidden',NODE_OPTIONS:'forbidden',SUPABASE_ACCESS_TOKEN:'forbidden'},
 run:(program,args,options)=>{calls.push({program,args,options});return result;}});
 return {channel,calls,local:()=>local};
}
test('all names select only fixed SQL, stdin, one command and forced readonly TLS environment',async()=>{
 const h=transport();
 for(const name of QUERY_NAMES){assert.deepEqual(await h.channel.query(name),{ok:true});const c=h.calls.at(-1);
  assert.deepEqual(c.args,['db','query',`--remote=${connection.url}`,'--workdir',workspace,'--read-only','--output-format','json']);
  assert.equal(c.options.input,bundle.queries[name]);assert.equal(c.options.env.PGPASSWORD,password);assert.equal(c.options.env.PGSSLMODE,'verify-full');assert.equal(c.options.env.PGSSLROOTCERT,'C:/synthetic/public.crt');assert.equal(c.options.env.SUPABASE_TELEMETRY_DISABLED,'1');
  for(const key of ['PGHOST','PGSERVICE','NODE_OPTIONS','SUPABASE_ACCESS_TOKEN'])assert.equal(c.options.env[key],undefined);
  assert.ok(!JSON.stringify(c.args).includes(password));
 }
 assert.equal(h.calls.length,5);assert.equal(h.local(),5);h.channel.dispose();assert.deepEqual(h.calls[0].options.env,{});
});
for(const name of ['install','activate','rollback','F03','cleanup','db push','SELECT 1;','hookSettings; NOTIFY pgrst'])test(`reject unapproved operation ${name} before any process`,async()=>{
 const h=transport();await assert.rejects(h.channel.query(name),/query_not_allowed/);assert.equal(h.calls.length,0);assert.equal(h.local(),0);h.channel.dispose();
});
for(const stdout of [password,encodeURIComponent(password)])test('secret in CLI output is rejected without forwarding original response',async()=>{
 const h=transport({status:1,stdout,stderr:''});await assert.rejects(h.channel.query('hookSettings'),e=>e.category==='secret_detected'&&!e.message.includes(stdout));h.channel.dispose();
});
test('error category only, no retry or downgrade',async()=>{
 const h=transport({status:1,stdout:'',stderr:'42501 permission denied PRIVATE_DETAILS'});await assert.rejects(h.channel.query('hookSettings'),e=>e.category==='permissions'&&!e.message.includes('PRIVATE_DETAILS'));assert.equal(h.calls.length,1);h.channel.dispose();
});
function rows(present=true){
 const api=['anon','authenticated','service_role'];
 return {
 identityAndHistoryMetadata:{current_user:'postgres',session_user:'postgres',database_matches:true,tls:true,authenticator_exists:true,history_exists:true,history_is_table:true,history_select:true,history_rls_active:false,history_version_supported:true},
 historyVersion:{candidate_version_entries:0},
 candidateObjectsAndDefinition:{namespace_exists:present,named_routine_count:present?1:0,exact_function_count:present?1:0,schema_owner:present?'postgres':null,function_owner:present?'postgres':null,security_invoker:present?true:null,returns_void:present?true:null,language_matches:present?true:null,search_path_matches:present?true:null,body_matches_candidate:present?true:null,normalized_definition_sha256:present?'c'.repeat(64):null,schema_routine_count:present?1:0,schema_relation_count:0},
 objectPrivileges:{namespace_exists:present,function_exists:present,schema_acl_uses_default:present?false:null,function_acl_uses_default:present?false:null,
 object_acl:present?api.flatMap(grantee=>[{object_kind:'schema',grantee,privilege:'USAGE',grantable:false},{object_kind:'function',grantee,privilege:'EXECUTE',grantable:false}]):[],
 api_effective_permissions:api.map(role=>({role,role_exists:true,schema_usage:present?true:null,schema_create:present?false:null,function_execute:present?true:null}))},
 hookSettings:{configured_key_entries:0,candidate_hook_entries:0,settings:[]}
 };
}
async function collect(data){const names=[];const result=await collectReconciliation({query:async name=>{names.push(name);return structuredClone(data[name]);}});return {result,names};}
test('matching installed objects are inspected independently of empty hook configuration and absent history entry',async()=>{
 const {result,names}=await collect(rows());assert.deepEqual(names,QUERY_NAMES);assert.equal(result.candidateObjectsMatch,true);assert.equal(result.installationAssessment,'objects_match_candidate');assert.equal(result.history.candidateVersionEntries,0);assert.equal(result.historyDoesNotProveFileHash,true);assert.equal(result.hookStillUnconfiguredInCatalog,true);assert.equal(result.applicationEnabled,false);assert.equal(result.F03Executed,false);
});
test('absent objects keep absent privileges null; not a false approved installation',async()=>{
 const {result}=await collect(rows(false));assert.equal(result.installationAssessment,'objects_absent');assert.equal(result.candidateObjectsMatch,false);assert.equal(result.acl.api_effective_permissions[0].function_execute,null);
});
for(const key of ['history_exists','history_is_table','history_select','history_version_supported','history_rls_active'])test(`history count skipped when ${key} cannot establish safe visibility`,async()=>{
 const data=rows();data.identityAndHistoryMetadata[key]=key==='history_rls_active'?true:false;
 const {result,names}=await collect(data);assert.ok(!names.includes('historyVersion'));assert.equal(result.history.candidateVersionEntries,null);
});
for(const key of ['database_matches','tls','authenticator_exists'])test(`bad ${key} stops before remaining queries`,async()=>{
 const data=rows(),names=[];data.identityAndHistoryMetadata[key]=false;
 await assert.rejects(collectReconciliation({query:async name=>{names.push(name);return data[name];}}),/reconciliation_context_mismatch/);assert.deepEqual(names,['identityAndHistoryMetadata']);
});
test('foreign definition/owner or unexpected ACL is a discrepancy, never a corrective action',async()=>{
 const data=rows();data.candidateObjectsAndDefinition.function_owner='other_role';data.candidateObjectsAndDefinition.body_matches_candidate=false;
 data.objectPrivileges.object_acl.push({object_kind:'function',grantee:'PUBLIC',privilege:'EXECUTE',grantable:false});
 const {result,names}=await collect(data);assert.equal(result.installationAssessment,'discrepancy');assert.equal(names.length,5);assert.equal(result.hookInvoked,false);
});
test('new hook key is reported, not removed, replaced or reloaded',async()=>{
 const data=rows();data.hookSettings={configured_key_entries:1,candidate_hook_entries:1,settings:[{scope:'role_database',has_function_name:true,matches_candidate:true}]};
 const {result}=await collect(data);assert.equal(result.hookStillUnconfiguredInCatalog,false);assert.equal(result.hook.configured_key_entries,1);
});
test('unapproved data/URLs/extra fields in response cannot enter output',async()=>{
 const data=rows();data.candidateObjectsAndDefinition.function_owner='PRIVATE_OWNER';await assert.rejects(collect(data),/reconciliation_response_invalid/);
 const other=rows();other.objectPrivileges.object_acl[0].token='PRIVATE_TOKEN';await assert.rejects(collect(other),/reconciliation_response_invalid/);
});
test('transitive Node/PowerShell dependencies exclude all mutable execution routes and network APIs except fixed readonly CLI transport',()=>{
 const visited=new Set();
 function walk(file){if(visited.has(file))return;visited.add(file);const source=readFileSync(file,'utf8');
  assert.doesNotMatch(source,/from\s*['"][^'"]*(?:flow\.mjs|config-sql\.mjs|cli-transport\.mjs|phased|journal|transport\.mjs)|\bfetch\(|writeFile|unlink|rename\(|--yes|--debug|--dry-run/);
  for(const m of source.matchAll(/from\s*['"](\.[^'"]+)['"]/g))walk(path.resolve(path.dirname(file),m[1]));
 }
 walk(path.join(ROOT,'tools/f03-reconciliation/run.mjs'));
 const ps=readFileSync(path.join(ROOT,'scripts/reconcile-hook-readonly-manual.ps1'),'utf8');
 assert.match(ps,/param\(\[switch\]\$CheckOnly,\[switch\]\$ReadOnly\)/);assert.match(ps,/Read-Host \$Prompt -AsSecureString/);
 assert.doesNotMatch(ps,/apply-mvp|activate-hook-f03|Invoke-ExplicitLocalCli|ReadOnly.*\$Mode|Copy-Item/);
 assert.match(ps,/\^unimarket-hook-reconcile-/);assert.match(ps,/Remove-Item -LiteralPath \$target/);
});
test('pinned installed CLI read-only path wraps SQL in BEGIN READ ONLY and ROLLBACK; static inspection only',()=>{
 const bytes=readFileSync(path.join(ROOT,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa');
 const start=bytes.indexOf(Buffer.from('oWo=(e,n)=>'));assert.ok(start>=0);
 const wrapper=bytes.subarray(start,start+350).toString();assert.match(wrapper,/queryRaw\("BEGIN READ ONLY"\)/);assert.match(wrapper,/queryRaw\("ROLLBACK"\)/);
});
