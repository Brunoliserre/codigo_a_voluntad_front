import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import Breadcrumbs from './Breadcrumbs.jsx';

const items = [
  { texto: 'Inicio', href: '/' },
  { texto: 'Explorar proyectos', href: '/proyectos' },
  { texto: 'Registro de raciones y donaciones', href: '/proyectos/7' },
];

function Ubicacion() {
  return <p data-testid="ubicacion">{useLocation().pathname}</p>;
}

function montar(props = { items }) {
  return render(
    <MemoryRouter initialEntries={['/proyectos/7']}>
      <Breadcrumbs {...props} />
      <Routes>
        <Route path="*" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Breadcrumbs', () => {
  test('es una navegación con nombre y una lista ordenada', () => {
    montar();

    const nav = screen.getByRole('navigation', { name: 'Migas de pan' });
    const lista = within(nav).getByRole('list');
    expect(lista.tagName).toBe('OL');
    expect(within(lista).getAllByRole('listitem')).toHaveLength(3);
  });

  test('los ítems intermedios son enlaces y el último no lo es', () => {
    montar();

    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveAttribute(
      'href',
      '/proyectos'
    );
    expect(
      screen.queryByRole('link', { name: 'Registro de raciones y donaciones' })
    ).not.toBeInTheDocument();
  });

  test('el último ítem lleva aria-current="page" y es el único que lo tiene', () => {
    const { container } = montar();

    const actuales = container.querySelectorAll('[aria-current]');
    expect(actuales).toHaveLength(1);
    expect(actuales[0]).toHaveAttribute('aria-current', 'page');
    expect(actuales[0]).toHaveTextContent('Registro de raciones y donaciones');
  });

  test('con el teclado se llega a los enlaces en orden y Enter navega', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.tab();
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveFocus();
    await usuario.tab();
    expect(screen.getByRole('link', { name: 'Explorar proyectos' })).toHaveFocus();

    await usuario.keyboard('{Enter}');
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/proyectos');
  });

  test('el último ítem no recibe foco con Tab', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.tab();
    await usuario.tab();
    await usuario.tab();

    expect(document.body).toHaveFocus();
  });

  test('con menos de dos ítems no muestra nada', () => {
    montar({ items: [{ texto: 'Inicio', href: '/' }] });

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  test('se ignora el href del último ítem', () => {
    montar({
      items: [
        { texto: 'Explorar proyectos', href: '/proyectos' },
        { texto: 'Este proyecto', href: '/proyectos/7' },
      ],
    });

    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
