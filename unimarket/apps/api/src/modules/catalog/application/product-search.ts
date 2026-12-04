import { CatalogFailure } from './products.js';
export interface ProductSearch { q?: string; category?: string; min_price?: string; max_price?: string; condition?: string }
export function parseProductSearch(values: Record<string, unknown>): ProductSearch {
  const result: ProductSearch = {};
  for (const [key, limit] of [['q',100],['category',80],['condition',200]] as const) {
    const value = values[key];
    if (value === undefined || value === '') continue;
    if (typeof value !== 'string' || [...value].length > limit || /[\x00-\x1f\x7f]/.test(value)) throw new CatalogFailure('bad_request');
    if (value.trim()) result[key] = value.trim();
  }
  const cents = (value: string) => { const [whole='',fraction=''] = value.split('.'); return BigInt(whole)*100n+BigInt((fraction+'00').slice(0,2)); };
  for (const key of ['min_price','max_price'] as const) {
    const value = values[key];
    if (value === undefined || value === '') continue;
    if (typeof value !== 'string' || !/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) throw new CatalogFailure('bad_request');
    result[key] = value;
  }
  if (result.min_price && result.max_price && cents(result.min_price) > cents(result.max_price)) throw new CatalogFailure('bad_request');
  return result;
}
