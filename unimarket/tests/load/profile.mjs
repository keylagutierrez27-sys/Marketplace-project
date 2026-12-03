// Pure configuration/contract logic, shared by k6 and offline Node checks.
// No environment-file reader, filesystem, HTTP client or provider SDK.
export const levels = [50, 100, 250, 500, 1000, 1500, 2000];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const gates = ['T034', 'T035', 'T036', 'T037', 'T038', 'T051', 'T057'];
const blocked = name => { throw new Error(`K6_PROFILE_BLOCKED: ${name}.`); };

function required(env, name) {
  if (typeof env[name] !== 'string' || !env[name].trim()) blocked(name);
  return env[name];
}
function integer(env, name, min, max) {
  const value = required(env, name);
  if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < min || Number(value) > max) blocked(name);
  return Number(value);
}
function json(env, name) {
  try { return JSON.parse(required(env, name)); } catch { return blocked(name); }
}

export function buildSchedule(profile, maxVUs) {
  if (!['smoke1', 'smoke5', 'progressive'].includes(profile)
    || (profile === 'smoke1' && maxVUs !== 1) || (profile === 'smoke5' && maxVUs !== 5)
    || (profile === 'progressive' && !levels.includes(maxVUs))) blocked('profile_and_vus');
  const stages = [];
  const timeline = [];
  let durationSeconds = profile === 'smoke1' ? 30 : 60;
  if (profile === 'progressive') {
    durationSeconds = 0;
    for (const value of levels.filter(n => n <= maxVUs)) {
      stages.push({ duration: '60s', target: value }, { duration: '120s', target: value });
      timeline.push({ start: durationSeconds, end: durationSeconds + 60, name: `ramp_${value}` },
        { start: durationSeconds + 60, end: durationSeconds + 180, name: `hold_${value}` });
      durationSeconds += 180;
    }
    stages.push({ duration: '60s', target: 0 });
    timeline.push({ start: durationSeconds, end: durationSeconds + 60, name: 'ramp_down' });
    durationSeconds += 60;
  } else timeline.push({ start: 0, end: durationSeconds, name: profile });
  return { profile, maxVUs, stages, timeline, durationSeconds };
}

export function prepareProfile(env, taskText, decodePayload, nowSeconds = Math.floor(Date.now() / 1000)) {
  for (const name of ['UNIMARKET_K6_ALLOW_REMOTE', 'UNIMARKET_K6_CAPACITY_APPROVED', 'UNIMARKET_K6_MONITOR_APPROVED']) {
    if (env[name] !== 'approved') blocked(name);
  }
  if (env.UNIMARKET_TARGET !== 'development') blocked('UNIMARKET_TARGET');
  if (env.UNIMARKET_K6_GENERATORS !== '1') blocked('UNIMARKET_K6_GENERATORS');
  if (env.K6_NO_USAGE_REPORT !== 'true') blocked('K6_NO_USAGE_REPORT');
  if (env.K6_LOG_OUTPUT !== 'none') blocked('K6_LOG_OUTPUT');
  for (const name of ['K6_HTTP_DEBUG', 'K6_OUT', 'K6_CLOUD_TOKEN', 'K6_SUMMARY_EXPORT']) {
    if (env[name]) blocked(name);
  }
  if (env.K6_INSECURE_SKIP_TLS_VERIFY === 'true') blocked('K6_INSECURE_SKIP_TLS_VERIFY');
  for (const id of gates) if (!new RegExp(`^- \\[x\\] ${id}\\b`, 'im').test(taskText)) blocked(id);

  const project = required(env, 'UNIMARKET_K6_PROJECT_ID');
  if (!/^[a-z]{20}$/.test(project) || project !== required(env, 'UNIMARKET_K6_CONFIRMED_PROJECT_ID')) blocked('confirmed_project');
  // Narrow ASCII URL grammar; no browser URL polyfill or remote import required.
  const supabaseUrl = required(env, 'UNIMARKET_K6_SUPABASE_URL').replace(/\/$/, '');
  if (supabaseUrl !== `https://${project}.supabase.co`) blocked('approved_urls');
  const apiBase = required(env, 'UNIMARKET_K6_API_BASE_URL');
  const api = /^(https?):\/\/([a-z0-9.-]+|\[::1\])(?::([1-9]\d{0,4}))?\/api\/v1$/.exec(apiBase);
  if (!api || (api[3] && Number(api[3]) > 65535)
    || (api[1] !== 'https' && !['127.0.0.1', 'localhost', '[::1]'].includes(api[2]))
    || api[2].includes('..') || apiBase !== required(env, 'UNIMARKET_K6_CONFIRMED_API_BASE_URL')) blocked('approved_urls');

  const profile = required(env, 'UNIMARKET_K6_PROFILE');
  const maxVUs = integer(env, 'UNIMARKET_K6_MAX_VUS', 1, 2000);
  const schedule = buildSchedule(profile, maxVUs);
  const approved = json(env, 'UNIMARKET_K6_APPROVED_LEVELS');
  const reached = profile === 'progressive' ? levels.filter(n => n <= maxVUs) : [maxVUs];
  if (!Array.isArray(approved) || reached.some(n => !approved.includes(n))) blocked('approved_levels');

  const { durationSeconds } = schedule;

  const rawPool = required(env, 'UNIMARKET_K6_JWT_POOL');
  const rawIds = required(env, 'UNIMARKET_K6_PRODUCT_IDS');
  if (rawPool.length + rawIds.length > 16000 || /[^\x20-\x7e]/.test(rawPool + rawIds)) blocked('input_size');
  const encodedTokens = json(env, 'UNIMARKET_K6_JWT_POOL');
  if (!Array.isArray(encodedTokens) || encodedTokens.length < 1 || encodedTokens.length > 10) blocked('jwt_pool_size');
  const tokens = encodedTokens.map(token => {
    try {
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) throw new Error();
      const claims = JSON.parse(decodePayload(token.split('.')[1]));
      if (!uuid.test(claims.sub) || claims.role !== 'authenticated' || claims.iss !== `${supabaseUrl}/auth/v1`
        || !Number.isSafeInteger(claims.exp) || claims.exp <= nowSeconds + durationSeconds + 30 + 60 + 120) throw new Error();
      return { token, subject: claims.sub };
    } catch { return blocked('jwt_pool_claims'); }
  });
  if (new Set(tokens.map(t => t.subject)).size !== tokens.length) blocked('jwt_pool_distinct_subjects');
  if (tokens.length < maxVUs && env.UNIMARKET_K6_ALLOW_POOL_REUSE !== 'approved') blocked('jwt_pool_reuse');
  const productIds = json(env, 'UNIMARKET_K6_PRODUCT_IDS');
  if (!Array.isArray(productIds) || productIds.length < 1 || productIds.length > 20
    || productIds.some(id => typeof id !== 'string' || !uuid.test(id)) || new Set(productIds).size !== productIds.length) blocked('product_ids');
  const registeredAccounts = integer(env, 'UNIMARKET_K6_REGISTERED_ACCOUNTS', tokens.length, 1000000);
  const visibleProducts = integer(env, 'UNIMARKET_K6_VISIBLE_PRODUCTS', productIds.length, 1000000);
  const maxRequests = integer(env, 'UNIMARKET_K6_MAX_REQUESTS', tokens.length + maxVUs, 10000000);
  const perVuQuota = Math.floor((maxRequests - tokens.length) / maxVUs);
  return { ...schedule, apiBase, tokens, productIds,
    poolSize: tokens.length, registeredAccounts, visibleProducts, maxRequests, perVuQuota,
    peakTimeRequestBound: maxVUs * (durationSeconds + 30) + maxVUs + tokens.length };
}

