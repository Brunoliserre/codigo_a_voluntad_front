import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { Rol } from '../lib/enums.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import MobileNav from './MobileNav.jsx';
import entrada from './MobileNav.catalogo.jsx';

const colaboradora = { ...usuarios.find((u) => u.rol === Rol.COLABORADORA), nombre: 'anadev' };
const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor Alegre' };
const admin = usuarios.find((u) => u.rol === Rol.ADMIN);

function montar({ usuario = null, ruta = '/', sinLeer } = {}) {
  const router = createMemoryRouter([{ path: '*', element: <MobileNav sinLeer={sinLeer} /> }], {
    initialEntries: [ruta],
  });
  render(
    <SesionProvider usuario={usuario}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
}

describe('MobileNav', () => {
  test('sin sesión: Explorar, Ingresar y Crear cuenta, sin Cuenta (decisión 61)', () => {
    montar({ ruta: '/ingresar' });
    const barra = screen.getByRole('navigation', { name: 'Principal' });

    expect(
      within(barra)
        .getAllByRole('link')
        .map((a) => a.textContent)
    ).toEqual(['Explorar', 'Ingresar', 'Crear cuenta']);
    expect(within(barra).queryByRole('button')).not.toBeInTheDocument();
    expect(within(barra).getByRole('link', { name: 'Explorar' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(within(barra).getByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(barra).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
      'href',
      '/registro'
    );
    expect(within(barra).getByRole('link', { name: 'Crear cuenta' })).not.toHaveAttribute(
      'aria-current'
    );
  });

  test('sin sesión, en el registro, Crear cuenta queda marcado', () => {
    montar({ ruta: '/registro' });
    const barra = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(barra).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(barra).getByRole('link', { name: 'Ingresar' })).not.toHaveAttribute(
      'aria-current'
    );
    expect(
      within(barra)
        .getByRole('link', { name: 'Ingresar' })
        .querySelector('svg[data-icono="ingresar"]')
    ).toBeInTheDocument();
    expect(
      within(barra)
        .getByRole('link', { name: 'Crear cuenta' })
        .querySelector('svg[data-icono="sumarse"]')
    ).toBeInTheDocument();
  });

  test('persona colaboradora: Explorar, Mi actividad, Mensajes y Cuenta, con enlaces reales', () => {
    montar({ usuario: colaboradora, ruta: '/mi-actividad/postulaciones' });
    const barra = screen.getByRole('navigation', { name: 'Principal' });

    expect(
      within(barra)
        .getAllByRole('link')
        .map((a) => a.textContent)
    ).toEqual(['Explorar', 'Mi actividad', 'Mensajes']);
    expect(within(barra).getByRole('button', { name: 'Cuenta de anadev' })).toBeInTheDocument();
    expect(within(barra).getByRole('link', { name: 'Explorar' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(within(barra).getByRole('link', { name: 'Mi actividad' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(barra).getByRole('link', { name: 'Mensajes' })).not.toHaveAttribute(
      'aria-current'
    );
  });

  test('el contador de Mensajes tiene nombre accesible, no solo color', () => {
    montar({ usuario: colaboradora, sinLeer: 3 });
    const mensajes = screen.getByRole('link', { name: 'Mensajes, 3 sin leer' });
    expect(within(mensajes).getByText('3')).toHaveAttribute('aria-hidden', 'true');
  });

  test('más de 99 se ve «99+» y se lee la cantidad', () => {
    montar({ usuario: colaboradora, sinLeer: 1250 });
    const mensajes = screen.getByRole('link', { name: 'Mensajes, 1.250 sin leer' });
    expect(within(mensajes).getByText('99+')).toBeInTheDocument();
  });

  test('sin mensajes sin leer no hay insignia', () => {
    montar({ usuario: colaboradora, sinLeer: 0 });
    expect(screen.getByRole('link', { name: 'Mensajes' })).toBeInTheDocument();
  });

  test('el colectivo no tiene Mensajes', () => {
    montar({ usuario: colectivo, ruta: '/colaboradoras/4' });
    const barra = screen.getByRole('navigation', { name: 'Principal' });
    expect(
      within(barra)
        .getAllByRole('link')
        .map((a) => a.textContent)
    ).toEqual(['Mis proyectos', 'Personas']);
    expect(within(barra).getByRole('link', { name: 'Personas' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(within(barra).getByRole('button', { name: 'Cuenta de Comedor Alegre' })).toBeVisible();
  });

  test('una cuenta sin pantallas propias tiene Explorar y Cuenta', () => {
    montar({ usuario: admin });
    const barra = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(barra).getAllByRole('link')).toHaveLength(1);
    expect(within(barra).getByRole('button', { name: `Cuenta de ${admin.email}` })).toBeVisible();
  });

  test('las muestras del catálogo dibujan la barra', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const router = createMemoryRouter([{ path: '*', element: <Render /> }]);
      const { unmount } = render(<RouterProvider router={router} />);
      expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
      unmount();
    }
  });
});
