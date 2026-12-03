import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {buildReconciliationQueries,RECONCILIATION_CANDIDATE_HASH} from './reconciliation-queries.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const bytes=readFileSync(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'));
const bundle=buildReconciliationQueries(bytes);
test('exact candidate bytes pinned; wrong bytes cannot produce queries',()=>{
 assert.equal(bundle.candidateSha256,RECONCILIATION_CANDIDATE_HASH);assert.match(bundle.expectedBodySha256,/^[a-f0-9]{64}$/);
 assert.throws(()=>buildReconciliationQueries(Buffer.concat([bytes,Buffer.from(' ')])),/candidate_hash_mismatch/);
 assert.throws(()=>buildReconciliationQueries(bytes.toString()),/candidate_hash_mismatch/);
 assert.equal(Object.keys(bundle.queries).length,5);assert.ok(Object.isFrozen(bundle.queries));
});
for(const [name,sql]of Object.entries(bundle.queries))test(`${name}: only fixed catalog/history SELECT, never mutation or hook invocation`,()=>{
 const stripped=sql.replace(/'(?:''|[^'])*'/g,"''");
 assert.match(sql,/^(?:SELECT|WITH)\b/);
 assert.doesNotMatch(stripped,/\b(?:INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|GRANT|REVOKE|NOTIFY|CALL|DO|SET|COMMIT|BEGIN|TRUNCATE)\b/i);
 assert.doesNotMatch(sql,/FROM\s+(?:public\.|auth\.)|pg_notify|pg_reload_conf|set_config|pg_read_file|pg_read_binary_file/i);
 assert.doesNotMatch(stripped,/unimarket_http_guard\s*\.\s*require_anonymous_read_only\s*\(/i);
 let balance=0;for(const c of stripped){if(c==='(')balance++;if(c===')')balance--;assert.ok(balance>=0);}assert.equal(balance,0);
});
test('presence is independent of configured hooks; definition compared without revealing body',()=>{
 const sql=bundle.queries.candidateObjectsAndDefinition;
 assert.match(sql,/nspname='unimarket_http_guard'/);assert.match(sql,/proname='require_anonymous_read_only'/);
 assert.doesNotMatch(sql,/pg_db_role_setting/);assert.match(sql,/pg_get_functiondef\(oid\)/);assert.match(sql,/body_matches_candidate/);
 assert.ok(sql.includes(bundle.expectedBodySha256));assert.match(sql,/search_path_matches/);assert.match(sql,/function_owner/);
});
test('history first checks existence/type/permission/version; no statements or hash claimed',()=>{
 assert.match(bundle.queries.identityAndHistoryMetadata,/history_is_table/);assert.match(bundle.queries.identityAndHistoryMetadata,/history_version_supported/);
 assert.match(bundle.queries.identityAndHistoryMetadata,/history_select/);assert.match(bundle.queries.historyVersion,/version::text='20261202000100'/);
 assert.match(bundle.queries.identityAndHistoryMetadata,/history_rls_active/);
 assert.doesNotMatch(bundle.queries.historyVersion,/statements|SELECT\s+\*|\bhash\b/i);
});
test('ACLs include PUBLIC/default entries and effective privileges for all API roles',()=>{
 const sql=bundle.queries.objectPrivileges;assert.match(sql,/aclexplode/);assert.match(sql,/acldefault\('f'/);assert.match(sql,/acldefault\('n'/);
 assert.match(sql,/THEN 'PUBLIC'/);assert.match(sql,/other_role/);assert.match(sql,/has_function_privilege/);assert.match(sql,/has_schema_privilege/);
 for(const role of ['anon','authenticated','service_role'])assert.ok(sql.includes(`('${role}')`));
});
test('hook coverage includes authenticator global/base and generic defaults',()=>{
 const sql=bundle.queries.hookSettings;assert.match(sql,/r.setrole=0 OR r.setrole=/);assert.match(sql,/r.setdatabase=0 OR r.setdatabase=/);
 assert.match(sql,/current_database\(\)/);assert.match(sql,/length\('pgrst.db_pre_request='\)\)='pgrst.db_pre_request='/);assert.doesNotMatch(sql,/LIKE/);
});
test('pure dependency chain has no executor, activation imports, credentials or file mutation',()=>{
 const src=readFileSync(path.join(root,'tools/f03-activation/reconciliation-queries.mjs'),'utf8');
 assert.doesNotMatch(src,/from\s+['"](?:\.|node:(?:fs|http|https|child_process))|\bfetch\(|spawn|writeFile|unlink|readFile|process\.env/);
});
