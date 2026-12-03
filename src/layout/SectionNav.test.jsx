import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import SectionNav from './SectionNav.jsx';
import entrada from './SectionNav.catalogo.jsx';
import useSeccionActiva from './useSeccionActiva.js';

const POR_RUTAS = [
  {
    texto: 'Postulaciones',
    ruta: '/mis-proyectos/7/postulaciones',
    contador: 4,
    textoContador: 'pendientes',
  },
  { texto: 'Perfiles y búsquedas', ruta: '/mis-proyectos/7/perfiles' },
  { texto: 'Equipo y contactos', ruta: '/mis-proyectos/7/equipo' },
];

const POR_ANCLAS = [
  { texto: 'Perfiles', id: 'perfiles' },
  { texto: 'Equipo', id: 'equipo' },
  { texto: 'Avance y logros', id: 'avance' },
];

function PaginaConSecciones() {
  const { activa, unaPorVez } = useSeccionActiva(POR_ANCLAS.map((item) => item.id));
  return (
    <>
      <SectionNav modo="anclas" etiqueta="Secciones del proyecto" items={POR_ANCLAS} />
      {POR_ANCLAS.map(({ id, texto }) => (
        <section key={id} id={id} aria-label={texto} hidden={unaPorVez && activa !== id} />
      ))}
    </>
  );
}

function montar(elemento, ruta) {
  const router = createMemoryRouter([{ path: '*', element: elemento }], {
    initialEntries: [ruta],
  });
  render(<RouterProvider router={router} />);
  return router;
}

describe('SectionNav por rutas', () => {
  test('cada sección es un enlace real y la actual lleva aria-current="page"', () => {
    montar(
      <SectionNav etiqueta="Secciones del proyecto" items={POR_RUTAS} />,
      '/mis-proyectos/7/equipo'
    );
    const nav = screen.getByRole('navigation', { name: 'Secciones del proyecto' });

    expect(within(nav).getByRole('link', { name: 'Equipo y contactos' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(nav).getByRole('link', { name: 'Perfiles y búsquedas' })).toHaveAttribute(
      'href',
      '/mis-proyectos/7/perfiles'
    );
    expect(within(nav).getByRole('link', { name: 'Perfiles y búsquedas' })).not.toHaveAttribute(
      'aria-current'
    );
  });

  test('el contador se lee con su significado', () => {
    montar(<SectionNav etiqueta="Secciones" items={POR_RUTAS} />, '/mis-proyectos/7/equipo');
    expect(screen.getByRole('link', { name: 'Postulaciones, 4 pendientes' })).toBeInTheDocument();
  });

  test('se recorre con Tab y Enter navega', async () => {
    const user = userEvent.setup();
    const router = montar(
      <SectionNav etiqueta="Secciones" items={POR_RUTAS} />,
      '/mis-proyectos/7/postulaciones'
    );

    await user.tab();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Perfiles y búsquedas' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(router.state.location.pathname).toBe('/mis-proyectos/7/perfiles');
  });
});

describe('SectionNav por anclas, en el celular', () => {
  test('sin hash se abre la primera sección', () => {
    montar(<PaginaConSecciones />, '/proyectos/7');
    expect(screen.getByRole('link', { name: 'Perfiles' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('region', { name: 'Perfiles' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Equipo' })).not.toBeInTheDocument();
  });

  test('una pestaña cambia el hash, deja el foco en ella y «atrás» vuelve a la anterior', async () => {
    const user = userEvent.setup();
    const router = montar(<PaginaConSecciones />, '/proyectos/7?vista=lista');

    const equipo = screen.getByRole('link', { name: 'Equipo' });
    expect(equipo).toHaveAttribute('href', '#equipo');
    await user.click(equipo);

    expect(router.state.location.hash).toBe('#equipo');
    expect(router.state.location.search).toBe('?vista=lista');
    expect(equipo).toHaveAttribute('aria-current', 'true');
    expect(equipo).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Equipo' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Perfiles' })).not.toBeInTheDocument();

    await act(() => router.navigate(-1));
    expect(router.state.location.hash).toBe('');
    expect(screen.getByRole('link', { name: 'Perfiles' })).toHaveAttribute('aria-current', 'true');
  });

  test('con el hash en la URL se abre esa sección', () => {
    montar(<PaginaConSecciones />, '/proyectos/7#avance');
    expect(screen.getByRole('link', { name: 'Avance y logros' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(screen.getByRole('region', { name: 'Avance y logros' })).toBeVisible();
  });

  test('un hash que no es de una sección abre la primera', () => {
    montar(<PaginaConSecciones />, '/proyectos/7#contenido');
    expect(screen.getByRole('link', { name: 'Perfiles' })).toHaveAttribute('aria-current', 'true');
  });
});

describe('SectionNav en el catálogo', () => {
  test('las muestras dibujan su navegación', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const router = createMemoryRouter([{ path: '*', element: <Render /> }]);
      const { unmount } = render(<RouterProvider router={router} />);
      expect(screen.getByRole('navigation')).toBeInTheDocument();
      unmount();
    }
  });
});
