import { defineConfig } from 'vite';
import type { UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { publicEnvironmentDefinitions, readSupabaseConfiguration } from '../../config/environment.mjs';
import { apiBaseUrl } from './src/infrastructure/api-client.js';

export default defineConfig(({ command }): UserConfig => ({
  plugins: [react()],
  // Explicit loader: no automatic .env variants or arbitrary VITE_* exposure.
  envDir: false,
  envPrefix: [],
  define: {
    ...publicEnvironmentDefinitions(readSupabaseConfiguration('web')),
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl(process.env.VITE_API_BASE_URL, command === 'serve' || process.env.UNIMARKET_TEST_MODE === 'offline')),
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api/v1': 'http://127.0.0.1:3000' },
  },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
}));
