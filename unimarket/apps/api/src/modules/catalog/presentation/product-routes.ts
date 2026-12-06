import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { createProductCases } from '../application/products.js';
import type { createPublicProductCases } from '../application/public-products.js';
export function createProductRouter(dependencies: { cases: ReturnType<typeof createProductCases>; publicCases: ReturnType<typeof createPublicProductCases>; guard: RequestHandler }) {
  const router = Router();
  router.get('/my/products',dependencies.guard,async (_request,response)=>response.json(await dependencies.cases.listOwned(response.locals.jwt)));
  router.get('/my/products/:id',dependencies.guard,async (request,response)=>response.json(await dependencies.cases.owned(String(request.params.id),response.locals.jwt)));
  router.post('/products/:id/availability',dependencies.guard,async(request,response)=>response.json(await dependencies.cases.availability(String(request.params.id),request.body,response.locals.jwt)));
  router.patch('/products/:id',dependencies.guard,async (request,response)=>response.json(await dependencies.cases.update(String(request.params.id),request.body,response.locals.jwt)));
  router.post('/products', dependencies.guard, async (request, response) => {
    response.status(201).json(await dependencies.cases.create(request.body, response.locals.jwt));
  });
  router.get('/products', async (request, response) => {
    response.set('Cache-Control','public, max-age=0, must-revalidate').json(await dependencies.publicCases.list(request.query));
  });
  router.get('/products/:id', async (request, response) => {
    response.set('Cache-Control','public, max-age=0, must-revalidate').json(await dependencies.publicCases.detail(String(request.params.id)));
  });
  return router;
}
