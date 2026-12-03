import type { AccessService } from '../../users/public.js';
import type { ListingReader } from '../../catalog/public.js';
import type { RequestRepository, RequestInput } from './request-ports.js';
import { RequestFailure, requestId, distinctParticipants, requestRecord } from '../domain/purchase-request.js';
export function exactBody(input: unknown, allowed: string[]): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new RequestFailure('validation_failed', ['body']);
  const value = input as Record<string, unknown>;
  const extra = Object.keys(value).filter(key => !allowed.includes(key));
  if (extra.length) throw new RequestFailure('validation_failed', extra.map(key =>
    ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'status', 'created_at', 'decided_at'].includes(key) ? key : 'body'));
  const missing = allowed.filter(key => !Object.hasOwn(value, key));
  if (missing.length) throw new RequestFailure('validation_failed', missing);
  return value;
}
export function createSendRequest(access: AccessService, listings: ListingReader, repository: RequestRepository) {
  return async (input: unknown, jwt: string) => {
    const actor = await access.requireEnabled(jwt);
    const body = exactBody(input, ['product_id', 'idempotency_key']);
    requestId(body.product_id); requestId(body.idempotency_key);
    const values: RequestInput = { product_id: body.product_id.toLowerCase(), idempotency_key: body.idempotency_key.toLowerCase() };
    const own = async () => {
      const found = await repository.findOwnAttempt(actor.user_id, values.idempotency_key, jwt);
      if (!found) return null;
      const row = requestRecord(found);
      if (row.buyer_id !== actor.user_id || row.idempotency_key !== values.idempotency_key) throw new RequestFailure('provider_unavailable');
      if (row.product_id !== values.product_id) throw new RequestFailure('conflict');
      return row;
    };
    const previous = await own();
    if (previous) return { request: previous, created: false };
    const product = await listings.readAvailable(values.product_id, jwt);
    if (!product.is_available) throw new RequestFailure('not_found');
    distinctParticipants(actor.user_id, product.owner_id);
    let inserted;
    try { inserted = await repository.insert(values, jwt); }
    catch (error) {
      const recovered = await own();
      if (recovered) return { request: recovered, created: false };
      if (error instanceof RequestFailure) throw error;
      throw new RequestFailure('provider_unavailable');
    }
    const row = requestRecord(inserted);
    if (row.buyer_id !== actor.user_id || row.seller_id !== product.owner_id || row.product_id !== values.product_id ||
      row.idempotency_key !== values.idempotency_key || row.status !== 'pending') throw new RequestFailure('provider_unavailable');
    return { request: row, created: true };
  };
}
