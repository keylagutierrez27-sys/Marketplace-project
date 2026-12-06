import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment, remoteEnvironment } from './test-environment.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const mode = process.argv[2];
try {
  let args;
  let env;
  if (mode === 'technical' || mode === 'build') {
    env = offlineEnvironment();
    args = [process.env.npm_execpath, 'run', mode === 'technical' ? 'test:technical' : 'build'];
  } else if (mode === 'offline') {
    env = offlineEnvironment();
    args = [process.env.npm_execpath, 'test'];
  } else if (mode === 'jest' || mode === 'jest-list' || mode === 'coverage') {
    env = offlineEnvironment();
    if (mode === 'jest' || mode === 'coverage') {
      const docs = spawnSync(process.execPath, ['scripts/build-openapi.mjs'], { cwd: root, env, stdio: 'inherit', windowsHide: true });
      if (docs.error || docs.status !== 0) throw new Error('No se pudo preparar el documento OpenAPI local.');
      for (const project of ['apps/api/tsconfig.json', 'tests/fixtures/jest/tsconfig.json']) {
        const build = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', project, '--noEmitOnError'], {
          cwd: root, env, stdio: 'inherit', windowsHide: true,
        });
        if (build.error) throw new Error('No se pudo iniciar la compilación de pruebas Jest.');
        if (build.status !== 0) {
          process.exitCode = build.status ?? 1;
          break;
        }
      }
      if (process.exitCode) process.exit(process.exitCode);
    }
    args = ['--experimental-vm-modules', '--enable-source-maps', require.resolve('jest/bin/jest'), '--config=jest.config.mjs', '--runInBand'];
    if (mode === 'jest-list') args.push('--listTests');
    if (mode === 'coverage') args.push('--coverage');
  } else if (['e2e', 'e2e-list', 'e2e-remote', 'integration-remote', 'docs'].includes(mode)) {
    env = mode.endsWith('remote') ? remoteEnvironment() : offlineEnvironment();
    if (mode === 'integration-remote') {
      const directory = new URL('../tests/integration/', import.meta.url);
      if (!existsSync(directory)) throw new Error('Suite de integración remota aún no preparada.');
      const suites = readdirSync(directory).filter(name => name.endsWith('.test.mjs'));
      if (!suites.length) throw new Error('Suite de integración remota aún no preparada.');
      args = ['--test', ...suites.map(name => fileURLToPath(new URL(name, directory)))];
    } else {
      args = [require.resolve('@playwright/test/cli'), 'test', '--config=playwright.config.ts'];
      if (mode === 'e2e-list') args.push('--list');
      if (mode === 'docs') args.push('openapi-ui');
    }
  } else {
    throw new Error('Modo de pruebas inválido.');
  }
  const child = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
  if (child.error) throw new Error('No se pudo iniciar el proceso de pruebas.');
  process.exitCode = child.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
