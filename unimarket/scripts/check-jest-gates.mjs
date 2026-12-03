import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { offlineEnvironment } from './test-environment.mjs';
const require = createRequire(import.meta.url);
mkdirSync('test-results/jest-gates', { recursive: true });
writeFileSync('test-results/jest-gates/controlled.test.mjs', `import {test,expect} from '@jest/globals'; test('controlled failure',()=>expect(true).toBe(false));`);
const cli = require.resolve('jest/bin/jest');
const base = ['--experimental-vm-modules', cli, '--runInBand'];
const failure = spawnSync(process.execPath, [...base, '--config', JSON.stringify({ testEnvironment: 'node', transform: {}, testMatch: ['<rootDir>/test-results/jest-gates/controlled.test.mjs'] })], { env: offlineEnvironment(), encoding: 'utf8', windowsHide: true });
// Deliberately impossible probe; this is NOT an approved project threshold.
const threshold = spawnSync(process.execPath, [...base, '--config=jest.config.mjs', '--coverage', '--coverageThreshold', JSON.stringify({ global: { lines: 101 } })], { env: offlineEnvironment(), encoding: 'utf8', windowsHide: true });
console.info(`Controlled test failure exit=${failure.status}; controlled threshold failure exit=${threshold.status}.`);
process.exitCode = !failure.error && failure.status === 1 && !threshold.error && threshold.status === 1 ? 0 : 1;
