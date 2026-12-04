import { AccessFailure } from '../application/access-ports.js';
import type { AccessPorts } from '../application/access-ports.js';
import { isUserId } from '../domain/actor.js';
interface QueryResult { data: unknown; error: unknown }
interface AccessClient {
  auth: { getUser(jwt: string): Promise<{ data: { user: { id: string; email_confirmed_at?: string | null } | null }; error: unknown }> };
  from(table: string): { select(columns: string): { eq(column: string, value: string): { maybeSingle(): PromiseLike<QueryResult> } } };
}
export function createSupabaseAccess(clientForJwt: (jwt: string) => AccessClient): AccessPorts {
  return {
    async verifyIdentity(jwt) {
      try {
        const result = await clientForJwt(jwt).auth.getUser(jwt);
        if (result.error) {
          const error = result.error as { status?: unknown; code?: unknown; name?: unknown };
          const invalid = ['bad_jwt', 'invalid_jwt', 'session_not_found', 'session_expired'];
          if (error.name !== 'AuthRetryableFetchError' && (error.status === 401 ||
            ((error.status === 400 || error.status === 403) && typeof error.code === 'string' && invalid.includes(error.code)))) {
            throw new AccessFailure('unauthorized');
          }
          throw new AccessFailure('provider_unavailable');
        }
        if (!result.data.user || !isUserId(result.data.user.id) || !result.data.user.email_confirmed_at) throw new AccessFailure('unauthorized');
        return { user_id: result.data.user.id };
      } catch (error) {
        if (error instanceof AccessFailure) throw error;
        throw new AccessFailure('provider_unavailable');
      }
    },
    async readMembership(userId, jwt) {
      try {
        const result = await clientForJwt(jwt).from('unimarket_demo_members').select('user_id,enabled').eq('user_id', userId).maybeSingle();
        if (result.error) throw new AccessFailure('provider_unavailable');
        if (result.data === null) return { user_id: userId, enabled: false };
        const row = result.data as { user_id?: unknown; enabled?: unknown };
        if (row.user_id !== userId || typeof row.enabled !== 'boolean') throw new AccessFailure('provider_unavailable');
        return { user_id: userId, enabled: row.enabled };
      } catch { throw new AccessFailure('provider_unavailable'); }
    },
  };
}
