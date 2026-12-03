import express from 'express';
import { httpErrors, noStore, notFound } from '../../apps/api/dist/shared/presentation/http-errors.js';

// Receives the actual router factory. Only its ports/use cases are substituted.
// No composition, env loader, server or Supabase client import.
export function createHttpHarness(createRouter, ports) {
  const app = express();
  app.disable('x-powered-by');
  app.use(noStore);
  // 5,000 Unicode code points can occupy 20,000 UTF-8 bytes before other fields.
  app.use(express.json({ limit: '64kb' }));
  app.use('/api/v1', createRouter(ports));
  app.use(notFound);
  app.use(httpErrors);
  return app;
}

export async function withHttpHarness(createRouter, ports, run) {
  const app = createHttpHarness(createRouter, ports);
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const address = server.address();
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
      server.closeAllConnections();
    });
  }
}
