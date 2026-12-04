// Explicit manual-demo provider. In memory only: no fetch, SDK, storage or fallback.
import { ApiError } from './api-client.js';
import type { Product, PublicProduct, PurchaseRequest, SessionActor, ProductInput } from './api-client.js';
import type { WebRuntime } from './web-runtime.js';
import { validateProduct } from '../features/catalog/product-validation.js';
import { createLocalMarket } from '../features/experience/local-market.js';
export const demoActors = {
  seller: '00000000-0000-4000-8000-000000000001',
  buyer: '00000000-0000-4000-8000-000000000002',
  disabled: '00000000-0000-4000-8000-000000000003',
} as const;
export const demoProductId = '10000000-0000-4000-8000-000000000001';
const clone = <T,>(x: T): T => structuredClone(x);
const publicRow = ({ id, title, description, category, price_amount, condition_description, created_at }: Product): PublicProduct =>
  ({ id, title, description, category, price_amount, condition_description, created_at });
export function createSyntheticRuntime(): WebRuntime {
  let actor: SessionActor | null = null;
  const products: Product[] = [
    ['Cuaderno de cálculo', 'Material de estudio con ejercicios de ejemplo.', 'Apuntes', '12.00'],
    ['Álgebra lineal', 'Libro ilustrativo para explorar el catálogo.', 'Libros', '32.50'],
    ['Calculadora de estudio', 'Artículo sintético para la presentación local.', 'Tecnología', '45.00'],
    ['Materiales de dibujo', 'Conjunto de ejemplo para prácticas académicas.', 'Materiales', '18.00'],
    ['Introducción a Python', 'Lectura de ejemplo para la comunidad.', 'Libros', '28.00'],
    ['Apuntes de física', 'Publicación ilustrativa sin datos personales.', 'Apuntes', '10.00'],
  ].map(([title, description, category, price], i) => ({ id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    title: title!, description: description!, category: category!, price_amount: price!, condition_description: 'Buen estado · ejemplo',
    owner_id: i === 5 ? demoActors.buyer : demoActors.seller, is_available: true, created_at: `2026-12-03T10:0${5 - i}:00.000Z` }));
  const rows: PurchaseRequest[] = [0, 1].map(i => ({ id: `20000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    product_id: products[i]!.id, buyer_id: demoActors.buyer, seller_id: demoActors.seller,
    idempotency_key: `30000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, status: 'pending',
    created_at: '2026-12-03T11:00:00.000Z', decided_at: null }));
  const requireMember = () => { if (!actor) throw new ApiError('unauthorized'); if (!actor.enabled) throw new ApiError('forbidden'); return actor; };
  const participant = (id: string) => {
    const a = requireMember(), row = rows.find(r => r.id === id);
    if (!row || ![row.buyer_id, row.seller_id].includes(a.user_id)) throw new ApiError('not_found');
    return row;
  };
  const local = createLocalMarket({ actor: () => actor, products, requests: rows });
  return { local, attempts: new Map(), auth: {
    token: () => actor ? 'synthetic-memory-only' : null,
    async login(email, password) {
      actor = null;
      actor = local.authenticate(email, password);
    },
    clear() { actor = null; },
    async logout() { actor = null; return { confirmed: true }; },
  }, api: {
    async session() { if (!actor) throw new ApiError('unauthorized'); return clone(actor); },
    async products(offset = 0) { const all = products.filter(p => p.is_available).sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id)); return { items: all.slice(offset, offset + 20).map(publicRow), next_offset: offset + 20 < all.length ? offset + 20 : null }; },
    async product(id) { const p = products.find(x => x.id === id && x.is_available); if (!p) throw new ApiError('not_found'); return publicRow(p); },
    async createProduct(input: ProductInput) {
      const a = requireMember(), valid = validateProduct(input);
      if (Object.keys(valid.errors).length) throw new ApiError('validation_failed', Object.keys(valid.errors));
      const p: Product = { ...valid.input, id: crypto.randomUUID(), owner_id: a.user_id, is_available: true, created_at: new Date().toISOString() };
      products.push(p); return clone(p);
    },
    async send(id, key) {
      const a = requireMember(), previous = rows.find(x => x.buyer_id === a.user_id && x.idempotency_key === key);
      if (previous) { if (previous.product_id !== id) throw new ApiError('conflict'); return clone(previous); }
      const p = products.find(x => x.id === id && x.is_available);
      if (!p) throw new ApiError('not_found'); if (p.owner_id === a.user_id) throw new ApiError('forbidden');
      const r: PurchaseRequest = { id: crypto.randomUUID(), product_id: id, buyer_id: a.user_id, seller_id: p.owner_id, idempotency_key: key, status: 'pending', created_at: new Date().toISOString(), decided_at: null };
      rows.push(r); local.productRequested(r); return clone(r);
    },
    async requests(direction) { const a = requireMember(); return { items: clone(rows.filter(r => (direction === 'sent' ? r.buyer_id : r.seller_id) === a.user_id).sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))) }; },
    async request(id) { return clone(participant(id)); },
    async decide(id, status) {
      const row = participant(id), a = requireMember(); if (row.seller_id !== a.user_id) throw new ApiError('not_found');
      if (row.status !== 'pending') { if (row.status !== status) throw new ApiError('conflict'); return clone(row); }
      row.status = status; row.decided_at = new Date().toISOString(); local.productDecision(row); return clone(row);
    },
  } };
}
