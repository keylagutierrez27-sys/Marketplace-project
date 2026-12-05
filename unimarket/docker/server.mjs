import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp, createApiDependencies } from '../apps/api/dist/composition/app.js';
import {readDevelopmentCors} from '../apps/api/dist/composition/development-cors.js';
import { createNodeDocs } from '../apps/api/dist/composition/node-docs.js';
import { readSupabaseConfiguration } from '../config/environment.mjs';

// Isolated production composition; local Node and Workers entrypoints stay intact.
if (process.env.UNIMARKET_ENV_SOURCE !== 'process' ||
    process.env.UNIMARKET_UI_DEMO || process.env.UNIMARKET_TEST_MODE) {
  throw new Error('Producción requiere configuración de proceso sin proveedores simulados.');
}
const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválido.');
const configuration = readSupabaseConfiguration('api');
const api = createApp(createApiDependencies(configuration), createNodeDocs(), {developmentOrigins:readDevelopmentCors(process.env)});
const app = express();
app.disable('x-powered-by');
app.use((_request, response, next) => {
  response.set('X-Content-Type-Options', 'nosniff');
  response.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.set('Cache-Control', 'no-store');
  next();
});
// Keep original request URLs for the API's routers. Never return SPA HTML for API errors.
app.use((request, response, next) => {
  if (request.path === '/api' || request.path.startsWith('/api/')) return api(request, response, next);
  next();
});
const web = fileURLToPath(new URL('../apps/web/dist/', import.meta.url));
app.use('/assets', express.static(`${web}/assets`, {
  dotfiles: 'deny', index: false, fallthrough: false,
  setHeaders: response => response.setHeader('Cache-Control', 'public, max-age=31536000, immutable'),
}));
app.use(express.static(web, { dotfiles: 'deny', index: false, cacheControl: false }));
app.get('/{*path}', (request, response) => {
  if (!request.accepts('html')) return response.sendStatus(404);
  response.sendFile('index.html', { root: web, cacheControl: false });
});
app.use((_error, _request, response, _next) => response.sendStatus(404));
const server = app.listen(port, '0.0.0.0', () => console.info('UniMarket HTTP listo; conectividad Supabase no comprobada.'));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
});
