import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {diagnosePublicCa,CA_FAILURE_CATEGORIES} from './ca-validation.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const NOW=Date.parse('2026-12-02T12:00:00Z');
const bytes=name=>readFileSync(path.join(root,'ca-fixtures',name));
const digest=raw=>createHash('sha256').update(raw).digest('hex');
function setup(name='valid-ca.pem'){
 const raw=bytes(name);let reads=0;
 return {input:{caPath:'C:/synthetic/local-public.crt',caSha256:digest(raw)},deps:{reader:async()=>{reads++;return raw;},now:()=>NOW},reads:()=>reads};
}
test('real synthetic CA parser, pin and validity succeed without exposing certificate metadata',async()=>{
 const x=setup(),r=await diagnosePublicCa(x.input,x.deps);
 assert.deepEqual(r,{category:'ca_valid',stage:'local_ca_validation',exitCode:0,hashMatches:true,certificateAuthority:true,withinValidity:true,remoteAttempted:false});
 assert.equal(x.reads(),1);assert.ok(!JSON.stringify(r).includes(x.input.caPath));assert.ok(!JSON.stringify(r).includes(x.input.caSha256));
});
for(const value of ['"C:/synthetic/local-public.crt"',"'C:/synthetic/local-public.crt'",'"C:/synthetic/local-public.crt'])test('quoted paths are rejected before reading any file',async()=>{
 const x=setup();const r=await diagnosePublicCa({...x.input,caPath:value},x.deps);assert.equal(r.category,'ca_path_quoted');assert.equal(x.reads(),0);
});
for(const value of ['', 'relative.crt',' C:/synthetic/local-public.crt','C:/synthetic/local-public.crt ','https://invalid.example/root.crt','\\\\server\\share\\root.crt','//server/share/root.crt','C:/synthetic/../root.crt','C:/synthetic/.env','C:/synthetic/!.env.example'])test('invalid/nonlocal path is rejected before reading files',async()=>{
 const x=setup();const r=await diagnosePublicCa({...x.input,caPath:value},x.deps);assert.equal(r.category,'ca_path_invalid');assert.equal(x.reads(),0);
});
test('unreadable file error never exposes its path or original message',async()=>{
 const x=setup();const r=await diagnosePublicCa(x.input,{...x.deps,reader:async()=>{throw new Error('PRIVATE_PATH_AND_DATA');}});
 assert.equal(r.category,'ca_path_unavailable');assert.ok(!JSON.stringify(r).includes('PRIVATE_PATH_AND_DATA'));
});
test('malformed SHA-256 stops before reading certificate',async()=>{
 const x=setup();assert.equal((await diagnosePublicCa({...x.input,caSha256:'not-a-hash'},x.deps)).category,'ca_hash_invalid');assert.equal(x.reads(),0);
});
test('different SHA-256 is distinct from malformed PEM or expiry',async()=>{
 const x=setup('expired-ca.pem');assert.equal((await diagnosePublicCa({...x.input,caSha256:'0'.repeat(64)},x.deps)).category,'ca_hash_mismatch');
});
for(const raw of [Buffer.from('not PEM'),Buffer.from('-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----\n'),Buffer.concat([bytes('valid-ca.pem'),bytes('valid-ca.pem')]),Buffer.concat([bytes('valid-ca.pem'),Buffer.from('PRIVATE KEY')])])test('invalid PEM/parser/chain/private-key marker is sanitized',async()=>{
 const x=setup();const r=await diagnosePublicCa({...x.input,caSha256:digest(raw)},{...x.deps,reader:async()=>raw});assert.equal(r.category,'ca_pem_invalid');assert.ok(!JSON.stringify(r).includes('BEGIN CERTIFICATE'));
});
for(const [name,category]of [['not-ca.pem','ca_not_valid'],['expired-ca.pem','ca_expired'],['future-ca.pem','ca_not_yet_valid']])test(`real parsed ${name} reports ${category}`,async()=>{
 const x=setup(name),r=await diagnosePublicCa(x.input,x.deps);assert.equal(r.category,category);assert.equal(r.exitCode,1);assert.equal(r.remoteAttempted,false);
});
test('invalid certificate dates are a separate safe category',async()=>{
 const x=setup();assert.equal((await diagnosePublicCa(x.input,{...x.deps,parse:()=>({ca:true,validFrom:'invalid',validTo:'invalid'})})).category,'ca_dates_invalid');
});
test('uppercase public extension/hash do not change the bytes or weaken validation',async()=>{
 const x=setup();const r=await diagnosePublicCa({...x.input,caPath:'C:/synthetic/ROOT.CRT',caSha256:x.input.caSha256.toUpperCase()},x.deps);assert.equal(r.category,'ca_valid');
});
test('runtime uses the very same validator and no old umbrella ca_invalid',()=>{
 const run=readFileSync(path.join(root,'run.mjs'),'utf8'),ps=readFileSync(path.join(root,'../../scripts/activate-hook-f03-manual.ps1'),'utf8');
 assert.match(run,/import \{validatePublicCa,CA_FAILURE_CATEGORIES\} from '.\/ca-validation.mjs'/);
 assert.equal((run.match(/await validatePublicCa\(profile\)/g)??[]).length,2);
 assert.match(ps,/Test-HookPublicCa -CaPath \$caPath -CaSha256 \$caHash/);assert.doesNotMatch(ps,/'ca_invalid'/);
});
test('isolated transitive dependency chain has no CLI, migration, fetch or SQL route',()=>{
 const entry=readFileSync(path.join(root,'check-ca.mjs'),'utf8'),core=readFileSync(path.join(root,'ca-validation.mjs'),'utf8');
 assert.doesNotMatch(entry+core,/import .*run\.mjs|child_process|\bfetch\(|buildExplicitConnection|executeFlow|createSqlTransport|db.query/);
 for(const cat of CA_FAILURE_CATEGORIES)assert.match(cat,/^ca_[a-z_]+$/);
});
