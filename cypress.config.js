import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // El front en desarrollo (npm run dev). El backend tiene que estar corriendo en el puerto 3000.
    baseUrl: 'http://localhost:5173',
    video: false,
  },
});
