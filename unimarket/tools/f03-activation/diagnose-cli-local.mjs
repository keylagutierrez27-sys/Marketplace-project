// Local, offline inspection. Does not import the runner or transport.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ACTIVATE_SQL,ROLLBACK_SQL} from './config-sql.mjs';
import {inspectCliBatch} from './cli-batch-diagnostic.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
let result;
try{
 if(process.argv.length!==2)throw new Error('unsupported_arguments');
 result=inspectCliBatch({cliBytes:await readFile(path.join(root,'node_modules/@supabase/cli-windows-x64/bin/supabase.exe')),
  candidateBytes:await readFile(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql')),activationSql:ACTIVATE_SQL,rollbackSql:ROLLBACK_SQL});
}catch(e){const safe=['unsupported_arguments','cli_hash_mismatch','candidate_hash_mismatch','sql_lexical_incomplete'];result={category:safe.includes(e.message)?e.message:'local_diagnostic_unavailable',cliExecuted:false,sqlExecuted:false,remoteAttempted:false};}
process.stdout.write(JSON.stringify(result));
// Inspection succeeded even when it discovers a blocked application path.
process.exitCode=result.category==='cli_batch_protocol_incompatible'?0:1;
