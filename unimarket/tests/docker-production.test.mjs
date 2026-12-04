import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const docker = read('Dockerfile');
test('All local COPY sources exist; no broad copy, migrations or secret build arguments', () => {
  for (const line of docker.split('\n').filter(x => x.startsWith('COPY ') && !x.includes('--from='))) {
    for (const source of line.split(/\s+/).slice(1, -1)) assert.ok(existsSync(new URL(source, root)), source);
  }
  assert.doesNotMatch(docker, /COPY\s+\.\s|ARG\s+.*(?:SECRET|PASSWORD|TOKEN|SERVICE_ROLE)|VOLUME|vite.*--host/);
});
test('Runtime is non-root, compiled only, with production dependencies', () => {
  const runtime = docker.split(' AS production\n')[1];
  assert.ok(runtime);
  assert.match(runtime, /USER node/);
  assert.doesNotMatch(runtime, /npm ci|src\/|supabase\/|tests\/|tsx|watch/);
  assert.match(docker, /npm ci --omit=dev --ignore-scripts --workspace @unimarket\/api/);
});
test('Context excludes private environment and historical artifacts by allowlist', () => {
  const ignore = read('.dockerignore');
  assert.ok(ignore.includes('\n**\n'));
  assert.ok(ignore.includes('**/.env.*'));
  assert.doesNotMatch(ignore, /!supabase|!\.tools|!docs\/testing|!node_modules/);
});
test('Production rejects simulated mode and reads configuration from process only', () => {
  const server = read('docker/server.mjs');
  assert.match(server, /UNIMARKET_ENV_SOURCE !== 'process'/);
  assert.match(server, /process.env.UNIMARKET_UI_DEMO \|\| process.env.UNIMARKET_TEST_MODE/);
  assert.match(server, /listen\(port, '0.0.0.0'/);
  assert.doesNotMatch(server, /console\.(?:info|log|error)\([^\n]*(?:configuration|process.env)/);
});
test('API is routed before SPA; caching is limited to bundled static assets', () => {
  const server = read('docker/server.mjs');
  assert.ok(server.indexOf("request.path.startsWith('/api/')") < server.indexOf("app.get('/{*path}'"));
  assert.match(server, /Cache-Control', 'no-store'/);
  assert.match(server, /app.use\('\/assets', express.static/);
  assert.match(server, /public, max-age=31536000, immutable/);
  assert.doesNotMatch(server, /express.static\([^\n]*(?:upload|receipt|payment)/);
});
