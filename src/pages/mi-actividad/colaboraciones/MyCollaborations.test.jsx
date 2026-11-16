import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { entrarComo, escenarios } from '../../../mocks';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import MyCollaborations from './MyCollaborations.jsx';

// Integración de Mis colaboraciones (ficha tomas-equipo-y-bajas.md) con los hooks de src/api y MSW. Ana está en el
// equipo del sistema de turnos, participó del portal de la cooperativa (terminó al finalizar el proyecto) y tiene una
// postulación pendiente, que acá no aparece.

vi.setConfig({ testTimeout: 30_000 });

const API = '/api/colaboradoras/:id/postulaciones';
const TURNOS = 'Sistema de turnos para el comedor';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

function montar() {
  const usuario = entrarComo('colaboradora');
  const router = createMemoryRouter(
    [{ path: '/mi-actividad/colaboraciones', element: <MyCollaborations /> }],
    { initialEntries: ['/mi-actividad/colaboraciones'] }
  );
  return renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
}

const botonDeBaja = () =>
  screen.findByRole('button', { name: `Dar de baja mi colaboración en ${TURNOS}` });

describe('Mis colaboraciones', () => {
  test('los proyectos en los que está, y los terminados con cómo terminaron', async () => {
    montar();

    expect(await botonDeBaja()).toBeInTheDocument();
    const terminadas = screen.getByRole('region', { name: 'Terminadas' });
    expect(within(terminadas).getByText(/^Terminó al finalizar el proyecto/)).toBeInTheDocument();
    expect(screen.queryByText('Mapa de huertas comunitarias')).not.toBeInTheDocument();
  });

  test('darse de baja pide confirmación y el proyecto pasa a las terminadas', async () => {
    const user = userEvent.setup();
    montar();

    await user.click(await botonDeBaja());
    const dialogo = await screen.findByRole('dialog', {
      name: `¿Dar de baja tu colaboración en «${TURNOS}»?`,
    });
    expect(within(dialogo).getByRole('button', { name: 'Seguir en el equipo' })).toHaveFocus();
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de baja mi colaboración' }));

    expect(await screen.findAllByText(`Te diste de baja de «${TURNOS}».`)).not.toHaveLength(0);
    const terminadas = screen.getByRole('region', { name: 'Terminadas' });
    expect(await within(terminadas).findByText(/^Dada de baja por vos/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `Dar de baja mi colaboración en ${TURNOS}` })
    ).not.toBeInTheDocument();
  });

  test('sin colaboraciones, invita a explorar proyectos', async () => {
    server.use(escenarios.vacio(API, { forma: 'pagina' }));
    montar();

    expect(
      await screen.findByRole('heading', { name: 'Todavía no formás parte de ningún equipo.' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
  });

  test('un error de red al cargar dice qué no se pudo cargar', async () => {
    server.use(escenarios.errorDeRed(API));
    montar();

    expect(await screen.findByText('No pudimos cargar tus colaboraciones')).toBeInTheDocument();
  });
});
