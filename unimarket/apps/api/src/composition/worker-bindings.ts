import { createApp, createApiDependencies } from './app.js';
import type { SupabaseRequestConfiguration } from '../shared/infrastructure/supabase-client.js';
import type { Router } from 'express';

// Provider bindings only; no process.env, filesystem loader, listen or signals.
export function readWorkerBindings(bindings: unknown): SupabaseRequestConfiguration {
  const values = bindings && typeof bindings === 'object' && !Array.isArray(bindings)
    ? bindings as Record<string, unknown> : {};
  const names = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'];
  const missing = names.filter(name => typeof values[name] !== 'string' || !(values[name] as string).trim());
  if (missing.length) throw new Error(`Faltan bindings: ${missing.join(', ')}.`);
  let url: URL;
  try {
    url = new URL(values.SUPABASE_URL as string);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error();
  } catch { throw new Error('Binding inválido: SUPABASE_URL.'); }
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(values.SUPABASE_PUBLISHABLE_KEY as string)) {
    throw new Error('Binding inválido: SUPABASE_PUBLISHABLE_KEY.');
  }
  return Object.freeze({ url: url.origin, publishableKey: values.SUPABASE_PUBLISHABLE_KEY as string });
}

export function createWorkerApp(bindings: unknown, transport: { fetch?: typeof globalThis.fetch } = {}, docs?: Router) {
  return createApp(createApiDependencies(readWorkerBindings(bindings), transport), docs, { catalogCache: null });
}
