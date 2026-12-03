// Public configuration only. Reading these values does not create a Supabase client.
export function getSupabaseConfiguration() {
  return Object.freeze({
    url: import.meta.env.VITE_SUPABASE_URL,
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  });
}
