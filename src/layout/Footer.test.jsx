import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import Footer from './Footer.jsx';
import entrada from './Footer.catalogo.jsx';

describe('Footer', () => {
  test('es el pie de la página y dice qué es el sitio', () => {
    render(<Footer />);
    const pie = screen.getByRole('contentinfo');
    expect(pie).toHaveTextContent('Código a Voluntad');
    expect(pie).toHaveTextContent('UTN FRBA, grupo 7');
  });

  test('las muestras del catálogo se dibujan', () => {
    for (const variante of entrada.variantes) {
      const Render = variante.render;
      const { unmount } = render(<Render />);
      expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      unmount();
    }
  });
});
