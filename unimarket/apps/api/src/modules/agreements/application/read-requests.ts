import type { AccessService } from '../../users/public.js';
import type { RequestRepository } from './request-ports.js';
import { RequestFailure, requestId, requestRecord } from '../domain/purchase-request.js';
export function createReadRequests(access: AccessService, repository: RequestRepository) {
  return {
    async detail(id: string, jwt: string) {
      const actor = await access.requireEnabled(jwt); requestId(id);
      id = id.toLowerCase();
      const source = await repository.read(id, jwt);
      if (!source) throw new RequestFailure('not_found');
      const row = requestRecord(source);
      if (row.buyer_id !== actor.user_id && row.seller_id !== actor.user_id) throw new RequestFailure('not_found');
      return row;
    },
    async list(direction: unknown, jwt: string) {
      const actor = await access.requireEnabled(jwt);
      if (direction !== 'sent' && direction !== 'received') throw new RequestFailure('bad_request');
      const rows = await repository.list(direction, actor.user_id, jwt);
      return rows.map(requestRecord).filter(row => direction === 'sent' ? row.buyer_id === actor.user_id : row.seller_id === actor.user_id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
    },
  };
}
