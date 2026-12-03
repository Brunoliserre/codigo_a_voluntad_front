import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import ToastProvider from '../components/Toast/ToastProvider.jsx';
import { FRASES } from '../lib/errores.js';
import { Rol } from '../lib/enums.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import AccountMenu from './AccountMenu.jsx';
import entrada from './AccountMenu.catalogo.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };
const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor Alegre' };

function montar({ usuario, salir, variante, ruta = '/mi-actividad/postulaciones' } = {}) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <button type="button">Antes</button>
            <AccountMenu variante={variante} />
          </>
        ),
      },
    ],
    { initialEntries: [ruta] }
  );
  render(
    <SesionProvider usuario={usuario} salir={salir}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
  return router;
}

describe('AccountMenu', () => {
  test('sin sesión no dibuja nada', () => {
    montar({ usuario: null });
    expect(screen.queryByRole('button', { name: /Cuenta/ })).not.toBeInTheDocument();
  });

  test('se abre con Enter, se recorre con flechas y Esc lo cierra con el foco en el botón', async () => {
    const user = userEvent.setup();
    montar({ usuario: colaboradora });

    await user.tab();
    await user.tab();
    const disparador = screen.getByRole('button', { name: 'Cuenta de anadev' });
    expect(disparador).toHaveFocus();
    expect(disparador).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{Enter}');
    const menu = await screen.findByRole('menu');
    expect(disparador).toHaveAttribute('aria-expanded', 'true');
    expect(menu).toHaveTextContent('anadev');
    expect(menu).toHaveTextContent('Persona que colabora');
    const perfil = screen.getByRole('menuitem', { name: 'Mi perfil' });
    await waitFor(() => expect(perfil).toHaveFocus());

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Salir' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(perfil).toHaveFocus();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(disparador).toHaveFocus();
  });

  test('Tab cierra el menú abierto y deja el foco en el disparador', async () => {
    const user = userEvent.setup();
    montar({ usuario: colaboradora });
    const disparador = screen.getByRole('button', { name: 'Cuenta de anadev' });

    disparador.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toHaveFocus());
    await user.tab();

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(disparador).toHaveAttribute('aria-expanded', 'false');
    expect(disparador).toHaveFocus();
  });

  test('«Mi perfil» se elige con Enter y lleva a /perfil', async () => {
    const user = userEvent.setup();
    const router = montar({ usuario: colaboradora });

    screen.getByRole('button', { name: 'Cuenta de anadev' }).focus();
    await user.keyboard('{Enter}');
    const perfil = await screen.findByRole('menuitem', { name: 'Mi perfil' });
    await waitFor(() => expect(perfil).toHaveFocus());
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.state.location.pathname).toBe('/perfil'));
  });

  test('elegir «Mi perfil» estando en /perfil deja el foco en el disparador', async () => {
    const user = userEvent.setup();
    const router = montar({ usuario: colaboradora, ruta: '/perfil' });

    const disparador = screen.getByRole('button', { name: 'Cuenta de anadev' });
    disparador.focus();
    await user.keyboard('{Enter}');
    const perfil = await screen.findByRole('menuitem', { name: 'Mi perfil' });
    await waitFor(() => expect(perfil).toHaveFocus());
    await user.keyboard('{Enter}');

    await waitFor(() => expect(disparador).toHaveFocus());
    expect(router.state.location.pathname).toBe('/perfil');
  });

  test('el colectivo ve «Mi organización»', async () => {
    const user = userEvent.setup();
    montar({ usuario: colectivo });

    await user.click(screen.getByRole('button', { name: 'Cuenta de Comedor Alegre' }));
    expect(await screen.findByRole('menuitem', { name: 'Mi organización' })).toHaveAttribute(
      'href',
      '/organizacion'
    );
    expect(screen.queryByRole('menuitem', { name: 'Mi perfil' })).not.toBeInTheDocument();
  });

  test('«Salir» cierra la sesión y lleva a la portada', async () => {
    const user = userEvent.setup();
    const salir = vi.fn().mockResolvedValue();
    const router = montar({ usuario: colectivo, salir });

    await user.click(screen.getByRole('button', { name: 'Cuenta de Comedor Alegre' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Salir' }));

    expect(salir).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  test('si «Salir» falla, avisa sin navegar y el foco vuelve al disparador', async () => {
    const user = userEvent.setup();
    const salir = vi.fn().mockRejectedValue(new Error('sin red'));
    const router = createMemoryRouter(
      [
        {
          path: '*',
          element: (
            <ToastProvider>
              <AccountMenu />
            </ToastProvider>
          ),
        },
      ],
      { initialEntries: ['/mis-proyectos'] }
    );
    render(
      <SesionProvider usuario={colectivo} salir={salir}>
        <RouterProvider router={router} />
      </SesionProvider>
    );
    const disparador = screen.getByRole('button', { name: 'Cuenta de Comedor Alegre' });

    await user.click(disparador);
    await user.click(await screen.findByRole('menuitem', { name: 'Salir' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(FRASES.RED));
    expect(router.state.location.pathname).toBe('/mis-proyectos');
    await waitFor(() => expect(disparador).toHaveFocus());
  });

  test('en la barra se llama «Cuenta» y dice de quién es', () => {
    montar({ usuario: colaboradora, variante: 'barra' });
    expect(screen.getByRole('button', { name: 'Cuenta de anadev' })).toHaveTextContent(/Cuenta/);
  });

  test('en la barra el ícono lleva la clase que lo limita al ancho de su columna (texto grande, N-302)', () => {
    montar({ usuario: colaboradora, variante: 'barra' });
    const icono = screen.getByText('A').parentElement;
    expect(icono.className).toMatch(/iconoBarra/);
  });

  test('sin nombre muestra el email', () => {
    montar({ usuario: { ...colaboradora, nombre: undefined } });
    expect(
      screen.getByRole('button', { name: `Cuenta de ${colaboradora.email}` })
    ).toBeInTheDocument();
  });

  test('las muestras del catálogo dibujan su botón', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const router = createMemoryRouter([{ path: '*', element: <Render /> }]);
      const { unmount } = render(<RouterProvider router={router} />);
      expect(screen.getAllByRole('button', { name: /^Cuenta de/ }).length).toBeGreaterThan(0);
      unmount();
    }
  });
});
