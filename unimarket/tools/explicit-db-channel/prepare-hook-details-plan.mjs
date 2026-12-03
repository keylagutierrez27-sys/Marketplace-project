import {buildHookDetailsPlan} from './hook-details-plan.mjs';
try {
  let input='';
  for await (const part of process.stdin) {input+=part;if(input.length>16000)throw new Error();}
  process.stdout.write(JSON.stringify(buildHookDetailsPlan(JSON.parse(input))));
} catch {
  process.stdout.write(JSON.stringify({category:'hook_profile_rejected'}));process.exitCode=1;
}
