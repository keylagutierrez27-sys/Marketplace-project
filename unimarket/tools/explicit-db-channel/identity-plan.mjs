import {buildExplicitConnection,exactKeys} from './connection-profile.mjs';
import {DIAGNOSTIC_SELECT} from './identity-query.mjs';
export {DIAGNOSTIC_SELECT};
export function buildIdentityPlan(input) {
  exactKeys(input,['profile','workspace']);
  const connection=buildExplicitConnection(input.profile,input.workspace);
  return Object.freeze({...connection,args:Object.freeze(['db','query',`--remote=${connection.url}`,
    '--workdir',input.workspace,'--read-only','--output-format','json']),stdin:DIAGNOSTIC_SELECT});
}
