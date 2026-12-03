import assert from 'node:assert/strict';
export default { async test(_controller: unknown, env: { API: { fetch(request: Request): Promise<Response> }; PROVIDER: { fetch(request: Request): Promise<Response> } }) {
  let checks = 0;
  const expect = (value: unknown) => { assert.ok(value); checks++; };
  const origin = 'https://unimarket-example.pages.dev';
  const call = (path: string, init: RequestInit = {}) => env.API.fetch(new Request('https://worker.example.org' + path, init));
  const health = await call('/api/v1/health', { headers: { Origin: origin } });
  expect(health.status === 200); expect(health.headers.get('Cache-Control') === 'no-store');
  expect(health.headers.get('Access-Control-Allow-Origin') === origin);
  const preflight = await call('/api/v1/products', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
  expect(preflight.status === 204);
  expect((await call('/api/v1/health', { headers: { Origin: 'https://other.pages.dev' } })).status === 403);
  expect((await call('/__viability/dependencies')).status === 404);
  expect((await call('/__probe/counters')).status === 404);
  for (const path of ['/api/docs', '/api/openapi.json', '/api/docs/assets/swagger-ui.css', '/api/docs/assets/swagger-ui-bundle.js']) {
    const response = await call(path); expect(response.status === 200); expect(response.headers.get('Cache-Control') === 'no-store');
    await response.body?.cancel();
  }
  await env.PROVIDER.fetch(new Request('https://test-control.example.org/reset'));
  async function api(path: string, token?: string, method='GET', body?: object) {
    const response = await call('/api/v1'+path, { method, headers: { Origin:origin,
      ...(token ? { Authorization:`Bearer ${token}` } : {}), ...(body ? { 'Content-Type':'application/json' } : {}) },
      ...(body ? { body:JSON.stringify(body) } : {}) });
    expect(response.headers.get('Cache-Control') === 'no-store');
    expect(response.headers.get('Access-Control-Allow-Origin') === origin);
    return { status:response.status, data: await response.json() as any };
  }
  expect((await api('/session','local-a')).status === 200);
  expect((await api('/session','local-disabled')).data.enabled === false);
  expect((await api('/session','local-invalid')).status === 401);
  const product = { title:'Producto sintético local',description:'Sin base de datos real',category:'Prueba',price_amount:'1.23',condition_description:'Prueba' };
  expect((await api('/products',undefined,'POST',product)).status === 401);
  expect((await api('/products','local-disabled','POST',product)).status === 403);
  expect((await api('/products','local-a','POST',{...product,price_amount:'1.231'})).status === 422);
  const created = await api('/products','local-a','POST',product);
  expect(created.status === 201); const id = created.data.id;
  const catalog = await api('/products'); expect(catalog.status === 200 && catalog.data.items.length === 1);
  expect(Object.keys(catalog.data.items[0]).length === 7 && !('owner_id' in catalog.data.items[0]));
  expect((await api('/products/'+id)).status === 200);
  for (const [index,status] of ['accepted','rejected'].entries()) {
    const body = { product_id:id,idempotency_key:`30000000-0000-4000-8000-${String(index+1).padStart(12,'0')}` };
    const sent = await api('/requests','local-b','POST',body); expect(sent.status === 201);
    const replay = await api('/requests','local-b','POST',body); expect(replay.status === 200 && replay.data.id === sent.data.id);
    expect((await api('/requests/'+sent.data.id,'local-c')).status === 404);
    expect((await api('/requests/'+sent.data.id+'/decision','local-b','POST',{status})).status === 403);
    const decided = await api('/requests/'+sent.data.id+'/decision','local-a','POST',{status});
    expect(decided.status === 200 && decided.data.status === status);
    expect((await api('/requests/'+sent.data.id,'local-b')).data.status === status);
  }
  expect((await api('/requests?direction=sent','local-b')).data.items.length === 2);
  expect((await api('/requests?direction=received','local-a')).data.items.length === 2);
  expect((await api('/requests')).status === 401);
  await api('/products');
  const counts = await (await env.PROVIDER.fetch(new Request('https://test-control.example.org/counts'))).json() as Record<string,number>;
  expect(counts.productWrites === 1 && counts.requestWrites === 2 && counts.decisions === 2);
  expect(counts.unexpected === 0 && (counts.auth ?? 0) > 15 && (counts.publicReads ?? 0) >= 3);
  console.log(JSON.stringify({ cloudflareSmoke: true, checks, providerContacted: false, provider:'in-memory-double',
    functionalFlow:'product-request-accept-reject', sdkProtocolVerified:true, rlsVerified:false, sockets: 0 }));
} };
