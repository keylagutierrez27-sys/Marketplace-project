import { test, expect } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { offlineEnvironment } from '../scripts/test-environment.mjs';
import { productContractCases, catalogRows, validProductInput } from './fixtures/products.mjs';
import { requestContractCases } from './fixtures/requests.mjs';
import { createRealRequestFixture } from './helpers/request-real-fixture.mjs';
import { withHttpHarness } from './helpers/http-harness.mjs';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { createPublicProductCases } from '../apps/api/dist/modules/catalog/application/public-products.js';
import { createProductRouter } from '../apps/api/dist/modules/catalog/presentation/product-routes.js';
import { createRequestRouter } from '../apps/api/dist/modules/agreements/presentation/request-routes.js';
import { createSessionRouter } from '../apps/api/dist/modules/users/presentation/session-routes.js';
import { createAccess } from '../apps/api/dist/modules/users/application/get-session.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';

test('T050: once operaciones HTTP reales concuerdan con OpenAPI, sin persistir inválidos', async () => {
  const captures = [];
  async function capture(base, path, method = 'GET', input, authorization = 'Bearer synthetic-test-only') {
    const response = await fetch(base + '/api/v1' + path, {
      method, headers: { 'content-type': 'application/json', authorization }, ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
    const observation = { path, method, status: response.status, cache_control: response.headers.get('cache-control'), response: await response.json(), ...(input === undefined ? {} : { request: input }) };
    captures.push(observation); return observation;
  }
  for (const item of productContractCases) {
    let rows = structuredClone(catalogRows); const before = structuredClone(rows); const inserts = [];
    const repository = {
      async insert(input) {
        inserts.push(input);
        const row = { ...input, id: '10000000-0000-4000-8000-000000000100', owner_id: item.actorId, is_available: true, created_at: '2026-11-26T13:00:00.000Z' };
        rows.push(row); return row;
      },
      async list() { return item.expectedRows ?? []; }, async detail() { return item.expectedRows?.[0] ?? null; },
    };
    const cases = createProductCases({ requireEnabled: async () => ({ user_id: item.actorId, enabled: true }) }, repository);
    const publicCases = createPublicProductCases({ async list() { return item.expectedRows ?? []; }, async detail() { return item.expectedRows?.[0] ?? null; } });
    await withHttpHarness(createProductRouter, { cases, publicCases, guard: (_req, res, next) => { res.locals.jwt = item.bearer; next(); } }, async base => {
      const write = ['create', 'invalid'].includes(item.kind);
      const result = await capture(base, item.kind === 'detail' ? `/products/${item.productId}` : '/products', write ? 'POST' : 'GET', write ? item.input : undefined);
      expect(result.status).toBe(item.status);
      if (item.kind === 'invalid') {
        expect(result.response.error.fields.length).toBeGreaterThan(0); expect(inserts).toEqual([]); expect(rows).toEqual(before);
      }
    });
  }
  for (const item of requestContractCases) {
    const fixture = createRealRequestFixture(item);
    const guard = (_req, res, next) => { if (item.authorization === '') throw new AccessFailure('unauthorized'); res.locals.jwt = item.bearer; next(); };
    await withHttpHarness(createRequestRouter, { ...fixture, guard }, async base => {
      const path = item.action === 'send' ? '/requests' : item.action === 'decision' ? `/requests/${item.requestId}/decision` : item.action === 'detail' ? `/requests/${item.requestId}` : `/requests${item.direction === undefined ? '' : '?direction=' + item.direction}`;
      const write = ['send', 'decision'].includes(item.action);
      const result = await capture(base, path, write ? 'POST' : 'GET', write ? item.input : undefined);
      expect(result.status).toBe(item.status);
      if (item.id === 'send-retry-hidden') {
        expect(fixture.calls.map(call => call.operation)).toEqual(['authorize', 'findOwnAttempt']);
        expect(fixture.snapshot()).toEqual(item.beforeRows);
      }
    });
  }
  const access = createAccess({ async verifyIdentity() { return { user_id: catalogRows[0].owner_id }; }, async readMembership(user_id) { return { user_id, enabled: true }; } });
  await withHttpHarness(createSessionRouter, access, async base => {
    expect((await capture(base, '/session')).status).toBe(200);
    expect((await capture(base, '/session', 'GET', undefined, '')).status).toBe(401);
  });
  const ownRow={...catalogRows[0]};
  const ownCases=createProductCases(access,{async owned(){return ownRow;},async listOwned(){return [ownRow];},async update(_id,_user,input){return {...ownRow,...input};}});
  await withHttpHarness(createProductRouter,{cases:ownCases,publicCases:createPublicProductCases({}),guard:(_req,res,next)=>{res.locals.jwt='synthetic';next();}},async base=>{
    expect((await capture(base,'/my/products')).status).toBe(200);
    expect((await capture(base,`/my/products/${ownRow.id}`)).status).toBe(200);
    expect((await capture(base,`/products/${ownRow.id}`,'PATCH',validProductInput)).status).toBe(200);
  });
  const validate = values => spawnSync('python', ['tools/openapi/validate_http.py'], { input: JSON.stringify(values), encoding: 'utf8', env: { ...offlineEnvironment(), PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }, windowsHide: true });
  const correct = validate(captures);
  expect(correct.error).toBeUndefined(); expect(correct.stdout.trim()).toMatch(/^OPENAPI_HTTP_PASS /); expect(correct.status).toBe(0);
  console.info(correct.stdout.trim());
  for (const mutate of [value => { value[0].cache_control = 'public'; }, value => { value[0].status = 418; }, value => { value[0].response = { undocumented: true }; }]) {
    const bad = structuredClone(captures); mutate(bad); const result = validate(bad); expect(result.status).toBe(1);
  }
}, 30000);
