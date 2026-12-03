import type { SupabaseClient } from '@supabase/supabase-js';
import { CatalogFailure, productDto } from '../application/products.js';
import type { Product, ProductRepository } from '../application/products.js';
import { productFields } from '../domain/product.js';
// Explicit text cast avoids rounding a numeric JSON value through JS floats.
export const productProjection = 'id,owner_id,title,description,category,price_amount::text,condition_description,is_available,created_at';
export function createSupabaseProducts(clientForJwt: (jwt: string) => SupabaseClient): ProductRepository {
  const decode = (row: unknown) => {
    try { return productDto(row as Product); } catch { throw new CatalogFailure('provider_unavailable'); }
  };
  return {
    async insert(input, jwt) {
      try {
        const values = Object.fromEntries(productFields.map(field => [field, input[field]]));
        const { data, error } = await clientForJwt(jwt).from('unimarket_products').insert(values).select(productProjection).single();
        if (error || !data) throw new CatalogFailure('provider_unavailable');
        return decode(data);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
    async list(jwt) {
      try {
        const { data, error } = await clientForJwt(jwt).from('unimarket_products').select(productProjection).eq('is_available', true)
          .order('created_at', { ascending: false }).order('id', { ascending: true });
        if (error || !Array.isArray(data)) throw new CatalogFailure('provider_unavailable');
        return data.map(decode);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
    async detail(id, jwt) {
      try {
        const { data, error } = await clientForJwt(jwt).from('unimarket_products').select(productProjection).eq('id', id).eq('is_available', true).maybeSingle();
        if (error) throw new CatalogFailure('provider_unavailable');
        return data === null ? null : decode(data);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
  };
}
