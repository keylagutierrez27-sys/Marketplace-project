// Test service only: no database, real JWT validation, network, SQL or credentials.
// Never imported by worker.ts/build-worker.mjs; only socketless test configuration.
const users = Object.fromEntries(['a','b','c','disabled'].map((name, i) => [`local-${name}`, `00000000-0000-4000-8000-${String(i + 1).padStart(12,'0')}`]));
const key = 'sb_publishable_local_smoke';
const date = '2026-12-02T12:00:00.000Z';
let products = [], requests = [];
let counts = { auth: 0, membership: 0, publicReads: 0, productWrites: 0, requestWrites: 0, decisions: 0, unexpected: 0 };
const json = (data, status = 200) => Response.json(data, { status });
const fields = ['id','title','description','category','price_amount','condition_description','created_at'];
const eq = (url, name) => url.searchParams.get(name)?.replace(/^eq\./,'');
const single = (url, rows) => url.searchParams.has('id') || url.searchParams.has('idempotency_key') ? rows[0] ?? null : rows;
export default { async fetch(request) {
  const url = new URL(request.url);
  if (url.origin === 'https://test-control.example.org') {
    if (url.pathname === '/reset') {
      products = []; requests = []; counts = { auth: 0, membership: 0, publicReads: 0, productWrites: 0, requestWrites: 0, decisions: 0, unexpected: 0 };
      return json({ reset: true });
    }
    if (url.pathname === '/counts') return json({ ...counts, products: products.length, requests: requests.length });
  }
  if (url.origin !== 'https://worker.example.org' || request.headers.get('apikey') !== key) {
    counts.unexpected++; return json({ message: 'Unexpected synthetic boundary' }, 503);
  }
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer /,'');
  const actor = users[token];
  if (url.pathname === '/auth/v1/user') {
    counts.auth++;
    return actor ? json({ id: actor, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: date })
      : json({ code: 'bad_jwt', message: 'Synthetic denied' }, 401);
  }
  if (url.pathname === '/rest/v1/unimarket_demo_members' && actor) {
    counts.membership++;
    return json({ user_id: actor, enabled: token !== 'local-disabled' });
  }
  if (url.pathname === '/rest/v1/unimarket_public_products' && request.method === 'GET') {
    counts.publicReads++;
    if (actor) { counts.unexpected++; return json({ message: 'Actor JWT on public read' }, 503); }
    const rows = products.filter(p => p.is_available && (!eq(url,'id') || p.id === eq(url,'id')))
      .map(p => Object.fromEntries(fields.map(f => [f,p[f]])));
    return json(single(url,rows));
  }
  if (!actor || token === 'local-disabled') return json({ code: '42501', message: 'Synthetic denied' }, 403);
  if (url.pathname === '/rest/v1/unimarket_products') {
    if (request.method === 'POST') {
      const input = await request.json();
      if (Object.keys(input).sort().join(',') !== 'category,condition_description,description,price_amount,title') { counts.unexpected++; return json({},503); }
      counts.productWrites++;
      const row = { ...input, id: `10000000-0000-4000-8000-${String(products.length+1).padStart(12,'0')}`, owner_id: actor, is_available: true, created_at: date };
      products.push(row); return json(row,201);
    }
    return json(single(url,products.filter(p => p.is_available && (!eq(url,'id') || eq(url,'id') === p.id))));
  }
  if (url.pathname === '/rest/v1/unimarket_purchase_requests') {
    if (request.method === 'POST') {
      const input = await request.json();
      if (Object.keys(input).sort().join(',') !== 'idempotency_key,product_id') { counts.unexpected++; return json({},503); }
      const product = products.find(p => p.id === input.product_id);
      if (!product) return json({},503);
      counts.requestWrites++;
      const row = { id:`20000000-0000-4000-8000-${String(requests.length+1).padStart(12,'0')}`,
        ...input, buyer_id:actor, seller_id:product.owner_id, status:'pending', created_at:date, decided_at:null };
      requests.push(row); return json(row,201);
    }
    let rows = requests.filter(r => (r.buyer_id === actor || r.seller_id === actor) &&
      ['id','buyer_id','seller_id','idempotency_key','status'].every(f => !eq(url,f) || r[f] === eq(url,f)));
    if (request.method === 'PATCH') {
      const input = await request.json();
      if (Object.keys(input).join(',') !== 'status' || eq(url,'status') !== 'pending' || eq(url,'seller_id') !== actor) { counts.unexpected++; return json({},503); }
      rows = rows.filter(r => r.seller_id === actor);
      for (const row of rows) { row.status=input.status;row.decided_at=date;counts.decisions++; }
    }
    return json(single(url,rows));
  }
  counts.unexpected++; return json({},503);
} };
