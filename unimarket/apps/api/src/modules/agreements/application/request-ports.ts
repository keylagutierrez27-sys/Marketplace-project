import type { PurchaseRequest, Decision } from '../domain/purchase-request.js';
export type { PurchaseRequest, Decision } from '../domain/purchase-request.js';
export { RequestFailure, requestId } from '../domain/purchase-request.js';
export interface RequestInput { product_id: string; idempotency_key: string }
export interface RequestRepository {
  findOwnAttempt(buyerId: string, key: string, jwt: string): Promise<PurchaseRequest | null>;
  insert(input: RequestInput, jwt: string): Promise<PurchaseRequest>;
  read(id: string, jwt: string): Promise<PurchaseRequest | null>;
  list(direction: 'sent' | 'received', actorId: string, jwt: string): Promise<PurchaseRequest[]>;
  update(id: string, status: Decision, sellerId: string, jwt: string): Promise<PurchaseRequest | null>;
}
