export const productFields = ['title', 'description', 'category', 'price_amount', 'condition_description'] as const;
export const textLimits = { title: 160, description: 5000, category: 80, condition_description: 200 } as const;
export type ProductInput = Record<typeof productFields[number], string>;
export type ProductDraft = Readonly<ProductInput & { owner_id: string }>;
export class ProductValidation extends Error {
  readonly safe = true;
  readonly code = 'validation_failed';
  constructor(readonly fields: readonly string[]) { super('Campos de producto inválidos.'); }
}
export function createProductInput(input: unknown): Readonly<ProductInput> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProductValidation(['body']);
  const data = input as Record<string, unknown>;
  const errors: string[] = [];
  const output: Record<string, string> = {};
  for (const [field, limit] of Object.entries(textLimits)) {
    const value = data[field];
    if (typeof value !== 'string') { errors.push(field); continue; }
    const trimmed = value.replace(/^ +| +$/g, '');
    if ([...trimmed].length < 1 || [...trimmed].length > limit) errors.push(field);
    output[field] = trimmed;
  }
  const price = data.price_amount;
  if (typeof price !== 'string' || !/^\d+(?:\.\d+)?$/.test(price)) errors.push('price_amount');
  else {
    const [whole = '', fraction = ''] = price.split('.');
    const integer = whole.replace(/^0+(?=\d)/, '');
    if (integer.length > 10 || /[1-9]/.test(fraction.slice(2))) errors.push('price_amount');
    else output.price_amount = `${BigInt(integer)}.${(fraction + '00').slice(0, 2)}`;
  }
  if (errors.length) throw new ProductValidation(errors);
  return Object.freeze(output as ProductInput);
}
export function createProductDraft(input: unknown, ownerId: string): ProductDraft {
  const values = createProductInput(input);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ownerId)) throw new ProductValidation(['owner_id']);
  return Object.freeze({ ...values, owner_id: ownerId });
}
