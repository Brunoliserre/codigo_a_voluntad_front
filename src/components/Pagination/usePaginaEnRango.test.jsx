import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation, useSearchParams } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import usePaginaEnRango from './usePaginaEnRango.js';

// Una pantalla mínima: el sobre lo arma la prueba a partir de la página de la URL, como lo devolvería la API (que
// repite en `pagina` la que se le pidió). `sobreDe(pagina)` puede devolver undefined (todavía no llegó).
function Pantalla({ sobreDe }) {
  const busqueda = useSearchParams();
  const { search } = useLocation();
  const pagina = Number(busqueda[0].get('pagina')) || 1;
  const { pagina: pedida, fueraDeRango } = usePaginaEnRango(sobreDe(pagina), busqueda);
  return (
    <>
      <p data-testid="url">{search}</p>
      <p data-testid="pedida">{pedida}</p>
      <p data-testid="fuera">{String(fueraDeRango)}</p>
    </>
  );
}

function montar(entradas, sobreDe) {
  const router = createMemoryRouter([{ path: '/lista', element: <Pantalla sobreDe={sobreDe} /> }], {
    initialEntries: entradas,
  });
  render(<RouterProvider router={router} />);
  return router;
}

const conTotal = (totalPaginas) => (pagina) => ({ pagina, totalPaginas });
const url = () => screen.getByTestId('url').textContent;

describe('usePaginaEnRango', () => {
  test('una página que existe no toca la URL', () => {
    const router = montar(['/lista?q=huerta&pagina=2'], conTotal(3));
    expect(url()).toBe('?q=huerta&pagina=2');
    expect(screen.getByTestId('pedida')).toHaveTextContent('2');
    expect(screen.getByTestId('fuera')).toHaveTextContent('false');
    expect(router.state.historyAction).toBe('POP');
  });

  test('más allá de la última: pasa a la última con replace y conserva el resto de la query', async () => {
    const router = montar(['/anterior', '/lista?q=huerta&orden=antiguos&pagina=9'], conTotal(3));
    expect(await screen.findByText('?q=huerta&orden=antiguos&pagina=3')).toBeInTheDocument();
    expect(screen.getByTestId('fuera')).toHaveTextContent('false');
    expect(router.state.historyAction).toBe('REPLACE');
    // «Atrás» vuelve a la entrada anterior, no a la página que no existía
    await router.navigate(-1);
    expect(router.state.location.pathname).toBe('/anterior');
  });

  test('con 0 resultados y ?pagina=5: borra ?pagina= (la primera página)', async () => {
    const router = montar(['/lista?q=nada&pagina=5'], conTotal(0));
    expect(await screen.findByText('?q=nada')).toBeInTheDocument();
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('con una sola página y ?pagina=4: también la primera, sin parámetro', async () => {
    montar(['/lista?pagina=4'], conTotal(1));
    await waitFor(() => expect(url()).toBe(''));
    expect(screen.getByTestId('pedida')).toHaveTextContent('1');
  });

  test('con 0 resultados en la página 1 no hay nada que corregir', () => {
    const router = montar(['/lista?pagina=1'], conTotal(0));
    expect(url()).toBe('?pagina=1');
    expect(router.state.historyAction).toBe('POP');
  });

  test('sin sobre todavía, o con el de otra página (placeholderData), no corrige', () => {
    const router = montar(['/lista?pagina=9'], () => undefined);
    expect(url()).toBe('?pagina=9');
    expect(router.state.historyAction).toBe('POP');
  });

  test('un sobre que responde a otra página no dispara la corrección', () => {
    const router = montar(['/lista?pagina=9'], () => ({ pagina: 2, totalPaginas: 3 }));
    expect(url()).toBe('?pagina=9');
    expect(screen.getByTestId('fuera')).toHaveTextContent('false');
    expect(router.state.historyAction).toBe('POP');
  });
});
