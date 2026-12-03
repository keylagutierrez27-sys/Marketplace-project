import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MIGRATION_HASH } from '../scripts/t034/journal.mjs';
import { sqlEditorMemberships,sqlEditorVerifyMemberships } from '../scripts/t034/sql-editor-memberships.mjs';
function fixture(){return {version:1,run:randomUUID(),targetHash:'a'.repeat(64),migrationHash:MIGRATION_HASH,
  phase:'preparation',outcome:'failed',cleanup:'not_started',pending:'members',
  users:Object.fromEntries(['A','B','C','D','E'].map(a=>[a,{id:randomUUID(),state:'created'}])),members:[],products:{},requests:{},attempts:{},
  unexpected:{members:[],products:[],requests:[]},checks:[],cases:Object.fromEntries(Array.from({length:11},(_,i)=>[`F${String(i+1).padStart(2,'0')}`,'not_run']))};}
test('session, authority, identities and dependencies are checked before the only DELETE',()=>{
  const sql=sqlEditorMemberships(fixture());
  for(const marker of ['T034_SESSION_MISMATCH','T034_AUTHORITY_INSUFFICIENT','T034_SYNTHETIC_IDENTITY_MISMATCH','T034_BUSINESS_RESOURCES_FOUND','T034_UNEXPECTED_MEMBERSHIP','T034_UNEXPECTED_DEPENDENCY'])
    assert.ok(sql.indexOf(marker)<sql.indexOf('delete from public.unimarket_demo_members'));
});
test('only exact A-D IDs may be deleted; E is only checked',()=>{
  const m=fixture(),sql=sqlEditorMemberships(m),deletion=sql.match(/delete from[^;]+;/g);
  assert.equal(deletion.length,1);for(const a of ['A','B','C','D'])assert.ok(deletion[0].includes(m.users[a].id));
  assert.ok(!deletion[0].includes(m.users.E.id));assert.match(deletion[0],/where user_id in \(.+\) and enabled=true;/);
});
test('one transaction, no Auth deletion or privilege changes, and mandatory postconditions',()=>{
  const sql=sqlEditorMemberships(fixture());assert.match(sql,/\nbegin;\n/);assert.match(sql,/\ncommit;\n/);
  assert.match(sql,/get diagnostics removed_count=row_count/);assert.match(sql,/T034_MEMBERSHIP_ABSENCE_NOT_CONFIRMED/);
  assert.doesNotMatch(sql,/\b(grant|revoke|create|alter|truncate)\s/i);assert.doesNotMatch(sql,/delete from auth|delete from public.unimarket_products|delete from public.unimarket_purchase_requests/i);
});
test('verification is SELECT-only and returns bounded counts rather than account data',()=>{
  const m=fixture(),sql=sqlEditorVerifyMemberships(m);assert.equal((sql.match(/;/g)||[]).length,1);
  assert.doesNotMatch(sql,/\b(delete|update|insert|grant|revoke)\s/i);assert.match(sql,/auth_accounts_remaining/);assert.match(sql,/unfiltered_visibility/);
  for(const u of Object.values(m.users))assert.ok(sql.includes(u.id));assert.doesNotMatch(sql,/u\.email|select \*/i);
});
test('invalid UUID or unexpected run state prevents generation',()=>{
  const m=fixture();m.users.A.id="bad'";assert.throws(()=>sqlEditorMemberships(m));
  const other=fixture();other.users.A.state='planned';assert.throws(()=>sqlEditorMemberships(other));
});
