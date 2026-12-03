import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from './test-environment.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const code = `from tools.openapi.validator import load_contract, Profile, check_versions
from pathlib import Path
import json
check_versions()
doc=load_contract()
Profile(doc).validate()
out=Path('apps/api/generated/openapi.json')
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(doc,ensure_ascii=True),encoding='utf-8')
print('OPENAPI_BUILD_PASS')`;
const result = spawnSync('python', ['-c', code], {
  cwd: root, env: { ...offlineEnvironment(), PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }, encoding: 'utf8', windowsHide: true,
});
if (!result.error && result.status === 0 && result.stdout.trim() === 'OPENAPI_BUILD_PASS') console.info('OPENAPI_BUILD_PASS');
else console.error('OPENAPI_BUILD_FAIL category=local_validation_or_python');
process.exitCode = !result.error && result.status === 0 ? 0 : 1;
