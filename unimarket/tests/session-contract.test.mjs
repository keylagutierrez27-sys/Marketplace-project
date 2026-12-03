import { describe, test, expect } from '@jest/globals';
import { Router } from 'express';
import { createAccess } from '../apps/api/dist/modules/users/application/get-session.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';
import { createSessionRouter, createBusinessGuard } from '../apps/api/dist/modules/users/presentation/session-routes.js';
import { withHttpHarness } from './helpers/http-harness.mjs';
import { sessionContractCases, accessTrace, createAccessDoubles, FixtureAccessFailure } from './fixtures/session.mjs';
import { assertSessionObservation, assertSessionEffects } from './helpers/session-assertions.mjs';

// T008 preparation checks retained; real router/harness are exercised only by T066 below.
// No private configuration, SDK transport or remote services.
test('T008: matriz íntegra, única, inmutable y trazada a ACC/RF/HU/CA', () => {
  expect(sessionContractCases).toHaveLength(23);
  expect(new Set(sessionContractCases.map(item => item.id)).size).toBe(23);
  expect([...new Set(sessionContractCases.flatMap(item => item.acceptance))].sort()).toEqual(Object.keys(accessTrace).sort());
  for (const item of sessionContractCases) {
    expect(Object.isFrozen(item)).toBe(true);
    expect(item.verification).toBe('local-contract:T066');
    expect(item.trace).toEqual([...new Set(item.acceptance.flatMap(acc => accessTrace[acc]))]);
    expect(item.trace.every(trace => /^RF-\d{2}\/HU-\d{2}\/CA-\d{2}$/.test(trace))).toBe(true);
    expect(item.status >= 400 ? item.expectedBusinessCalls === 0 : true).toBe(true);
    if (item.after) {
      const preceding = sessionContractCases.find(candidate => candidate.id === item.after);
      expect(preceding?.bearer).toBe(item.bearer);
      expect(preceding?.membership).toBe('enabled');
      expect(preceding?.target).toBe('guard');
    }
  }
});

test('T008: fixtures cubren actores, estados y fallos requeridos sin credenciales reales', () => {
  expect(new Set(sessionContractCases.map(item => item.actorId)).size).toBe(2);
  for (const identity of ['valid', 'not-called', 'invalid', 'expired', 'unavailable', 'unexpected']) {
    expect(sessionContractCases.some(item => item.identity === identity)).toBe(true);
  }
  for (const membership of ['enabled', 'not-enabled', 'disabled', 'unavailable']) {
    expect(sessionContractCases.some(item => item.membership === membership)).toBe(true);
  }
  expect(sessionContractCases.every(item => item.bearer.startsWith('synthetic-') && !item.bearer.includes('.'))).toBe(true);
  expect(sessionContractCases.some(item => item.untrusted.enabled === true && item.status === 403)).toBe(true);
  for (const target of ['session', 'guard']) {
    expect(sessionContractCases.some(item => item.target === target && item.identity === 'unavailable' && item.status === 503)).toBe(true);
    expect(sessionContractCases.some(item => item.target === target && item.identity === 'invalid' && item.status === 401)).toBe(true);
  }
});

test('T008: dobles aislados registran llamadas sin responder HTTP ni proveedores', async () => {
  const a = createAccessDoubles(sessionContractCases[0]);
  const b = createAccessDoubles(sessionContractCases[1]);
  const actor = await a.ports.verifyIdentity(sessionContractCases[0].bearer);
  await a.ports.readMembership(actor.user_id, sessionContractCases[0].bearer);
  expect(a.calls.map(call => call.operation)).toEqual(['identity', 'membership']);
  expect(b.calls).toEqual([]);
  expect(actor.user_id).not.toBe(sessionContractCases[1].actorId);
  expect(a.ports).not.toBe(b.ports);
});

test.each(['invalid', 'expired', 'unavailable', 'unexpected'])('T008: fixture de fallo %s conserva categoría sin proveedor', async identity => {
  const item = sessionContractCases.find(candidate => candidate.identity === identity);
  const double = createAccessDoubles(item);
  await expect(double.ports.verifyIdentity(item.bearer)).rejects.toBeInstanceOf(FixtureAccessFailure);
  await expect(double.ports.verifyIdentity(item.bearer)).rejects.toHaveProperty('kind', identity);
  expect(double.calls.every(call => call.operation === 'identity')).toBe(true);
});

// Mutation probes validate ASSERTION LOGIC against fixture expectations, not API
// behaviour. No fabricated router/response is used as business acceptance.
test.each(sessionContractCases.map(item => [item.id, item]))('T008: aserciones detectan estado/no-store incorrectos en %s', (_id, item) => {
  const observation = { status: item.status, cacheControl: 'no-store', body: item.expected };
  expect(() => assertSessionObservation(item, observation)).not.toThrow();
  expect(() => assertSessionObservation(item, { ...observation, status: 418 })).toThrow();
  expect(() => assertSessionObservation(item, { ...observation, cacheControl: 'public' })).toThrow();
});

