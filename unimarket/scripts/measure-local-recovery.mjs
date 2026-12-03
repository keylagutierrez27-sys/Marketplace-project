// T056: process recovery of the real API composition, without TCP, HTTP clients,
// database calls, environment files, accounts or business fixtures.
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const filename = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const timeoutMs = 15000;

async function worker() {
  const [{ default: http }, { default: https }, { Socket, Server }, { Duplex }, { syncBuiltinESMExports }] = await Promise.all([
    import('node:http'), import('node:https'), import('node:net'), import('node:stream'), import('node:module'),
  ]);
  let networkAttempts = 0;
  const blocked = () => { networkAttempts += 1; throw new Error('Network forbidden in offline recovery measurement.'); };
  globalThis.fetch = blocked;
  Socket.prototype.connect = blocked;
  Server.prototype.listen = blocked;
  http.request = blocked;
  http.get = blocked;
  https.request = blocked;
  https.get = blocked;
  syncBuiltinESMExports();

  const { createApp, createApiDependencies } = await import('../apps/api/dist/composition/app.js');
  const { readSupabaseConfiguration } = await import('../config/environment.mjs');
  const configuration = readSupabaseConfiguration('api', { env: {
    UNIMARKET_ENV_SOURCE: 'process',
    SUPABASE_URL: 'https://unimarket-recovery.invalid',
    SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-recovery-not-a-credential',
  } });
  // Same real composition and lazy adapters; health never invokes their ports.
  const app = createApp(createApiDependencies(configuration));
  await new Promise((resolve, reject) => {
    let wire = '';
    const socket = new Duplex({ read() {}, write(chunk, _encoding, done) { wire += chunk.toString(); done(); } });
    const request = new http.IncomingMessage(socket);
    request.method = 'GET';
    request.url = '/api/v1/health';
    request.headers = {};
    request.httpVersion = '1.1';
    request.httpVersionMajor = 1;
    request.httpVersionMinor = 1;
    const response = new http.ServerResponse(request);
    response.assignSocket(socket);
    const timer = setTimeout(() => { socket.destroy(); reject(new Error('Liveness timeout.')); }, 5000);
    response.once('finish', () => {
      clearTimeout(timer);
      socket.destroy();
      if (response.statusCode !== 200 || response.getHeader('Cache-Control') !== 'no-store'
        || !wire.includes('{"status":"ok"}') || networkAttempts !== 0) {
        reject(new Error('Offline liveness failed.'));
      } else resolve();
    });
    app.handle(request, response);
  });
  process.send?.({ type: 'ready', technicalHealth: true, networkAttempts });
  // Keep this owned process alive until the controller deliberately kills it.
  setInterval(() => {}, 1000);
}

function isolatedEnvironment() {
  const env = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (/^(path|systemroot|windir|comspec|pathext|temp|tmp|home|userprofile|localappdata|appdata)$/i.test(name)) env[name] = value;
  }
  return { ...env, UNIMARKET_ENV_SOURCE: 'process', NODE_ENV: 'test' };
}

function startOwnedWorker() {
  const startedAt = performance.now();
  const child = fork(filename, ['--worker'], {
    cwd: root, env: isolatedEnvironment(), execArgv: [], stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  // Drain only; do not emit or retain arbitrary dependency logs.
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('worker_readiness_timeout')), timeoutMs);
    const fail = () => { clearTimeout(timer); reject(new Error('worker_failed')); };
    child.once('error', fail);
    child.once('exit', fail);
    child.on('message', message => {
      if (message?.type === 'ready' && message.technicalHealth === true && message.networkAttempts === 0) {
        clearTimeout(timer);
        child.removeListener('error', fail);
        child.removeListener('exit', fail);
        resolve(performance.now());
      } else fail();
    });
  });
  return { child, startedAt, ready, exited };
}

async function stopOwnedWorker(owned) {
  if (owned.child.exitCode !== null || owned.child.signalCode !== null) return owned.exited;
  if (!owned.child.kill('SIGKILL')) throw new Error('owned_worker_stop_failed');
  let timer;
  try {
    return await Promise.race([owned.exited, new Promise((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('owned_worker_stop_timeout')), timeoutMs);
    })]);
  } finally { clearTimeout(timer); }
}

export async function measureLocalRecovery(rounds = 3) {
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 3) throw new Error('Invalid local measurement size.');
  const samples = [];
  for (let round = 1; round <= rounds; round += 1) {
    let original;
    let recovered;
    try {
      original = startOwnedWorker();
      const firstReady = await original.ready;
      const failureAt = performance.now();
      await stopOwnedWorker(original);
      const exitAt = performance.now();
      recovered = startOwnedWorker();
      const readyAt = await recovered.ready;
      samples.push({ round,
        initial_start_ms: Number((firstReady - original.startedAt).toFixed(3)),
        stop_observed_ms: Number((exitAt - failureAt).toFixed(3)),
        restart_to_health_ms: Number((readyAt - recovered.startedAt).toFixed(3)),
        failure_to_health_ms: Number((readyAt - failureAt).toFixed(3)),
      });
    } finally {
      if (original) await stopOwnedWorker(original);
      if (recovered) await stopOwnedWorker(recovered);
    }
  }
  const durations = samples.map(s => s.failure_to_health_ms).sort((a, b) => a - b);
  return {
    scope: 'offline-node-process-restart-real-api-composition-in-memory-health',
    node: process.version, platform: process.platform, arch: process.arch,
    composition_sha256: createHash('sha256').update(await readFile(new URL('../apps/api/dist/composition/app.js', import.meta.url))).digest('hex'),
    source_sha256: createHash('sha256').update(await readFile(new URL('../apps/api/src/composition/app.ts', import.meta.url))).digest('hex'),
    clock: 'parent performance.now monotonic; failure request to recovered technical health',
    termination: 'SIGKILL on owned child; controller starts replacement without intentional delay',
    samples,
    min_ms: durations[0], median_ms: durations[Math.floor(durations.length / 2)], max_ms: durations.at(-1),
    original_recovery_goal_ms: 120000,
    all_local_samples_below_goal: durations.every(ms => ms < 120000),
    network_attempts: 0, opened_tcp_ports: 0, network_http_requests: 0,
    in_memory_health_invocations: rounds * 2,
    sql_executed: false, business_fixtures_created: false,
    monthly_availability_measured: false, remote_acceptance_claimed: false,
    limits: [
      'No server.ts listener, real transport, Supabase readiness, persistence or user workflow checked.',
      'In-memory IncomingMessage/ServerResponse exercise technical health through the real Express composition.',
      'Controller restart is explicit, not an installed supervisor or production failover.',
      'Three local samples do not establish monthly availability or production RTO.',
    ],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv[2] === '--worker' && process.argv.length === 3 && process.send) {
    worker().catch(() => { process.send?.({ type: 'failure', category: 'offline_composition_or_liveness_failed' }); process.exitCode = 1; });
  } else if (process.argv.length === 2) {
    measureLocalRecovery().then(report => console.info(JSON.stringify(report, null, 2)))
      .catch(() => { console.error('LOCAL_RECOVERY_FAILED; no remote acceptance claimed.'); process.exitCode = 1; });
  } else {
    console.error('Uso: node scripts/measure-local-recovery.mjs');
    process.exitCode = 1;
  }
}
