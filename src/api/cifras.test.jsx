import { waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from './cliente.js';
import { escenarios, fixtures } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { claves } from './claves.js';
import { useCifras } from './cifras.js';

describe('useCifras (N-402)', () => {
  test('pide GET /api/cifras, sin parámetros ni sesión, y devuelve las cuatro cifras', async () => {
    const pedidos = [];
    server.use(
      http.get('/api/cifras', ({ request }) => {
        pedidos.push(new URL(request.url));
      })
    );
    const { result } = renderHookConQuery(() => useCifras());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(pedidos).toHaveLength(1);
    expect([...pedidos[0].searchParams.keys()]).toEqual([]);
    expect(Object.keys(result.current.data).sort()).toEqual(
      ['colaboraciones', 'colaboradoras', 'colectivos', 'proyectosActivos'].sort()
    );
    expect(result.current.data.colectivos).toBe(fixtures.colectivos.length);
    expect(result.current.data.colaboradoras).toBe(fixtures.colaboradoras.length);
  });

  test('usa la clave de claves.cifras.todo()', async () => {
    const { result, client } = renderHookConQuery(() => useCifras());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(client.getQueryData(claves.cifras.todo())).toEqual(result.current.data);
  });

  test('un error llega como ErrorDeApi con la frase lista', async () => {
    server.use(escenarios.errorDeRed('/api/cifras'));
    const { result } = renderHookConQuery(() => useCifras());
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error.frase).toEqual(expect.any(String));
  });
});
