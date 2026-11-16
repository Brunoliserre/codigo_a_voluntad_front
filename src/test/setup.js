import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

// Sin globals de Vitest, Testing Library no limpia el DOM solo entre tests
afterEach(cleanup);

// CONTRATO de mocks en los tests: si existe src/mocks/server.js y exporta `{ server }` (de `msw/node`, con
// `setupServer(...handlers)`), se escucha antes de todos los tests y una petición sin handler hace fallar el test
// (`onUnhandledRequest: 'error'`). Entre test y test se vuelven a los handlers de base (resetHandlers), así un
// `server.use(...)` de un test no contamina al siguiente. El glob no falla si el archivo todavía no existe.
const mocksDeNode = import.meta.glob('../mocks/server.js', { eager: true });
const server = Object.values(mocksDeNode)[0]?.server;

if (server) {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
}
