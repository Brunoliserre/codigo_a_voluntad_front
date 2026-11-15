import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { rutas } from '../rutas.jsx';
import { armarEntradas, entradas, idDesdeRuta } from './entradas.js';

function montar(ruta) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(<RouterProvider router={router} />);
}

const variante = { nombre: 'Principal', render: () => null };

describe('catálogo', () => {
  test('descubre tokens.catalogo.jsx y lo lista en el índice, dentro de su grupo', async () => {
    montar('/catalogo');

    expect(await screen.findByRole('heading', { level: 1, name: 'Catálogo' })).toBeInTheDocument();
    const grupo = screen.getByRole('region', { name: 'Fundamentos' });
    expect(within(grupo).getByRole('link', { name: 'Tokens' })).toHaveAttribute(
      'href',
      '/catalogo/tokens'
    );
    expect(entradas.map((entrada) => entrada.id)).toContain('tokens');
  });

  test('/catalogo/:id muestra la entrada con un encabezado por variante', async () => {
    montar('/catalogo/tokens');

    expect(await screen.findByRole('heading', { level: 1, name: 'Tokens' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Colores' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Escala tipográfica' })
    ).toBeInTheDocument();
    expect(screen.getByText('--color-accion')).toBeInTheDocument();
  });

  test('al navegar dentro del catálogo el foco va al h1 de la vista nueva, pero no al cargar', async () => {
    const user = userEvent.setup();
    montar('/catalogo');

    const indice = await screen.findByRole('heading', { level: 1, name: 'Catálogo' });
    expect(indice).toHaveAttribute('tabindex', '-1');
    expect(indice).not.toHaveFocus();

    await user.click(screen.getByRole('link', { name: 'Tokens' }));
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Tokens' });
    await waitFor(() => expect(titulo).toHaveFocus());

    await user.click(screen.getByRole('link', { name: 'Catálogo' }));
    const deVuelta = await screen.findByRole('heading', { level: 1, name: 'Catálogo' });
    await waitFor(() => expect(deVuelta).toHaveFocus());
  });

  test('al entrar directo a una entrada el foco no se mueve', async () => {
    montar('/catalogo/tokens');

    const titulo = await screen.findByRole('heading', { level: 1, name: 'Tokens' });
    expect(titulo).not.toHaveFocus();
  });

  test('un id que no existe muestra un camino de vuelta', async () => {
    montar('/catalogo/no-existe');

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('No existe');
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toBeInTheDocument();
  });

  test('el id sale del nombre del archivo', () => {
    expect(idDesdeRuta('../components/Button/Button.catalogo.jsx')).toBe('button');
    expect(idDesdeRuta('../components/ProjectCard/ProjectCard.catalogo.jsx')).toBe('project-card');
    expect(idDesdeRuta('./tokens.catalogo.jsx')).toBe('tokens');
  });

  test('rechaza entradas incompletas o con id repetido', () => {
    expect(() => armarEntradas({ './a.catalogo.jsx': { default: { titulo: 'A' } } })).toThrow(
      /grupo/
    );
    const entrada = { titulo: 'Button', grupo: 'Componentes', variantes: [variante] };
    expect(() =>
      armarEntradas({
        './a/Button.catalogo.jsx': { default: entrada },
        './b/Button.catalogo.jsx': { default: entrada },
      })
    ).toThrow(/ya lo usa/);
  });

  test('rechaza dos variantes con el mismo nombre o con el mismo slug', () => {
    const conVariantes = (...nombres) => ({
      './Chip.catalogo.jsx': {
        default: {
          titulo: 'Chip',
          grupo: 'Componentes',
          variantes: nombres.map((nombre) => ({ ...variante, nombre })),
        },
      },
    });

    expect(() => armarEntradas(conVariantes('Con ícono', 'Con ícono'))).toThrow(/repite el ancla/);
    expect(() => armarEntradas(conVariantes('Con ícono', 'Con icono'))).toThrow(
      /«Con icono» repite el ancla «con-icono» de «Con ícono»/
    );
    expect(() => armarEntradas(conVariantes('Con ícono', 'Sin ícono'))).not.toThrow();
  });
});
