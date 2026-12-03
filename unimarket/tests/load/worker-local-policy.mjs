export const localProductId = '10000000-0000-4000-8000-000000000001';
export function localWorkerBase(value) {
  const match = typeof value === 'string' && value.match(/^http:\/\/127\.0\.0\.1:(\d{4,5})\/api\/v1$/);
  if (!match || Number(match[1]) < 1024 || Number(match[1]) > 65535) throw new Error('LOCAL_K6_BLOCKED: loopback_target_required');
  return value;
}
export function syntheticCatalogPayload(body, detail) {
  const rows = detail ? [body] : body?.items;
  if (!Array.isArray(rows) || rows.length !== 1) return false;
  const fields = ['id','title','description','category','price_amount','condition_description','created_at'];
  return rows.every(row => row && Object.keys(row).length === fields.length && fields.every(key => Object.hasOwn(row,key)) &&
    row.id === localProductId && row.title === 'Producto sintético de medición local' && row.price_amount === '1.23');
}
