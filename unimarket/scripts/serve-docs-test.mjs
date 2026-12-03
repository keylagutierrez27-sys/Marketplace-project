import { createApp } from '../apps/api/dist/composition/app.js';
import { createNodeDocs } from '../apps/api/dist/composition/node-docs.js';
// No server.ts, env loader, provider clients or business data.
const server = createApp(undefined, createNodeDocs()).listen(5189, '127.0.0.1');
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close());
