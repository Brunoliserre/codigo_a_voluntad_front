import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../../mocks';
import { db } from '../../../mocks/estado.js';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import ProjectTeam from './ProjectTeam.jsx';

// Integración de Equipo y contactos (ficha tomas-equipo-y-bajas.md) con los hooks de src/api y MSW. En el proyecto de
// turnos están anadev (interfaz) y Lucía Fernández (API, se postuló anónima: el colectivo la ve con nombre), y
// participó sin_contacto (diseño), que se dio de baja.

vi.setConfig({ testTimeout: 30_000 });

const RUTA = `/mis-proyectos/${ID.proyecto.turnos}/equipo`;
const API_UNA = '/api/proyectos/:id/postulaciones/:postulacionId';
const PROYECTO = 'Sistema de turnos para el comedor';
const INTERFAZ = 'Desarrollo de la interfaz de reserva con React';

beforeAll(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.sessionStorage.clear();
});

function montar() {
  const usuario = entrarComo('colectivo');
  const router = createMemoryRouter(
    [{ path: '/mis-proyectos/:id/equipo', element: <ProjectTeam /> }],
    { initialEntries: [RUTA] }
  );
  return renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
}

const listo = () => screen.findByRole('heading', { level: 3, name: 'anadev' });

describe('Equipo y contactos: con datos', () => {
  test('quién ocupa cada perfil, con su contacto, y quiénes participaron plegado', async () => {
    montar();
    await listo();

    expect(screen.getByRole('heading', { level: 3, name: 'Lucía Fernández' })).toBeInTheDocument();
    expect(await screen.findByText('Contacto de anadev')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Escribir a anadev por email: ana@mail.com' })
    ).toHaveAttribute('href', 'mailto:ana@mail.com');
    expect(screen.getByRole('heading', { level: 2, name: 'Participaron' })).toBeInTheDocument();
    expect(screen.getByText('Ver quiénes participaron (1)')).toBeInTheDocument();
  });
});

describe('Equipo y contactos: desasociar', () => {
  test('pide confirmación, manda el motivo y la persona pasa a «Participaron»', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.click(screen.getByRole('button', { name: 'Desasociar a anadev' }));
    const dialogo = await screen.findByRole('dialog', {
      name: `¿Desasociar a anadev de «${PROYECTO}»?`,
    });
    expect(within(dialogo).getByRole('button', { name: 'Mantener en el equipo' })).toHaveFocus();
    await user.click(within(dialogo).getByText('Agregar un motivo'));
    await user.type(within(dialogo).getByLabelText(/^Motivo/), 'Terminamos la etapa');
    await user.click(within(dialogo).getByRole('button', { name: 'Desasociar a anadev' }));

    expect(await screen.findAllByText(`Desasociaste a anadev de «${PROYECTO}».`)).not.toHaveLength(
      0
    );
    expect(await screen.findByText('Ver quiénes participaron (2)')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'anadev' })).not.toBeInTheDocument();
    const baja = db.colaboraciones.find((c) => c.id === ID.colaboracion.anaTurnosFrontend);
    expect(baja.motivoBaja).toBe('Terminamos la etapa');
    // El foco va al título del perfil, que ya muestra el cupo actualizado
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: INTERFAZ })).toHaveFocus()
    );
  });

  test('un 409 queda en el diálogo, sin el botón de baja y con «Volver a la lista»', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API_UNA, 'ESTADO_COLABORACION_INVALIDO', { metodo: 'patch' }));
    montar();
    await listo();

    await user.click(screen.getByRole('button', { name: 'Desasociar a anadev' }));
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Desasociar a anadev' }));

    expect(
      await within(dialogo).findByText(FRASES_POR_CODIGO.ESTADO_COLABORACION_INVALIDO)
    ).toBeInTheDocument();
    expect(
      within(dialogo).queryByRole('button', { name: 'Desasociar a anadev' })
    ).not.toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Volver a la lista' })).toBeInTheDocument();
  });
});

describe('Equipo y contactos: contacto restringido', () => {
  test('sin acceso al contacto, falla solo ese bloque y el equipo se sigue viendo', async () => {
    server.use(escenarios.sinPermiso('/api/colaboradoras/:id/contacto'));
    montar();
    await listo();

    // Cada contacto se pide por separado: findAll vuelve con el primero, así que se espera a los dos
    await waitFor(() =>
      expect(screen.getAllByText('No tenés acceso a este contacto.')).toHaveLength(2)
    );
    expect(screen.getAllByRole('button', { name: 'Volver a cargar el equipo' })).not.toHaveLength(
      0
    );
    expect(screen.getByRole('button', { name: 'Desasociar a anadev' })).toBeInTheDocument();
  });
});
