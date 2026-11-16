import { render, screen, within } from '@testing-library/react';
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

  test('lleva el selector de tema, con y sin barra inferior (N-401)', () => {
    for (const props of [{}, { conBarraInferior: true }]) {
      const { unmount } = render(<Footer {...props} />);
      const tema = within(screen.getByRole('contentinfo')).getByRole('group', { name: 'Tema' });
      for (const nombre of ['Claro', 'Oscuro', 'Sistema']) {
        expect(within(tema).getByRole('radio', { name: nombre })).toBeInTheDocument();
      }
      unmount();
    }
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
