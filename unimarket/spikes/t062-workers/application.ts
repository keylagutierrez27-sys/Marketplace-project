// Isolated Workers candidate; not a deployed entrypoint. No file configuration.
import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { createWorkerApp } from '../../apps/api/src/composition/worker-bindings.ts';
import { createOpenApiDocs } from '../../apps/api/src/composition/openapi-docs.ts';
// Build-time virtual module: exact installed assets and validated contract only.
import { document, assets } from 't062:docs';

export function createWorkerHandler(transport: typeof globalThis.fetch) {
  let handler: ReturnType<typeof httpServerHandler> | undefined;
  let firstUrl: unknown;
  let firstKey: unknown;
  return {
    async fetch(request: Request, env: Record<string, unknown>, context: unknown) {
      try {
        if (!handler) {
          handler = httpServerHandler(createServer(createWorkerApp(env, { fetch: transport }, createOpenApiDocs(document, assets))));
          firstUrl = env.SUPABASE_URL;
          firstKey = env.SUPABASE_PUBLISHABLE_KEY;
        } else if (firstUrl !== env.SUPABASE_URL || firstKey !== env.SUPABASE_PUBLISHABLE_KEY) {
          throw new Error('Binding changed within isolate');
        }
      } catch {
        return Response.json({ error: { code: 'provider_unavailable', message: 'Configuración de Worker no disponible.' } },
          { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
      return handler.fetch(request, env, context);
    },
  };
}
