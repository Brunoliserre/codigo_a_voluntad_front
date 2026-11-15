import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // El front en desarrollo (npm run dev). Para otra URL: CYPRESS_BASE_URL=http://localhost:5199 npx cypress run
    // (Cypress lee esa variable de entorno solo y pisa este valor).
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
    screenshotOnRunFailure: true,
    // Viewport por defecto; el chequeo de /catalogo fija los suyos (320, 375, 768, 1280 y 1920 px).
    viewportWidth: 1280,
    viewportHeight: 800,
    // Vite en desarrollo compila al vuelo: la primera carga de cada pantalla puede tardar.
    defaultCommandTimeout: 10000,
    pageLoadTimeout: 60000,
    setupNodeEvents(on) {
      on('task', {
        // Imprime el informe completo en la terminal: el mensaje de error de Cypress lo recorta.
        informe(texto) {
          console.log(`\n${texto}\n`);
          return null;
        },
      });
    },
  },
});
