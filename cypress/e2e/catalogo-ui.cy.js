/* global cy, Cypress, describe, it, before, after, expect */

/**
 * Chequeo automático de UI sobre /catalogo (N-110, D27). Falla si un componente rompe alguna regla.
 *
 * Qué hace: visita el índice /catalogo, junta el id de cada entrada de los enlaces reales (/catalogo/:id) y, para
 * cada entrada, ancho y tema, verifica:
 *   1. axe: ninguna violación de impacto serious ni critical.
 *   2. Sin desborde horizontal: la página no scrollea de costado y ningún elemento visible sobresale del
 *      viewport (salvo dentro de un contenedor con overflow-x auto o scroll, que es scroll intencional).
 *   3. Controles de 44 x 44 px o más (excepciones en cypress/support/chequeosUi.js: enlaces en línea dentro de un
 *      párrafo y elementos visualmente ocultos; una casilla o un radio cuenta por su etiqueta).
 *
 * Anchos: 320, 375, 768, 1280 y 1920 px. Temas: claro y oscuro. Hay un it() por tema; adentro se recorren todas las
 * entradas y los anchos, se juntan TODOS los problemas y recién al final falla con un informe agrupado por entrada
 * (con el ancho y el tema de cada problema). El mismo informe se imprime en la terminal. Cuando hay problemas en
 * una entrada y ancho, se guarda una captura de página completa en cypress/screenshots/<tema>/<entrada>-<ancho>.
 *
 * Tema oscuro: se emula prefers-color-scheme con el protocolo de depuración de Chrome
 * (Emulation.setEmulatedMedia). Anda en navegadores Chromium: Electron (el de `cypress run` por defecto), Chrome
 * y Edge. En Firefox la emulación no está disponible y el spec falla de entrada con un mensaje que lo dice.
 * Además se emula prefers-reduced-motion: reduce, para medir sin animaciones a medio camino (axe calcula mal
 * el contraste durante un fundido).
 *
 * Para acelerar, cada entrada se abre una vez por tema y los anchos se cambian con cy.viewport sin recargar. Si
 * alguna vez hace falta una carga limpia por ancho, poner RECARGAR_POR_ANCHO en true.
 *
 * MSW: /catalogo intenta registrar un service worker y, si el navegador no puede, avisa con console.warn y sigue.
 * Eso no es un error del chequeo.
 *
 * Correrlo (con `npm run dev` levantado): npx cypress run --spec cypress/e2e/catalogo-ui.cy.js
 * Otra URL: CYPRESS_BASE_URL=http://localhost:5199 npx cypress run --spec cypress/e2e/catalogo-ui.cy.js
 */
import {
  asentar,
  esperarHasta,
  formatearAxe,
  medirControles,
  medirDesborde,
  ocultarBarrasDeScroll,
} from '../support/chequeosUi.js';

const ANCHOS = [
  { ancho: 320, alto: 700 },
  { ancho: 375, alto: 812 },
  { ancho: 768, alto: 1024 },
  { ancho: 1280, alto: 800 },
  { ancho: 1920, alto: 1080 },
];

const TEMAS = [
  { nombre: 'claro', valor: 'light' },
  { nombre: 'oscuro', valor: 'dark' },
];

// true: visita de nuevo la entrada en cada ancho (unas 5 veces más cargas, más lento).
const RECARGAR_POR_ANCHO = false;

const IMPACTOS_QUE_FALLAN = ['serious', 'critical'];

// Los errores de JavaScript de la página no cortan el chequeo: se anotan como problema de la entrada que los tiró.
let erroresDePagina = [];
Cypress.on('uncaught:exception', (error) => {
  if (!/ResizeObserver loop/.test(error.message)) erroresDePagina.push(error.message);
  return false;
});

