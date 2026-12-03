import type { SupabaseClient } from '@supabase/supabase-js';
import { RequestFailure, requestRecord } from '../domain/purchase-request.js';
import type { RequestRepository } from '../application/request-ports.js';
export const requestProjection = 'id,product_id,buyer_id,seller_id,idempotency_key,status,created_at,decided_at';
export function createSupabaseRequests(clientForJwt: (jwt: string) => SupabaseClient): RequestRepository {
  const client = (jwt: string) => {
    try { return clientForJwt(jwt); } catch { throw new RequestFailure('provider_unavailable'); }
  };
  const decode = (row: unknown) => {
    try { return requestRecord(row); } catch { throw new RequestFailure('provider_unavailable'); }
  };
  async function result(query: PromiseLike<{ data: unknown; error: unknown }>, write = false) {
    try {
      const response = await query;
      if (response.error) {
        const error = response.error as { code?: unknown; message?: unknown };
        if (write && (error.code === '23505' || (error.code === '42501' && error.message === 'Publicación no disponible para solicitud'))) throw new RequestFailure('conflict');
        throw new RequestFailure('provider_unavailable');
      }
      return response.data;
    } catch (error) {
      if (error instanceof RequestFailure) throw error;
      throw new RequestFailure('provider_unavailable');
    }
  }
  const nullable = (value: unknown) => value === null ? null : decode(value);
  return {
    async findOwnAttempt(buyerId, key, jwt) {
      return nullable(await result(client(jwt).from('unimarket_purchase_requests').select(requestProjection)
        .eq('buyer_id', buyerId).eq('idempotency_key', key).maybeSingle()));
    },
    async insert(input, jwt) {
      const row = await result(client(jwt).from('unimarket_purchase_requests')
        .insert({ product_id: input.product_id, idempotency_key: input.idempotency_key }).select(requestProjection).single(), true);
      return decode(row);
    },
    async read(id, jwt) {
      return nullable(await result(client(jwt).from('unimarket_purchase_requests').select(requestProjection).eq('id', id).maybeSingle()));
    },
    async list(direction, actorId, jwt) {
      const rows = await result(client(jwt).from('unimarket_purchase_requests').select(requestProjection)
        .eq(direction === 'sent' ? 'buyer_id' : 'seller_id', actorId).order('created_at', { ascending: false }).order('id', { ascending: true }));
      if (!Array.isArray(rows)) throw new RequestFailure('provider_unavailable');
      return rows.map(decode);
    },
    async update(id, status, sellerId, jwt) {
      return nullable(await result(client(jwt).from('unimarket_purchase_requests').update({ status })
        .eq('id', id).eq('seller_id', sellerId).eq('status', 'pending').select(requestProjection).maybeSingle(), true));
    },
  };
}
