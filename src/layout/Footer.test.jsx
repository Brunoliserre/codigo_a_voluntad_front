import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { Rol } from '../lib/enums.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';
import SesionProvider from '../sesion/SesionProvider.jsx';
import Footer from './Footer.jsx';
import entrada from './Footer.catalogo.jsx';

const colectivo = { ...usuarios.find((u) => u.rol === Rol.COLECTIVO), nombre: 'Comedor' };

function montar(elemento, { usuario = null, ruta = '/proyectos' } = {}) {
  const router = createMemoryRouter([{ path: '*', element: elemento }], {
    initialEntries: [ruta],
  });
  const resultado = render(
    <SesionProvider usuario={usuario}>
      <RouterProvider router={router} />
    </SesionProvider>
  );
  return { router, ...resultado };
}

const pie = () => within(screen.getByRole('contentinfo'));

describe('Footer', () => {
  test('es el pie de la página, con la marca que lleva a la portada y qué es el sitio', () => {
    montar(<Footer />);
    expect(pie().getByRole('link', { name: 'Código a Voluntad, inicio' })).toHaveAttribute(
      'href',
      '/'
    );
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Junta a colectivos y organizaciones sociales con personas que programan como voluntarias.'
    );
  });

  test('sin sesión, «En el sitio» es una navegación con nombre y tres enlaces a rutas que existen', () => {
    montar(<Footer />);
    const nav = pie().getByRole('navigation', { name: 'En el sitio' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((enlace) => [enlace.textContent, enlace.getAttribute('href')])).toEqual([
      ['Explorar proyectos', '/proyectos'],
      ['Crear cuenta', '/registro'],
      ['Ingresar', '/ingresar'],
    ]);
  });

  test('con sesión no muestra Crear cuenta ni Ingresar, y «En el sitio» no queda vacía', () => {
    montar(<Footer />, { usuario: colectivo });
    const nav = pie().getByRole('navigation', { name: 'En el sitio' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((enlace) => enlace.textContent)
    ).toEqual(['Explorar proyectos']);
    expect(pie().queryByRole('link', { name: 'Crear cuenta' })).toBeNull();
    expect(pie().queryByRole('link', { name: 'Ingresar' })).toBeNull();
  });

  test('los títulos de columna son <h2>, debajo del <h1> de la página', () => {
    montar(<Footer />);
    expect(
      pie()
        .getAllByRole('heading')
        .map((titulo) => [titulo.tagName, titulo.textContent])
    ).toEqual([
      ['H2', 'En el sitio'],
      ['H2', 'Sobre este trabajo'],
    ]);
  });

  test('dice de quién es el trabajo', () => {
    montar(<Footer />);
    const creditos = pie().getByRole('heading', { name: 'Sobre este trabajo' }).parentElement;
    expect(creditos).toHaveTextContent('Desarrollo de Software');
    expect(creditos).toHaveTextContent('UTN Facultad Regional Buenos Aires');
    expect(creditos).toHaveTextContent('Trabajo práctico del grupo 7');
  });

  test('no tiene «Volver arriba» ni «Usar el tema del sistema»', () => {
    for (const usuario of [null, colectivo]) {
      const { unmount } = montar(<Footer conBarraInferior />, { usuario });
      expect(pie().queryByRole('button')).toBeNull();
      expect(pie().queryByRole('link', { name: /volver arriba/i })).toBeNull();
      expect(screen.getByRole('contentinfo')).not.toHaveTextContent(/tema del sistema/i);
      unmount();
    }
  });

  test('con el teclado se recorren la marca y los enlaces en orden, y llevan a su ruta', async () => {
    const persona = userEvent.setup();
    const { router } = montar(<Footer />);
    await persona.tab();
    expect(pie().getByRole('link', { name: 'Código a Voluntad, inicio' })).toHaveFocus();
    await persona.tab();
    expect(pie().getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();
    await persona.tab();
    expect(pie().getByRole('link', { name: 'Crear cuenta' })).toHaveFocus();
    await persona.tab();
    const ingresar = pie().getByRole('link', { name: 'Ingresar' });
    expect(ingresar).toHaveFocus();
    await persona.keyboard('{Enter}');
    expect(router.state.location.pathname).toBe('/ingresar');
  });

  test('las muestras del catálogo se dibujan', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = montar(<Render />);
      expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      unmount();
    }
  });
});
