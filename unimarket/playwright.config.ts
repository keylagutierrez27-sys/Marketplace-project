import { defineConfig } from '@playwright/test';
import { offlineEnvironment, remoteEnvironment } from './scripts/test-environment.mjs';
import { existsSync } from 'node:fs';
import { localBrowserChannel } from './scripts/local-browser.mjs';

const remote = process.env.UNIMARKET_TEST_MODE === 'remote';
const environment = remote ? remoteEnvironment() : offlineEnvironment();
Object.assign(process.env, environment);
const channel=localBrowserChannel(environment,process.platform,existsSync);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: remote
    ? ['**/first-delivery.spec.ts', '**/usability.spec.ts', '**/recovery.spec.ts', '**/cloudflare-cache.spec.ts']
    : '**/offline/**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 15_000,
  reporter: 'list',
  outputDir: 'test-results/e2e',
  preserveOutput: 'never',
  use: {
    browserName: 'chromium',
    ...(channel ? { channel } : {}),
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    acceptDownloads: false,
    serviceWorkers: 'block',
    offline: !remote,
    ...(remote ? { baseURL: remoteEnvironment().UNIMARKET_E2E_BASE_URL } : {}),
  },
  // No webServer/globalSetup: discovery cannot start apps, load .env or migrate.
});
