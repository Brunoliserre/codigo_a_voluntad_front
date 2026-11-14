import { createRef } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import Pagination from './Pagination.jsx';

function Pantalla({ total = 9, actual, idTitulo = 'titulo-lista', tituloRef, tituloConTabindex }) {
  const { pathname, search } = useLocation();
  return (
    <>
      <h2 id="titulo-lista" ref={tituloRef} tabIndex={tituloConTabindex ? -1 : undefined}>
        Proyectos
      </h2>
      <p data-testid="url">{pathname + search}</p>
      <Pagination total={total} actual={actual} idTitulo={idTitulo} tituloRef={tituloRef} />
    </>
  );
}

function montar(entrada = '/proyectos?q=huerta&perfil=back&pagina=3', props = {}) {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <Pantalla {...props} />
    </MemoryRouter>
  );
}

const enlace = (nombre) => screen.getByRole('link', { name: nombre });

// Número de la casilla marcada con aria-current="page" (el texto visible, sin el que es solo para lectores)
const actual = (contenedor) =>
  contenedor.querySelector('[aria-current="page"] [aria-hidden="true"]')?.textContent;

describe('Pagination', () => {
  test('es una navegación con nombre y la página actual lleva aria-current="page"', () => {
    const { container } = montar();

    const nav = screen.getByRole('navigation', { name: 'Paginación' });
    const actuales = container.querySelectorAll('[aria-current]');
    expect(actuales).toHaveLength(1);
    expect(actuales[0]).toHaveAttribute('aria-current', 'page');
    expect(actual(container)).toBe('3');
    // La actual no es un enlace
    expect(within(nav).queryByRole('link', { name: 'Página 3' })).not.toBeInTheDocument();
  });

  test('muestra «‹ 3 de 9 ›» para el celular y los saltos no se exponen a los lectores', () => {
    const { container } = montar();

    expect(screen.getByText(/3 de 9/)).toBeInTheDocument();
    const salto = container.querySelector('li[aria-hidden="true"]');
    expect(salto).toHaveTextContent('…');
  });

  test('muestra las casillas de escritorio: 1 2 3 4 5 … 9', () => {
    montar();

    for (const n of [1, 2, 4, 5, 9]) expect(enlace(`Página ${n}`)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Página 6' })).not.toBeInTheDocument();
  });

  test('los enlaces solo cambian ?pagina= y conservan filtros y búsqueda', () => {
    montar();

    expect(enlace('Página 4')).toHaveAttribute('href', '/proyectos?q=huerta&perfil=back&pagina=4');
    expect(enlace('Página 1')).toHaveAttribute('href', '/proyectos?q=huerta&perfil=back&pagina=1');
    expect(enlace('Página anterior')).toHaveAttribute(
      'href',
      '/proyectos?q=huerta&perfil=back&pagina=2'
    );
    expect(enlace('Página siguiente')).toHaveAttribute(
      'href',
      '/proyectos?q=huerta&perfil=back&pagina=4'
    );
    expect(enlace('Primera página')).toHaveAttribute(
      'href',
      '/proyectos?q=huerta&perfil=back&pagina=1'
    );
    expect(enlace('Última página')).toHaveAttribute(
      'href',
      '/proyectos?q=huerta&perfil=back&pagina=9'
    );
  });

  test('sin ?pagina= en la URL la actual es la 1: no hay «anterior» ni «primera»', () => {
    montar('/proyectos?q=huerta');

    expect(screen.queryByRole('link', { name: 'Página anterior' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Primera página' })).not.toBeInTheDocument();
    expect(enlace('Página siguiente')).toHaveAttribute('href', '/proyectos?q=huerta&pagina=2');
  });

  test('en la última página no hay «siguiente» ni «última»', () => {
    montar('/proyectos?pagina=9');

    expect(screen.queryByRole('link', { name: 'Página siguiente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Última página' })).not.toBeInTheDocument();
    expect(enlace('Página anterior')).toBeInTheDocument();
  });

  test('más allá de la última página se muestra la última', () => {
    const { container } = montar('/proyectos?pagina=99');

    expect(actual(container)).toBe('9');
    expect(screen.getByText(/9 de 9/)).toBeInTheDocument();
  });

  test('un valor inválido en la URL cuenta como la primera página', () => {
    const { container } = montar('/proyectos?pagina=abc');

    expect(actual(container)).toBe('1');
  });

  test('la prop actual manda sobre la URL', () => {
    const { container } = montar('/proyectos?pagina=2', { actual: 5 });

    expect(actual(container)).toBe('5');
  });

  test('con una sola página, o ninguna, no muestra nada', () => {
    const { rerender } = montar('/proyectos', { total: 1 });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <Pantalla total={0} />
      </MemoryRouter>
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  test('hacer clic en una página navega y mueve el foco al título de la lista', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.click(enlace('Página 4'));

    expect(screen.getByTestId('url')).toHaveTextContent('/proyectos?q=huerta&perfil=back&pagina=4');
    expect(screen.getByRole('heading', { name: 'Proyectos' })).toHaveFocus();
  });

  test('con el teclado: Tab hasta el enlace y Enter navegan y mandan el foco al título', async () => {
    const usuario = userEvent.setup();
    montar('/proyectos?pagina=3', { tituloConTabindex: true });

    // El título tiene tabindex="-1": no entra en el orden de Tab
    await usuario.tab();
    expect(enlace('Primera página')).toHaveFocus();
    await usuario.tab();
    expect(enlace('Página anterior')).toHaveFocus();
    await usuario.keyboard('{Enter}');

    expect(screen.getByTestId('url')).toHaveTextContent('/proyectos?pagina=2');
    expect(screen.getByRole('heading', { name: 'Proyectos' })).toHaveFocus();
  });

  test('si el título no tiene tabindex, Pagination se lo agrega para poder enfocarlo', async () => {
    const usuario = userEvent.setup();
    montar();
    const titulo = screen.getByRole('heading', { name: 'Proyectos' });
    expect(titulo).not.toHaveAttribute('tabindex');

    await usuario.click(enlace('Página 2'));

    expect(titulo).toHaveAttribute('tabindex', '-1');
    expect(titulo).toHaveFocus();
  });

  test('acepta un ref al título en lugar de un id', async () => {
    const usuario = userEvent.setup();
    const ref = createRef();
    montar('/proyectos?pagina=3', { idTitulo: undefined, tituloRef: ref });

    await usuario.click(enlace('Página 2'));

    expect(ref.current).toHaveFocus();
  });

  test('un clic con Ctrl (abrir en otra pestaña) no mueve el foco al título', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.keyboard('{Control>}');
    await usuario.click(enlace('Página 4'));
    await usuario.keyboard('{/Control}');

    expect(screen.getByRole('heading', { name: 'Proyectos' })).not.toHaveFocus();
    expect(screen.getByTestId('url')).toHaveTextContent('pagina=3');
  });

  test('si no encuentra el título, navega igual', async () => {
    const usuario = userEvent.setup();
    montar('/proyectos?pagina=3', { idTitulo: 'no-existe' });

    await usuario.click(enlace('Página 4'));

    expect(screen.getByTestId('url')).toHaveTextContent('pagina=4');
  });

  test('con muchas páginas no pasa de 7 casillas de página', () => {
    const { container } = montar('/proyectos?pagina=25', { total: 50 });

    // 5 páginas y 2 saltos (7 casillas), más « ‹ › » y el resumen del celular
    expect(container.querySelectorAll('li')).toHaveLength(7 + 4 + 1);
    expect(container.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(2);
    expect(actual(container)).toBe('25');
  });
});
