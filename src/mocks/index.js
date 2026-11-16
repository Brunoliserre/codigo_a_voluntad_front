/**
 * Punto de entrada de los mocks (N-109): lo que usan los tests y las vistas de /catalogo, sin importar `msw/node`
 * ni `msw/browser` (esos viven en server.js y browser.js).
 *
 *   import { entrarComo, escenarios, ID } from '../mocks';
 */
export { handlers } from './handlers/index.js';
export { escenarios } from './escenarios.js';
export { entrarComo, salir, usuarioActual } from './sesion.js';
export { reiniciarEstado as reiniciarMocks } from './estado.js';
export { API, ruta } from './respuestas.js';
export { ERRORES } from './dominio.js';
export * as fixtures from './fixtures/index.js';
export { ID, CLAVE_DE_PRUEBA } from './fixtures/index.js';
