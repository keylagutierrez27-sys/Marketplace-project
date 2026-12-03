import { readFileSync } from 'node:fs';
import { syntheticEnvironment } from '../tests/fixtures/environment.mjs';

export const remoteGates = Object.freeze(['T005', 'T006', 'T034']);

// Only operating-system/browser settings cross the test-process boundary.
export function offlineEnvironment(source = process.env) {
  const result = {};
  for (const [name, value] of Object.entries(source)) {
    if (/^(path|systemroot|windir|comspec|pathext|temp|tmp|home|userprofile|localappdata|appdata|ci|playwright_browsers_path|playwright_channel)$/i.test(name)) {
      result[name] = value;
    }
  }
  return { ...result, ...syntheticEnvironment, UNIMARKET_TEST_MODE: 'offline' };
}

export function remoteEnvironment(source = process.env, tasks) {
  const missing = [];
  if (source.UNIMARKET_ALLOW_REMOTE_TESTS !== 'approved') missing.push('UNIMARKET_ALLOW_REMOTE_TESTS');
  if (source.UNIMARKET_TARGET !== 'development') missing.push('UNIMARKET_TARGET');
  const text = tasks ?? readFileSync(new URL('../specs/002-first-delivery/tasks.md', import.meta.url), 'utf8');
  for (const id of remoteGates) {
    if (!new RegExp(`^- \\[x\\] ${id}\\b`, 'im').test(text)) missing.push(id);
  }
  try {
    const url = new URL(source.UNIMARKET_E2E_BASE_URL);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) throw new Error();
  } catch {
    missing.push('UNIMARKET_E2E_BASE_URL');
  }
  if (missing.length) throw new Error(`Pruebas remotas bloqueadas: ${missing.join(', ')}`);
  // Opt-in uses terminal variables only; never reads a private environment file.
  const result = offlineEnvironment(source);
  for (const [name, value] of Object.entries(source)) {
    if (/^(VITE_)?SUPABASE_(URL|PUBLISHABLE_KEY)$/.test(name) || /^UNIMARKET_TEST_[A-Z_]+$/.test(name)) result[name] = value;
  }
  return {
    ...result,
    UNIMARKET_ENV_SOURCE: 'process',
    UNIMARKET_TEST_MODE: 'remote',
    UNIMARKET_ALLOW_REMOTE_TESTS: source.UNIMARKET_ALLOW_REMOTE_TESTS,
    UNIMARKET_TARGET: source.UNIMARKET_TARGET,
    UNIMARKET_E2E_BASE_URL: source.UNIMARKET_E2E_BASE_URL,
  };
}
