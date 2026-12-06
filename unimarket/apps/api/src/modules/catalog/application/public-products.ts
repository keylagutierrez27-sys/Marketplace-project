import { createProductInput } from '../domain/product.js';
import { CatalogFailure, productId } from './products.js';
import { parseProductSearch } from './product-search.js';
export type {ProductSearch} from './product-search.js';
import type { ProductSearch } from './product-search.js';
export interface PublicProduct {
  id: string; title: string; description: string; category: string; price_amount: string;
  condition_description: string; created_at: string;
}
export interface PublicProductRepository {
  list(limit: number, offset: number, filters?: ProductSearch): Promise<PublicProduct[]>;
  detail(id: string): Promise<PublicProduct | null>;
}
export function publicProductDto(value: PublicProduct): PublicProduct {
  try {
    productId(value.id);
    if (typeof value.created_at !== 'string' || !Number.isFinite(Date.parse(value.created_at))) throw new Error();
    const fields = createProductInput(value);
    return { id: value.id, ...fields, created_at: value.created_at };
  } catch { throw new CatalogFailure('provider_unavailable'); }
}
export function createPublicProductCases(repository: PublicProductRepository) {
  // Deliberately no access service, JWT or authenticated cache dependency.
  return {
    async list(query: unknown) {
      if (!query || typeof query !== 'object' || Array.isArray(query)) throw new CatalogFailure('bad_request');
      const values = query as Record<string, unknown>;
      if (Object.keys(values).some(key => !['limit', 'offset','q','category','min_price','max_price','condition'].includes(key))) throw new CatalogFailure('bad_request');
      function integer(value: unknown, fallback: number, minimum: number, maximum: number) {
        if (value === undefined) return fallback;
        if (typeof value !== 'string' || !/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < minimum || Number(value) > maximum) throw new CatalogFailure('bad_request');
        return Number(value);
      }
      const limit = integer(values.limit, 20, 1, 50); const offset = integer(values.offset, 0, 0, 1000000);
      const filters = parseProductSearch(values);
      const rows = await (Object.keys(filters).length ? repository.list(limit + 1, offset, filters) : repository.list(limit + 1, offset));
      if (!Array.isArray(rows) || rows.length > limit + 1) throw new CatalogFailure('provider_unavailable');
      return { items: rows.slice(0, limit).map(publicProductDto), next_offset: rows.length > limit && offset + limit <= 1000000 ? offset + limit : null };
    },
    async detail(id: string) {
      productId(id);
      const row = await repository.detail(id.toLowerCase());
      if (!row) throw new CatalogFailure('not_found');
      return publicProductDto(row);
    },
  };
}
