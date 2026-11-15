import { render, screen } from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import EmptyState from './EmptyState.jsx';
import entrada from './EmptyState.catalogo.jsx';

describe('EmptyState', () => {
  test('muestra el título, la descripción y la acción dentro de una región con nombre', () => {
    render(
      <MemoryRouter>
        <EmptyState
          titulo="Todavía no te postulaste a ningún proyecto"
          descripcion="Cuando te postules, vas a ver acá cómo va cada postulación."
        >
          <Link to="/proyectos">Explorar proyectos</Link>
        </EmptyState>
      </MemoryRouter>
    );

    const region = screen.getByRole('region', {
      name: 'Todavía no te postulaste a ningún proyecto',
    });
    expect(region).toHaveTextContent('Cuando te postules, vas a ver acá cómo va cada postulación.');
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
  });

  test('el encabezado es un h2 por defecto y respeta el nivel pedido', () => {
    const { rerender } = render(<EmptyState titulo="Sin mensajes" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Sin mensajes' })).toBeInTheDocument();

    rerender(<EmptyState titulo="Sin mensajes" nivel={3} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Sin mensajes' })).toBeInTheDocument();
  });

  test('sin descripción ni acción no deja párrafos ni contenedores vacíos', () => {
    render(<EmptyState titulo="Sin mensajes" />);

    const region = screen.getByRole('region', { name: 'Sin mensajes' });
    expect(region.children).toHaveLength(1);
  });

  test('el nivel se limita a h2 y h6 para no romper la jerarquía de la página', () => {
    const { rerender } = render(<EmptyState titulo="A" nivel={1} />);
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();

    rerender(<EmptyState titulo="A" nivel={9} />);
    expect(screen.getByRole('heading', { level: 6 })).toBeInTheDocument();
  });

  test('toda variante del catálogo se monta y sus enlaces son Button: el primero principal y los demás de contorno', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(
        <MemoryRouter>
          <Render />
        </MemoryRouter>
      );
      screen.queryAllByRole('link').forEach((enlace, i) => {
        expect(enlace).toHaveAttribute('data-variante', i === 0 ? 'principal' : 'contorno');
      });
      unmount();
    }
  });
});
