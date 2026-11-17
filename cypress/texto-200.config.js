import { defineConfig } from 'cypress';
import base from '../cypress.config.js';

/**
 * Texto al 200 % real (N-302): la fuente por omisión del navegador pasa de 16 a 32 px, como el ajuste «Tamaño de
 * fuente» de Chrome. A diferencia de cambiar el font-size de <html>, también mueve los media queries en em: a 1280 px
 * la app pasa al layout del celular, igual que con el ajuste real.
 *
 * Solo Chromium y Electron. Con el backend y la seed de demo levantados:
 *   npx cypress run --config-file cypress/texto-200.config.js --spec cypress/e2e/rutas-ui.cy.js
 */
export default defineConfig({
  ...base,
  e2e: {
    ...base.e2e,
    setupNodeEvents(on, config) {
      base.e2e.setupNodeEvents?.(on, config);
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.name === 'electron') {
          launchOptions.preferences.webPreferences = {
            ...launchOptions.preferences.webPreferences,
            defaultFontSize: 32,
            defaultMonospaceFontSize: 26,
          };
        } else if (browser.family === 'chromium') {
          launchOptions.preferences.default.webkit = {
            webprefs: { default_font_size: 32, default_fixed_font_size: 26 },
          };
        }
        return launchOptions;
      });
    },
  },
});
