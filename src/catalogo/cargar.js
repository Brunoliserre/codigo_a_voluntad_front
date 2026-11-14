import Catalog from './Catalog.jsx';

/**
 * Carga perezosa de /catalogo (la usa src/rutas.jsx solo en desarrollo).
 *
 * CONTRATO de mocks en el navegador: si existe src/mocks/browser.js y exporta `{ worker }` (de `msw/browser`,
 * con `setupWorker(...handlers)`), se arranca antes de mostrar el catálogo. Las peticiones sin handler pasan
 * de largo a la red (`onUnhandledRequest: 'bypass'`). El glob no falla si el archivo todavía no existe.
 * En los tests no se arranca: ahí manda src/mocks/server.js (ver src/test/setup.js).
 * Una vez arrancado, el worker sigue activo en la pestaña hasta recargar, también fuera de /catalogo.
 */
const mocksDelNavegador = import.meta.glob('../mocks/browser.js');

let arranque;

function arrancarMocks() {
  const cargar = Object.values(mocksDelNavegador)[0];
  if (!cargar || import.meta.env.MODE === 'test') return Promise.resolve();
  // Si el navegador no puede registrar el service worker (algunos navegadores embebidos o de prueba no
  // lo permiten), el catálogo se muestra igual: los componentes no dependen de los mocks. Solo se avisa.
  arranque ??= cargar()
    .then(({ worker }) => worker.start({ onUnhandledRequest: 'bypass', quiet: true }))
    .catch((error) => {
      console.warn(
        '[catálogo] No se pudo arrancar MSW; las vistas con datos simulados no van a andar.',
        error
      );
    });
  return arranque;
}

export async function cargarCatalogo() {
  await arrancarMocks();
  return { Component: Catalog };
}
