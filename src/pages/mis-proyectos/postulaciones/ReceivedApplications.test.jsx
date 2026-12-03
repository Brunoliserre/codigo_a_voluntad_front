import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import ToastProvider from '../../../components/Toast/ToastProvider.jsx';
import { FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { ID, entrarComo, escenarios } from '../../../mocks';
import { server } from '../../../mocks/server.js';
import { renderConQuery } from '../../../test/conQuery.jsx';
import ReceivedApplications from './ReceivedApplications.jsx';

// Integración de Postulaciones recibidas (ficha tomas-postulaciones-recibidas.md) con los hooks de src/api y MSW. El
// proyecto de turnos del Comedor Alegre tiene: en la interfaz (cupo 2) a anadev aceptada, vale.rojas pendiente y una
// pendiente anónima; en la API (cupo 1, lleno) a Lucía, que se postuló anónima y ya está aceptada; en diseño (sin
// cupo) una rechazada, una retirada y una baja.

vi.setConfig({ testTimeout: 30_000 });

const RUTA = `/mis-proyectos/${ID.proyecto.turnos}/postulaciones`;
const API_UNA = '/api/proyectos/:id/postulaciones/:postulacionId';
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
    [
      { path: '/mis-proyectos/:id/postulaciones', element: <ReceivedApplications /> },
      { path: '/mis-proyectos/:id/perfiles', element: <p>Perfiles</p> },
    ],
    { initialEntries: [RUTA] }
  );
  return renderConQuery(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    { usuario }
  );
}

const listo = () => screen.findByRole('heading', { level: 2, name: INTERFAZ });
const seccion = (perfil) => screen.getByRole('region', { name: perfil });
// En jsdom no hay matchMedia: las pestañas se ven como en el celular, un Select «Estado» por perfil
const estadoDe = (perfil) => screen.getByLabelText(new RegExp(`^Estado, ${perfil}`));

describe('Postulaciones recibidas: con datos', () => {
  test('un grupo por perfil con su cupo y, de entrada, las pendientes', async () => {
    montar();
    await listo();

    const interfaz = seccion(INTERFAZ);
    expect(within(interfaz).getByText('1 de 2 lugares ocupados')).toBeInTheDocument();
    expect(within(interfaz).getByRole('link', { name: 'vale.rojas' })).toBeInTheDocument();
    expect(within(interfaz).getByText('Postulación anónima 1')).toBeInTheDocument();
    expect(within(interfaz).queryByRole('link', { name: 'anadev' })).not.toBeInTheDocument();
    expect(estadoDe(INTERFAZ)).toHaveValue('PENDIENTES');
    expect(screen.getByRole('button', { name: 'Ver solo pendientes (2)' })).toBeInTheDocument();
  });

  test('cambiar de estado muestra las de ese estado y «Todas» las trae a todas', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.selectOptions(estadoDe(INTERFAZ), 'TODAS');

    expect(within(seccion(INTERFAZ)).getByRole('link', { name: 'anadev' })).toBeInTheDocument();
    expect(await screen.findByText(`Mostrando 3 postulaciones de ${INTERFAZ}`)).toBeInTheDocument();
  });
});

describe('Postulaciones recibidas: aceptar y rechazar', () => {
  test('aceptar es directo: avisa, queda en «Recién resueltas» con el contacto y el cupo se llena', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.click(
      screen.getByRole('button', { name: `Aceptar la postulación de vale.rojas a ${INTERFAZ}` })
    );

    expect(
      await screen.findAllByText(`Aceptaste a vale.rojas en ${INTERFAZ}. Ahora ves su contacto.`)
    ).not.toHaveLength(0);
    const interfaz = seccion(INTERFAZ);
    expect(within(interfaz).getByRole('heading', { name: 'Recién resueltas' })).toBeInTheDocument();
    expect(await within(interfaz).findByText('Contacto de vale.rojas')).toBeInTheDocument();
    expect(within(interfaz).getByText('2 de 2 lugares ocupados')).toBeInTheDocument();
    // Con el cupo completo, la otra pendiente no se puede aceptar y lo dice
    expect(
      screen.getByRole('button', { name: `Aceptar la postulación anónima 1 a ${INTERFAZ}` })
    ).toHaveAttribute('aria-disabled', 'true');
    expect(within(interfaz).getByText(/^Cupo completo \(2 de 2\)\./)).toBeInTheDocument();
  });

  test('rechazar pide confirmación y, al confirmar, avisa sin nombre si era anónima', async () => {
    const user = userEvent.setup();
    montar();
    await listo();

    await user.click(
      screen.getByRole('button', { name: `Rechazar la postulación anónima 1 a ${INTERFAZ}` })
    );
    const dialogo = await screen.findByRole('dialog', { name: '¿Rechazar esta postulación?' });
    expect(within(dialogo).getByRole('button', { name: 'No rechazar' })).toHaveFocus();
    await user.click(within(dialogo).getByRole('button', { name: 'Rechazar postulación' }));

    expect(
      await screen.findAllByText(
        `Rechazaste la postulación anónima 1 a ${INTERFAZ}. La persona lo ve en su actividad.`
      )
    ).not.toHaveLength(0);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('un 409 al aceptar vuelve a pedir la lista y dice qué pasó', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API_UNA, 'CUPO_COMPLETO', { metodo: 'patch' }));
    montar();
    await listo();

    await user.click(
      screen.getByRole('button', { name: `Aceptar la postulación de vale.rojas a ${INTERFAZ}` })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(FRASES_POR_CODIGO.CUPO_COMPLETO);
  });

  test('un 409 al rechazar queda en el diálogo, sin el botón de rechazo y con «Volver a la lista»', async () => {
    const user = userEvent.setup();
    server.use(escenarios.conCodigo(API_UNA, 'ESTADO_COLABORACION_INVALIDO', { metodo: 'patch' }));
    montar();
    await listo();

    await user.click(
      screen.getByRole('button', { name: `Rechazar la postulación de vale.rojas a ${INTERFAZ}` })
    );
    const dialogo = await screen.findByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Rechazar postulación' }));

    expect(
      await within(dialogo).findByText(FRASES_POR_CODIGO.ESTADO_COLABORACION_INVALIDO)
    ).toBeInTheDocument();
    expect(
      within(dialogo).queryByRole('button', { name: 'Rechazar postulación' })
    ).not.toBeInTheDocument();
    await user.click(within(dialogo).getByRole('button', { name: 'Volver a la lista' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('Postulaciones recibidas: errores', () => {
  test('un error de red al cargar la lista dice qué no se pudo cargar', async () => {
    server.use(escenarios.errorDeRed('/api/proyectos/:id/postulaciones'));
    montar();

    expect(await screen.findByText('No pudimos cargar las postulaciones')).toBeInTheDocument();
  });

  test('sin acceso al contacto de una aceptada, falla solo ese bloque', async () => {
    const user = userEvent.setup();
    server.use(escenarios.sinPermiso('/api/colaboradoras/:id/contacto'));
    montar();
    await listo();

    await user.selectOptions(estadoDe(INTERFAZ), 'EQUIPO');

    expect(await screen.findByText('No tenés acceso a este contacto.')).toBeInTheDocument();
    expect(
      within(seccion(INTERFAZ)).getByRole('button', { name: 'Volver a cargar la lista' })
    ).toBeInTheDocument();
    expect(within(seccion(INTERFAZ)).getByRole('link', { name: 'anadev' })).toBeInTheDocument();
  });
});
