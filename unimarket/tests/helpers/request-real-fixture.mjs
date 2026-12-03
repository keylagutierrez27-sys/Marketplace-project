import { createSendRequest } from '../../apps/api/dist/modules/agreements/application/send-request.js';
import { createDecideRequest } from '../../apps/api/dist/modules/agreements/application/decide-request.js';
import { createReadRequests } from '../../apps/api/dist/modules/agreements/application/read-requests.js';
import { RequestFailure } from '../../apps/api/dist/modules/agreements/domain/purchase-request.js';
import { AccessFailure } from '../../apps/api/dist/modules/users/application/access-ports.js';
import { pendingRequest } from '../fixtures/requests.mjs';
import { catalogRows } from '../fixtures/products.mjs';

// Only external port answers, server defaults and scheduled faults are doubled.
// All orchestration, idempotency, ownership and transitions use real M04 code.
export function createRealRequestFixture(item) {
  let rows = structuredClone(item.beforeRows); let finds = 0;
  const calls = [];
  const log = (operation, jwt, extra = {}) => calls.push({ operation, jwt, actorId: item.actorId, ...structuredClone(extra) });
  const access = {
    async requireEnabled(jwt) {
      log('authorize', jwt);
      if (item.id === 'send-disabled') throw new AccessFailure('forbidden');
      return { user_id: item.actorId, enabled: true };
    },
  };
  const repository = {
    async findOwnAttempt(buyerId, key, jwt) {
      log('findOwnAttempt', jwt, { buyerId, key }); finds++;
      if (item.id === 'send-read-failed' || (item.write === 'uncertain' && finds > 1)) throw new RequestFailure('provider_unavailable');
      return structuredClone(rows.find(row => row.buyer_id === buyerId && row.idempotency_key === key) ?? null);
    },
    async insert(input, jwt) {
      log('insert', jwt, { input });
      if (item.write === 'rejected-insert') throw new RequestFailure('conflict');
      if (item.write === 'uncertain') throw new RequestFailure('provider_unavailable');
      const row = { ...item.expectedRequest, ...input, buyer_id: item.actorId, seller_id: pendingRequest.seller_id, status: 'pending', decided_at: null };
      rows.push(row);
      if (item.id === 'send-recovered') throw new RequestFailure('provider_unavailable');
      return structuredClone(row);
    },
    async read(requestId, jwt) {
      log('readRequest', jwt, { requestId });
      return structuredClone(rows.find(row => row.id === requestId) ?? null);
    },
    async update(requestId, status, sellerId, jwt) {
      log('update', jwt, { requestId, input: { status }, sellerId, previousStatus: 'pending' });
      if (item.updateReturnsNoRows) { rows = structuredClone(item.afterRows); return null; }
      const row = rows.find(row => row.id === requestId);
      const changed = { ...row, status, decided_at: '2026-11-26T12:01:00.000Z' };
      rows = rows.map(row => row.id === requestId ? changed : row);
      return structuredClone(changed);
    },
    async list(direction, actorId, jwt) {
      log('listRequests', jwt, { direction });
      // Include an opposite-direction row as a negative projection fixture.
      const opposite = { ...pendingRequest, id: '20000000-0000-4000-8000-000000000099',
        buyer_id: direction === 'received' ? actorId : pendingRequest.seller_id,
        seller_id: direction === 'received' ? pendingRequest.buyer_id : actorId };
      return [...structuredClone(item.expectedItems ?? []), opposite];
    },
  };
  const listings = { async readAvailable(productId, jwt) {
    log('readProduct', jwt, { productId });
    if (item.productHidden || item.sellerDisabled) throw new RequestFailure('not_found');
    return { ...catalogRows[0], id: productId, owner_id: pendingRequest.seller_id };
  } };
  const send = createSendRequest(access, listings, repository);
  const decide = createDecideRequest(access, repository);
  const reads = createReadRequests(access, repository);
  return {
    calls, send, decide, reads,
    snapshot: () => item.write === 'uncertain' ? null : structuredClone(rows),
    async execute() {
      const observation = { calls, before: structuredClone(item.beforeRows), outcomeUnknown: item.write === 'uncertain' };
      try {
        if (item.action === 'send') {
          const result = await send(item.input, item.bearer);
          return { ...observation, outcome: result.created ? 'created' : 'existing', request: result.request, after: structuredClone(rows) };
        }
        if (item.action === 'decision') return { ...observation, outcome: 'resolved', request: await decide(item.requestId, item.input, item.bearer), after: structuredClone(rows) };
        if (item.action === 'list') return { ...observation, outcome: 'listed', items: await reads.list(item.direction, item.bearer), after: structuredClone(rows) };
        return { ...observation, outcome: 'read', request: await reads.detail(item.requestId, item.bearer), after: structuredClone(rows) };
      } catch (error) {
        if (!(error instanceof RequestFailure) && !(error instanceof AccessFailure)) throw error;
        return { ...observation, outcome: error.code === 'provider_unavailable' ? 'unavailable' : error.code, after: this.snapshot() };
      }
    },
  };
}
