import { createElement } from 'react';
import Catalog from './Catalog.jsx';

/**
 * Carga perezosa de /catalogo (la usa src/rutas.jsx solo en desarrollo).
 *
 * CONTRATO de mocks en el navegador: si existe src/mocks/browser.js y exporta `{ worker }` (de `msw/browser`,
 * con `setupWorker(...handlers)`), se arranca antes de mostrar el catálogo. Las peticiones sin handler pasan
 * de largo a la red (`onUnhandledRequest: 'bypass'`). El glob no falla si el archivo todavía no existe.
 * En los tests no se arranca: ahí manda src/mocks/server.js (ver src/test/setup.js).
 *
 * El worker vive solo mientras se está en /catalogo (D4: la app corre contra la API real). Catalog lo detiene al
 * desmontarse (por ejemplo, al tocar en una muestra el título de un ProjectCard, que lleva a /proyectos/:id) y lo
 * vuelve a arrancar al entrar de nuevo. Así, fuera del catálogo no quedan datos ni sesión simulados. Se eligió
 * parar el worker y no aislar los enlaces de cada muestra: es un solo lugar y las muestras siguen siendo las
 * mismas piezas que usa la app.
 */
const mocksDelNavegador = import.meta.glob('../mocks/browser.js');

/**
 * Arranque y parada del worker, en orden: cada pedido espera al anterior, así montar, desmontar y volver a montar
 * (StrictMode, o entrar y salir rápido) termina con el worker en el estado del último pedido.
 *
 * @param {(() => Promise<{ worker: { start: Function, stop: Function } }>) | undefined} cargar
 */
export function crearControlDeMocks(cargar) {
  let cola = Promise.resolve();
  let activo = false;

  function encolar(paso) {
    cola = cola.then(paso).catch((error) => {
      console.warn(
        '[catálogo] No se pudo arrancar o detener MSW; las vistas con datos simulados pueden no andar.',
        error
      );
    });
    return cola;
  }

  return {
    // Si el navegador no puede registrar el service worker (algunos navegadores embebidos o de prueba no lo
    // permiten), el catálogo se muestra igual: los componentes no dependen de los mocks. Solo se avisa.
    arrancar: () =>
      encolar(async () => {
        if (!cargar || activo) return;
        const { worker } = await cargar();
        await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
        activo = true;
      }),
    detener: () =>
      encolar(async () => {
        if (!cargar || !activo) return;
        const { worker } = await cargar();
        worker.stop();
        activo = false;
      }),
  };
}

export const mocks = crearControlDeMocks(
  import.meta.env.MODE === 'test' ? undefined : Object.values(mocksDelNavegador)[0]
);

function CatalogoConMocks() {
  return createElement(Catalog, { mocks });
}

export async function cargarCatalogo() {
  await mocks.arrancar();
  return { Component: CatalogoConMocks };
}
