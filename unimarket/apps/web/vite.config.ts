import { defineConfig } from 'vite';
import type { UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { publicEnvironmentDefinitions, readSupabaseConfiguration } from '../../config/environment.mjs';
import { apiBaseUrl } from './src/infrastructure/api-client.js';

export default defineConfig(({ command }): UserConfig => {
  const demo = process.env.UNIMARKET_UI_DEMO === 'synthetic';
  if (process.env.UNIMARKET_UI_DEMO && !demo) throw new Error('Modo de demostración no válido.');
  if (demo && (command !== 'serve' || process.env.UNIMARKET_ENV_SOURCE !== 'process')) throw new Error('La demo sintética solo puede servirse localmente en modo process.');
  return {
  plugins: [react(),tailwindcss()],
  // Explicit loader: no automatic .env variants or arbitrary VITE_* exposure.
  envDir: false,
  envPrefix: [],
  define: {
    ...publicEnvironmentDefinitions(readSupabaseConfiguration('web')),
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl(process.env.VITE_API_BASE_URL, command === 'serve' || process.env.UNIMARKET_TEST_MODE === 'offline')),
    'import.meta.env.UNIMARKET_UI_MODE': JSON.stringify(demo ? 'synthetic' : process.env.UNIMARKET_TEST_MODE === 'offline' ? 'substituted' : 'development'),
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    ...(demo ? {} : { proxy: { '/api/v1': 'http://127.0.0.1:3000' } }),
    ...(demo ? { headers: { 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://127.0.0.1:*; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'" } } : {}),
  },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  };
});
