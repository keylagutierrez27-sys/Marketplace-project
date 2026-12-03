import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MIGRATION_HASH } from '../scripts/t034/journal.mjs';
import { reconcile, validatePartial, validateAccount, validateInventory, cleanupMembersSql, providerCode } from '../scripts/t034-reconcile.mjs';

function fixture() {
  return { version: 1, run: randomUUID(), targetHash: 'a'.repeat(64), migrationHash: MIGRATION_HASH, phase: 'preparation', outcome: 'failed', cleanup: 'not_started', pending: 'members',
    users: Object.fromEntries(['A','B','C','D','E'].map(a => [a,{ id:randomUUID(),state:'created' }])),
    members: [], products: {}, requests: {}, attempts: {}, unexpected: { members:[],products:[],requests:[] },
    cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,'not_run'])), checks:[] };
}
function account(m,a) {
  const email = `${a.toLowerCase()}.t034.${m.run}@example.com`, id=m.users[a].id;
  return {id,email,identities:[{provider:'email',user_id:id,identity_data:{email}}]};
}
function doubles(m, memberCount=4) {
  const log=[]; let members=['A','B','C','D'].slice(0,memberCount).map(a=>({user_id:m.users[a].id,enabled:true})); const deleted=new Set();
  const driver={async target(){log.push('target');},async account(id){log.push('read_account');return deleted.has(id)?null:account(m,Object.keys(m.users).find(a=>m.users[a].id===id));},
    async inventory(){log.push('inventory');return {members:structuredClone(members),products:0,requests:0};},
    async removeMembers(found){log.push('delete_members');assert.deepEqual(found,members);members=[];},
    async removeAccount(id){log.push('delete_account');deleted.add(id);} };
  const journal={async begin(){log.push('backup');},async progress(s){log.push(s);},async complete(){log.push('complete');}};
  return {driver,journal,log};
}
for (const count of [0,2,4]) test(`partial membership count ${count}: reads before writes, exact cleanup and final absence`,async()=>{
  const m=fixture(),d=doubles(m,count); const r=await reconcile(m,d.driver,d.journal);
  assert.equal(r.category,'aborted_clean');assert.equal(r.membershipsDeleted,count);
  assert.equal(d.log.slice(0,d.log.indexOf('backup')).filter(x=>x==='read_account').length,5);
  assert.equal(d.log.filter(x=>x==='delete_account').length,5);assert.equal(d.log.at(-1),'complete');
  assert.equal(m.outcome,'failed'); // persistence belongs only to verified journal completion
});
test('unexpected identity: no backup, delete or unlock',async()=>{
  const m=fixture(),d=doubles(m);d.driver.account=async()=>({...account(m,'A'),email:'foreign@example.com'});
  await assert.rejects(reconcile(m,d.driver,d.journal),/identity_mismatch/);assert.deepEqual(d.log,['target']);
});
for (const inventory of [{members:[],products:1,requests:0},{members:[],products:0,requests:1}]) test('unlisted business resources stop before deletion',async()=>{
  const m=fixture(),d=doubles(m);d.driver.inventory=async()=>inventory;
  await assert.rejects(reconcile(m,d.driver,d.journal),/inventory_mismatch/);assert.ok(!d.log.includes('backup'));
});
test('target mismatch stops without account reads or cleanup',async()=>{
  const m=fixture(),d=doubles(m);d.driver.target=async()=>{throw new Error('target_mismatch');};
  await assert.rejects(reconcile(m,d.driver,d.journal),/target_mismatch/);assert.equal(d.log.length,0);
});
test('delete failure preserves lock (completion never called)',async()=>{
  const m=fixture(),d=doubles(m);d.driver.removeAccount=async()=>{throw new Error('cleanup_partial');};
  await assert.rejects(reconcile(m,d.driver,d.journal),/cleanup_partial/);assert.ok(!d.log.includes('complete'));
});
test('backup failure prevents every remote mutation',async()=>{
  const m=fixture(),d=doubles(m);d.journal.begin=async()=>{throw new Error('backup_failed');};
  await assert.rejects(reconcile(m,d.driver,d.journal),/backup_failed/);
  assert.ok(!d.log.includes('delete_members'));assert.ok(!d.log.includes('delete_account'));assert.ok(!d.log.includes('complete'));
});
test('target revalidation fails before membership cleanup',async()=>{
  const m=fixture(),d=doubles(m);let calls=0;
  d.driver.target=async()=>{if(++calls===2)throw new Error('target_mismatch');};
  await assert.rejects(reconcile(m,d.driver,d.journal),/target_mismatch/);
  assert.ok(!d.log.includes('delete_members'));assert.ok(!d.log.includes('complete'));
});
test('membership mutation failure prevents Auth cleanup',async()=>{
  const m=fixture(),d=doubles(m);d.driver.removeMembers=async()=>{throw new Error('cleanup_partial');};
  await assert.rejects(reconcile(m,d.driver,d.journal),/cleanup_partial/);
  assert.ok(!d.log.includes('delete_account'));assert.ok(!d.log.includes('complete'));
});
test('unconfirmed absence stops cleanup and never completes',async()=>{
  const m=fixture(),d=doubles(m);d.driver.removeAccount=async()=>{};
  await assert.rejects(reconcile(m,d.driver,d.journal),/cleanup_partial/);assert.ok(!d.log.includes('complete'));
});
test('only exact expected memberships with enabled true accepted',()=>{
  const m=fixture();for(const row of [{user_id:m.users.E.id,enabled:true},{user_id:randomUUID(),enabled:true},{user_id:m.users.A.id,enabled:false}])
    assert.throws(()=>validateInventory(m,{members:[row],products:0,requests:0}),/inventory_mismatch/);
});
test('unexpected states cannot enter recovery',()=>{
  const m=fixture();m.users.A.state='inflight';assert.throws(()=>validatePartial(m),/manifest_invalid/);
});
test('synthetic email alone is insufficient: identities checked',()=>{
  const m=fixture(),u=account(m,'A');u.identities[0].provider='google';assert.throws(()=>validateAccount(m,'A',u),/identity_mismatch/);
});
test('cleanup SQL only deletes exact observed membership IDs, under dependency and set guards',()=>{
  const m=fixture(),s=cleanupMembersSql(m,[{user_id:m.users.A.id,enabled:true}]);
  assert.equal((s.match(/delete from/gi)||[]).length,1);assert.match(s,/delete from public.unimarket_demo_members where user_id in \('/);
  assert.ok(s.includes(m.users.A.id));assert.match(s,/lock table/);assert.match(s,/get diagnostics n=row_count/);
  assert.doesNotMatch(s,/delete from (auth|public.unimarket_products|public.unimarket_purchase_requests)/);
});
test('provider diagnostics discard arbitrary messages, tokens and codes',()=>{
  assert.equal(providerCode({code:'secret-value',message:'private',error:{code:'42501'}}),'42501');
  assert.equal(providerCode({message:'42601 private',code:'some-token'}),null);
  assert.equal(providerCode({error:{name:'HostedMutationConsentRequiredError'}}),'HostedMutationConsentRequiredError');
});
