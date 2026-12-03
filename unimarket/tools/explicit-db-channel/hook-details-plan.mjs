import {buildExplicitConnection,exactKeys} from './connection-profile.mjs';
import {HOOK_DETAILS_SELECT} from './hook-details-query.mjs';
export {HOOK_DETAILS_SELECT};
export function buildHookDetailsPlan(input) {
  exactKeys(input,['profile','workspace']);
  const connection=buildExplicitConnection(input.profile,input.workspace);
  return Object.freeze({...connection,args:Object.freeze(['db','query',`--remote=${connection.url}`,
    '--workdir',input.workspace,'--read-only','--output-format','json']),stdin:HOOK_DETAILS_SELECT});
}
