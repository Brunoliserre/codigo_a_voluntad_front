import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { guardarTema } from '../tema/tema.js';
import Footer from './Footer.jsx';
import entrada from './Footer.catalogo.jsx';

afterEach(() => {
  guardarTema('sistema');
});

describe('Footer', () => {
  test('es el pie de la página y dice qué es el sitio', () => {
    render(<Footer />);
    const pie = screen.getByRole('contentinfo');
    expect(pie).toHaveTextContent('Código a Voluntad');
    expect(pie).toHaveTextContent('UTN FRBA, grupo 7');
  });

  test('«Usar el tema del sistema» está solo con un tema fijado, con y sin barra inferior (N-401)', () => {
    for (const props of [{}, { conBarraInferior: true }]) {
      const { unmount } = render(<Footer {...props} />);
      const pie = within(screen.getByRole('contentinfo'));
      expect(pie.queryByRole('button', { name: 'Usar el tema del sistema' })).toBeNull();
      act(() => guardarTema('oscuro'));
      expect(pie.getByRole('button', { name: 'Usar el tema del sistema' })).toBeInTheDocument();
      act(() => guardarTema('sistema'));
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