test('T008: aserciones rechazan identidad/habilitación falsa y campos sensibles', () => {
  const item = sessionContractCases[0];
  for (const body of [
    { ...item.expected, user_id: sessionContractCases[1].actorId },
    { ...item.expected, enabled: false },
    { ...item.expected, token: 'synthetic-private-provider-detail' },
    { ...item.expected, email: 'synthetic@example.invalid' },
  ]) {
    expect(() => assertSessionObservation(item, { status: 200, cacheControl: 'no-store', body })).toThrow();
  }
});

test('T008: mensaje de fallo de aserción no reproduce el contenido privado observado', () => {
  const item = sessionContractCases.find(candidate => candidate.status === 503);
  for (const body of [
    { error: { ...item.expected.error, message: 'synthetic-private-provider-detail' } },
    { ...item.expected, stack: 'synthetic-private-provider-detail' },
  ]) {
    let failure;
    try { assertSessionObservation(item, { status: item.status, cacheControl: 'no-store', body }); } catch (error) { failure = error; }
    expect(failure).toBeDefined();
    expect(String(failure)).not.toContain('synthetic-private-provider-detail');
  }
});

test('T008: aserciones de efectos detectan identidad equivocada, orden y ejecución tras denegar', () => {
  const item = sessionContractCases.find(candidate => candidate.id === 'G01');
  const calls = [
    { operation: 'identity', jwt: item.bearer },
    { operation: 'membership', userId: item.actorId, jwt: item.bearer },
    { operation: 'business', userId: item.actorId },
  ];
  expect(() => assertSessionEffects(item, calls)).not.toThrow();
  expect(() => assertSessionEffects(item, [calls[1], calls[0], calls[2]])).toThrow();
  expect(() => assertSessionEffects(item, [calls[0], { ...calls[1], userId: 'synthetic-forged' }, calls[2]])).toThrow();
  expect(() => assertSessionEffects(item, [{ ...calls[0], jwt: 'synthetic-other' }, ...calls.slice(1)])).toThrow();
  expect(() => assertSessionEffects(item, [...calls, calls[1]])).toThrow();
  expect(() => assertSessionEffects(item, [...calls, { operation: 'unexpected' }])).toThrow();
  const denied = sessionContractCases.find(candidate => candidate.id === 'G08');
  expect(() => assertSessionEffects(denied, calls)).toThrow();
  expect(() => assertSessionEffects(denied, calls.slice(0, 2))).not.toThrow();
  const absent = sessionContractCases.find(candidate => candidate.id === 'G03');
  expect(() => assertSessionEffects(absent, [])).not.toThrow();
  expect(() => assertSessionEffects(absent, [calls[0]])).toThrow();
});

describe('T066: contratos HTTP con router/guard reales y casos de uso M01', () => {
  test.each(sessionContractCases.map(item => [item.id, item]))('%s: sesión/guard real', async (_id, item) => {
    const doubles = createAccessDoubles(item);
    let warming = Boolean(item.after);
    const ports = {
      async verifyIdentity(jwt) {
        try { return await doubles.ports.verifyIdentity(jwt); }
        catch (error) {
          if (error.kind === 'invalid' || error.kind === 'expired') throw new AccessFailure('unauthorized');
          if (error.kind === 'unavailable') throw new AccessFailure('provider_unavailable');
          throw error;
        }
      },
      async readMembership(id, jwt) {
        try {
          const row = await doubles.ports.readMembership(id, jwt);
          return warming ? { ...row, enabled: true } : row;
        } catch { throw new AccessFailure('provider_unavailable'); }
      },
    };
    const access = createAccess(ports);
    const factory = () => {
      const router = Router(); router.use(createSessionRouter(access));
      router.post('/technical-guard', createBusinessGuard(access), async (_request, response) => {
        await doubles.ports.executeBusiness(response.locals.actor); response.status(204).end();
      });
      return router;
    };
    await withHttpHarness(factory, {}, async base => {
      const headers = { authorization: item.authorization, 'content-type': 'application/json' };
      if (warming) {
        expect((await fetch(`${base}/api/v1/technical-guard`, { method: 'POST', headers, body: '{}' })).status).toBe(204);
        doubles.calls.length = 0; warming = false;
      }
      const response = await fetch(`${base}/api/v1/${item.target === 'session' ? 'session' : 'technical-guard'}`, {
        method: item.target === 'session' ? 'GET' : 'POST', headers,
        ...(item.target === 'guard' ? { body: JSON.stringify(item.untrusted) } : {}),
      });
      assertSessionObservation(item, {
        status: response.status, cacheControl: response.headers.get('cache-control'),
        body: response.status === 204 ? null : await response.json(),
      });
      assertSessionEffects(item, doubles.calls);
    });
  });
});
