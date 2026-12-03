import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSqlTransport} from './cli-transport.mjs';
import {buildExplicitConnection} from '../explicit-db-channel/connection-profile.mjs';
const password='SYNTHETIC_ONLY_password_!123',key='sb_publishable_SYNTHETIC_ONLY_123';
const workspace='C:/synthetic/work';
const connection=buildExplicitConnection({target:'development',projectRef:'a'.repeat(20),host:`db.${'a'.repeat(20)}.supabase.co`,port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:'C:/synthetic/public.crt',caSha256:'b'.repeat(64)},workspace);
function make(result={status:0,stdout:'[{"ok":true}]',stderr:''}){
 const calls=[];let attempts=0;
 const transport=createSqlTransport({program:'synthetic-cli',connection,workspace,password,key,local:async()=>{},onAttempt:()=>attempts++,scanFiles:async()=>{},
 parentEnvironment:{PATH:'synthetic',PGHOST:'forbidden',PGSERVICE:'forbidden',PGPASSWORD:'forbidden',NODE_OPTIONS:'forbidden',HTTPS_PROXY:'forbidden'},
 run:(program,args,options)=>{calls.push({program,args,options});return result;}});
 return {transport,calls,attempts:()=>attempts};
}
test('same explicit TLS/CA/host and child-only password, no fallback or privileged API key',async()=>{
 const h=make();assert.deepEqual(await h.transport.invoke('SELECT true AS ok;',true),{ok:true});
 const c=h.calls[0];assert.deepEqual(c.args.slice(0,2),['db','query']);assert.ok(c.args.includes('--read-only'));assert.ok(!c.args.includes('--yes'));
 assert.ok(c.args.includes(`--remote=${connection.url}`));assert.equal(c.options.env.PGPASSWORD,password);
 assert.equal(c.options.env.PGSSLMODE,'verify-full');assert.equal(c.options.env.PGSSLROOTCERT,'C:/synthetic/public.crt');assert.equal(c.options.env.SUPABASE_TELEMETRY_DISABLED,'1');
 for(const n of ['PGHOST','PGSERVICE','NODE_OPTIONS','HTTPS_PROXY','F03_PUBLISHABLE_KEY'])assert.equal(c.options.env[n],undefined);
 assert.ok(!JSON.stringify(c.args).includes(password));assert.ok(!JSON.stringify(c.args).includes(key));assert.equal(c.options.input,'SELECT true AS ok;');assert.equal(h.attempts(),1);
 h.transport.dispose();assert.deepEqual(c.options.env,{});
});
test('CLI transport rejects every mutation before process creation; installation goes through psql only',async()=>{
 const h=make();await assert.rejects(h.transport.invoke('SYNTHETIC_SQL_ONLY',false),/cli_mutation_not_allowed/);
 assert.equal(h.calls.length,0);assert.equal(h.attempts(),0);h.transport.dispose();
});
for(const text of [password,encodeURIComponent(password),key])test('secret output is rejected without forwarding it',async()=>{
 const h=make({status:1,stdout:text,stderr:''});await assert.rejects(h.transport.invoke('SELECT 1;',true),e=>e.category==='secret_detected'&&!e.message.includes(text));h.transport.dispose();
});
for(const [stderr,category]of [['42501 permission denied','permissions'],['55000 baseline changed','baseline_changed'],['28P01 password authentication failed','authentication'],['certificate hostname mismatch','tls_failure'],['unrecognized provider detail','cli_failed']])test(`safe failure category ${category}, no retries`,async()=>{
 const h=make({status:1,stdout:'',stderr});await assert.rejects(h.transport.invoke('SELECT 1;',true),e=>e.category===category&&!e.message.includes(stderr));assert.equal(h.calls.length,1);h.transport.dispose();
});
test('invalid JSON is rejected',async()=>{const h=make({status:0,stdout:'not JSON',stderr:''});await assert.rejects(h.transport.invoke('SELECT 1;',true),/invalid_response/);h.transport.dispose();});
test('timeout is reported once and never falls back',async()=>{const h=make({status:null,error:{code:'ETIMEDOUT'},stdout:'',stderr:''});await assert.rejects(h.transport.invoke('SELECT 1;',true),/cli_timeout/);assert.equal(h.calls.length,1);h.transport.dispose();});
