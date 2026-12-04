import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfiguration } from './supabase-configuration.js';
export const imageLimit = 5 * 1024 * 1024;
export const imageCountLimit = 5;
export const publicationBucket = 'unimarket-publications';
export function imageContentType(bytes: Uint8Array): 'image/jpeg' | 'image/png' {
  if (bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v)) return 'image/png';
  if (bytes.length < 12 || bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) throw new Error('Contenido de imagen inválido.');
  let offset = 2, frame = false;
  while (offset < bytes.length - 2) {
    if (bytes[offset++] !== 255) throw new Error('Contenido JPEG inválido.');
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (marker === undefined || marker === 0 || marker === 216 || marker === 217) throw new Error('Contenido JPEG inválido.');
    const size = (bytes[offset]! << 8) | bytes[offset + 1]!;
    if (size < 2 || offset + size > bytes.length - 2) throw new Error('Contenido JPEG truncado.');
    if ([192,193,194].includes(marker)) {
      if (size < 8 || !((bytes[offset+3]! << 8) | bytes[offset+4]!) || !((bytes[offset+5]! << 8) | bytes[offset+6]!)) throw new Error('Dimensiones JPEG inválidas.');
      frame = true;
    }
    if (marker === 218) { if (!frame || offset + size >= bytes.length - 2) throw new Error('Contenido JPEG incompleto.'); return 'image/jpeg'; }
    offset += size;
  }
  throw new Error('Contenido JPEG incompleto.');
}
export async function preparePublicationImage(file: File, decode: (blob: Blob) => Promise<void> = async blob => {
  const image = await createImageBitmap(blob);
  try { if (!image.width || !image.height || image.width * image.height > 40000000) throw new Error(); } finally { image.close(); }
}): Promise<File> {
  if (!file.size || file.size > imageLimit) throw new Error('Selecciona una imagen de hasta 5 MiB.');
  if (!/\.(jfif|jpe?g|png)$/i.test(file.name)) throw new Error('Formatos permitidos: PNG, JFIF, JPG y JPEG.');
  const type = imageContentType(new Uint8Array(await file.arrayBuffer()));
  if ((type === 'image/png') !== /\.png$/i.test(file.name)) throw new Error('La extensión no coincide con el contenido de la imagen.');
  if (file.type && !['image/jpeg','image/jfif','image/pjpeg','image/png','application/octet-stream'].includes(file.type)) throw new Error('Tipo de imagen incompatible.');
  const normalized = new File([file], type === 'image/jpeg' ? file.name.replace(/\.(jfif|jpeg|jpg)$/i, '.jpg') : file.name, { type });
  try { await decode(normalized); } catch { throw new Error('No se pudo decodificar la imagen. Selecciona un archivo válido.'); }
  return normalized;
}
export interface StorageTransport {
  upload(path: string, file: File, type: string): Promise<{ error: unknown }>;
  attach(product: string, path: string): Promise<{ error: unknown }>;
  paths(product: string): Promise<{ data: unknown; error: unknown }>;
  download(path: string): Promise<{ data: Blob | null; error: unknown }>;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function createPublicationStorage(token: () => string | null, transport?: StorageTransport, prepare = preparePublicationImage) {
  function client() {
    const config = getSupabaseConfiguration(), jwt = token();
    return createClient(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { ...(jwt ? { headers: { Authorization: `Bearer ${jwt}` } } : {}), fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    });
  }
  const remote: StorageTransport = transport ?? {
    upload: (path, file, type) => client().storage.from(publicationBucket).upload(path, file, { contentType: type, upsert: false, cacheControl: '0' }),
    attach: async (product, path) => await client().rpc('unimarket_attach_product_image', { p_product_id: product, p_path: path }),
    paths: async product => await client().rpc('unimarket_product_images', { p_product_id: product }),
    download: path => client().storage.from(publicationBucket).download(path),
  };
  return {
    async upload(user: string, product: string, files: File[]) {
      if (!token() || !uuid.test(user) || !uuid.test(product)) throw new Error('Se requiere sesión válida.');
      if (!files.length || files.length > imageCountLimit) throw new Error('Selecciona entre 1 y 5 imágenes.');
      const prepared = await Promise.all(files.map(file => prepare(file)));
      for (const file of prepared) {
        const path = `${product}/${crypto.randomUUID()}.${file.type === 'image/jpeg' ? 'jpg' : 'png'}`;
        try {
          if ((await remote.upload(path, file, file.type)).error || (await remote.attach(product, path)).error) throw new Error();
        } catch { throw new Error('El producto existe, pero no se confirmó el guardado de todas las fotos. No vuelvas a crear el producto.'); }
      }
    },
    async read(product: string): Promise<Blob[]> {
      if (!uuid.test(product)) throw new Error('Publicación inválida.');
      try {
        const result = await remote.paths(product);
        if (result.error || !Array.isArray(result.data) || result.data.length > imageCountLimit) throw new Error();
        const paths: string[] = result.data;
        if (paths.some(p => typeof p !== 'string' || !new RegExp(`^${product}/[a-f0-9-]{36}\\.(jpg|png)$`, 'i').test(p))) throw new Error();
        return await Promise.all(paths.map(async path => { const item = await remote.download(path); if (item.error || !item.data) throw new Error(); return item.data; }));
      } catch { throw new Error('No se pudieron consultar las imágenes.'); }
    },
  };
}
export type PublicationStorage = ReturnType<typeof createPublicationStorage>;
