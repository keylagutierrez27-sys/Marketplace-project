import assert from 'node:assert/strict';
import { readWorkerBindings } from '../../apps/api/src/composition/worker-bindings.ts';
import { testTransportLifecycle } from './transport-tests.ts';
import { manifest } from 't062:docs-manifest';
const P = '10000000-0000-4000-8000-000000000001';
const R = '20000000-0000-4000-8000-000000000001';
const K = '30000000-0000-4000-8000-000000000001';
interface LocalService { fetch(request: Request): Promise<Response> }
interface TestBindings { FIRST: LocalService; SECOND: LocalService; MISSING: LocalService; INVALID: LocalService }

export default {
  async test(_controller: unknown, env: TestBindings) {
    let checks = 0;
    const expect = (value: unknown) => { assert.ok(value); checks++; };
    checks += await testTransportLifecycle();
    for (const service of [env.FIRST, env.SECOND]) {
      const initial = await service.fetch(new Request('https://application-probe.invalid/__probe/counters'));
      const counters = await initial.json() as Record<string, number>;
      expect(counters.productInsert === 0 && counters.requestInsert === 0 && counters.requestUpdate === 0 && counters.active === 0);
    }
    async function call(service: LocalService, path: string, options: { token?: string; body?: object; method?: string; revision?: string; mode?: string } = {}) {
      const response = await service.fetch(new Request(`https://application-probe.invalid${path}`, {
        method: options.method ?? (options.body ? 'POST' : 'GET'),
        headers: { ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(options.revision ? { 'x-probe-revision': options.revision } : {}),
          ...(options.mode ? { 'x-probe-mode': options.mode } : {}) },
        ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      }));
      expect(response.headers.get('cache-control') === 'no-store');
      expect(!response.headers.has('x-powered-by'));
      const text = await response.text();
      expect(!text.includes('private-error-marker') && !text.includes('sb_publishable_workerd_probe'));
      return { status: response.status, body: JSON.parse(text) };
    }
    for (const values of [{}, { SUPABASE_URL: 'https://worker-probe.invalid' },
      { SUPABASE_URL: 'http://private-invalid', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_probe' },
      { SUPABASE_URL: 'https://worker-probe.invalid', SUPABASE_PUBLISHABLE_KEY: 'sb_secret_probe' }]) {
      assert.throws(() => readWorkerBindings(values)); checks++;
    }
    for (const service of [env.MISSING, env.INVALID]) {
      const bad = await call(service, '/api/v1/health'); expect(bad.status === 503);
    }
    for (const service of [env.FIRST, env.SECOND]) {
      expect((await call(service, '/api/v1/health')).status === 200);
      expect((await call(service, '/api/v1/no-such-route', { token: 'probe-a' })).status === 404);
      const before = await call(service, '/api/v1/products');
      expect(before.status === 200 && before.body.items[0].title === 'before');
      const after = await call(service, '/api/v1/products', { revision: 'after', token: 'probe-invalid' });
      expect(after.status === 200 && after.body.items[0].title === 'after');
      expect(Object.keys(after.body.items[0]).sort().join(',') === 'category,condition_description,created_at,description,id,price_amount,title');
      expect((await call(service, `/api/v1/products/${P}`)).status === 200);
      expect((await call(service, '/api/v1/session', { token: 'probe-invalid' })).status === 401);
      expect((await call(service, '/api/v1/products', { method: 'POST', token: 'probe-disabled', body: {} })).status === 403);
      expect((await call(service, '/api/v1/session', { token: 'probe-a', mode: 'provider-denied' })).status === 503);
      expect((await call(service, '/api/v1/products', { mode: 'provider-denied' })).status === 503);
      const counters = await call(service, '/__probe/counters');
      expect(counters.body.view === 4 && counters.body.unexpected === 0);
    }
    const input = { title: 'Probe', description: 'Probe', category: 'Probe', price_amount: '1.230', condition_description: 'Probe' };
    expect((await call(env.FIRST, '/api/v1/products', { token: 'probe-a', body: { ...input, price_amount: '1.231' } })).status === 422);
    let counts = (await call(env.FIRST, '/__probe/counters')).body;
    expect(counts.productInsert === 0);
    const product = await call(env.FIRST, '/api/v1/products', { token: 'probe-a', body: input });
    expect(product.status === 201 && product.body.price_amount === '1.23');
    const requestBody = { product_id: P, idempotency_key: K };
    expect((await call(env.FIRST, '/api/v1/requests', { token: 'probe-a', body: requestBody })).status === 403);
    const sent = await call(env.FIRST, '/api/v1/requests', { token: 'probe-b', body: requestBody });
    expect(sent.status === 201 && sent.body.status === 'pending');
    const repeated = await call(env.FIRST, '/api/v1/requests', { token: 'probe-b', body: requestBody });
    expect(repeated.status === 200 && repeated.body.id === sent.body.id);
    expect((await call(env.FIRST, `/api/v1/requests/${R}`, { token: 'probe-c' })).status === 404);
    expect((await call(env.FIRST, `/api/v1/requests/${R}/decision`, { token: 'probe-b', body: { status: 'accepted' } })).status === 403);
    const accepted = await call(env.FIRST, `/api/v1/requests/${R}/decision`, { token: 'probe-a', body: { status: 'accepted' } });
    expect(accepted.status === 200 && accepted.body.status === 'accepted');
    expect((await call(env.FIRST, `/api/v1/requests/${R}/decision`, { token: 'probe-a', body: { status: 'accepted' } })).status === 200);
    expect((await call(env.FIRST, `/api/v1/requests/${R}/decision`, { token: 'probe-a', body: { status: 'rejected' } })).status === 409);
    expect((await call(env.FIRST, '/api/v1/requests?direction=sent', { token: 'probe-b' })).status === 200);
    counts = (await call(env.FIRST, '/__probe/counters')).body;
    expect(counts.productInsert === 1 && counts.requestInsert === 1 && counts.requestUpdate === 1 && counts.unexpected === 0);
    expect((await call(env.SECOND, '/api/v1/requests', { token: 'probe-b', body: requestBody })).status === 201);
    const rejected = await call(env.SECOND, `/api/v1/requests/${R}/decision`, { token: 'probe-a', body: { status: 'rejected' } });
    expect(rejected.status === 200 && rejected.body.status === 'rejected');
    expect((await call(env.SECOND, `/api/v1/requests/${R}/decision`, { token: 'probe-a', body: { status: 'accepted' } })).status === 409);
    counts = (await call(env.SECOND, '/__probe/counters')).body;
    expect(counts.requestInsert === 1 && counts.requestUpdate === 1 && counts.unexpected === 0);
    for (const service of [env.FIRST, env.SECOND]) {
      // Actual resources from the installed package, not a placeholder or CDN.
      for (const [path, expected] of Object.entries(manifest.resources) as [string, {sha256: string; type: string}][]) {
        const response = await service.fetch(new Request(`https://application-probe.invalid${path}`));
        expect(response.status === 200 && response.headers.get('cache-control') === 'no-store');
        expect(response.headers.get('content-type')?.includes(expected.type));
        const bytes = await response.arrayBuffer();
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
        expect(hash === expected.sha256);
      }
      for (const path of ['/api/docs', '/api/docs/']) {
        const response = await service.fetch(new Request(`https://application-probe.invalid${path}`));
        const html = await response.text();
        expect(response.status === 200 && response.headers.get('cache-control') === 'no-store');
        expect(response.headers.get('content-security-policy')?.includes("connect-src 'self'"));
        expect(response.headers.get('x-content-type-options') === 'nosniff');
        expect(!/https?:\/\//.test(html) && html.includes('/api/docs/assets/swagger-ui-bundle.js') && html.includes('/api/docs/assets/swagger-ui.css'));
      }
      const init = await service.fetch(new Request('https://application-probe.invalid/api/docs/init.js'));
      const script = await init.text();
      expect(init.status === 200 && init.headers.get('cache-control') === 'no-store');
      for (const flag of ["url:'/api/openapi.json'", 'validatorUrl:null', 'persistAuthorization:false', 'queryConfigEnabled:false', 'supportedSubmitMethods:[]', 'tryItOutEnabled:false']) expect(script.includes(flag));
      expect((await call(service, '/api/docs/assets/not-allowed.js', { token: 'probe-a' })).status === 404);
      for (const mode of ['transport-error', 'transport-timeout']) {
        const failed = await call(service, '/api/v1/session', { token: 'probe-a', mode });
        expect(failed.status === 503 && failed.body.error.code === 'provider_unavailable');
      }
      const timedOut = await call(service, '/api/v1/products', { mode: 'transport-timeout' });
      expect(timedOut.status === 503 && timedOut.body.error.code === 'provider_unavailable');
      counts = (await call(service, '/__probe/counters')).body;
      expect(counts.aborted === 2 && counts.active === 0 && counts.timers === 0);
      expect((await call(service, '/api/v1/session', { token: 'probe-a' })).status === 200);
      expect((await call(service, '/api/v1/products')).status === 200);
      const beforeOversize = (await call(service, '/__probe/counters')).body;
      const tooLarge = await call(service, '/api/v1/products', { token: 'probe-a', body: { title: 'x'.repeat(70 * 1024) } });
      expect(tooLarge.status === 400);
      counts = (await call(service, '/__probe/counters')).body;
      expect(counts.active === 0 && counts.timers === 0 && counts.unexpected === 0);
      expect(counts.productInsert === beforeOversize.productInsert);
    }
    // Egress is a Worker that denies locally; this is dispatch, never a network service.
    const denied = await fetch('https://egress-denied.invalid/');
    expect(denied.status === 503);
    console.log(JSON.stringify({ t062: 'socketless-application', checks, validIsolates: 2,
      missingInvalidBindings: true, sdkTransport: 'in-memory-only', apiRoutes: 'public-session-product-request-decision',
      workerCache: 'bypass', embeddedSwagger: true, transportLifecycle: true,
      networkService: false, socketCount: 0, sql: false, provisionedData: false }));
  },
};
