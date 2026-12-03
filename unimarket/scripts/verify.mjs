import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from './test-environment.mjs';

// Always bypass file loading, even if the developer already has a private .env.
const root = fileURLToPath(new URL('../', import.meta.url));
const tasks = ['check:architecture', 'check:supabase:config', 'typecheck', 'typecheck:tooling',
  'test:technical', 'test:web-clients', 'test:coverage', 'test:coverage:gates',
  'check:openapi', 'test:openapi', 'test:e2e', 'build'];
for (const task of tasks) {
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', task], {
    cwd: root,
    env: { ...offlineEnvironment(), VITE_API_BASE_URL: 'https://api.unimarket.invalid/api/v1', PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
    stdio: 'inherit',
  });
  if (result.error || result.status !== 0) {
    console.error(`Falló la verificación: ${task}.`);
    process.exit(result.status || 1);
  }
}
console.info('VERIFY_PASS profile=offline-no-sql; no remote acceptance claimed.');
