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
    async setAvailability(id,userId,available,jwt) {
      try {
        const {data,error}=await clientForJwt(jwt).rpc('unimarket_product_availability',{p_product_id:id,p_available:available});
        if(error)throw new CatalogFailure(error.code==='42501'?'forbidden':'provider_unavailable');if(data===null)return null;
        const row=decode(data);if(row.owner_id!==userId)throw new Error();return row;
      }catch(e){if(e instanceof CatalogFailure)throw e;throw new CatalogFailure('provider_unavailable');}
    },
    async owned(id, userId, jwt) {
      try {
        const { data, error } = await clientForJwt(jwt).from('unimarket_products').select(productProjection).eq('id',id).eq('owner_id',userId).maybeSingle();
        if (error) throw new Error(); return data === null ? null : decode(data);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
    async listOwned(userId,jwt) {
      try {
        const {data,error} = await clientForJwt(jwt).from('unimarket_products').select(productProjection).eq('owner_id',userId).order('created_at',{ascending:false}).order('id',{ascending:true});
        if (error || !Array.isArray(data)) throw new Error(); return data.map(decode);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
    async update(id,userId,input,jwt) {
      try {
        const values = Object.fromEntries(productFields.map(field=>[field,input[field]]));
        const {data,error} = await clientForJwt(jwt).from('unimarket_products').update(values).eq('id',id).eq('owner_id',userId).select(productProjection).maybeSingle();
        if (error) throw new Error(); return data === null ? null : decode(data);
      } catch { throw new CatalogFailure('provider_unavailable'); }
    },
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
