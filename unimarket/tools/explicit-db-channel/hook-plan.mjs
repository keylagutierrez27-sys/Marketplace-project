import {buildExplicitConnection,exactKeys} from './connection-profile.mjs';
import {HOOK_SELECT} from './hook-query.mjs';
export {HOOK_SELECT};
export function buildHookPlan(input) {
  exactKeys(input,['profile','workspace']);
  const connection=buildExplicitConnection(input.profile,input.workspace);
  return Object.freeze({...connection,args:Object.freeze(['db','query',`--remote=${connection.url}`,
    '--workdir',input.workspace,'--read-only','--output-format','json']),stdin:HOOK_SELECT});
}
