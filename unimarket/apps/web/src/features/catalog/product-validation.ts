import type { ProductInput } from '../../infrastructure/api-client.js';
export const productLabels: Record<keyof ProductInput, string> = {
  title: 'Título', description: 'Descripción', category: 'Categoría', price_amount: 'Precio', condition_description: 'Conservación',
};
export const textLimits = { title: 160, description: 5000, category: 80, condition_description: 200 } as const;
export function validateProduct(input: ProductInput) {
  const errors: Partial<Record<keyof ProductInput, string>> = {};
  const result = { ...input };
  for (const field of Object.keys(textLimits) as (keyof typeof textLimits)[]) {
    result[field] = input[field].replace(/^ +| +$/g, '');
    if ([...result[field]].length < 1 || [...result[field]].length > textLimits[field]) errors[field] = `Introduce entre 1 y ${textLimits[field]} caracteres.`;
  }
  const match = /^(\d+)(?:\.(\d+))?$/.exec(input.price_amount);
  if (!match || /[1-9]/.test((match[2] ?? '').slice(2)) || match[1]!.length > 100) errors.price_amount = 'Introduce un precio no negativo, exacto en centavos y dentro del rango permitido.';
  else {
    const cents = BigInt(match[1]!) * 100n + BigInt(((match[2] ?? '') + '00').slice(0, 2));
    if (cents > 999999999999n) errors.price_amount = 'El precio excede el rango permitido.';
    else result.price_amount = `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
  }
  return { input: result, errors };
}
