import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { prepareOfflineChannel, buildPasswordFreePlan, READINESS, DIAGNOSTIC_SELECT, CLI_VERSION } from './channel.mjs';

const SECRET = 'SYNTHETIC_ONLY_!p@ss:word/with?characters#';
function input() {
  const ref = 'a'.repeat(20); // Synthetic, never resolved or used for a connection.
  return {
    profile: { target: 'development', projectRef: ref, host: `db.${ref}.supabase.co`,
      port: 5432, database: 'postgres', user: 'postgres', tlsMode: 'verify-full',
      caPath: 'C:/synthetic-lab/public-ca.pem', caSha256: 'b'.repeat(64) },
    confirmation: { projectName: 'UniMarket Desarrollo', projectRef: ref },
    password: SECRET, workspace: 'C:/synthetic-lab/isolated-workdir',
  };
}

test('shared password-free constructor supports bounded local lab with identical TLS and target', () => {
  const data = input();
  Object.assign(data.profile, {target:'local-lab', projectRef:'', host:'localhost', port:15432});
  const diagnostic = buildPasswordFreePlan({profile:data.profile,workspace:data.workspace,mode:'diagnostic'});
  const application = buildPasswordFreePlan({profile:data.profile,workspace:data.workspace,mode:'application'});
  assert.equal(diagnostic.args[2], application.args[2]);
  assert.deepEqual(diagnostic.env, application.env);
  assert.equal(diagnostic.env.UNIMARKET_TARGET, 'local-lab');
  assert.equal(diagnostic.remoteEnabled, false);
  assert.equal(JSON.stringify([diagnostic,application]).includes(SECRET), false);
});

for (const [name, mutate] of [
  ['remote host in lab', p => {p.host='remote.invalid';}],
  ['lab project ref', p => {p.projectRef='a'.repeat(20);}],
  ['privileged port', p => {p.port=443;}],
  ['overflow port', p => {p.port=65536;}],
  ['fallback option', p => {p.fallback='127.0.0.1';}],
  ['TLS override', p => {p.tlsMode='require';}],
]) {
  test(`password-free lab constructor rejects ${name}`, () => {
    const data=input(); Object.assign(data.profile,{target:'local-lab',projectRef:'',host:'localhost',port:15432});
    mutate(data.profile);
    assert.throws(() => buildPasswordFreePlan({profile:data.profile,workspace:data.workspace,mode:'diagnostic'}));
  });
}

test('real diagnostic and application always disabled, including extra consent arguments', () => {
  const channel = prepareOfflineChannel(input());
  try {
    assert.equal(CLI_VERSION, '3.4.0');
    assert.deepEqual(READINESS, { diagnosticEnabled: false, applicationEnabled: false });
    assert.throws(() => channel.runDiagnostic({ enabled: true }), /^Error: real_execution_disabled$/);
    assert.throws(() => channel.runApplication({ consent: 'APLICAR', yes: true }), /^Error: real_execution_disabled$/);
  } finally { channel.dispose(); }
});

test('both doubles receive identical destination, login, TLS/CA and child environment', async () => {
  const data = input();
  const channel = prepareOfflineChannel(data);
  const snapshots = [];
  const environmentReferences = [];
  const double = async spec => {
    environmentReferences.push(spec.env);
    const url = new URL(spec.args[2].slice('--remote='.length));
    assert.equal(url.username, 'postgres');
    assert.equal(url.password, '');
    assert.equal(url.hostname, data.profile.host);
    assert.equal(url.port, '5432');
    assert.equal(url.pathname, '/postgres');
    assert.equal(url.searchParams.get('sslmode'), 'verify-full');
    assert.equal(url.searchParams.get('sslrootcert'), data.profile.caPath);
    assert.equal(url.searchParams.get('passfile'), '');
    assert.equal(spec.env.PGPASSWORD, SECRET);
    assert.equal(spec.env.PGSSLMODE, 'verify-full');
    assert.equal(spec.env.PGSSLROOTCERT, data.profile.caPath);
    assert.equal(spec.env.SUPABASE_TELEMETRY_DISABLED, '1');
    assert.equal(spec.shell, false);
    assert.equal(spec.args.some(arg => arg.includes(SECRET)), false);
    assert.equal(spec.args.some(arg => /--(?:yes|password|include-seed|include-all|include-roles|debug)/.test(arg)), false);
    assert.equal(Object.hasOwn(spec.env, 'SUPABASE_DB_PASSWORD'), false);
    assert.equal(Object.hasOwn(spec.env, 'SUPABASE_ACCESS_TOKEN'), false);
    snapshots.push({ target: spec.args[2], env: { ...spec.env } });
    if (spec.args[1] === 'query') {
      assert.ok(spec.args.includes('--read-only'));
      assert.equal(spec.stdin, DIAGNOSTIC_SELECT);
    } else {
      assert.ok(spec.args.includes('--skip-vault'));
      assert.equal(spec.stdin, '');
    }
    return { code: 0, stdout: SECRET, stderr: SECRET };
  };
  try {
    for (const mode of ['diagnostic', 'application']) {
      const result = await channel.simulateWithDouble(mode, double);
      assert.equal(result.category, 'double_completed');
      assert.equal(JSON.stringify(result).includes(SECRET), false);
    }
    assert.deepEqual(snapshots[0], snapshots[1]);
    assert.equal(environmentReferences.every(env => Object.keys(env).length === 0), true);
  } finally { channel.dispose(); snapshots.length = 0; }
});

