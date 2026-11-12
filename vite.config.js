import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // En desarrollo /api se reenvía al backend: el navegador ve un único origen y la cookie JWT
    // viaja sin configurar CORS. En producción Express sirve el front y la API desde el mismo origen.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    // Cypress tiene sus propios specs
    exclude: ['node_modules', 'cypress'],
  },
});