/** Emula (o, con '', suelta) el tema y el movimiento del navegador. Solo Chromium. */
function emularPreferencias(esquema, movimiento) {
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

/** Agrupa los problemas por entrada y junta los anchos de los que se repiten, para un informe corto. */
function armarInforme(tema, problemas) {
  const porEntrada = new Map();
  for (const problema of problemas) {
    const lista = porEntrada.get(problema.entrada) ?? new Map();
    const clave = `${problema.regla}|${problema.detalle}`;
    const previo = lista.get(clave) ?? { ...problema, anchos: [] };
    if (problema.ancho !== null) previo.anchos.push(problema.ancho);
    lista.set(clave, previo);
    porEntrada.set(problema.entrada, lista);
  }
  const bloques = [...porEntrada].map(([entrada, lista]) => {
    const lineas = [...lista.values()].map((problema) => {
      const donde = problema.anchos.length ? `${problema.anchos.join(', ')} px` : 'al cargar';
      return `  - [${tema} · ${donde}] ${problema.regla}: ${problema.detalle}`;
    });
    return `/catalogo/${entrada}\n${lineas.join('\n')}`;
  });
  return (
    `Catálogo en tema ${tema}: ${problemas.length} problema${problemas.length === 1 ? '' : 's'} ` +
    `en ${porEntrada.size} entrada${porEntrada.size === 1 ? '' : 's'}.\n\n` +
    bloques.join('\n\n')
  );
}

describe('Catálogo: reglas de UI (N-110)', () => {
  let ids = [];
  // axe-core se lee del disco una sola vez. cy.injectAxe() lo relee en cada entrada (unas 60 veces por corrida)
  // y en el CI alguna de esas lecturas llegó a pasar los 10 s del timeout y cortaba el chequeo.
  let fuenteAxe = '';

  before(() => {
    cy.readFile('node_modules/axe-core/axe.min.js', { log: false, timeout: 60000 }).then(
      (fuente) => {
        fuenteAxe = fuente;
      }
    );
    cy.visit('/catalogo');
    cy.get('main h1', { timeout: 30000 }).should('have.text', 'Catálogo');
    cy.get('main a[href^="/catalogo/"]').then(($enlaces) => {
      ids = [
        ...new Set(
          $enlaces.toArray().map((enlace) =>
            enlace
              .getAttribute('href')
              .replace(/^\/catalogo\//, '')
              .replace(/\/$/, '')
          )
        ),
      ];
    });
  });

  after(() => {
    emularPreferencias('', '');
  });

  it('el índice lista las entradas del catálogo', () => {
    expect(ids, 'entradas con enlace en /catalogo').to.have.length.greaterThan(0);
    cy.log(`Entradas: ${ids.join(', ')}`);
  });

  TEMAS.forEach((tema) => {
    it(`tema ${tema.nombre}: sin problemas de axe, sin desborde y con controles de 44 px o más`, () => {
      const problemas = [];
      expect(ids, 'entradas con enlace en /catalogo').to.have.length.greaterThan(0);
      emularPreferencias(tema.valor, 'reduce');

      ids.forEach((id) => {
        let abierta = false;
        const anotar = (ancho, encontrados) => {
          encontrados.forEach((p) => problemas.push({ entrada: id, ancho, ...p }));
          return encontrados.length;
        };

        const abrir = () => {
          cy.visit(`/catalogo/${id}`);
          cy.window({ log: false }).then((win) =>
            esperarHasta(() => win.document.querySelector('main h1')).then((hayContenido) => {
              abierta = hayContenido;
              if (!hayContenido) {
                anotar(null, [
                  {
                    regla: 'no se muestra',
                    detalle:
                      'después de 15 s la entrada no dibujó su <h1>; mirar la consola del navegador',
                  },
                ]);
                return;
              }
              const oscuro = win.matchMedia('(prefers-color-scheme: dark)').matches;
              if (oscuro !== (tema.valor === 'dark')) {
                throw new Error(
                  `El navegador no aplicó la emulación del tema ${tema.nombre}; ` +
                    'este chequeo necesita Electron, Chrome o Edge.'
                );
              }
              ocultarBarrasDeScroll(win);
            })
          );
          cy.then(() => {
            if (abierta) cy.window({ log: false }).then((win) => win.eval(fuenteAxe));
          });
        };

        const medir = ({ ancho, alto }) => {
          cy.then(() => {
            if (!abierta) return;
            cy.viewport(ancho, alto);
            cy.window({ log: false }).then((win) => asentar(win));
            let nuevos = 0;
            cy.window({ log: false }).then((win) => {
              nuevos += anotar(ancho, [...medirDesborde(win), ...medirControles(win)]);
            });
            cy.checkA11y(
              null,
              { includedImpacts: IMPACTOS_QUE_FALLAN },
              (violaciones) => {
                nuevos += anotar(ancho, violaciones.map(formatearAxe));
              },
              true
            );
            cy.then(() => {
              if (nuevos > 0) {
                cy.screenshot(`${tema.nombre}/${id}-${ancho}`, { capture: 'fullPage', log: false });
              }
            });
          });
        };

        cy.log(`${id} · tema ${tema.nombre}`);
        erroresDePagina = [];
        abrir();
        ANCHOS.forEach((medida) => {
          if (RECARGAR_POR_ANCHO && medida !== ANCHOS[0]) {
            cy.viewport(medida.ancho, medida.alto);
            abrir();
          }
          medir(medida);
        });
        cy.then(() => {
          anotar(
            null,
            erroresDePagina.map((mensaje) => ({
              regla: 'error de JavaScript',
              detalle: mensaje,
            }))
          );
        });
      });

      cy.then(() => {
        if (problemas.length === 0) {
          cy.task(
            'informe',
            `Catálogo en tema ${tema.nombre}: ${ids.length} entradas en ${ANCHOS.length} anchos ` +
              `(${ANCHOS.map(({ ancho }) => ancho).join(', ')} px) sin problemas.\nEntradas: ${ids.join(', ')}`,
            { log: false }
          );
          return;
        }
        const informe = armarInforme(tema.nombre, problemas);
        cy.task('informe', informe, { log: false }).then(() => {
          throw new Error(informe);
        });
      });
    });
  });
});
