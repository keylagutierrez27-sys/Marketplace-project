import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {inspectCliBatch,countTopLevelStatements} from './cli-batch-diagnostic.mjs';
import {ACTIVATE_SQL,ROLLBACK_SQL} from './config-sql.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const cliBytes=readFileSync(path.join(root,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'));
const candidateBytes=readFileSync(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'));
for(const [sql,n]of [["SELECT ';';",1],['-- ; ignored\nSELECT 1; /* ; */ SELECT 2;',2],['DO $$ BEGIN PERFORM 1; PERFORM 2; END; $$;',1],['DO $guard$ BEGIN PERFORM 1; END; $guard$; SELECT 2;',2],['/* a /* ; */ nested */ SELECT 1',1],["SELECT 'a'';b';",1],['SELECT "a"";b";',1],[' -- only comment ; ',0]])test('counts top-level boundaries without treating quoted/body/comment semicolons as statements',()=>assert.equal(countTopLevelStatements(sql),n));
for(const sql of ["SELECT 'unterminated",'DO $$ begin;', '/* incomplete'])test('unbalanced text is rejected, never rewritten or executed',()=>assert.throws(()=>countTopLevelStatements(sql),/sql_lexical_incomplete/));
test('installed pinned CLI demonstrably forwards extended query input; batch is blocked without inventing historical SQLSTATE',()=>{
 const r=inspectCliBatch({cliBytes,candidateBytes,activationSql:ACTIVATE_SQL,rollbackSql:ROLLBACK_SQL});
 assert.equal(r.category,'cli_batch_protocol_incompatible');assert.equal(r.protocolObserved,'extended');assert.equal(r.wholeInputForwardedToQueryRaw,true);
 assert.deepEqual(r.topLevelStatements,{installation:11,activation:7,rollback:7});assert.equal(r.historicalSqlstate,null);assert.equal(r.historicalCliExitCode,null);assert.equal(r.retryAllowed,false);assert.equal(r.cliExecuted,false);assert.equal(r.remoteAttempted,false);
});
test('different binaries/files are rejected rather than extrapolating their behavior',()=>{
 assert.throws(()=>inspectCliBatch({cliBytes:Buffer.from('other'),candidateBytes,activationSql:ACTIVATE_SQL,rollbackSql:ROLLBACK_SQL}),/cli_hash_mismatch/);
 assert.throws(()=>inspectCliBatch({cliBytes,candidateBytes:Buffer.concat([candidateBytes,Buffer.from(' ')]),activationSql:ACTIVATE_SQL,rollbackSql:ROLLBACK_SQL}),/candidate_hash_mismatch/);
});
test('diagnostic has no process/network/mutation imports; SQL constants are data only',()=>{
 for(const name of ['cli-batch-diagnostic.mjs','diagnose-cli-local.mjs']){
  const src=readFileSync(path.join(root,'tools/f03-activation',name),'utf8');assert.doesNotMatch(src,/child_process|\bfetch\(|spawn|from .*flow\.mjs|from .*run\.mjs|writeFile|unlink|process\.env/);
 }
});
test('replacement installer uses psql only, review gate stays closed and reconciliation stays separate',()=>{
 const run=readFileSync(path.join(root,'tools/f03-activation/run.mjs'),'utf8');
 assert.match(run,/createPsqlInstaller/);assert.match(run,/installer.install\(await readFile\(CANDIDATE\)\)/);
 assert.match(run,/requireSafe\(TRANSACTIONAL_INSTALLATION_REVIEW_ENABLED,'transactional_installation_review_pending'/);
 assert.doesNotMatch(run,/invoke\(sql,false\)/);
 const ps=readFileSync(path.join(root,'scripts/activate-hook-f03-manual.ps1'),'utf8');
 assert.ok(ps.indexOf("@($entry,'--check')")<ps.indexOf("Read-HookHidden 'Referencia"));
 const ro=readFileSync(path.join(root,'tools/f03-reconciliation/run.mjs'),'utf8');assert.doesNotMatch(ro,/cli-batch-diagnostic|from .*activation\/run\.mjs/);
});
