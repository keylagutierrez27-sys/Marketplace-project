import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import encoding from 'k6/encoding';
import { SharedArray } from 'k6/data';
import { Counter, Trend } from 'k6/metrics';
import { buildSchedule, prepareProfile, selectRead, stageAt, validReadPayload } from './profile.mjs';

// Only this public task file is opened. No .env, JWT file, seed or dataset file.
const offlineInspection = __ENV.UNIMARKET_K6_OFFLINE_INSPECT === '1';
if (offlineInspection && (__ENV.K6_NO_USAGE_REPORT !== 'true' || __ENV.K6_LOG_OUTPUT !== 'none')) {
  throw new Error('K6_PROFILE_BLOCKED: offline_inspection_output.');
}
const prepared = offlineInspection
  ? { ...buildSchedule('progressive', 2000), tokens: [], poolSize: 0, maxRequests: 0,
    perVuQuota: 0, registeredAccounts: 0, visibleProducts: 0, productIds: [], apiBase: null }
  : prepareProfile(__ENV, open('../../specs/002-first-delivery/tasks.md'),
    value => encoding.b64decode(value, 'rawurl', 's'));
const pool = offlineInspection ? [] : new SharedArray('unimarket-approved-jwt-pool', () => prepared.tokens);
const { tokens: _tokens, ...profile } = prepared;
const routeRequests = new Counter('load_route_requests');
const observedVUs = new Trend('load_observed_vus');
const abort = reason => exec.test.abort(`UNIMARKET_K6_STOP: ${reason}`);
const names = ['catalog_list_public', 'catalog_detail_public', 'session_private'];

const thresholds = {
  'checks{scope:load}': ['rate>=0.99'],
  'http_req_failed{scope:load}': ['rate<0.01', { threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }],
};
for (const name of names) thresholds[`load_route_requests{route:${name}}`] = ['count>=0'];
// Sentinel thresholds materialize tagged submetrics; they are not acceptance
// criteria for an unvisited stage. The summary retains actual counts separately.
for (const window of profile.timeline) {
  thresholds[`http_req_duration{scope:load,stage:${window.name},resource:catalog}`] = ['avg>=0'];
  thresholds[`http_req_failed{scope:load,stage:${window.name}}`] = ['rate>=0'];
  thresholds[`checks{scope:load,stage:${window.name}}`] = ['rate>=0'];
  thresholds[`load_route_requests{stage:${window.name}}`] = ['count>=0'];
  thresholds[`load_observed_vus{stage:${window.name}}`] = ['max>=0'];
}
if (profile.profile === 'progressive' && profile.maxVUs >= 500) {
  thresholds['http_req_duration{scope:load,stage:hold_500,resource:catalog}'] = ['p(95)<300'];
  thresholds['load_route_requests{stage:hold_500,resource:catalog}'] = ['count>0'];
}
export const options = {
  scenarios: { catalog: profile.profile === 'progressive'
    ? { executor: 'ramping-vus', startVUs: 0, stages: profile.stages, gracefulRampDown: '30s', gracefulStop: '30s' }
    : { executor: 'constant-vus', vus: profile.maxVUs, duration: `${profile.durationSeconds}s`, gracefulStop: '30s' } },
  setupTimeout: '60s', thresholds, insecureSkipTLSVerify: false, maxRedirects: 0,
  noCookiesReset: false, discardResponseBodies: false,
  systemTags: ['status', 'method', 'name', 'scenario', 'error_code', 'expected_response'],
  summaryTrendStats: ['min', 'med', 'p(95)', 'p(99)', 'max'],
};

function verified(response, read, context) {
  if (response.status === 429) { abort('provider_limit'); return false; }
  if ([301, 302, 303, 307, 308, 401, 403, 404].includes(response.status)) { abort('access_or_target_discrepancy'); return false; }
  if (response.status !== 200) return false;
  let body;
  try { body = response.json(); } catch { abort('invalid_response_contract'); return false; }
  const noStore = String(response.headers['Cache-Control'] ?? response.headers['cache-control'] ?? '').split(',').some(v => v.trim().toLowerCase() === 'no-store');
  if (!noStore || !validReadPayload(read.route, body, context)) { abort('invalid_response_contract'); return false; }
  return true;
}

