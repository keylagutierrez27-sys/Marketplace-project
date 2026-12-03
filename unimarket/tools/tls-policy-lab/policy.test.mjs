import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import tls from 'node:tls';
import net from 'node:net';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Independent TLS harness: not the Supabase CLI, PostgreSQL or helper driver.
let directory;
let fixtures;
before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'unimarket-tls-synthetic-'));
  const generator = fileURLToPath(new URL('./New-SyntheticCertificates.ps1', import.meta.url));
  const childEnvironment = Object.fromEntries(['SystemRoot', 'PATH', 'TEMP', 'TMP']
    .filter(name => process.env[name] !== undefined).map(name => [name, process.env[name]]));
  const generated = spawnSync('pwsh', ['-NoLogo', '-NoProfile', '-NonInteractive', '-File', generator, '-OutputDirectory', directory],
    { encoding: 'utf8', timeout: 30000, env: childEnvironment });
  // Never forward child stdout/stderr. Inputs are synthetic and contain no passwords.
  assert.equal(generated.status, 0, 'synthetic_certificate_generation_failed');
  fixtures = Object.fromEntries(await Promise.all(
    ['ca', 'other-ca', 'valid', 'valid-key', 'expired', 'expired-key'].map(async name =>
      [name, await readFile(join(directory, `${name}.pem`))])));
});
after(async () => {
  if (directory) {
    const target = resolve(directory);
    assert.equal(dirname(target), resolve(tmpdir()), 'temporary_cleanup_outside_lab_root');
    assert.ok(basename(target).startsWith('unimarket-tls-synthetic-'), 'temporary_cleanup_wrong_prefix');
    await rm(target, { recursive: true, force: true });
  }
});

async function exercise({ certificate = 'valid', ca = 'ca', hostname = 'tls-lab.invalid', mode = 'full', plaintext = false }) {
  const sockets = new Set();
  let accepts = 0;
  let applicationBytes = 0;
  let attempts = 0;
  const received = socket => {
    sockets.add(socket);
    socket.on('error', () => {});
    socket.on('close', () => sockets.delete(socket));
  };
  const server = plaintext ? net.createServer(socket => {
    received(socket);
    // Reply with plain text to a TLS ClientHello, never establish a TLS session.
    socket.once('data', () => socket.end('plain-text-only\r\n'));
  }) : tls.createServer({ cert: fixtures[certificate], key: fixtures[`${certificate}-key`] }, socket => {
    socket.on('data', data => { applicationBytes += data.length; });
    socket.end();
  });
  server.on('connection', socket => { accepts++; received(socket); });
  server.on('tlsClientError', () => {});
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    attempts++;
    const result = await new Promise(resolve => {
      const socket = tls.connect({
        host: '127.0.0.1', port: server.address().port,
        servername: hostname, ca: fixtures[ca], rejectUnauthorized: true,
        // CA-only baseline is simulated here. No CLI function is imported/executed.
        ...(mode === 'ca-only' ? { checkServerIdentity: () => undefined } : {}),
      });
      socket.setTimeout(2500, () => socket.destroy(Object.assign(new Error(), { code: 'LAB_TIMEOUT' })));
      socket.once('secureConnect', () => {
        const authorized = socket.authorized;
        socket.destroy();
        resolve({ accepted: true, authorized, code: null });
      });
      socket.once('error', error => resolve({ accepted: false, authorized: false, code: error.code }));
    });
    // There is deliberately no retry, weaker TLS mode, other CA or endpoint.
    return { ...result, attempts, accepts, applicationBytes };
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve));
  }
}

test('valid CA and matching hostname accepted by full verification', async () => {
  const result = await exercise({});
  assert.equal(result.accepted, true);
  assert.equal(result.authorized, true);
  assert.equal(result.attempts, 1);
  assert.equal(result.accepts, 1);
  assert.equal(result.applicationBytes, 0);
});

for (const [name, options, expected] of [
  ['wrong CA', { ca: 'other-ca' }, ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY']],
  ['expired certificate', { certificate: 'expired' }, ['CERT_HAS_EXPIRED']],
  ['wrong hostname', { hostname: 'wrong.invalid' }, ['ERR_TLS_CERT_ALTNAME_INVALID']],
  ['plain text endpoint', { plaintext: true }, ['ERR_SSL_WRONG_VERSION_NUMBER', 'ERR_SSL_PACKET_LENGTH_TOO_LONG', 'ERR_SSL_RECORD_LAYER_FAILURE']],
]) {
  test(`${name}: rejected, one connection, no fallback or application data`, async () => {
    const result = await exercise(options);
    assert.equal(result.accepted, false);
    assert.ok(expected.includes(result.code), `unexpected_safe_code=${result.code}`);
    assert.equal(result.attempts, 1);
    assert.equal(result.accepts, 1);
    assert.equal(result.applicationBytes, 0);
  });
}

test('CA-only baseline accepts trusted certificate with mismatched hostname', async () => {
  const result = await exercise({ hostname: 'wrong.invalid', mode: 'ca-only' });
  assert.equal(result.accepted, true);
  assert.equal(result.authorized, true);
  assert.equal(result.applicationBytes, 0);
});

test('CA-only baseline still rejects an unrelated CA', async () => {
  const result = await exercise({ ca: 'other-ca', mode: 'ca-only' });
  assert.equal(result.accepted, false);
  assert.equal(result.attempts, 1);
  assert.equal(result.accepts, 1);
});
