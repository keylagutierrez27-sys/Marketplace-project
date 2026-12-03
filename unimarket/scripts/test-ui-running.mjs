import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { offlineEnvironment } from './test-environment.mjs';
const require = createRequire(import.meta.url);
// Fixed loopback target. Existing Vite process stays owned by the operator.
const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', '--config=playwright.config.ts', 'first-delivery-ui'], {
  env: { ...offlineEnvironment(), UNIMARKET_UI_USE_RUNNING: '1' }, stdio: 'inherit', windowsHide: true,
});
process.exitCode = result.status ?? 1;
