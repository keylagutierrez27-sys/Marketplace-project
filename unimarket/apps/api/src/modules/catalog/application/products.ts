import type { AccessService } from '../../users/public.js';
import { createProductDraft, productFields, ProductValidation } from '../domain/product.js';
import type { ProductInput } from '../domain/product.js';
import { readCatalog } from './catalog-cache.js';
import type { CatalogCache } from './catalog-cache.js';
export interface Product extends ProductInput {
  id: string; owner_id: string; is_available: boolean; created_at: string;
}
export interface ProductRepository {
  insert(input: ProductInput, jwt: string): Promise<Product>;
  list(jwt: string): Promise<Product[]>;
  detail(id: string, jwt: string): Promise<Product | null>;
}
export interface ListingReader { readAvailable(id: string, jwt: string): Promise<Product> }
export class CatalogFailure extends Error {
  readonly safe = true;
  constructor(readonly code: 'not_found' | 'bad_request' | 'provider_unavailable') { super('Catálogo no disponible.'); }
}
export function productId(id: unknown): asserts id is string {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new CatalogFailure('bad_request');
}
export function productDto(row: Product): Product {
  productId(row.id); productId(row.owner_id);
  const draft = createProductDraft(row, row.owner_id);
  if (typeof row.is_available !== 'boolean' || typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))) throw new CatalogFailure('provider_unavailable');
  return { id: row.id, ...draft, is_available: row.is_available, created_at: row.created_at };
}
export function createProductCases(access: AccessService, repository: ProductRepository, cache?: CatalogCache) {
  async function sourceAvailable(id: string, jwt: string) {
    const row = await repository.detail(id, jwt);
    if (!row || !row.is_available) throw new CatalogFailure('not_found');
    return productDto(row);
  }
  async function readAvailable(id: string, jwt: string) {
    await access.requireEnabled(jwt); productId(id);
    id = id.toLowerCase();
    // Public ListingReader for purchase requests is always authoritative.
    return sourceAvailable(id, jwt);
  }
  return {
    readAvailable,
    async detail(id: string, jwt: string) {
      await access.requireEnabled(jwt); productId(id);
      id = id.toLowerCase();
      return readCatalog(cache, `detail:${id}`, () => sourceAvailable(id, jwt));
    },
    invalidateCatalog() { cache?.invalidate(); },
    async list(jwt: string) {
      await access.requireEnabled(jwt);
      return readCatalog(cache, 'list', async () => {
        const rows = await repository.list(jwt);
        return rows.filter(row => row.is_available).map(productDto).sort((a, b) =>
          b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
      });
    },
    async create(input: unknown, jwt: string) {
      const current = await access.requireEnabled(jwt);
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProductValidation(['body']);
      const extra = Object.keys(input).filter(field => !productFields.includes(field as typeof productFields[number]));
      if (extra.length) throw new ProductValidation(extra.map(field =>
        ['id', 'owner_id', 'image_paths', 'is_available', 'created_at'].includes(field) ? field : 'body'));
      const draft = createProductDraft(input, current.user_id);
      const { owner_id: _owner, ...values } = draft;
      const row = productDto(await repository.insert(values, jwt));
      if (row.owner_id !== current.user_id || !row.is_available) throw new CatalogFailure('provider_unavailable');
      try { cache?.invalidate(); } catch { /* Hits still require current RLS source. */ }
      return row;
    },
  };
}
