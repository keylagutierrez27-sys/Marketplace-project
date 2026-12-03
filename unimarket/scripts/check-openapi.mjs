import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from './test-environment.mjs';
import { productContractCases, catalogRows } from '../tests/fixtures/products.mjs';
import { requestContractCases, pendingRequest, acceptedRequest, rejectedRequest } from '../tests/fixtures/requests.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const testMode = process.argv[2] === '--test';
if (process.argv.length > (testMode ? 3 : 2)) {
  console.error('OPENAPI_PROFILE_FAIL category=invalid_arguments');
  process.exit(2);
}
const fixtures = [
  ...productContractCases.filter(item => ['create', 'invalid'].includes(item.kind))
    .map(item => ({ schema: 'ProductInput', value: item.input, valid: item.kind === 'create' })),
  ...catalogRows.map(value => ({ schema: 'Product', value, valid: true })),
  ...catalogRows.map(row => ({ schema: 'PublicProduct', value: Object.fromEntries(['id','title','description','category','price_amount','condition_description','created_at'].map(k => [k,row[k]])), valid: true })),
  ...[pendingRequest, acceptedRequest, rejectedRequest].map(value => ({ schema: 'PurchaseRequest', value, valid: true })),
  ...requestContractCases.filter(item => ['send', 'decision'].includes(item.action))
    .map(item => ({ schema: item.action === 'send' ? 'RequestInput' : 'DecisionInput', value: item.input,
      valid: ![400, 422].includes(item.status) || item.id === 'decision-invalid-id' })),
];
const args = testMode ? ['-m', 'unittest', 'discover', '-s', 'tools/openapi', '-p', 'test_validator.py'] : ['tools/openapi/validator.py'];
const result = spawnSync('python', args, {
  cwd: root, env: { ...offlineEnvironment(), PYTHONDONTWRITEBYTECODE: '1', PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
  input: testMode ? undefined : JSON.stringify(fixtures), encoding: 'utf8', windowsHide: true,
});
if (result.error) {
  console.error('OPENAPI_PROFILE_FAIL category=local_python_unavailable'); process.exit(2);
}
if (testMode) {
  // Test fixtures contain synthetic contract data only, never configuration.
  process.stdout.write(result.stdout ?? ''); process.stderr.write(result.stderr ?? '');
} else {
  const safeLines = (result.stdout ?? '').split(/\r?\n/).filter(line => /^OPENAPI_PROFILE_(PASS|FAIL) /.test(line));
  safeLines.forEach(line => console.log(line));
  if (!safeLines.length) console.error('OPENAPI_PROFILE_FAIL category=local_tool_failed');
}
process.exitCode = result.status ?? 1;
