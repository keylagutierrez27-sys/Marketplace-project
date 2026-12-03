import { test, expect, jest } from '@jest/globals';
import express from 'express';
import { createRequestSupabaseClient } from '../apps/api/dist/shared/infrastructure/supabase-client.js';
import { HttpFailure, authFailure } from '../apps/api/dist/shared/presentation/http-errors.js';
import { withHttpHarness } from './helpers/http-harness.mjs';

const configuration = { url: 'https://foundation.invalid', publishableKey: 'sb_publishable_synthetic_not_a_credential' };

test('cada petición crea un cliente aislado con JWT y sin sesión persistida/refresco', () => {
  const createClient = jest.fn((_url, _key, options) => ({ options }));
  const a = createRequestSupabaseClient(configuration, 'synthetic-actor-a', { createClient });
  const b = createRequestSupabaseClient(configuration, 'synthetic-actor-b', { createClient });
  expect(createClient).toHaveBeenCalledTimes(2);
  expect(a).not.toBe(b);
  expect(a.options.global.headers.Authorization).toBe('Bearer synthetic-actor-a');
  expect(b.options.global.headers.Authorization).toBe('Bearer synthetic-actor-b');
  expect(a.options.auth).toEqual({ persistSession: false, autoRefreshToken: false, detectSessionInUrl: false });
});

test.each(['', ' ', 'line\nbreak'])('rechaza bearer inválido sin crear cliente (%#)', jwt => {
  const createClient = jest.fn();
  expect(() => createRequestSupabaseClient(configuration, jwt, { createClient })).toThrow('Bearer ausente o inválido.');
  expect(createClient).not.toHaveBeenCalled();
});

test.each([
  { ...configuration, url: 'http://foundation.invalid' },
  { ...configuration, url: 'https://foundation.invalid/?private=synthetic' },
  { ...configuration, publishableKey: 'sb_secret_synthetic_forbidden' },
  { ...configuration, publishableKey: 'synthetic-service-role-not-allowed' },
])('rechaza configuración inválida/privilegiada sin mostrar valores (%#)', config => {
  const createClient = jest.fn();
  let message;
  try { createRequestSupabaseClient(config, 'synthetic-actor', { createClient }); } catch (error) { message = error.message; }
  expect(['Configuración inválida: SUPABASE_URL.', 'Configuración inválida: SUPABASE_PUBLISHABLE_KEY.']).toContain(message);
  expect(createClient).not.toHaveBeenCalled();
});

test('SDK real con transporte doble conserva RLS/JWT por petición sin red ni sesión compartida', async () => {
  const observed = [];
  const fetchDouble = jest.fn(async (input, init) => {
    const headers = new Headers(init?.headers ?? input.headers);
    observed.push({ authorization: headers.get('authorization'), apikey: headers.get('apikey') });
    return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  const a = createRequestSupabaseClient(configuration, 'synthetic-a', { fetch: fetchDouble });
  const b = createRequestSupabaseClient(configuration, 'synthetic-b', { fetch: fetchDouble });
  const results = await Promise.all([a.from('technical_probe').select('id'), b.from('technical_probe').select('id')]);
  expect(results.every(result => result.error === null)).toBe(true);
  expect(observed.map(item => item.authorization)).toEqual(['Bearer synthetic-a', 'Bearer synthetic-b']);
  expect(observed.every(item => item.apikey === configuration.publishableKey)).toBe(true);
  expect((await a.auth.getSession()).data.session).toBeNull();
  expect((await b.auth.getSession()).data.session).toBeNull();
});

// Technical router only: no commercial route is implemented or substituted here.
function createTechnicalRouter(ports) {
  const router = express.Router();
  router.post('/technical-probe', async (request, response) => {
    response.json(await ports.execute(request.body));
  });
  return router;
}

test('montaje aislado ejecuta router/puerto, JSON y no-store; sin composición final', async () => {
  const execute = jest.fn(async body => ({ observed: body.probe }));
  await withHttpHarness(createTechnicalRouter, { execute }, async base => {
    const response = await fetch(`${base}/api/v1/technical-probe`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ probe: 'synthetic' }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(await response.json()).toEqual({ observed: 'synthetic' });
    expect(execute).toHaveBeenCalledWith({ probe: 'synthetic' });
  });
});

test.each([
  [new HttpFailure('unauthorized'), 401, 'unauthorized'],
  [new HttpFailure('forbidden'), 403, 'forbidden'],
  [new HttpFailure('not_found'), 404, 'not_found'],
  [new HttpFailure('conflict'), 409, 'conflict'],
  [new HttpFailure('validation_failed', ['title', 'title', 'synthetic-private']), 422, 'validation_failed'],
  [authFailure({ status: 401, message: 'synthetic-private' }), 401, 'unauthorized'],
  [authFailure({ status: 400, code: 'invalid_jwt', message: 'synthetic-private' }), 401, 'unauthorized'],
  [authFailure({ status: 403, code: 'bad_jwt', message: 'synthetic-private' }), 401, 'unauthorized'],
  [authFailure({ status: 400, code: 'unknown', message: 'synthetic-private' }), 503, 'provider_unavailable'],
  [authFailure(new TypeError('synthetic-private')), 503, 'provider_unavailable'],
  [authFailure({ status: 503, message: 'synthetic-private' }), 503, 'provider_unavailable'],
  [authFailure({ status: 401, name: 'AuthRetryableFetchError' }), 503, 'provider_unavailable'],
  [new Error('synthetic-private'), 500, 'internal_error'],
])('errores async seguros y no-store (%#)', async (error, status, code) => {
  await withHttpHarness(createTechnicalRouter, { execute: async () => { throw error; } }, async base => {
    const response = await fetch(`${base}/api/v1/technical-probe`, { method: 'POST' });
    expect(response.status).toBe(status);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const text = await response.text();
    expect(text).not.toContain('synthetic-private');
    expect(text).not.toContain('stack');
    const body = JSON.parse(text);
    expect(body.error.code).toBe(code);
    if (code === 'validation_failed') expect(body.error.fields).toEqual(['title']);
  });
});

test('JSON inválido/tamaño excesivo no invocan puerto y 404 usa error común', async () => {
  const execute = jest.fn();
  await withHttpHarness(createTechnicalRouter, { execute }, async base => {
    for (const body of ['{"synthetic-private":', JSON.stringify({ text: 'x'.repeat(70000) })]) {
      const response = await fetch(`${base}/api/v1/technical-probe`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body,
      });
      expect(response.status).toBe(400);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.json()).toEqual({ error: { code: 'bad_request', message: 'Solicitud mal formada.' } });
    }
    const response = await fetch(`${base}/api/v1/missing`);
    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.json()).error.code).toBe('not_found');
    expect(execute).not.toHaveBeenCalled();
  });
});

test('el harness cierra listener incluso si el callback falla', async () => {
  let base;
  await expect(withHttpHarness(createTechnicalRouter, {}, async url => {
    base = url;
    throw new Error('synthetic callback');
  })).rejects.toThrow('synthetic callback');
  await expect(fetch(`${base}/api/v1/missing`)).rejects.toThrow();
});
