import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import App from './App.jsx';

// Test de humo: comprueba que Vitest, jsdom y Testing Library están bien configurados.
// Se reemplaza por el test de integración de la primera funcionalidad real.
describe('App', () => {
  test('se renderiza', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
