// Deliberately synthetic, non-routable fixture. No actual project or credential.
export const syntheticEnvironment = Object.freeze({
  UNIMARKET_ENV_SOURCE: 'process',
  VITE_SUPABASE_URL: 'https://unimarket-development.invalid',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-web-not-a-credential',
  SUPABASE_URL: 'https://unimarket-development.invalid',
  SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-api-not-a-credential',
});
