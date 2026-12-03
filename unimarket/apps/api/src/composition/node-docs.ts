import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createOpenApiDocs } from './openapi-docs.js';
const require = createRequire(import.meta.url);
// Node-specific filesystem resources stay out of app.ts / Worker entrypoints.
export function createNodeDocs() {
  const document = JSON.parse(readFileSync(new URL('../../generated/openapi.json', import.meta.url), 'utf8')) as object;
  const assets = require('swagger-ui-dist') as { getAbsoluteFSPath(): string };
  return createOpenApiDocs(document, assets.getAbsoluteFSPath());
}
