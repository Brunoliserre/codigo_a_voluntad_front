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

  test('sin sesión no hay botón «Menú»: los destinos van en la barra inferior (decisión 61)', () => {
    montar();
    expect(screen.queryByRole('button', { name: 'Menú' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Cuenta de/ })).not.toBeInTheDocument();
  });

  test('sin sesión, desde 48em, el tabulador va de la marca al interruptor y después a los destinos', async () => {
    const user = userEvent.setup();
    montar();

    await user.tab();
    expect(screen.getByRole('link', { name: 'Código a Voluntad, inicio' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('switch', { name: 'Modo oscuro' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();
  });

  test('la marca va en una sola línea, con y sin sesión', () => {
    for (const usuario of [null, colaboradora]) {
      const router = createMemoryRouter([{ path: '*', element: <Header /> }]);
      const { unmount } = render(
        <SesionProvider usuario={usuario}>
          <RouterProvider router={router} />
        </SesionProvider>
      );
      const marca = screen.getByRole('link', { name: 'Código a Voluntad, inicio' });
      expect(marca.querySelector('span')).toHaveTextContent(/^Código a Voluntad$/);
      expect(marca.querySelectorAll('span span')).toHaveLength(0);
      unmount();
    }
  });

  test('sin sesión el nav de la cabecera ofrece Explorar proyectos, Ingresar y Crear cuenta', () => {
    montar({ ruta: '/ingresar' });
    const nav = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Principal' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent)
    ).toEqual(['Explorar proyectos', 'Ingresar', 'Crear cuenta']);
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

  test('sin sesión «Crear cuenta» es el botón principal y queda marcado en el registro', () => {
    montar({ ruta: '/registro' });
    const crear = screen.getByRole('link', { name: 'Crear cuenta' });
    expect(crear).toHaveAttribute('data-variante', 'principal');
    expect(crear).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Ingresar' })).not.toHaveAttribute('aria-current');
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

  test('con sesión el interruptor y la cuenta van juntos, con la pastilla compacta hasta 64em', () => {
    montar({ usuario: colaboradora });
    const interruptor = screen.getByRole('switch', { name: 'Modo oscuro' });
    const cuenta = screen.getByRole('button', { name: 'Cuenta de anadev' });
    expect(interruptor).toHaveAttribute('data-compacto-hasta', 'tableta');
    expect(interruptor.parentElement).toContainElement(cuenta);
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
