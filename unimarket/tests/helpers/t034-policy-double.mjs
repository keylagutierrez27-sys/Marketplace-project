// Independent policy double: no network or SQL execution.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { newManifest, privateProjection } from '../../scripts/t034/journal.mjs';
import { executePreflight } from '../../scripts/t034-rls-preflight.mjs';
const M='unimarket_demo_members',P='unimarket_products',R='unimarket_purchase_requests',V='unimarket_public_products';
const clone=v=>structuredClone(v);
export function policyDouble(options = {}) {
  const m = newManifest(`https://${'a'.repeat(20)}.supabase.co`);
  const data = { members: [], products: [], requests: [] }; const accounts = new Set();
  const events = []; const saved = []; let phase; let verified = false; let targetCalls = 0; let inventories = 0;
  const uid = actor => m.users[actor]?.id;
  const enabled = actor => data.members.some(row => row.user_id === uid(actor) && row.enabled);
  const response = (status, value) => ({ status, data: clone(value) });
  const denied = () => response(403, { code: '42501' });
  const validate = body => ['title', 'description', 'category', 'condition_description'].find(field => !String(body[field] ?? '').trim())
    ?? (!Number.isFinite(Number(body.price_amount)) || Number(body.price_amount) < 0 || Number(body.price_amount) * 100 !== Math.trunc(Number(body.price_amount) * 100) ? 'price_amount' : null);
  const visible = (actor, table) => {
    if (table === V) return data.products.filter(row => row.is_available && data.members.some(member => member.user_id === row.owner_id && member.enabled))
      .map(({ owner_id, is_available, ...row }) => row);
    if (actor === 'V' || actor === 'I') return null;
    if (table === M) return data.members.filter(row => row.user_id === uid(actor));
    if (!enabled(actor)) return [];
    if (table === P) return data.products.filter(row => (row.is_available || row.owner_id === uid(actor)) && data.members.some(member => member.user_id === row.owner_id && member.enabled));
    return data.requests.filter(row => row.buyer_id === uid(actor) || row.seller_id === uid(actor));
  };
  const filter = (rows, query) => {
    const search = new URLSearchParams(query);
    return rows.filter(row => [...search.entries()].every(([key, value]) => {
      if (['select', 'or'].includes(key)) return true;
      if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
      if (value.startsWith('in.(')) return value.slice(4, -1).split(',').includes(row[key]);
      return true;
    }));
  };
  const write = label => { assert.equal(verified, true); events.push({ label, phase }); };
  const d = {
    setPhase(value) { phase = value; verified = false; },
    async verifyTarget() { targetCalls++; events.push({ label: 'target', phase }); if (targetCalls === options.failTargetAt) throw Object.assign(new Error('PRIVATE_DETAIL'), { category: 'target_mismatch' }); verified = true; },
    async ensureEmpty() { assert.equal(phase, 'preparation'); if (options.notEmpty) throw Object.assign(new Error('PRIVATE_DETAIL'), { category: 'count_mismatch' }); },
    async startApi() { events.push({ label: 'start_api', phase }); },
    async createAccount(actor, id, email, password) {
      write(`account_${actor}`); assert.match(email, /@example\.com$/); assert.ok(password.length > 20); accounts.add(id);
      if (options.uncertainAccount === actor) throw new Error('PRIVATE_DETAIL'); return id;
    },
    async login(actor) { assert.ok(accounts.has(uid(actor))); },
    async identity(actor) { return response(200, { id: uid(actor) }); },
    async prepareMembers() { write('members'); data.members = ['A', 'B', 'C', 'D'].map(actor => ({ user_id: uid(actor), enabled: true })); },
    async technicalChanges() { write('technical'); assert.ok(m.requests.R_H); data.products.find(row => row.id === m.products.P_H.id).is_available = false; data.members.find(row => row.user_id === uid('D')).enabled = false; },
    async inventory() {
      assert.ok(['preparation', 'cleanup'].includes(phase)); inventories++;
      const result = clone(data);
      if (options.extraCleanupMember && phase === 'cleanup') result.members.push({ user_id: uid('E'), enabled: true });
      return result;
    },
    async rest(actor, table, { method = 'GET', query = '', body } = {}) {
      if (options.failPublic && table === V && method === 'GET') return response(200, []);
      if (method === 'GET' || method === 'HEAD') {
        const result = visible(actor, table); if (result === null) return denied();
        if (method === 'HEAD') return { status: 200, data: null, count: result.length };
        return response(200, filter(result, query));
      }
      if (table === V || table === M || actor === 'V' || actor === 'I') return denied();
      if (method === 'DELETE') return denied();
      if (table === P && method === 'POST') {
        if (!enabled(actor) || Object.keys(body).some(k => !['title', 'description', 'category', 'price_amount', 'condition_description'].includes(k))) return denied();
        if (validate(body) && !(options.badPrice && body.price_amount === '1.231')) return response(400, { code: '23514' });
        write(`product_${actor}`);
        const row = { ...body, price_amount: Number(body.price_amount).toFixed(2), id: randomUUID(), owner_id: uid(actor), is_available: true, created_at: '2026-11-27T00:00:00.123456+00:00' };
        data.products.push(row); return response(201, [row]);
      }
      if (table === P) return denied();
      if (method === 'POST') {
        if (Object.keys(body).some(k => !['product_id', 'idempotency_key'].includes(k)) || !enabled(actor)) return denied();
        const product = data.products.find(row => row.id === body.product_id);
        if (!product || !product.is_available || product.owner_id === uid(actor) || !data.members.some(row => row.user_id === product.owner_id && row.enabled)) return denied();
        write('request');
        const row = { id: randomUUID(), ...body, buyer_id: uid(actor), seller_id: product.owner_id, status: 'pending', created_at: '2026-11-27T00:00:00.123456+00:00', decided_at: null };
        data.requests.push(row); return response(201, [row]);
      }
      if (Object.keys(body).some(k => k !== 'status')) return denied();
      const row = filter(data.requests, query)[0];
      if (!enabled(actor) || !row || row.seller_id !== uid(actor) || row.status !== 'pending') return response(200, []);
      if (!['accepted', 'rejected'].includes(body.status)) return denied();
      write('decision'); row.status = body.status; row.decided_at = '2026-11-27T00:01:00.123456+00:00'; return response(200, [row]);
    },
    async api(actor, resource, { method = 'GET', body } = {}) {
      const url = new URL(resource, 'http://unit.invalid'); const route = url.pathname;
      if (method === 'GET' && route === '/products') return response(200, { items: visible('V', V), next_offset: null });
      if (method === 'GET' && route.startsWith('/products/')) {
        const row = visible('V', V).find(row => row.id === route.split('/')[2]); return response(row ? 200 : 404, row ?? { error: { code: 'not_found' } });
      }
      if (['V', 'I'].includes(actor)) return response(401, { error: { code: 'unauthorized' } });
      if (route === '/session') return response(200, { user_id: uid(actor), enabled: enabled(actor) });
      if (!enabled(actor)) return denied();
      if (route === '/products' && method === 'POST') {
        const extra = Object.keys(body).filter(k => !['title', 'description', 'category', 'price_amount', 'condition_description'].includes(k));
        const field = extra[0] ?? validate(body);
        if (field) return response(422, { error: { code: 'validation_failed', fields: [field] } });
        const result = await d.rest(actor, P, { method, body }); return { ...result, data: result.data[0] };
      }
      if (route === '/requests' && method === 'POST') {
        const extra = Object.keys(body).filter(k => !['product_id', 'idempotency_key'].includes(k));
        if (extra.length) return response(422, { error: { fields: extra } });
        const previous = data.requests.find(row => row.buyer_id === uid(actor) && row.idempotency_key === body.idempotency_key);
        if (previous) return response(previous.product_id === body.product_id ? 200 : 409, previous);
        const product = visible(actor, P).find(row => row.id === body.product_id && row.is_available);
        if (!product) return response(404, {}); if (product.owner_id === uid(actor)) return denied();
        const result = await d.rest(actor, R, { method, body }); return { ...result, data: result.data[0] };
      }
      if (route === '/requests' && method === 'GET') return response(200, { items: visible(actor, R).filter(row =>
        url.searchParams.get('direction') === 'sent' ? row.buyer_id === uid(actor) : row.seller_id === uid(actor)) });
      const id = route.split('/')[2]; const row = visible(actor, R).find(row => row.id === id);
      if (!row) return response(404, { error: { code: 'not_found' } });
      if (method === 'GET') return response(200, row);
      if (row.seller_id !== uid(actor)) return denied();
      if (row.status !== 'pending') return response(row.status === body.status ? 200 : 409, row);
      const result = await d.rest(actor, R, { method: 'PATCH', query: `id=eq.${id}`, body }); return { ...result, data: result.data[0] };
    },
    async cleanupBusiness() { write('delete_business'); if (options.cleanupBusinessFails) throw new Error('PRIVATE_DETAIL'); data.requests = []; data.products = []; data.members = []; },
    async deleteAccount(actor) { write(`delete_account_${actor}`); if (options.cleanupAuthFails === actor) throw new Error('PRIVATE_DETAIL'); accounts.delete(uid(actor)); },
    async close() { events.push({ label: 'close', phase }); },
  };
  const journal = { async save() { saved.push(clone(privateProjection(m))); } };
  return { m, d, events, accounts, data, saved, journal, async run() { return executePreflight({ driver: d, manifest: m, journal }); } };
}
