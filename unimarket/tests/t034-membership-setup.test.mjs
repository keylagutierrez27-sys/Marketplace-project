import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { main } from '../scripts/t034-rls-preflight.mjs';
import { MIGRATION_HASH } from '../scripts/t034/journal.mjs';
import { membershipSetupSql,membershipSetupVerificationSql } from '../scripts/t034/sql-editor-membership-setup.mjs';
function fixture(){return {version:1,run:randomUUID(),migrationHash:MIGRATION_HASH,phase:'preparation',outcome:'pending',pending:'members',
  users:Object.fromEntries(['A','B','C','D','E'].map(a=>[a,{id:randomUUID(),state:'created'}])),members:[],products:{},requests:{},attempts:{},
  unexpected:{members:[],products:[],requests:[]},checks:[],cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,'not_run']))};}
test('setup only inserts A-D exact UUIDs, never E or Auth',()=>{
  const m=fixture(),sql=membershipSetupSql(m),insert=sql.match(/insert into[^;]+;/g);
  assert.equal(insert.length,1);for(const a of ['A','B','C','D'])assert.ok(insert[0].includes(m.users[a].id));assert.ok(!insert[0].includes(m.users.E.id));
  assert.doesNotMatch(sql,/\b(grant|revoke|create|alter|drop|delete|truncate)\s/i);
});
test('session, identity, INSERT authority and business inventory guarded before insert',()=>{
  const sql=membershipSetupSql(fixture()),pos=sql.indexOf('insert into');
  for(const marker of ['T034_SESSION_MISMATCH','T034_SETUP_AUTHORITY_INSUFFICIENT','T034_SETUP_IDENTITY_MISMATCH','T034_SETUP_BUSINESS_ALREADY_EXISTS','T034_SETUP_MEMBERSHIP_MISMATCH'])assert.ok(sql.indexOf(marker)<pos);
  assert.match(sql,/has_table_privilege\(current_user,'public.unimarket_demo_members','INSERT'\)/);
  assert.ok(sql.indexOf('\ncommit;')>sql.indexOf('T034_SETUP_NOT_CONFIRMED'));
});
test('already verified four rows are a no-op; partial sets stop instead of silently merging',()=>{
  const sql=membershipSetupSql(fixture());assert.match(sql,/if member_count=0 then/);assert.match(sql,/elsif member_count<>4 then/);
  assert.match(sql,/T034_SETUP_PARTIAL_RECONCILIATION_REQUIRED/);assert.doesNotMatch(sql,/on conflict/i);
});
test('verification is read-only, exact scoped counts and complete visibility',()=>{
  const m=fixture(),sql=membershipSetupVerificationSql(m);assert.match(sql,/unfiltered_visibility/);assert.match(sql,/expected_enabled_members/);
  assert.doesNotMatch(sql,/\b(insert|update|delete|grant|revoke|create|alter)\s/i);for(const u of Object.values(m.users))assert.ok(sql.includes(u.id));
});
test('closed old run or uncertain accounts cannot generate future setup SQL',()=>{
  const m=fixture();m.outcome='aborted_clean';m.phase='completed';assert.throws(()=>membershipSetupSql(m),/setup_manifest_invalid/);
  const n=fixture();n.users.A.state='inflight';assert.throws(()=>membershipSetupSql(n));
});
test('direct new-run entry is blocked before journals, credentials use or network',async()=>{
  const ref='a'.repeat(20),original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('forbidden');};
  try{const result=await main({SUPABASE_URL:`https://${ref}.supabase.co`,SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',SUPABASE_ACCESS_TOKEN:'not-a-real-token',
    UNIMARKET_CONFIRMED_PROJECT_REF:ref,UNIMARKET_TARGET:'development',UNIMARKET_ENV_SOURCE:'process'});
    assert.equal(result.category,'sql_editor_plan_pending');assert.equal(result.manifestConserved,false);assert.equal(calls,0);
  }finally{globalThis.fetch=original;}
});
test('manual launcher CheckOnly reports review gate without prompts or network',()=>{
  const child=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/t034-manual.ps1','-CheckOnly'],{encoding:'utf8',cwd:new URL('../',import.meta.url),timeout:10000});
  assert.notEqual(child.status,0);assert.match(child.stdout,/sql_editor_plan_pending/);
});
