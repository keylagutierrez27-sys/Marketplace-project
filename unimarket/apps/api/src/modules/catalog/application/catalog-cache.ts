import type { Product } from './products.js';
export type CatalogSnapshot = Product | Product[];
export interface CatalogCache {
  generation(): number;
  get(key: string): CatalogSnapshot | undefined;
  set(key: string, value: CatalogSnapshot, expectedGeneration: number): void;
  invalidate(): void;
}
export class CatalogConsistencyFailure extends Error {
  readonly safe = true;
  readonly code = 'provider_unavailable';
  constructor() { super('No se pudo revalidar el catálogo.'); }
}
export function catalogFingerprint(value: CatalogSnapshot): string {
  const project = (row: Product) => [row.id, row.owner_id, row.title, row.description, row.category,
    row.price_amount, row.condition_description, row.is_available, row.created_at];
  return JSON.stringify(Array.isArray(value) ? value.map(project) : project(value));
}
// Caller MUST authorize before calling; every candidate is revalidated with the
// requesting user's source/JWT. No source error is caught or replaced by stale.
export async function readCatalog<T extends CatalogSnapshot>(cache: CatalogCache | undefined, key: string, readCurrent: () => Promise<T>): Promise<T> {
  if (!cache) return readCurrent();
  for (let attempt = 0; attempt < 2; attempt++) {
    let generation: number; let candidate: CatalogSnapshot | undefined;
    try { generation = cache.generation(); candidate = cache.get(key); }
    catch { return readCurrent(); }
    const current = await readCurrent();
    try {
      if (cache.generation() !== generation) continue;
      if (candidate && catalogFingerprint(candidate) === catalogFingerprint(current)) return candidate as T;
      cache.set(key, current, generation);
    } catch { return current; }
    return current;
  }
  throw new CatalogConsistencyFailure();
}
