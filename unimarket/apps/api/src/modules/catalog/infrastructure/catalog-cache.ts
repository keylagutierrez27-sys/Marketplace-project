import type { CatalogCache, CatalogSnapshot } from '../application/catalog-cache.js';
import { productDto } from '../application/products.js';
const fields = ['id', 'owner_id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'is_available', 'created_at'];
const validKey = (key: string) => key === 'list' || /^detail:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
export function createCatalogCache(options: { namespace: string; now?: () => number }): CatalogCache & { inspect(): { entries: number; bytes: number; candidateHits: number } } {
  if (!/^[a-z][a-z0-9:_-]{0,95}$/.test(options.namespace)) throw new Error('Namespace de catálogo inválido.');
  const now = options.now ?? (() => performance.now());
  const entries = new Map<string, { serialized: string; bytes: number; created: number }>();
  let generation = 0; let bytes = 0; let candidateHits = 0;
  const keyOf = (key: string) => `${options.namespace}:${key}`;
  const remove = (key: string) => { const entry = entries.get(key); if (entry) bytes -= entry.bytes; entries.delete(key); };
  return {
    generation: () => generation,
    get(key) {
      if (!validKey(key)) return undefined;
      const entry = entries.get(keyOf(key));
      if (!entry) return undefined;
      if (now() < entry.created || now() - entry.created >= 15000) { remove(keyOf(key)); return undefined; }
      candidateHits++;
      return JSON.parse(entry.serialized) as CatalogSnapshot;
    },
    set(key, value, expectedGeneration) {
      if (!validKey(key) || expectedGeneration !== generation) return;
      const rows = Array.isArray(value) ? value : [value];
      for (const row of rows) {
        if (!row || Object.keys(row).length !== fields.length || !fields.every(field => Object.hasOwn(row, field)) || row.is_available !== true) return;
        try { productDto(row); } catch { return; }
      }
      const serialized = JSON.stringify(value);
      const size = new TextEncoder().encode(serialized).length;
      if (size > 10 * 1024 * 1024) return;
      const storageKey = keyOf(key); remove(storageKey);
      while (entries.size >= 100 || bytes + size > 10 * 1024 * 1024) {
        const oldest = entries.keys().next().value; if (!oldest) break; remove(oldest);
      }
      entries.set(storageKey, { serialized, bytes: size, created: now() }); bytes += size;
    },
    invalidate() { generation++; entries.clear(); bytes = 0; },
    inspect: () => ({ entries: entries.size, bytes, candidateHits }),
  };
}
