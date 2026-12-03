import { createApp, createApiDependencies } from './app.js';
import { createNodeDocs } from './node-docs.js';
import { readSupabaseConfiguration } from '../../../../config/environment.mjs';

// Validate before listening. No SDK/client or remote request is created here.
const configuration = readSupabaseConfiguration('api');
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT debe ser un entero entre 1 y 65535.');
}

const server = createApp(createApiDependencies(configuration), createNodeDocs()).listen(port, '127.0.0.1', () => {
  console.info(`UniMarket API local: http://127.0.0.1:${port}/api/v1/health`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close());
}
