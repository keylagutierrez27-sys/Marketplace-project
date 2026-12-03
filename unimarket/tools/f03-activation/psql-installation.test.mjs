import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPsqlInstallationPlan,createPsqlInstaller,INSTALLATION_CANDIDATE_HASH,TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED} from './psql-installation.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const bytes=readFileSync(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const binary=Buffer.from('SYNTHETIC_NOT_AN_EXECUTABLE_PSQL_17_12');
const client={path:'C:/synthetic/psql.exe',sha256:sha(binary),version:'17.12'};
const profile={target:'development',projectRef:'a'.repeat(20),host:`db.${'a'.repeat(20)}.supabase.co`,port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/public ca.crt',caSha256:'b'.repeat(64)};
const workspace='C:/synthetic/work',password='SYNTHETIC_ONLY_PSQL_PASSWORD_!123';
const input=()=>({profile:{...profile},workspace,client:{...client},candidateBytes:Buffer.from(bytes)});
function fake(options={}){
 const calls=[];let attempts=0,localChecks=0;
 const installer=createPsqlInstaller({profile:{...profile},workspace,client:{...client},password,enabled:options.enabled??true,
  local:async()=>{localChecks++;if(options.localFailure)throw Object.assign(new Error('not printed'),{category:'checkpoint_changed'});},
  checkCa:async()=>{if(options.caFailure)throw Object.assign(new Error('not printed'),{category:'ca_hash_mismatch'});},
  binaryReader:async()=>{if(options.missingBinary)throw new Error('PRIVATE_PATH');return options.badBinary?Buffer.from('other'):binary;},
  assertNoPassfile:async()=>{if(options.passfileExists)throw Object.assign(new Error('not printed'),{category:'credential_fallback_file_present'});},
  scanFiles:async()=>{if(options.scanFailure)throw new Error('PRIVATE_WORKSPACE_PATH');},onAttempt:()=>attempts++,
  parent:{PATH:'synthetic',PGHOST:'forbidden',PGSERVICE:'forbidden',PGOPTIONS:'forbidden',PGPASSWORD:'forbidden',NODE_OPTIONS:'forbidden',HTTPS_PROXY:'forbidden'},
  run:(program,args,opts)=>{calls.push({program,args,opts,envSnapshot:{...opts.env}});if(options.throwSpawn)throw Object.assign(new Error('PRIVATE_SPAWN_MESSAGE'),{code:'EINVAL'});return options.result??{status:0,stdout:'',stderr:''};}});
 return {installer,calls,attempts:()=>attempts,localChecks:()=>localChecks};
}
test('one immutable file, one session/process and its original explicit transaction only',()=>{
 const x=input(),plan=buildPsqlInstallationPlan(x);
 assert.equal(sha(plan.input),INSTALLATION_CANDIDATE_HASH);assert.ok(plan.input.equals(bytes));assert.notEqual(plan.input,x.candidateBytes);
 assert.equal(plan.transactionCount,1);assert.equal(plan.processCount,1);assert.equal(plan.transactionSource,'candidate_explicit_begin_commit');
 assert.equal(plan.args.filter(s=>s.startsWith('--file=')).length,1);assert.ok(plan.args.includes('--file=-'));
 for(const flag of ['--no-psqlrc','--no-password','--quiet','--set=ON_ERROR_STOP=1','--set=ON_ERROR_ROLLBACK=off','--set=VERBOSITY=sqlstate'])assert.ok(plan.args.includes(flag));
 for(const flag of ['--single-transaction','-1','-c','--command','--yes','--echo-all','--echo-errors'])assert.ok(!plan.args.includes(flag));
 assert.equal(plan.args.some(a=>/\b(?:BEGIN|COMMIT|CREATE)\b/.test(a)),false);
});
test('same explicit destination and full TLS/CA, password absent from public plan and fallback disabled',()=>{
 const plan=buildPsqlInstallationPlan(input()),url=new URL(plan.args.find(x=>x.startsWith('--dbname=')).slice(9));
 assert.equal(url.username,'postgres');assert.equal(url.password,'');assert.equal(url.hostname,profile.host);assert.equal(url.port,'5432');assert.equal(url.pathname,'/postgres');
 assert.equal(url.searchParams.get('sslmode'),'verify-full');assert.equal(url.searchParams.get('sslrootcert'),profile.caPath);assert.equal(url.searchParams.get('passfile'),plan.env.PGPASSFILE);
 assert.equal(plan.env.PGSSLMODE,'verify-full');assert.equal(plan.env.PGSSLROOTCERT,profile.caPath);assert.equal(plan.env.PGCLIENTENCODING,'UTF8');assert.equal(Object.hasOwn(plan.env,'PGPASSWORD'),false);
 assert.ok(!JSON.stringify(plan).includes(password));
});
test('Linux lab target retains POSIX passfile and null history on a Windows plan-export host',()=>{
 const plan=buildPsqlInstallationPlan({profile:{target:'local-lab',projectRef:'',host:'localhost',port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'/lab/ca.pem',caSha256:'b'.repeat(64)},workspace:'/lab/work',client:{path:'/usr/lib/postgresql/17/bin/psql',sha256:sha(binary),version:'17.12'},candidateBytes:bytes});
 assert.equal(plan.env.PGPASSFILE,'/lab/work/pgpass-disabled');assert.equal(plan.env.PSQL_HISTORY,'/dev/null');
 assert.equal(new URL(plan.args.find(x=>x.startsWith('--dbname=')).slice(9)).searchParams.get('passfile'),'/lab/work/pgpass-disabled');
});
for(const [key,value]of [['tlsMode','require'],['host','wrong.invalid'],['port',6543],['database','other'],['user','service_role']])test(`reject connection override ${key}`,()=>{
 const x=input();x.profile[key]=value;assert.throws(()=>buildPsqlInstallationPlan(x));
});
test('binary path/hash/version must be explicit; never PATH discovery or default client',()=>{
 for(const change of [{path:'psql'},{path:'C:/synthetic/other.exe'},{version:'18.0'},{sha256:'invalid'}]){
  const x=input();Object.assign(x.client,change);assert.throws(()=>buildPsqlInstallationPlan(x),/psql_client_invalid/);
 }
});
test('changed file or free SQL options rejected before any process',()=>{
 assert.throws(()=>buildPsqlInstallationPlan({...input(),candidateBytes:Buffer.concat([bytes,Buffer.from(' ')])}),/candidate_hash_mismatch/);
 assert.throws(()=>buildPsqlInstallationPlan({...input(),sql:'SELECT 1;'}),/unsupported_configuration/);
});
test('one successful simulated psql invocation gets exact bytes and child-only password; no SQL/output returned',async()=>{
 const h=fake(),r=await h.installer.install(bytes);assert.equal(h.calls.length,1);assert.equal(h.attempts(),1);
 const c=h.calls[0];assert.ok(c.opts.input.equals(bytes));assert.equal(c.envSnapshot.PGPASSWORD,password);assert.equal(c.opts.shell,false);assert.equal(c.opts.windowsHide,true);
 for(const key of ['PGHOST','PGSERVICE','PGOPTIONS','NODE_OPTIONS','HTTPS_PROXY'])assert.equal(c.envSnapshot[key],undefined);
 assert.ok(!c.args.join(' ').includes(password));assert.deepEqual(c.opts.env,{});
 assert.deepEqual(r,{category:'psql_client_completed',exitCode:0,transactionCount:1,metadataVerificationRequired:true});h.installer.dispose();
});
test('review gate is closed by default and stops before local checks or process',async()=>{
 assert.equal(TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED,false);const h=fake({enabled:false});await assert.rejects(h.installer.install(bytes),/transactional_installation_review_pending/);assert.equal(h.calls.length,0);assert.equal(h.localChecks(),0);
});
for(const option of ['localFailure','caFailure','missingBinary','badBinary','passfileExists'])test(`${option} stops before attempting a client, without fallback`,async()=>{
 const h=fake({[option]:true});await assert.rejects(h.installer.install(bytes));assert.equal(h.calls.length,0);assert.equal(h.attempts(),0);
});
test('SQL failure preserves only sanitized exit/SQLSTATE, never retries or issues another COMMIT/cleanup',async()=>{
 const h=fake({result:{status:3,stdout:'',stderr:'psql:<stdin>:9: ERROR:  42501\n'}});
 await assert.rejects(h.installer.install(bytes),e=>{assert.equal(e.category,'psql_script_failed');assert.deepEqual(e.diagnostic,{exitCode:3,processCode:null,sqlstate:'42501',signal:null});assert.ok(!JSON.stringify(e).includes('<stdin>'));return true;});
 assert.equal(h.calls.length,1);assert.ok(h.calls[0].opts.input.equals(bytes));assert.ok(h.calls[0].args.includes('--set=ON_ERROR_STOP=1'));assert.deepEqual(h.calls[0].opts.env,{});
 assert.deepEqual(Object.keys(h.installer),['install','dispose']);
});
for(const [form,encode]of [['text',value=>value],['Buffer',value=>Buffer.from(value,'utf8')]]){
 test(`${form} success output stays private and does not break diagnostic handling`,async()=>{
  const h=fake({result:{status:0,stdout:encode('PRIVATE_SUCCESS_OUTPUT'),stderr:encode('PRIVATE_WARNING_OUTPUT')}});
  const result=await h.installer.install(bytes);
  assert.deepEqual(result,{category:'psql_client_completed',exitCode:0,transactionCount:1,metadataVerificationRequired:true});
  assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].opts.env,{});
 });
 test(`${form} failure extracts only allowed SQLSTATE and exit, never the full message`,async()=>{
  const h=fake({result:{status:3,stdout:encode('PRIVATE_QUERY_OUTPUT'),stderr:encode('PRIVATE_FILE: ERROR:  42501\nPRIVATE_ERROR_MESSAGE\n')}});
  await assert.rejects(h.installer.install(bytes),e=>{
   assert.equal(e.category,'psql_script_failed');
   assert.deepEqual(e.diagnostic,{exitCode:3,processCode:null,sqlstate:'42501',signal:null});
   assert.ok(!JSON.stringify(e).includes('PRIVATE_'));assert.ok(!e.message.includes('PRIVATE_'));return true;
  });
  assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].opts.env,{});
 });
 test(`${form} unknown SQLSTATE is not forwarded or inferred from message`,async()=>{
  const h=fake({result:{status:3,stdout:encode(''),stderr:encode('ERROR:  ZZ999\nPRIVATE_ERROR_MESSAGE')}});
  await assert.rejects(h.installer.install(bytes),e=>e.category==='psql_script_failed'&&e.diagnostic.sqlstate===null&&!JSON.stringify(e).includes('PRIVATE_'));
 });
 for(const stream of ['stdout','stderr'])test(`${form} ${stream} containing a secret is rejected before producing a diagnostic`,async()=>{
  for(const value of [password,encodeURIComponent(password)]){
   const h=fake({result:{status:3,stdout:encode(''),stderr:encode('ERROR:  42501\n'),[stream]:encode(value)}});
   await assert.rejects(h.installer.install(bytes),e=>e.category==='secret_detected'&&e.diagnostic===undefined&&!JSON.stringify(e).includes(value)&&!e.message.includes(value));
   assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].opts.env,{});
  }
 });
}
test('Buffer timeout output preserves sanitized process code and clears child environment',async()=>{
 const h=fake({result:{status:null,error:{code:'ETIMEDOUT',message:'PRIVATE_TIMEOUT'},signal:'SIGTERM',stdout:Buffer.alloc(0),stderr:Buffer.from('PRIVATE_TIMEOUT_OUTPUT')}});
 await assert.rejects(h.installer.install(bytes),e=>{
  assert.equal(e.category,'psql_timeout');assert.deepEqual(e.diagnostic,{exitCode:null,processCode:'ETIMEDOUT',sqlstate:null,signal:'SIGTERM'});
  assert.ok(!JSON.stringify(e).includes('PRIVATE_'));return true;
 });
 assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].opts.env,{});
});
test('null output is accepted, unexpected output objects fail closed without stringifying them',async()=>{
 const h=fake({result:{status:2,stdout:null,stderr:null}});
 await assert.rejects(h.installer.install(bytes),e=>e.category==='psql_connection_failed'&&e.diagnostic.sqlstate===null);
 let coerced=false;
 const bad=fake({result:{status:0,stdout:{toString(){coerced=true;return 'PRIVATE_OUTPUT';}},stderr:Buffer.alloc(0)}});
 await assert.rejects(bad.installer.install(bytes),e=>e.category==='psql_process_failed'&&!JSON.stringify(e).includes('PRIVATE_'));
 assert.equal(coerced,false);assert.deepEqual(bad.calls[0].opts.env,{});
});
for(const result of [{status:2,stdout:'',stderr:'PRIVATE_CONNECTION_DETAILS'},
 {status:null,error:{code:'ETIMEDOUT',message:'PRIVATE_TIMEOUT'},signal:'SIGTERM',stdout:'',stderr:''},
 {status:null,error:{code:'ENOENT',message:'PRIVATE_PATH'},stdout:'',stderr:''}])test('connection loss/timeout/process failure stays uncertain, with one attempt and no raw details',async()=>{
 const h=fake({result});await assert.rejects(h.installer.install(bytes),e=>{assert.ok(e.diagnostic);assert.ok(!JSON.stringify(e).includes('PRIVATE_'));return true;});assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].opts.env,{});
});
for(const text of [password,encodeURIComponent(password)])test('secret in captured output is never forwarded',async()=>{
 const h=fake({result:{status:1,stdout:'',stderr:text}});await assert.rejects(h.installer.install(bytes),e=>e.category==='secret_detected'&&!JSON.stringify(e).includes(text));assert.deepEqual(h.calls[0].opts.env,{});
});
test('dispose prevents reuse and accidental second installation',async()=>{
 const h=fake();h.installer.dispose();await assert.rejects(h.installer.install(bytes),/psql_installer_disposed/);assert.equal(h.calls.length,0);
});
test('a success or failure consumes the one-shot instance; no second client process',async()=>{
 for(const result of [{status:0,stdout:'',stderr:''},{status:3,stdout:'',stderr:'ERROR:  42601\n'}]){
  const h=fake({result});try{await h.installer.install(bytes);}catch{}
  await assert.rejects(h.installer.install(bytes),/psql_installation_already_attempted/);assert.equal(h.calls.length,1);
 }
});
test('spawn throws and post-client guard failures keep safe stage information, no raw paths',async()=>{
 const a=fake({throwSpawn:true});await assert.rejects(a.installer.install(bytes),e=>e.category==='psql_process_failed'&&e.diagnostic.processCode==='EINVAL'&&!JSON.stringify(e).includes('PRIVATE_'));
 const b=fake({scanFailure:true});await assert.rejects(b.installer.install(bytes),e=>e.category==='psql_workspace_check_failed'&&e.diagnostic.exitCode===0&&!JSON.stringify(e).includes('PRIVATE_'));
 assert.equal(a.calls.length,1);assert.equal(b.calls.length,1);
});
test('runtime routes only installation to psql; activation/rollback remain unavailable; no CLI mutation fallback',()=>{
 const run=readFileSync(path.join(root,'tools/f03-activation/run.mjs'),'utf8');assert.match(run,/installer.install\(await readFile\(CANDIDATE\)\)/);
 assert.match(run,/requireSafe\(stage==='install','activation_channel_unreviewed'\)/);assert.doesNotMatch(run,/invoke\(sql,false\)/);
 const transport=readFileSync(path.join(root,'tools/f03-activation/cli-transport.mjs'),'utf8');assert.match(transport,/readOnly===true/);assert.doesNotMatch(transport,/--yes/);
 const src=readFileSync(path.join(root,'tools/f03-activation/psql-installation.mjs'),'utf8');assert.doesNotMatch(src,/writeFile|Copy-Item|\bfetch\(|\bexec\(|\.split\(['"];/);
});
