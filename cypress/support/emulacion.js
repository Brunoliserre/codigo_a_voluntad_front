/* global cy, Cypress */

/**
 * Parámetros compartidos de los chequeos de UI (N-110 sobre /catalogo y N-302 sobre todas las rutas): anchos, temas,
 * qué impactos de axe hacen fallar y la emulación del tema y del movimiento del navegador.
 */

/** Los cinco anchos de la sección 8.2 de los lineamientos. */
export const ANCHOS = [
  { ancho: 320, alto: 700 },
  { ancho: 375, alto: 812 },
  { ancho: 768, alto: 1024 },
  { ancho: 1280, alto: 800 },
  { ancho: 1920, alto: 1080 },
];

export const TEMAS = [
  { nombre: 'claro', valor: 'light' },
  { nombre: 'oscuro', valor: 'dark' },
];

/** Impactos de axe que hacen fallar el chequeo. */
export const IMPACTOS_QUE_FALLAN = ['serious', 'critical'];

/** Emula (o, con '', suelta) el tema y el movimiento del navegador. Solo Chromium. */
export function emularPreferencias(esquema, movimiento) {
  return cy.wrap(null, { log: false }).then(() =>
    Cypress.automation('remote:debugger:protocol', {
      command: 'Emulation.setEmulatedMedia',
      params: {
        features: [
          { name: 'prefers-color-scheme', value: esquema },
          { name: 'prefers-reduced-motion', value: movimiento },
        ],
      },
    }).catch((error) => {
      throw new Error(
        `No se pudo emular el tema con el protocolo de depuración de Chrome (${error.message}). ` +
          'Este chequeo necesita un navegador Chromium: Electron, Chrome o Edge.'
      );
    })
  );
}
