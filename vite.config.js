import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// public/mockServiceWorker.js es el script del service worker de MSW, que solo usa /catalogo en desarrollo. Vite
// copia todo public/ a dist/, así que sin esto llegaría a producción (D4, D19). Se borra al cerrar el build; en
// `vite` (desarrollo) y en Vitest no corre, porque ahí sí hace falta.
const sinServiceWorkerDeMsw = () => {
  let destino;
  return {
    name: 'sin-service-worker-de-msw',
    apply: 'build',
    configResolved(config) {
      destino = resolve(config.root, config.build.outDir, 'mockServiceWorker.js');
    },
    async closeBundle() {
      await rm(destino, { force: true });
    },
  };
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sinServiceWorkerDeMsw()],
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
