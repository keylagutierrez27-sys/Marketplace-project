import { test, expect } from '@jest/globals';
import { createApp } from '../apps/api/dist/composition/app.js';
import { createNodeDocs } from '../apps/api/dist/composition/node-docs.js';
import { once } from 'node:events';

test('T049: esquema y assets reales locales, sin CDN ni autorización persistida', async () => {
  const server = createApp(undefined, createNodeDocs()).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const spec = await fetch(base + '/api/openapi.json');
    expect(spec.status).toBe(200); expect(spec.headers.get('cache-control')).toBe('no-store');
    const doc = await spec.json(); expect(doc.openapi).toBe('3.0.3'); expect(Object.keys(doc.paths)).toHaveLength(31);
    const html = await fetch(base + '/api/docs');
    expect(html.status).toBe(200); expect(html.headers.get('content-security-policy')).toContain("connect-src 'self'");
    const text = await html.text(); expect(text).not.toMatch(/https?:\/\//); expect(text).toContain('/api/docs/assets/swagger-ui-bundle.js');
    const init = await fetch(base + '/api/docs/init.js'); const config = await init.text();
    for (const expected of ['validatorUrl:null', 'persistAuthorization:false', 'queryConfigEnabled:false', 'supportedSubmitMethods:[]']) expect(config).toContain(expected);
    for (const asset of ['swagger-ui-bundle.js', 'swagger-ui.css']) {
      const response = await fetch(base + '/api/docs/assets/' + asset);
      expect(response.status).toBe(200); expect((await response.text()).length).toBeGreaterThan(1000);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
    expect((await fetch(base + '/api/docs/assets/not-allowed.js')).status).toBe(404);
  } finally { await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); }
});
