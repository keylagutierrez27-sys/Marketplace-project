import type { AccessService } from '../../users/public.js';
import type { RequestRepository, Decision } from './request-ports.js';
import { RequestFailure, requestId, requestRecord, decisionPlan } from '../domain/purchase-request.js';
import { exactBody } from './send-request.js';
export function createDecideRequest(access: AccessService, repository: RequestRepository) {
  return async (id: string, input: unknown, jwt: string) => {
    const actor = await access.requireEnabled(jwt); requestId(id);
    id = id.toLowerCase();
    const body = exactBody(input, ['status']);
    if (body.status !== 'accepted' && body.status !== 'rejected') throw new RequestFailure('validation_failed', ['status']);
    const status: Decision = body.status;
    const source = await repository.read(id, jwt);
    if (!source) throw new RequestFailure('not_found');
    const before = requestRecord(source);
    if (decisionPlan(before, status, actor.user_id) === 'existing') return before;
    const changed = await repository.update(id, status, actor.user_id, jwt);
    const current = changed ?? await repository.read(id, jwt);
    if (!current) throw new RequestFailure('not_found');
    const row = requestRecord(current);
    for (const field of ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'created_at'] as const) {
      if (row[field] !== before[field]) throw new RequestFailure('provider_unavailable');
    }
    if (row.status !== status) throw new RequestFailure('conflict');
    if (decisionPlan(row, status, actor.user_id) !== 'existing') throw new RequestFailure('conflict');
    return row;
  };
}
