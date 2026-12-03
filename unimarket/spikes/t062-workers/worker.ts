// T062 viability entry only: not the application's deployment entrypoint.
// Reuse the existing Express factory; do not import server.ts or its file loader.
import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { createApp } from '../../apps/api/src/composition/app.ts';
import { createClient } from '@supabase/supabase-js';
import { AccessFailure } from '../../apps/api/src/modules/users/application/access-ports.ts';

const handler = httpServerHandler(createServer(createApp()));
let syntheticSourceReads = 0;
let catalogRevision = 'before';
let catalogReads = 0;
const syntheticUser = '00000000-0000-4000-8000-000000000001';
// Actual application composition/cache, external ports replaced only in spike.
const composed = httpServerHandler(createServer(createApp({
  access: {
    async verifyIdentity(jwt) {
      if (!['synthetic-enabled', 'synthetic-disabled'].includes(jwt)) throw new AccessFailure('unauthorized');
      return { user_id: syntheticUser };
    },
    async readMembership(user_id, jwt) { return { user_id, enabled: jwt === 'synthetic-enabled' }; },
  },
  products: {
    async insert() { throw new Error('Not part of this probe'); },
    async list() {
      catalogReads++;
      return [{ id: '10000000-0000-4000-8000-000000000001', owner_id: syntheticUser,
        title: catalogRevision, description: 'Synthetic probe', category: 'Probe', price_amount: '1.23',
        condition_description: 'Probe', is_available: true, created_at: '2026-11-26T00:00:00.000Z' }];
    },
    async detail() { return null; },
  },
  requests: {
    async findOwnAttempt() { return null; }, async insert() { throw new Error('Not part of this probe'); },
    async read() { return null; }, async list() { return []; }, async update() { return null; },
  },
})));

export default {
  async fetch(request: Request, env: { UNIMARKET_VIABILITY?: string }, context: unknown) {
    if (env.UNIMARKET_VIABILITY !== 'synthetic') {
      return new Response('Viability binding required', {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    const pathname = new URL(request.url).pathname;
    if (pathname === '/__viability/composed-catalog') {
      catalogRevision = request.headers.get('x-synthetic-revision') === 'after' ? 'after' : 'before';
      const url = new URL(request.url); url.pathname = '/api/v1/products';
      const response = await composed.fetch(new Request(url, request), env, context);
      const headers = new Headers(response.headers); headers.set('x-probe-source-reads', String(catalogReads));
      return new Response(response.body, { status: response.status, headers });
    }
    if (pathname === '/__viability/bypass') {
      // Probe only: authoritative double called on every request, no cache.
      syntheticSourceReads++;
      return Response.json({
        revision: request.headers.get('x-synthetic-revision'),
        sourceReads: syntheticSourceReads,
        cacheLookups: 0,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (pathname === '/__viability/failures') {
      const options = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
      const invalid = createClient('https://synthetic-probe.invalid', 'synthetic-public-not-a-credential', {
        auth: options,
        global: { fetch: async () => Response.json({ message: 'synthetic-invalid', code: 'bad_jwt' }, { status: 401 }) },
      });
      const auth = await invalid.auth.getUser('synthetic-invalid-jwt');
      const unavailable = createClient('https://synthetic-probe.invalid', 'synthetic-public-not-a-credential', {
        auth: options,
        global: { fetch: async () => { throw new TypeError('synthetic-connection-failure'); } },
      });
      // Avoid SDK GET retry backoff in this deterministic failure probe.
      const query = await unavailable.from('synthetic_probe').select('id').retry(false);
      return Response.json({
        invalidAuthDenied: auth.error !== null && auth.data.user === null,
        connectionFailureNotSuccess: query.error !== null && query.data === null,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (pathname === '/__viability/egress') {
      // globalOutbound is the deny service, not an internet/network binding.
      const denied = await fetch('https://egress-probe.invalid/');
      return new Response(JSON.stringify({ denied: denied.status === 503 }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }
    if (pathname === '/__viability/dependencies') {
      let calls = 0;
      const client = createClient('https://synthetic-probe.invalid', 'synthetic-public-not-a-credential', {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: async () => {
          calls++;
          return new Response('[]', { headers: { 'Content-Type': 'application/json' } });
        } },
      });
      const { data, error } = await client.from('synthetic_probe').select('id');
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('synthetic-probe'));
      return new Response(JSON.stringify({
        sdkMockTransport: calls === 1 && error === null && Array.isArray(data) && data.length === 0,
        webCrypto: digest.byteLength === 32,
      }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
    return handler.fetch(request, env, context);
  },
};
