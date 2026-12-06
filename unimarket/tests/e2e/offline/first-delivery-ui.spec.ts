import { test, expect } from '@playwright/test';
import { publicRow } from '../../helpers/public-product-fixture.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from '../../../scripts/test-environment.mjs';
const useRunning = process.env.UNIMARKET_UI_USE_RUNNING === '1';
const origin = useRunning ? 'http://127.0.0.1:5173' : 'http://127.0.0.1:5179';
let server: ReturnType<typeof spawn>;
test.use({ offline: false }); // Local Vite only; ALL external requests blocked below.
test.beforeAll(async () => {
  if (useRunning) {
    await expect.poll(async () => { try { return (await fetch(origin)).status; } catch { return 0; } }).toBe(200);
    return;
  }
  server = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/vite/bin/vite.js', import.meta.url)), '--host', '127.0.0.1', '--port', '5179', '--strictPort'], {
    cwd: new URL('../../../apps/web/', import.meta.url), env: offlineEnvironment(), stdio: 'ignore', windowsHide: true,
  });
  await expect.poll(async () => { try { return (await fetch(origin)).status; } catch { return 0; } }).toBe(200);
});
test.afterAll(() => { server?.kill(); });
const userId = '00000000-0000-4000-8000-000000000001';
test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin && route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET', 'access-control-allow-headers': '*' } });
    if (url.origin === origin && !url.pathname.startsWith('/api/v1')) return route.continue();
    if (url.origin !== origin && url.pathname === '/auth/v1/token') {
      return route.fulfill({ json: { access_token: 'synthetic-ui-only', refresh_token: 'synthetic-ui-only', expires_in: 3600, token_type: 'bearer', user: { id: userId, aud: 'authenticated', email: 'synthetic@invalid', app_metadata: {}, user_metadata: {}, created_at: '2026-11-26T00:00:00Z' } } });
    }
    if (url.pathname === '/api/v1/session' && url.origin === origin) return route.fulfill({ json: { user_id: userId, enabled: true } });
    if (url.pathname === '/api/v1/products' && url.origin === origin) return route.fulfill({ json: { items: [], next_offset: null } });
    return route.abort();
  });
});

