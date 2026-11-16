import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { Rol } from '../lib/enums.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import Header from './Header.jsx';
import entrada from './Header.catalogo.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };

function montar({ usuario = null, ruta = '/', sinLeer } = {}) {
  const router = createMemoryRouter([{ path: '*', element: <Header sinLeer={sinLeer} /> }], {
    initialEntries: [ruta],
  });
  render(
    <SesionProvider usuario={usuario}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
  return router;
}

describe('Header', () => {
  test('la marca lleva a la portada', () => {
    montar();
    expect(screen.getByRole('link', { name: 'Código a Voluntad, inicio' })).toHaveAttribute(
      'href',
      '/'
    );
  });

  test('sin sesión: «Menú» abre y cierra con teclado y Esc devuelve el foco', async () => {
    const user = userEvent.setup();
    montar();

    const boton = screen.getByRole('button', { name: 'Menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    const menu = document.getElementById(boton.getAttribute('aria-controls'));
    expect(menu).toHaveAccessibleName('Principal');

    await user.tab(); // marca
    await user.tab(); // interruptor de tema
    await user.tab();
    expect(boton).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(boton).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(within(menu).getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveFocus();
  });

  test('sin sesión ofrece Explorar proyectos, Ingresar y Crear cuenta', () => {
    montar({ ruta: '/ingresar' });
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(within(nav).getByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(nav).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
      'href',
      '/registro'
    );
  });

  test('elegir un destino cierra el menú', async () => {
    const user = userEvent.setup();
    const router = montar();

    await user.click(screen.getByRole('button', { name: 'Menú' }));
    await user.click(screen.getByRole('link', { name: 'Ingresar' }));
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('elegir el destino donde ya se está cierra el menú y deja el foco en «Menú»', async () => {
    const user = userEvent.setup();
    const router = montar({ ruta: '/proyectos' });
    const boton = screen.getByRole('button', { name: 'Menú' });

    boton.focus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(router.state.location.pathname).toBe('/proyectos');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveFocus();
  });

  test('con sesión: destinos del rol, contador y cuenta', () => {
    montar({ usuario: colaboradora, ruta: '/mi-actividad/colaboraciones', sinLeer: 2 });
    const nav = screen.getByRole('navigation', { name: 'Principal' });

    expect(within(nav).getByRole('link', { name: 'Explorar proyectos' })).not.toHaveAttribute(
      'aria-current'
    );
    // Dentro de la sección, no en su página: aria-current="true".
    expect(within(nav).getByRole('link', { name: 'Mi actividad' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(within(nav).getByRole('link', { name: 'Mensajes, 2 sin leer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cuenta de anadev' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Menú' })).not.toBeInTheDocument();
  });

  test('el interruptor de tema está con y sin sesión (N-401)', () => {
    for (const usuario of [null, colaboradora]) {
      const router = createMemoryRouter([{ path: '*', element: <Header /> }]);
      const { unmount } = render(
        <SesionProvider usuario={usuario}>
          <RouterProvider router={router} />
        </SesionProvider>
      );
      expect(
        within(screen.getByRole('banner')).getByRole('switch', { name: 'Modo oscuro' })
      ).toBeInTheDocument();
      unmount();
    }
  });

  test('las muestras del catálogo dibujan la marca', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const router = createMemoryRouter([{ path: '*', element: <Render /> }]);
      const { unmount } = render(<RouterProvider router={router} />);
      expect(screen.getByRole('link', { name: 'Código a Voluntad, inicio' })).toBeInTheDocument();
      unmount();
    }
  });
});
