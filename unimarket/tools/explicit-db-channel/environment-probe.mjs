// Test executable: never prints environment values, passwords or their digests.
import { createHash } from 'node:crypto';
let input = '';
for await (const part of process.stdin) input += part;
const expected = JSON.parse(input);
const digest = createHash('sha256').update(process.env.PGPASSWORD ?? '').digest('hex');
process.stdout.write(JSON.stringify({passwordMatches:digest === expected.digest,
  tlsFull:process.env.PGSSLMODE === 'verify-full', caMatches:process.env.PGSSLROOTCERT === expected.caPath,
  telemetryDisabled:process.env.SUPABASE_TELEMETRY_DISABLED === '1',
  privilegedInputsAbsent:!process.env.SUPABASE_ACCESS_TOKEN && !process.env.SUPABASE_DB_PASSWORD}));
