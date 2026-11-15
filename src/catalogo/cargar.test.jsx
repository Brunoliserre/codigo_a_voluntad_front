import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import Catalog from './Catalog.jsx';
import { crearControlDeMocks } from './cargar.js';

function workerFalso() {
  const worker = { start: vi.fn().mockResolvedValue(), stop: vi.fn() };
  return { worker, cargar: vi.fn().mockResolvedValue({ worker }) };
}

describe('mocks del catálogo (MSW solo mientras se está en /catalogo)', () => {
  test('arrancar y detener van en orden y no se repiten', async () => {
    const { worker, cargar } = workerFalso();
    const mocks = crearControlDeMocks(cargar);

    await mocks.arrancar();
    await mocks.arrancar();
    expect(worker.start).toHaveBeenCalledTimes(1);

    // Desmontar y volver a montar enseguida (StrictMode) deja el worker andando.
    mocks.detener();
    await mocks.arrancar();
    expect(worker.stop).toHaveBeenCalledTimes(1);
    expect(worker.start).toHaveBeenCalledTimes(2);

    await mocks.detener();
    await mocks.detener();
    expect(worker.stop).toHaveBeenCalledTimes(2);
  });

  test('sin worker (en los tests o sin src/mocks/browser.js) no hace nada', async () => {
    const mocks = crearControlDeMocks(undefined);
    await expect(mocks.arrancar()).resolves.toBeUndefined();
    await expect(mocks.detener()).resolves.toBeUndefined();
  });

  test('si el worker no arranca, avisa por consola y el catálogo sigue', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mocks = crearControlDeMocks(() => Promise.reject(new Error('sin service worker')));
    await mocks.arrancar();
    expect(aviso).toHaveBeenCalledTimes(1);
    aviso.mockRestore();
  });

  test('al salir del catálogo por un enlace de una muestra, el worker se detiene', async () => {
    const user = userEvent.setup();
    const { worker, cargar } = workerFalso();
    const mocks = crearControlDeMocks(cargar);
    const router = createMemoryRouter(
      [
        {
          path: '/catalogo/*',
          element: (
            <>
              <Link to="/proyectos/7">Salir del catálogo</Link>
              <Catalog mocks={mocks} />
            </>
          ),
        },
        { path: '/proyectos/:id', element: <h1>Proyecto</h1> },
      ],
      { initialEntries: ['/catalogo'] }
    );
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { level: 1, name: 'Catálogo' });
    await waitFor(() => expect(worker.start).toHaveBeenCalledTimes(1));
    expect(worker.stop).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Salir del catálogo' }));
    await screen.findByRole('heading', { level: 1, name: 'Proyecto' });
    await waitFor(() => expect(worker.stop).toHaveBeenCalledTimes(1));
  });
});
