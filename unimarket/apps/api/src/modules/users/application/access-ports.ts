import type { Actor } from '../domain/actor.js';
export type { Actor } from '../domain/actor.js';
export interface AccessPorts {
  verifyIdentity(jwt: string): Promise<{ user_id: string }>;
  readMembership(userId: string, jwt: string): Promise<{ user_id: string; enabled: boolean }>;
}
export interface AccessService {
  getSession(jwt: string): Promise<Actor>;
  requireEnabled(jwt: string): Promise<Actor>;
}
export class AccessFailure extends Error {
  readonly safe = true;
  constructor(readonly code: 'unauthorized' | 'forbidden' | 'provider_unavailable') { super('Acceso no disponible.'); }
}
