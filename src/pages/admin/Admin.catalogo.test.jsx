import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { FRASES } from '../../lib/errores.js';
import entrada from './Admin.catalogo.jsx';
import { MENSAJES } from './habilidad.js';

// La vista de estados de /catalogo (N-404): cada variante dibuja la pantalla real dentro de <MuestraDePantalla>,
// con la caché precargada. Se prueba que cada estado se ve como dice su descripción.

beforeAll(() => {
  window.scrollTo = vi.fn();
});

const variante = (nombre) => entrada.variantes.find((item) => item.nombre === nombre);
const mostrar = (nombre) => render(<MemoryRouter>{variante(nombre).render()}</MemoryRouter>);

describe('Administración en /catalogo', () => {
  test('dibuja todas las variantes sin romperse', async () => {
    for (const { nombre } of entrada.variantes) {
      const { unmount } = mostrar(nombre);
      expect(await screen.findAllByRole('heading', { level: 3 })).not.toHaveLength(0);
      unmount();
    }
  });

  test('con datos: encabezados desde <h3>, sin <h1> ni <h2>, y el título de la pestaña sin tocar', async () => {
    document.title = 'Catálogo';
    mostrar('Colectivos con datos');

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Administración' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Colectivos' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(document.title).toBe('Catálogo');
  });

  test('varias páginas: contador de tramo de la página pedida', async () => {
    mostrar('Colectivos en varias páginas');
    expect(await screen.findByText('Mostrando 11 a 20 de 25 colectivos')).toBeInTheDocument();
  });

  test('error de red: aviso con «Reintentar» y la frase de la red', async () => {
    mostrar('Colectivos con error de red');
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByText(FRASES.RED)).toBeInTheDocument();
  });

  test('alta de una que ya existe: el error va junto al nombre', async () => {
    mostrar('Alta de una habilidad que ya existe');
    const nombre = await screen.findByRole('textbox', { name: /Nombre/ });
    expect(nombre).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(MENSAJES.duplicada)).toBeInTheDocument();
  });

  test('sin permiso: la pantalla entera se reemplaza', async () => {
    mostrar('Sin permiso');
    expect(await screen.findByRole('heading', { level: 3, name: /permiso/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Secciones de administración' })).toBeNull();
  });

  test('sección que no existe: abre Colectivos con la navegación a la vista', async () => {
    mostrar('Sección que no existe');
    const nav = await screen.findByRole('navigation', { name: 'Secciones de administración' });
    expect(within(nav).getByRole('link', { name: 'Colectivos' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});
