// Static compatibility inspection only. No SQL execution or statement splitting.
import {createHash} from 'node:crypto';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
export const PINNED_CLI_HASH='8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa';
export const PINNED_CANDIDATE_HASH='85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd';
export function countTopLevelStatements(sql){
 let state='normal',dollar='',depth=0,count=0,token=false,escape=false;
 for(let i=0;i<sql.length;i++){
  const c=sql[i],next=sql[i+1];
  if(state==='line'){if(c==='\n')state='normal';continue;}
  if(state==='block'){if(c==='/'&&next==='*'){depth++;i++;}else if(c==='*'&&next==='/'){if(--depth===0)state='normal';i++;}continue;}
  if(state==='single'){if(escape&&c==='\\'){i++;continue;}if(c==="'"){if(next==="'")i++;else state='normal';}continue;}
  if(state==='double'){if(c==='"'){if(next==='"')i++;else state='normal';}continue;}
  if(state==='dollar'){if(sql.startsWith(dollar,i)){i+=dollar.length-1;state='normal';}continue;}
  if(c==='-'&&next==='-'){state='line';i++;continue;}
  if(c==='/'&&next==='*'){state='block';depth=1;i++;continue;}
  if(c==="'"){state='single';escape=/[eE]/.test(sql[i-1]??'')&&!/[A-Za-z0-9_]/.test(sql[i-2]??'');token=true;continue;}
  if(c==='"'){state='double';token=true;continue;}
  if(c==='$'){const match=sql.slice(i).match(/^(?:\$[A-Za-z_][A-Za-z0-9_]*\$|\$\$)/);if(match){dollar=match[0];state='dollar';i+=dollar.length-1;token=true;continue;}}
  if(c===';'){if(token)count++;token=false;continue;}
  if(!/\s/.test(c))token=true;
 }
 if(!['normal','line'].includes(state))throw new Error('sql_lexical_incomplete');
 return count+(token?1:0);
}
export function inspectCliBatch({cliBytes,candidateBytes,activationSql,rollbackSql}){
 if(sha(cliBytes)!==PINNED_CLI_HASH)throw new Error('cli_hash_mismatch');
 if(sha(candidateBytes)!==PINNED_CANDIDATE_HASH)throw new Error('candidate_hash_mismatch');
 const index=cliBytes.indexOf(Buffer.from('queryRaw:'));
 const raw=index<0?'':cliBytes.subarray(index,index+1000).toString('utf8');
 const handlerIndex=cliBytes.indexOf(Buffer.from('G2n=W("db.query")'));
 const handler=handlerIndex<0?'':cliBytes.subarray(handlerIndex,handlerIndex+14000).toString('utf8');
 const extended=/p\.query\(\{text:d,queryMode:"extended",rowMode:"array"/.test(raw);
 const wholeInput=handler.includes('O.queryRaw(x)')&&handler.includes('E(x.connection,v,C,L,e.readOnly)')&&handler.includes('readPipedText');
 const counts={installation:countTopLevelStatements(candidateBytes.toString('utf8')),activation:countTopLevelStatements(activationSql),rollback:countTopLevelStatements(rollbackSql)};
 const incompatible=extended&&wholeInput&&Object.values(counts).some(n=>n>1);
 return {category:incompatible?'cli_batch_protocol_incompatible':'cli_batch_protocol_unproven',cliVersionPinned:'3.4.0',cliHashMatches:true,candidateHashMatches:true,
  protocolObserved:extended?'extended':'not_identified',wholeInputForwardedToQueryRaw:wholeInput,topLevelStatements:counts,
  historicalErrorRetained:false,historicalSqlstate:null,historicalCliExitCode:null,
  retryAllowed:false,cliExecuted:false,sqlExecuted:false,remoteAttempted:false};
}
