import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { rutas } from './rutas.jsx';

function montar(ruta) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(<RouterProvider router={router} />);
}

describe('App', () => {
  test('la portada provisoria muestra el nombre del sitio y lleva al catálogo en desarrollo', () => {
    montar('/');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Código a Voluntad' })
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver el catálogo de componentes' })).toHaveAttribute(
      'href',
      '/catalogo'
    );
  });
});
