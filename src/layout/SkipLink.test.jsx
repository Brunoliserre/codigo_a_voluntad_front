import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import SkipLink from './SkipLink.jsx';
import entrada from './SkipLink.catalogo.jsx';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
describe('SkipLink', () => {
  test('lleva el foco al contenido sin cambiar el hash', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/proyectos/7#equipo');
    render(
      <>
        <SkipLink />
        <nav aria-label="Principal">
          <a href="/proyectos">Explorar proyectos</a>
        </nav>
        <main id="contenido" tabIndex={-1}>
          <a href="/x">Primer enlace del contenido</a>
        </main>
      </>
    );

    await user.tab();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('#equipo');
    await user.tab();
    expect(screen.getByRole('link', { name: 'Primer enlace del contenido' })).toHaveFocus();
  });

  test('acepta otro destino y le da tabindex si no tiene', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SkipLink destino="lista">Saltar a la lista</SkipLink>
        <section id="lista" aria-label="Lista" />
      </>
    );
    await user.click(screen.getByRole('link', { name: 'Saltar a la lista' }));
    expect(screen.getByRole('region', { name: 'Lista' })).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Lista' })).toHaveAttribute('tabindex', '-1');
  });

  test('la muestra del catálogo se dibuja', () => {
    const Render = entrada.variantes[0].render;
    render(<Render />);
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toBeInTheDocument();
  });

  // Con texto al 200 % el enlace mide más de 100 px: oculto con un top en px asomaba sobre la cabecera (N-302).
  test('se oculta con un desplazamiento relativo a su propio alto, no con px fijos', () => {
    const tokens = leer('../styles/tokens.css');
    const estilos = leer('./SkipLink.module.css');
    expect(tokens).toMatch(/--salto-fuera:\s*-100%/);
    expect(estilos).toMatch(/transform:\s*translateY\(var\(--salto-fuera\)\)/);
    expect(estilos).not.toMatch(/top:\s*var\(--salto-fuera\)/);
    expect(estilos).toMatch(/\.salto:focus\s*\{[^}]*transform:\s*none/);
  });
});
