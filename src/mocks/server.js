import { setupServer } from 'msw/node';
import { reiniciarEstado } from './estado.js';
import { handlers } from './handlers/index.js';

/**
 * Servidor de MSW para Vitest. src/test/setup.js lo busca por este nombre (`export { server }`) y hace
 * `listen({ onUnhandledRequest: 'error' })` antes de todos los tests, `resetHandlers()` después de cada uno y
 * `close()` al final. No hay que arrancarlo en cada test.
 *
 * `resetHandlers()` además deja los datos y la sesión como al principio (`reiniciarEstado()`), así un POST, un
 * PATCH o un `entrarComo(...)` de un test no se filtra al siguiente.
 *
 * @example
 *   import { server } from '../mocks/server.js';
 *   import { entrarComo, escenarios } from '../mocks';
 *
 *   entrarComo('colaboradora');
 *   server.use(escenarios.vacio('/api/colaboradoras/:id/mensajes'));
 */
export const server = setupServer(...handlers);

const resetHandlersDeMsw = server.resetHandlers.bind(server);
server.resetHandlers = (...siguientes) => {
  reiniciarEstado();
  resetHandlersDeMsw(...siguientes);
};
