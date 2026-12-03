import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from '../../../scripts/test-environment.mjs';
const origin = 'http://127.0.0.1:5189';
let server: ReturnType<typeof spawn>;
test.use({ offline: false });
test.beforeAll(async () => {
  server = spawn(process.execPath, [fileURLToPath(new URL('../../../scripts/serve-docs-test.mjs', import.meta.url))], { env: offlineEnvironment(), stdio: 'ignore', windowsHide: true });
  await expect.poll(async () => { try { return (await fetch(origin + '/api/openapi.json')).status; } catch { return 0; } }).toBe(200);
});
test.afterAll(() => server?.kill());
test('T049: Swagger UI renderiza las ocho operaciones sin tráfico externo', async ({ page }) => {
  const external: string[] = [];
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push('external-attempt'); return route.abort();
  });
  await page.goto(origin + '/api/docs?url=https://ignored.invalid/spec.json');
  await expect(page.locator('.swagger-ui .info .title')).toContainText('UniMarket');
  await expect(page.locator('.opblock')).toHaveCount(8);
  await expect(page.getByText('Try it out', { exact: true })).toHaveCount(0);
  expect(external).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.screenshot({ path: 'test-results/t049-openapi-local.png', fullPage: false });
});
