import { Router } from 'express';
type EmbeddedDocAssets = Readonly<Record<'swagger-ui.css' | 'swagger-ui-bundle.js', string>>;
export function createOpenApiDocs(document: object, assets: string | EmbeddedDocAssets) {
  const router = Router();
  router.use('/api', (_request, response, next) => {
    response.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    response.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  router.get('/api/openapi.json', (_request, response) => { response.json(document); });
  router.get(['/api/docs', '/api/docs/'], (_request, response) => {
    response.type('html').send(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UniMarket — OpenAPI local</title><link rel="stylesheet" href="/api/docs/assets/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="/api/docs/assets/swagger-ui-bundle.js"></script><script src="/api/docs/init.js"></script></body></html>`);
  });
  router.get('/api/docs/init.js', (_request, response) => {
    response.type('js').send(`window.ui = SwaggerUIBundle({url:'/api/openapi.json',dom_id:'#swagger-ui',presets:[SwaggerUIBundle.presets.apis],layout:'BaseLayout',validatorUrl:null,persistAuthorization:false,queryConfigEnabled:false,supportedSubmitMethods:[],tryItOutEnabled:false});`);
  });
  for (const name of ['swagger-ui.css', 'swagger-ui-bundle.js'] as const) {
    router.get(`/api/docs/assets/${name}`, (_request, response) => {
      if (typeof assets === 'string') response.sendFile(name, { root: assets, cacheControl: false });
      else response.type(name.endsWith('.css') ? 'css' : 'js').send(assets[name]);
    });
  }
  return router;
}
