import { test, expect } from '@jest/globals';
import { createSupabaseRequests } from '../apps/api/dist/modules/agreements/infrastructure/supabase-requests.js';
import { createRequestSupabaseClient } from '../apps/api/dist/shared/infrastructure/supabase-client.js';
import { pendingRequest, acceptedRequest, sendRequestInput } from './fixtures/requests.mjs';
const config = { url: 'https://request-adapter.invalid', publishableKey: 'sb_publishable_synthetic_not_a_credential' };
test('T025: SDK/fetch doble, INSERT mínimo, clave propia, JWT y UPDATE condicionado', async () => {
  const calls = [];
  const repository = createSupabaseRequests(jwt => createRequestSupabaseClient(config, jwt, { fetch: async (url, init) => {
    const headers = new Headers(init.headers);
    calls.push({ url: new URL(String(url)), method: init.method, headers, body: init.body ? JSON.parse(init.body) : undefined });
    const row = init.method === 'PATCH' ? acceptedRequest : pendingRequest;
    const data = headers.get('accept')?.includes('vnd.pgrst.object') ? row : [row];
    return new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  } }));
  await repository.insert({ ...sendRequestInput, buyer_id: 'synthetic-forged' }, 'synthetic-b');
  await repository.findOwnAttempt(pendingRequest.buyer_id, pendingRequest.idempotency_key, 'synthetic-b');
  await repository.read(pendingRequest.id, 'synthetic-b');
  await repository.list('received', pendingRequest.seller_id, 'synthetic-a');
  expect((await repository.update(pendingRequest.id, 'accepted', pendingRequest.seller_id, 'synthetic-a')).status).toBe('accepted');
  expect(calls[0].body).toEqual(sendRequestInput);
  expect(calls[0].headers.get('prefer')).not.toContain('resolution=');
  expect(calls[1].url.searchParams.get('buyer_id')).toBe(`eq.${pendingRequest.buyer_id}`);
  expect(calls[1].url.searchParams.get('idempotency_key')).toBe(`eq.${pendingRequest.idempotency_key}`);
  expect(calls[3].url.searchParams.get('seller_id')).toBe(`eq.${pendingRequest.seller_id}`);
  expect(calls[4].body).toEqual({ status: 'accepted' });
  expect(calls[4].url.searchParams.get('status')).toBe('eq.pending');
  expect(calls[4].url.searchParams.get('seller_id')).toBe(`eq.${pendingRequest.seller_id}`);
  expect(calls[4].headers.get('authorization')).toBe('Bearer synthetic-a');
  expect(calls.every(call => !call.url.searchParams.get('select').includes('!'))).toBe(true);
});
test.each([
  ['23505', 'synthetic-private', 'conflict'],
  ['42501', 'Publicación no disponible para solicitud', 'conflict'],
  ['42501', 'synthetic-private', 'provider_unavailable'],
])('T025: clasifica solo errores de escritura conocidos (%#)', async (code, message, expected) => {
  const repository = createSupabaseRequests(jwt => createRequestSupabaseClient(config, jwt, { fetch: async () =>
    new Response(JSON.stringify({ code, message, details: 'synthetic-private' }), { status: 403, headers: { 'content-type': 'application/json' } }),
  }));
  let failure;
  try { await repository.insert(sendRequestInput, 'synthetic-a'); } catch (error) { failure = error; }
  expect(failure.code).toBe(expected);
  expect(String(failure)).not.toContain('synthetic-private');
});
test('T025: falla seguro ante fábrica caída o fila inválida, sin consultas alternativas', async () => {
  await expect(createSupabaseRequests(() => { throw new Error('synthetic-private'); }).read(pendingRequest.id, 'synthetic-a'))
    .rejects.toMatchObject({ code: 'provider_unavailable' });
  const repository = createSupabaseRequests(jwt => createRequestSupabaseClient(config, jwt, { fetch: async () =>
    new Response(JSON.stringify([{ ...pendingRequest, buyer_id: 'malformed' }]), { status: 200, headers: { 'content-type': 'application/json' } }),
  }));
  await expect(repository.findOwnAttempt(pendingRequest.buyer_id, pendingRequest.idempotency_key, 'synthetic-a'))
    .rejects.toMatchObject({ code: 'provider_unavailable' });
});
