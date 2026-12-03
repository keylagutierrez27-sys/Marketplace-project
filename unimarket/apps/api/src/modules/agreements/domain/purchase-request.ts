export type Decision = 'accepted' | 'rejected';
export interface PurchaseRequest {
  id: string; product_id: string; buyer_id: string; seller_id: string; idempotency_key: string;
  status: 'pending' | Decision; created_at: string; decided_at: string | null;
}
export class RequestFailure extends Error {
  readonly safe = true;
  constructor(readonly code: 'forbidden' | 'not_found' | 'conflict' | 'bad_request' | 'validation_failed' | 'provider_unavailable',
    readonly fields: readonly string[] = []) { super('Operación de solicitud no disponible.'); }
}
export function requestId(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new RequestFailure('bad_request');
}
export function distinctParticipants(buyerId: string, sellerId: string) {
  if (buyerId === sellerId) throw new RequestFailure('forbidden');
}
export function requestRecord(value: unknown): PurchaseRequest {
  if (!value || typeof value !== 'object') throw new RequestFailure('provider_unavailable');
  const row = value as PurchaseRequest;
  for (const field of ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key'] as const) requestId(row[field]);
  if (row.buyer_id === row.seller_id || !['pending', 'accepted', 'rejected'].includes(row.status) ||
    typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at)) ||
    (row.status === 'pending' ? row.decided_at !== null : typeof row.decided_at !== 'string' ||
      !Number.isFinite(Date.parse(row.decided_at)) || Date.parse(row.decided_at) < Date.parse(row.created_at))) throw new RequestFailure('provider_unavailable');
  return Object.freeze({ id: row.id, product_id: row.product_id, buyer_id: row.buyer_id, seller_id: row.seller_id,
    idempotency_key: row.idempotency_key, status: row.status, created_at: row.created_at, decided_at: row.decided_at });
}
export function decisionPlan(row: PurchaseRequest, status: Decision, actorId: string): 'existing' | 'update' {
  if (row.seller_id !== actorId) throw new RequestFailure(row.buyer_id === actorId ? 'forbidden' : 'not_found');
  if (row.status === 'pending') return 'update';
  if (row.status === status) return 'existing';
  throw new RequestFailure('conflict');
}
