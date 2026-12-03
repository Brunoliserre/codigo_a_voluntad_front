import { setupWorker } from 'msw/browser';
import { reiniciarEstado } from './estado.js';
import { handlers } from './handlers/index.js';

/**
 * Service worker de MSW para /catalogo. src/catalogo/cargar.js lo busca por este nombre (`export { worker }`) y lo
 * arranca con `onUnhandledRequest: 'bypass'` antes de mostrar el catálogo: solo en desarrollo, nunca en la app real
 * (D4). El script del worker es public/mockServiceWorker.js. Las rutas son relativas (`/api/...`) y se resuelven
 * contra el origen de Vite.
 *
 * Una vista de /catalogo cambia la situación con `worker.use(escenarios.vacio('/api/proyectos'))` y la devuelve a
 * la normalidad con `worker.resetHandlers()`, que además restablece los datos y la sesión simulada.
 *
 * @example
 *   import { worker } from '../mocks/browser.js';
 *   import { entrarComo, escenarios } from '../mocks';
 *
 *   entrarComo('colectivo');
 *   worker.use(escenarios.errorDeRed('/api/proyectos'));
 */
export const worker = setupWorker(...handlers);

const resetHandlersDeMsw = worker.resetHandlers.bind(worker);
worker.resetHandlers = (...siguientes) => {
  reiniciarEstado();
  resetHandlersDeMsw(...siguientes);
};
