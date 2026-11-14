import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import App from './App.jsx';

describe('App', () => {
  test('la portada provisoria muestra el nombre del sitio y lleva al catálogo en desarrollo', () => {
    window.history.pushState({}, '', '/');
    render(<App />);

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
