import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { createProductCases } from '../application/products.js';
import type { createPublicProductCases } from '../application/public-products.js';
export function createProductRouter(dependencies: { cases: ReturnType<typeof createProductCases>; publicCases: ReturnType<typeof createPublicProductCases>; guard: RequestHandler }) {
  const router = Router();
  router.post('/products', dependencies.guard, async (request, response) => {
    response.status(201).json(await dependencies.cases.create(request.body, response.locals.jwt));
  });
  router.get('/products', async (request, response) => {
    response.json(await dependencies.publicCases.list(request.query));
  });
  router.get('/products/:id', async (request, response) => {
    response.json(await dependencies.publicCases.detail(String(request.params.id)));
  });
  return router;
}
