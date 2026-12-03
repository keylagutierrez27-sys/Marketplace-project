import { actor, isUserId } from '../domain/actor.js';
import { AccessFailure } from './access-ports.js';
import type { AccessPorts, AccessService } from './access-ports.js';
export function createAccess(ports: AccessPorts): AccessService {
  async function getSession(jwt: string) {
    if (!jwt || /\s/.test(jwt)) throw new AccessFailure('unauthorized');
    const identity = await ports.verifyIdentity(jwt);
    if (!isUserId(identity.user_id)) throw new AccessFailure('provider_unavailable');
    const membership = await ports.readMembership(identity.user_id, jwt);
    if (membership.user_id !== identity.user_id || typeof membership.enabled !== 'boolean') throw new AccessFailure('provider_unavailable');
    return actor(identity.user_id, membership.enabled);
  }
  return {
    getSession,
    async requireEnabled(jwt) {
      const current = await getSession(jwt);
      if (!current.enabled) throw new AccessFailure('forbidden');
      return current;
    },
  };
}
