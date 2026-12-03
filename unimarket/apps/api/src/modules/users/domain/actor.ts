export interface Actor { readonly user_id: string; readonly enabled: boolean }
export function isUserId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function actor(userId: string, enabled: boolean): Actor {
  if (!isUserId(userId) || typeof enabled !== 'boolean') throw new Error('Actor inválido.');
  return Object.freeze({ user_id: userId, enabled });
}