test('T033: teclado, labels, foco/error asociado y navegación a dos tamaños', async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); await page.goto(origin);
    await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
    await page.keyboard.press('Enter'); await expect(page.locator('main')).toBeFocused();
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await page.getByLabel('Correo de prueba').fill('synthetic@invalid');
    await page.getByLabel('Contraseña', { exact: true }).fill('synthetic-only');
    await page.getByLabel('Contraseña', { exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Catálogo', exact: true })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await expect(nav.getByRole('button')).toHaveCount(3);
    await nav.getByRole('button', { name: 'Crear producto', exact: true }).focus(); await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Publicar producto' }).click();
    const title = page.getByLabel('Título', { exact: true }); await expect(title).toBeFocused();
    await expect(title).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#title-error')).toContainText('Introduce entre');
    expect(await title.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('solid');
    await expect(title).toHaveAttribute('aria-describedby', 'title-error');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await nav.getByRole('button', { name: 'Mis solicitudes' }).click();
    await expect(page.getByRole('heading', { name: 'Mis solicitudes', exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/t033-${viewport.width}.png` });
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  }
});
async function login(page: import('@playwright/test').Page) {
  await page.goto(origin);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.getByLabel('Correo de prueba').fill('synthetic@invalid');
  await page.getByLabel('Contraseña', { exact: true }).fill('synthetic-only');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
test('T029: acceso real de UI contra contratos sustituidos; salir limpia incluso si Auth falla', async ({ page }) => {
  await login(page); await expect(page.getByRole('heading', { name: 'Catálogo', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Acceso local eliminado');
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
});
test('T029: no habilitado no entra y credenciales inválidas no simulan sesión', async ({ page }) => {
  await page.route('**/api/v1/session', route => route.fulfill({ json: { user_id: userId, enabled: false } }));
  await login(page); await expect(page.getByRole('heading', { name: 'Cuenta sin habilitación' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.route('**/auth/v1/token?*', route => route.request().method() === 'OPTIONS' ? route.fallback() : route.fulfill({ status: 400, headers: { 'access-control-allow-origin': origin, 'access-control-expose-headers': 'x-supabase-api-version', 'x-supabase-api-version': '2024-01-01' }, json: { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Do not echo' } }));
  await page.getByLabel('Correo de prueba').fill('synthetic@invalid');
  await page.getByLabel('Contraseña', { exact: true }).fill('synthetic-only');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Credenciales inválidas');
});

const productId = '10000000-0000-4000-8000-000000000001';
const productFixture = {
  id: productId, owner_id: userId, title: 'Producto sintético', description: 'Descripción sintética',
  category: 'Prueba', price_amount: '1.23', condition_description: 'Prueba',
  is_available: true, created_at: '2026-11-26T12:00:00.000Z',
};
test('T030: validación sin POST, creación confirmada y reconsulta del servidor', async ({ page }) => {
  let writes = 0;
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { items: [], next_offset: null } });
    writes++;
    expect(route.request().headers()['authorization']).toBe('Bearer synthetic-ui-only');
    const body = route.request().postDataJSON() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['category', 'condition_description', 'description', 'price_amount', 'title']);
    expect(body['price_amount']).toBe('1.23');
    return route.fulfill({ status: 201, json: productFixture });
  });
  await page.route(`**/api/v1/products/${productId}`, route => route.fulfill({ json: publicRow(productFixture) }));
  await login(page); await page.getByRole('button', { name: 'Crear producto', exact: true }).click();
  await page.getByRole('button', { name: 'Publicar producto' }).click(); expect(writes).toBe(0);
  await expect(page.getByLabel('Título', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  for (const [label, value] of [['Título', '  Producto sintético  '], ['Descripción', 'Descripción sintética'], ['Categoría', 'Prueba'], ['Precio', '1.231'], ['Conservación', 'Prueba']]) await page.getByLabel(label!, { exact: true }).fill(value!);
  await page.getByRole('button', { name: 'Publicar producto' }).click(); expect(writes).toBe(0);
  await page.getByLabel('Precio', { exact: true }).fill('1.230');
  await page.getByRole('button', { name: 'Publicar producto' }).click();
  await expect(page.getByRole('status')).toContainText('confirmada por la API'); expect(writes).toBe(1);
  await page.getByRole('button', { name: 'Consultar publicación guardada' }).click();
  await expect(page.getByRole('status')).toContainText('consultada de nuevo');
  await expect(page.getByRole('region', { name: 'Publicación confirmada' })).toContainText('1.23');
});

test('T031: catálogo/detalle, texto seguro, oculto/vacío/error y refrescos', async ({ page }) => {
  let state = 'list'; let reads = 0; let hidden = false;
  const row = { ...productFixture, title: '<img src=x onerror=alert(1)>', description: '<script>private</script>' };
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, async route => {
    reads++;
    if (state === 'error') return route.fulfill({ status: 503, json: { error: { code: 'provider_unavailable' } } });
    return route.fulfill({ json: { items: state === 'empty' ? [] : [publicRow(row)], next_offset: null } });
  });
  await page.route(`**/api/v1/products/${productId}`, route => hidden ? route.fulfill({ status: 404, json: { error: { code: 'not_found' } } }) : route.fulfill({ json: publicRow(row) }));
  await login(page);
  await expect(page.getByRole('heading', { name: row.title, exact: true })).toBeVisible();
  expect(await page.locator('article img').count()).toBe(0);
  await page.getByRole('button', { name: `Ver producto: ${row.title}` }).click();
  await expect(page.getByText(row.description, { exact: true })).toBeVisible();
  expect(await page.locator('article script').count()).toBe(0);
  await page.getByRole('button', { name: 'Volver al catálogo' }).click(); hidden = true;
  await page.getByRole('button', { name: `Ver producto: ${row.title}` }).click();
  await expect(page.getByRole('alert')).toContainText('Recurso no disponible');
  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  state = 'empty'; await page.getByRole('button', { name: 'Actualizar catálogo' }).click();
  await expect(page.getByText('No hay productos disponibles.')).toBeVisible();
  state = 'error'; await page.getByRole('button', { name: 'Actualizar catálogo' }).click();
  await expect(page.getByRole('alert')).toContainText('temporalmente no disponible');
  state = 'list'; await page.getByRole('button', { name: 'Actualizar catálogo' }).click();
  await expect(page.getByRole('heading', { name: row.title, exact: true })).toBeVisible();
  expect(reads).toBeGreaterThanOrEqual(4);
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: 'test-results/catalog-local-mobile.png' });
  await page.reload(); await expect(page.getByRole('heading', { name: 'Catálogo', exact: true })).toBeVisible();
  await login(page); await expect(page.getByRole('heading', { name: row.title, exact: true })).toBeVisible();
});

test('T033: Servicios y Tutorías consultan todas las páginas del catálogo real', async ({ page }) => {
  const service = { ...publicRow(productFixture), id: '10000000-0000-4000-8000-000000000002', title: 'Diseño de presentaciones', category: 'Servicios - Diseño' };
  const tutoring = { ...publicRow(productFixture), id: '10000000-0000-4000-8000-000000000003', title: 'Tutoría de cálculo', category: 'Tutorías de cálculo' };
  const offsets: string[] = [];
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, route => {
    const offset = new URL(route.request().url()).searchParams.get('offset') ?? '0';
    offsets.push(offset);
    return route.fulfill({ json: offset === '0' ? { items: [publicRow(productFixture)], next_offset: 20 } : { items: [service, tutoring], next_offset: null } });
  });
  await page.goto(origin);
  await page.getByRole('button', { name: 'Servicios', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Servicios', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: service.title, exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: tutoring.title, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Catálogo', exact: true }).click();
  await page.getByRole('button', { name: 'Tutorías', exact: true }).click();
  await expect(page.getByRole('heading', { name: tutoring.title, exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: service.title, exact: true })).toHaveCount(0);
  expect(offsets).toContain('20');
});

test('T033: Servicios muestra estado vacío y acceso a publicar', async ({ page }) => {
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, route => route.fulfill({ json: { items: [], next_offset: null } }));
  await page.goto(origin);
  await page.getByRole('button', { name: 'Servicios', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Aún no hay publicaciones registradas en esta categoría');
  await page.getByRole('button', { name: '+ Publicar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión', exact: true })).toBeVisible();
});

const otherId = '00000000-0000-4000-8000-000000000002';
const requestId = '20000000-0000-4000-8000-000000000001';
const requestFixture = {
  id: requestId, product_id: productId, buyer_id: userId, seller_id: otherId,
  idempotency_key: '30000000-0000-4000-8000-000000000001', status: 'pending',
  created_at: '2026-11-26T12:00:00.000Z', decided_at: null as string | null,
};
test('T032: envío incierto conserva intento al navegar y consulta historia sin producto', async ({ page }) => {
  const product = { ...productFixture, owner_id: otherId };
  let attempts = 0; let originalKey = ''; let request = { ...requestFixture };
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, route => route.fulfill({ json: { items: [publicRow(product)], next_offset: null } }));
  await page.route(`**/api/v1/products/${productId}`, route => route.fulfill({ json: publicRow(product) }));
  await page.route('**/api/v1/requests', async route => {
    attempts++;
    const body = route.request().postDataJSON() as { product_id: string; idempotency_key: string };
    expect(Object.keys(body).sort()).toEqual(['idempotency_key', 'product_id']);
    if (!originalKey) originalKey = body.idempotency_key;
    expect(body.idempotency_key).toBe(originalKey);
    request = { ...request, idempotency_key: originalKey };
    if (attempts === 1) return route.abort(); // Server accepted fixture; response lost.
    return route.fulfill({ status: 200, json: request });
  });
  await page.route('**/api/v1/requests?direction=*', route => route.fulfill({ json: { items: [request] } }));
  await login(page); await page.getByRole('button', { name: `Ver producto: ${product.title}` }).click();
  await page.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('misma referencia');
  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  await page.getByRole('button', { name: `Ver producto: ${product.title}` }).click();
  await page.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Solicitud confirmada: Pendiente');
  expect(attempts).toBe(2);
  await page.route(`**/api/v1/products/${productId}`, route => route.fulfill({ status: 404, json: { error: { code: 'not_found' } } }));
  await page.getByRole('button', { name: 'Mis solicitudes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pendiente', exact: true })).toBeVisible();
  await expect(page.getByText(`Producto: ${productId}`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aceptar para continuar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Actualizar solicitudes' }).click();
  await expect(page.getByRole('heading', { name: 'Pendiente', exact: true })).toBeVisible();
});

for (const outcome of ['accepted', 'rejected', 'conflict'] as const) test(`T032: decisión ${outcome}, dueño pendiente y relectura de conflicto`, async ({ page }) => {
  let request = { ...requestFixture, buyer_id: otherId, seller_id: userId };
  let writes = 0; let detailReads = 0;
  await page.route('**/api/v1/requests?direction=*', route => route.fulfill({ json: { items: [request] } }));
  await page.route(`**/api/v1/requests/${requestId}/decision`, route => {
    writes++;
    expect(route.request().postDataJSON()).toEqual({ status: outcome === 'rejected' ? 'rejected' : 'accepted' });
    request = { ...request, status: outcome === 'conflict' ? 'rejected' : outcome, decided_at: '2026-11-26T12:01:00.000Z' };
    return outcome === 'conflict' ? route.fulfill({ status: 409, json: { error: { code: 'conflict' } } }) : route.fulfill({ json: request });
  });
  await page.route(`**/api/v1/requests/${requestId}`, route => { detailReads++; return route.fulfill({ json: request }); });
  await login(page); await page.getByRole('button', { name: 'Mis solicitudes', exact: true }).click();
  await page.getByRole('button', { name: 'Recibidas', exact: true }).click();
  await page.getByRole('button', { name: outcome === 'rejected' ? 'Rechazar solicitud' : 'Aceptar para continuar', exact: true }).click();
  await expect(page.getByRole('heading', { name: outcome === 'accepted' ? 'Aceptada para continuar' : 'Rechazada', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aceptar para continuar' })).toHaveCount(0);
  expect(writes).toBe(1); expect(detailReads).toBe(outcome === 'conflict' ? 1 : 0);
  if (outcome === 'conflict') await expect(page.getByRole('alert')).toContainText('estado cambió');
  await page.getByRole('button', { name: 'Actualizar solicitudes' }).click();
  await expect(page.getByRole('heading', { name: outcome === 'accepted' ? 'Aceptada para continuar' : 'Rechazada', exact: true })).toBeVisible();
});

test('UI: detalle de solicitud consulta API sustituida, no el producto; 404 no expone una operación', async ({ page }) => {
  let unavailable = false;
  await page.route(`**/api/v1/requests/${requestId}`, route => unavailable
    ? route.fulfill({ status: 404, json: { error: { code: 'not_found' } } })
    : route.fulfill({ json: requestFixture }));
  await login(page);
  await page.goto(`${origin}/#/solicitudes/${requestId}`);
  await expect(page.getByRole('heading', { name: 'Detalle de solicitud' })).toBeVisible();
  await expect(page.getByText(requestId, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aceptar para continuar' })).toHaveCount(0);
  unavailable = true;
  await page.getByRole('button', { name: 'Actualizar detalle' }).click();
  await expect(page.getByRole('alert')).toContainText('Recurso no disponible');
  await expect(page.getByText(requestId, { exact: true })).toHaveCount(0);
});

test('UI: visitante conserva producto después de acceso sin enviar solicitud automáticamente', async ({ page }) => {
  let sends = 0;
  await page.route(`**/api/v1/products/${productId}`, route => route.fulfill({ json: publicRow(productFixture) }));
  await page.route('**/api/v1/requests', route => { sends++; return route.abort(); });
  await page.goto(`${origin}/#/productos/${productId}`);
  await page.getByRole('button', { name: 'Iniciar sesión para solicitar' }).click();
  await page.getByLabel('Correo de prueba').fill('synthetic@invalid');
  await page.getByLabel('Contraseña', { exact: true }).fill('synthetic-only');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Solicitar compra' })).toBeFocused();
  expect(sends).toBe(0);
  await expect(page.getByRole('button', { name: 'Enviar solicitud', exact: true })).toBeVisible();
});

test('T069: visitante consulta páginas/detalle sin bearer; CTA privada solo abre acceso', async ({ page }) => {
  let reads = 0;
  const firstPage = Array.from({ length: 20 }, (_, index) => publicRow({ ...productFixture, id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, title: `Producto público ${index + 1}` }));
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, route => {
    reads++; expect(route.request().headers()['authorization']).toBeUndefined();
    const offset = new URL(route.request().url()).searchParams.get('offset');
    return route.fulfill({ json: offset === '20' ? { items: [publicRow(productFixture)], next_offset: null } : { items: firstPage, next_offset: 20 } });
  });
  await page.route(`**/api/v1/products/${productId}`, route => {
    expect(route.request().headers()['authorization']).toBeUndefined();
    return route.fulfill({ json: publicRow(productFixture) });
  });
  await page.goto(origin);
  await expect(page.getByRole('heading', { name: 'Producto público 1', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Crear producto', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mis solicitudes', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publicar producto', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByRole('heading', { name: productFixture.title, exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Ver producto: ${productFixture.title}` }).click();
  await expect(page.getByText('Inicia sesión con una cuenta habilitada', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar solicitud', exact: true })).toHaveCount(0);
  expect(await page.locator('body').textContent()).not.toContain(productFixture.owner_id);
  expect(reads).toBeGreaterThanOrEqual(2);
  await page.screenshot({ path: 'test-results/t069-public-catalog.png' });
});