export function setup() {
  if (offlineInspection) { abort('offline_inspection_never_runs_http'); return; }
  // Identity/enablement validation is outside the timed mix, but within budget.
  // No login/refresh loop or privileged key is used during load.
  for (const identity of pool) {
    const response = http.get(`${profile.apiBase}/session`, {
      headers: { Authorization: `Bearer ${identity.token}`, Accept: 'application/json' },
      redirects: 0, timeout: '5s', tags: { name: 'pool_preflight', scope: 'setup', stage: 'setup', resource: 'session' },
    });
    if (!verified(response, { route: 'session_private' }, identity)) { abort('jwt_pool_preflight_failed'); return; }
  }
}

export default function () {
  if (offlineInspection) { abort('offline_inspection_never_runs_http'); return; }
  const read = selectRead(exec.vu.iterationInInstance, exec.vu.idInTest, profile);
  const stage = stageAt(profile, (Date.now() - exec.scenario.startTime) / 1000);
  if (!read || stage === 'outside_plan' || exec.instance.vusActive > profile.maxVUs) { abort('approved_budget_or_profile_exhausted'); return; }
  const identity = read.tokenIndex === undefined ? null : pool[read.tokenIndex];
  observedVUs.add(exec.instance.vusActive, { stage });
  const response = http.get(profile.apiBase + read.path, {
    headers: { Accept: 'application/json', ...(identity ? { Authorization: `Bearer ${identity.token}` } : {}) },
    redirects: 0, timeout: '5s',
    tags: { name: read.route, route: read.route, scope: 'load', stage, resource: read.resource },
  });
  routeRequests.add(1, { route: read.route, stage, resource: read.resource });
  const valid = verified(response, read, identity ?? { expectedProductId: read.path.split('/').slice(-1)[0] });
  check(valid, { approved_read_contract: value => value }, { scope: 'load', stage, route: read.route });
  sleep(1);
}

export function handleSummary(data) {
  // Deliberate whitelist: never serialize options, URLs, pool, bodies or headers.
  const metricNames = ['http_req_duration{scope:load,stage:hold_500,resource:catalog}',
    'http_req_failed{scope:load}', 'checks{scope:load}', 'http_reqs', 'iterations', 'vus', 'vus_max',
    ...names.map(name => `load_route_requests{route:${name}}`),
    ...profile.timeline.flatMap(window => [
      `http_req_duration{scope:load,stage:${window.name},resource:catalog}`,
      `http_req_failed{scope:load,stage:${window.name}}`, `checks{scope:load,stage:${window.name}}`,
      `load_route_requests{stage:${window.name}}`, `load_observed_vus{stage:${window.name}}`,
    ])];
  const metrics = {};
  for (const name of metricNames) {
    const source = data.metrics[name]?.values;
    if (source) metrics[name] = Object.fromEntries(Object.entries(source).filter(([key, value]) =>
      ['count', 'rate', 'min', 'max', 'med', 'p(95)', 'p(99)', 'value'].includes(key) && typeof value === 'number'));
  }
  return { stdout: JSON.stringify({ offline_inspection: offlineInspection, profile: profile.profile, max_vus_approved: offlineInspection ? 0 : profile.maxVUs,
    identities_in_pool: profile.poolSize, registered_accounts_declared: profile.registeredAccounts,
    visible_products_declared: profile.visibleProducts, request_budget: profile.maxRequests,
    duration_seconds: profile.durationSeconds, metrics,
    limits: ['Declared accounts are not a measured count; VUs are not distinct users.',
      'CPU/RAM/provider cost and hard limits require the approved external monitor.',
      'No monthly availability or production capacity is established by this summary.'] }, null, 2) + '\n' };
}
