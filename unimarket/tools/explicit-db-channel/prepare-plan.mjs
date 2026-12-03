// Only public configuration on stdin. No passwords, processes or environment loader.
import { buildPasswordFreePlan } from './channel.mjs';
try {
  let input = '';
  for await (const part of process.stdin) { input += part; if (input.length > 16000) throw new Error(); }
  process.stdout.write(JSON.stringify(buildPasswordFreePlan(JSON.parse(input))));
} catch {
  process.stdout.write(JSON.stringify({category:'profile_rejected'}));
  process.exitCode = 1;
}
