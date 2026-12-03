import { Router } from 'express';
import type { Request, RequestHandler } from 'express';
import { AccessFailure } from '../application/access-ports.js';
import type { AccessService, Actor } from '../application/access-ports.js';
function bearer(request: Request): string {
  const header = request.headers.authorization;
  const match = typeof header === 'string' ? /^Bearer ([^\s]+)$/i.exec(header) : null;
  if (!match?.[1]) throw new AccessFailure('unauthorized');
  return match[1];
}
export function createSessionRouter(access: AccessService) {
  const router = Router();
  router.get('/session', async (request, response) => {
    const current = await access.getSession(bearer(request));
    response.json({ user_id: current.user_id, enabled: current.enabled });
  });
  return router;
}
export function createBusinessGuard(access: AccessService): RequestHandler {
  return async (request, response, next) => {
    const current: Actor = await access.requireEnabled(bearer(request));
    response.locals.actor = current;
    response.locals.jwt = bearer(request);
    next();
  };
}
