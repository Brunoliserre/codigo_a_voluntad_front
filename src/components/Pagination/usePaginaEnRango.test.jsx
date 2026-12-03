import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation, useSearchParams } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import usePaginaEnRango from './usePaginaEnRango.js';

// Una pantalla mínima: el sobre lo arma la prueba a partir de la página de la URL, como lo devolvería la API (que
// repite en `pagina` la que se le pidió). `sobreDe(pagina)` puede devolver undefined (todavía no llegó).
// `consultaDe(pagina)`, si se pasa, devuelve el resultado entero de la consulta (`data` e `isPlaceholderData`).
function Pantalla({ sobreDe, consultaDe = (pagina) => ({ data: sobreDe(pagina) }) }) {
  const busqueda = useSearchParams();
  const { search } = useLocation();
  const pagina = Number(busqueda[0].get('pagina')) || 1;
  const {
    pagina: pedida,
    fueraDeRango,
    corrigiendo,
  } = usePaginaEnRango(consultaDe(pagina), busqueda);
  return (
    <>
      <p data-testid="url">{search}</p>
      <p data-testid="pedida">{pedida}</p>
      <p data-testid="fuera">{String(fueraDeRango)}</p>
      <p data-testid="corrigiendo">{String(corrigiendo)}</p>
    </>
  );
}

function montar(entradas, sobreDe, consultaDe) {
  const router = createMemoryRouter(
    [{ path: '/lista', element: <Pantalla sobreDe={sobreDe} consultaDe={consultaDe} /> }],
    { initialEntries: entradas }
  );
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

  test('con el sobre real de la página pedida no corrige ni carga, aunque traiga resultados: []', () => {
    const router = montar(['/lista?pagina=2'], () => ({
      pagina: 2,
      totalPaginas: 3,
      total: 25,
      resultados: [],
    }));
    expect(screen.getByTestId('fuera')).toHaveTextContent('false');
    expect(screen.getByTestId('corrigiendo')).toHaveTextContent('false');
    expect(router.state.historyAction).toBe('POP');
  });

  test('corrigiendo: fuera de rango, y después mientras se ve el placeholder de la página de antes', async () => {
    // ?pagina=9 con 3 páginas: llega el sobre de la 9 (fuera de rango) y, con la URL ya en la 3, la caché sigue
    // mostrando ese sobre como placeholderData hasta que llega el de la 3
    let llegoLaTres = false;
    const sobre9 = { pagina: 9, totalPaginas: 3, total: 30, resultados: [] };
    const consultaDe = (pagina) =>
      pagina === 9
        ? { data: sobre9, isPlaceholderData: false }
        : llegoLaTres
          ? { data: { pagina: 3, totalPaginas: 3 }, isPlaceholderData: false }
          : { data: sobre9, isPlaceholderData: true };
    const router = montar(['/lista?pagina=9'], undefined, consultaDe);
    expect(await screen.findByText('?pagina=3')).toBeInTheDocument();
    expect(screen.getByTestId('fuera')).toHaveTextContent('false');
    expect(screen.getByTestId('corrigiendo')).toHaveTextContent('true');

    llegoLaTres = true;
    await router.navigate('/lista?pagina=3', { replace: true });
    await waitFor(() => expect(screen.getByTestId('corrigiendo')).toHaveTextContent('false'));
  });

  test('mientras la URL está fuera de rango, corrigiendo es true desde el primer dibujo', () => {
    const vistos = [];
    function Espia() {
      const busqueda = useSearchParams();
      const pagina = Number(busqueda[0].get('pagina')) || 1;
      const { corrigiendo } = usePaginaEnRango(
        { data: { pagina, totalPaginas: 3 }, isPlaceholderData: false },
        busqueda
      );
      vistos.push([pagina, corrigiendo]);
      return null;
    }
    const router = createMemoryRouter([{ path: '/lista', element: <Espia /> }], {
      initialEntries: ['/lista?pagina=9'],
    });
    render(<RouterProvider router={router} />);
    expect(vistos[0]).toEqual([9, true]);
  });

  test('el placeholder de otra página que existe (de la 1 a la 2) no es corregir: la lista sigue a la vista', () => {
    montar(['/lista?pagina=2'], undefined, () => ({
      data: { pagina: 1, totalPaginas: 3, total: 30, resultados: [{}] },
      isPlaceholderData: true,
    }));
    expect(screen.getByTestId('corrigiendo')).toHaveTextContent('false');
  });

  test('un placeholder de la misma página (otro filtro u orden) no es corregir', () => {
    montar(['/lista?pagina=2'], undefined, (pagina) => ({
      data: { pagina, totalPaginas: 3 },
      isPlaceholderData: true,
    }));
    expect(screen.getByTestId('corrigiendo')).toHaveTextContent('false');
  });
});
