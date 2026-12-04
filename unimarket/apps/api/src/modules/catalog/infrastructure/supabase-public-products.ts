import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { publicProductDto } from '../application/public-products.js';
import type { PublicProductRepository, PublicProduct } from '../application/public-products.js';
import { CatalogFailure } from '../application/products.js';
export const publicProductProjection = 'id,title,description,category,price_amount::text,condition_description,created_at';
export function createSupabasePublicProducts(client: () => SupabaseClient): PublicProductRepository {
  return {
    async list(limit, offset, filters = {}) {
      try {
        let query = client().from('unimarket_public_products').select(publicProductProjection);
        // Quote PostgREST OR literals; wildcard characters are literal search text.
        const literal = (text: string) => text.replace(/\\/g,'\\\\').replace(/[%_]/g,'\\$&').replace(/"/g,'\\"');
        if (filters.q) { const pattern = `%${literal(filters.q)}%`; query = query.or(`title.ilike."${pattern}",description.ilike."${pattern}"`); }
        if (filters.category) query = query.eq('category', filters.category);
        if (filters.min_price) query = query.gte('price_amount', filters.min_price);
        if (filters.max_price) query = query.lte('price_amount', filters.max_price);
        if (filters.condition) query = query.ilike('condition_description', `%${literal(filters.condition)}%`);
        const { data, error } = await query.order('created_at', { ascending: false }).order('id', { ascending: true }).range(offset, offset + limit - 1);
        if (error || !Array.isArray(data)) throw new Error();
        return data.map(row => publicProductDto(row as PublicProduct));
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
    async detail(id) {
      try {
        const { data, error } = await client().from('unimarket_public_products').select(publicProductProjection).eq('id', id).maybeSingle();
        if (error) throw new Error();
        return data === null ? null : publicProductDto(data as unknown as PublicProduct);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
  };
}
export function createPublicCatalogClient(configuration: { url: string; publishableKey: string }, factory = createClient, transport?: typeof globalThis.fetch) {
  const url = new URL(configuration.url);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(configuration.publishableKey)) throw new Error('Configuración pública inválida.');
  return factory(url.origin, configuration.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => (transport ?? fetch)(input, { ...init, cache: 'no-store' }) },
  });
}