for (const [name, mutate] of [
  ['environment override', x => { x.env = { PGSSLMODE: 'disable' }; }],
  ['additional argv', x => { x.args = ['--password=bad']; }],
  ['fallback endpoint', x => { x.profile.fallbacks = ['localhost']; }],
  ['pooler endpoint', x => { x.profile.host = 'pooler.invalid'; }],
  ['multiple hosts', x => { x.profile.host += ',localhost'; }],
  ['embedded URL', x => { x.profile.host = `postgresql://postgres:${SECRET}@localhost`; }],
  ['weaker TLS', x => { x.profile.tlsMode = 'verify-ca'; }],
  ['different user', x => { x.profile.user = 'supabase_admin'; }],
  ['different port', x => { x.profile.port = 6543; }],
  ['different database', x => { x.profile.database = 'other'; }],
  ['unconfirmed destination', x => { x.confirmation.projectRef = 'c'.repeat(20); }],
  ['non-development use', x => { x.profile.target = 'production'; }],
  ['wrong project name', x => { x.confirmation.projectName = 'Other course'; }],
  ['relative CA', x => { x.profile.caPath = './ca.pem'; }],
  ['network CA', x => { x.profile.caPath = '\\\\server\\ca.pem'; }],
  ['unbounded CA path', x => { x.profile.caPath = 'C:/lab/../ca.pem'; }],
  ['missing CA fingerprint', x => { x.profile.caSha256 = ''; }],
  ['relative workspace', x => { x.workspace = '.'; }],
  ['empty password', x => { x.password = ''; }],
  ['secret in visible profile', x => { x.profile.caPath += '/' + SECRET; }],
]) {
  test(`reject ${name} without echoing input`, () => {
    const value = input(); mutate(value);
    assert.throws(() => prepareOfflineChannel(value), error => {
      assert.equal(String(error).includes(SECRET), false);
      assert.match(error.message, /^(unsupported_configuration|connection_override_rejected|target_mismatch|invalid_local_profile|invalid_password_input|secret_in_visible_configuration)$/);
      return true;
    });
  });
}

for (const [name, double, category, code] of [
  ['nonzero with secret in logs', async () => ({ code: 1, stdout: SECRET, stderr: SECRET }), 'double_failed', 1],
  ['exception with secret', async () => { throw new Error(SECRET); }, 'double_error', null],
  ['timeout with secret', async () => { throw Object.assign(new Error(SECRET), { code: 'ETIMEDOUT' }); }, 'double_error', null],
  ['cancelled with secret', async () => { throw Object.assign(new Error(SECRET), { name: 'AbortError' }); }, 'double_error', null],
  ['invalid exit value', async () => ({ code: SECRET, stdout: SECRET }), 'double_failed', null],
]) {
  test(`double ${name}: sanitized output, one attempt, cleared environment`, async () => {
    const channel = prepareOfflineChannel(input());
    let environment;
    let attempts = 0;
    try {
      const result = await channel.simulateWithDouble('diagnostic', async spec => {
        attempts++; environment = spec.env; return double(spec);
      });
      assert.equal(result.category, category);
      assert.equal(result.exitCode, code);
      assert.equal(attempts, 1);
      assert.deepEqual(environment, {});
      assert.equal(JSON.stringify(result).includes(SECRET), false);
    } finally { channel.dispose(); }
  });
}

test('public serialization/inspection cannot expose credentials or private destination', () => {
  const data = input();
  const channel = prepareOfflineChannel(data);
  try {
    const output = JSON.stringify(channel) + inspect(channel);
    for (const hidden of [SECRET, data.profile.host, data.profile.projectRef, data.profile.caPath]) {
      assert.equal(output.includes(hidden), false);
    }
  } finally { channel.dispose(); }
});

test('input mutation cannot alter prepared endpoint or policy', async () => {
  const data = input();
  const originalHost = data.profile.host;
  const channel = prepareOfflineChannel(data);
  data.profile.host = 'other.invalid'; data.profile.tlsMode = 'disable'; data.password = 'changed';
  try {
    const result = await channel.simulateWithDouble('diagnostic', async spec => {
      assert.equal(new URL(spec.args[2].slice(9)).host, `${originalHost}:5432`);
      assert.equal(spec.env.PGSSLMODE, 'verify-full');
      assert.equal(spec.env.PGPASSWORD, SECRET);
      return { code: 0 };
    });
    assert.equal(result.category, 'double_completed');
  } finally { channel.dispose(); }
});

test('unknown mode cannot inject arguments or invoke the double', async () => {
  const channel = prepareOfflineChannel(input());
  let calls = 0;
  try {
    await assert.rejects(channel.simulateWithDouble('diagnostic --debug', () => { calls++; }), /^Error: unsupported_simulation$/);
    assert.equal(calls, 0);
  } finally { channel.dispose(); }
});

test('diagnostic is fixed metadata SELECT and disposed channel refuses more preparation', async () => {
  assert.match(DIAGNOSTIC_SELECT, /^WITH target AS/);
  assert.doesNotMatch(DIAGNOSTIC_SELECT, /\b(?:INSERT|UPDATE|DELETE|CREATE TABLE|ALTER|DROP|GRANT|REVOKE)\b/i);
  assert.match(DIAGNOSTIC_SELECT, /pg_catalog\.pg_roles/);
  assert.match(DIAGNOSTIC_SELECT, /THEN NULL/);
  const channel = prepareOfflineChannel(input());
  channel.dispose();
  await assert.rejects(channel.simulateWithDouble('diagnostic', () => {}), /^Error: channel_disposed$/);
});