export function stageAt(profile, elapsedSeconds) {
  return profile.timeline.find(t => elapsedSeconds >= t.start && elapsedSeconds < t.end)?.name ?? 'outside_plan';
}
export function selectRead(iteration, vu, profile) {
  if (!Number.isSafeInteger(iteration) || iteration < 0 || !Number.isSafeInteger(vu) || vu < 1 || vu > profile.maxVUs
    || iteration >= profile.perVuQuota) return null;
  const slot = (iteration + vu - 1) % 50;
  const tokenIndex = (vu - 1) % profile.poolSize;
  if (slot >= 45) return { route: 'session_private', path: '/session', tokenIndex, resource: 'session' };
  if (slot % 5 === 4) return { route: 'catalog_detail_public', path: `/products/${profile.productIds[(iteration + vu - 1) % profile.productIds.length]}`, resource: 'catalog' };
  const pages = Math.max(1, Math.ceil(profile.visibleProducts / 20));
  const offset = ((iteration + vu - 1) % pages) * 20;
  return { route: 'catalog_list_public', path: `/products?limit=20&offset=${offset}`, resource: 'catalog' };
}

function exactKeys(value, names) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === [...names].sort().join(',');
}
export function publicProduct(value) {
  if (!exactKeys(value, ['id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'created_at'])
    || !uuid.test(value.id) || typeof value.created_at !== 'string' || !Number.isFinite(Date.parse(value.created_at))
    || typeof value.price_amount !== 'string' || !/^(0|[1-9]\d{0,9})\.\d{2}$/.test(value.price_amount)) return false;
  return [['title', 160], ['description', 5000], ['category', 80], ['condition_description', 200]].every(([key, max]) =>
    typeof value[key] === 'string' && value[key].replace(/^ +| +$/g, '').length > 0 && Array.from(value[key]).length <= max);
}
export function validReadPayload(route, value, context) {
  if (route === 'session_private') return exactKeys(value, ['user_id', 'enabled']) && value.user_id === context.subject && value.enabled === true;
  if (route === 'catalog_detail_public') return publicProduct(value) && value.id === context.expectedProductId;
  return exactKeys(value, ['items', 'next_offset']) && Array.isArray(value.items) && value.items.length <= 20
    && value.items.every(publicProduct) && (value.next_offset === null || (Number.isInteger(value.next_offset) && value.next_offset >= 0 && value.next_offset <= 1000000));
}
