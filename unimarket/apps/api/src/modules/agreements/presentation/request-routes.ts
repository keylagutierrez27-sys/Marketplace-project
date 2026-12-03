import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { createSendRequest } from '../application/send-request.js';
import type { createDecideRequest } from '../application/decide-request.js';
import type { createReadRequests } from '../application/read-requests.js';
export function createRequestRouter(dependencies: {
  send: ReturnType<typeof createSendRequest>; decide: ReturnType<typeof createDecideRequest>;
  reads: ReturnType<typeof createReadRequests>; guard: RequestHandler;
}) {
  const router = Router(); router.use(dependencies.guard);
  router.post('/requests', async (request, response) => {
    const result = await dependencies.send(request.body, response.locals.jwt);
    response.status(result.created ? 201 : 200).json(result.request);
  });
  router.get('/requests', async (request, response) => {
    response.json({ items: await dependencies.reads.list(request.query.direction, response.locals.jwt) });
  });
  router.get('/requests/:id', async (request, response) => {
    response.json(await dependencies.reads.detail(String(request.params.id), response.locals.jwt));
  });
  router.post('/requests/:id/decision', async (request, response) => {
    response.json(await dependencies.decide(String(request.params.id), request.body, response.locals.jwt));
  });
  return router;
}
