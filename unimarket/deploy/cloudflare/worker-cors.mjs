// Presentation boundary only. CORS does not replace JWT, membership or RLS checks.
export function webOrigin(bindings) {
  try {
    const value = bindings?.UNIMARKET_WEB_ORIGIN;
    if (typeof value !== 'string' || value !== value.trim()) throw new Error();
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/'
      || url.port || url.hostname.includes('*') || url.hostname.startsWith('[') || /^\d+(?:\.\d+){3}$/.test(url.hostname)
      || /(^|\.)(localhost|local|invalid|test)$/.test(url.hostname)) throw new Error();
    return url.origin;
  } catch { throw new Error('Binding inválido: UNIMARKET_WEB_ORIGIN.'); }
}

const methods = ['GET', 'HEAD', 'POST', 'PATCH'];
const allowedHeaders = ['authorization', 'content-type'];
export function withWebOriginCors(handler) {
  return { async fetch(request, bindings, context) {
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' });
    let approved;
    try { approved = webOrigin(bindings); }
    catch { return Response.json({ error: { code: 'provider_unavailable', message: 'Configuración de Worker no disponible.' } }, { status: 503, headers }); }
    const origin = request.headers.get('Origin');
    if (origin !== null && origin !== approved) {
      return Response.json({ error: { code: 'forbidden', message: 'Operación no permitida.' } }, { status: 403, headers });
    }
    if (origin === approved) headers.set('Access-Control-Allow-Origin', approved);
    if (request.method === 'OPTIONS') {
      const method = request.headers.get('Access-Control-Request-Method');
      const requested = (request.headers.get('Access-Control-Request-Headers') ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      if (origin === null || !methods.includes(method) || requested.some(name => !allowedHeaders.includes(name))) {
        return Response.json({ error: { code: 'forbidden', message: 'Operación no permitida.' } }, { status: 403, headers });
      }
      headers.set('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
      headers.set('Access-Control-Allow-Methods', methods.join(', '));
      headers.set('Access-Control-Allow-Headers', allowedHeaders.join(', '));
      headers.set('Access-Control-Max-Age', '0');
      return new Response(null, { status: 204, headers });
    }
    let response;
    try { response = await handler.fetch(request, bindings, context); }
    catch { response = Response.json({ error: { code: 'provider_unavailable', message: 'Servicio temporalmente no disponible.' } }, { status: 503 }); }
    const combined = new Headers(response.headers);
    const vary = new Set((combined.get('Vary') ?? '').split(',').map(x => x.trim()).filter(Boolean));
    vary.add('Origin');
    combined.delete('Access-Control-Allow-Origin');
    combined.delete('Access-Control-Allow-Credentials');
    for (const [key, value] of headers) if (key !== 'vary') combined.set(key, value);
    combined.set('Vary', [...vary].join(', '));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: combined });
  } };
}
