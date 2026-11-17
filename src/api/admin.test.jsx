import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { entrarComo } from '../mocks';
import { db } from '../mocks/estado.js';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { useColectivos, useCrearHabilidad } from './admin.js';
import { useHabilidades } from './catalogos.js';
import { claves } from './claves.js';
import { ErrorDeApi } from './cliente.js';

/** Guarda la URL de cada GET a `ruta` sin responder: sigue el handler de base de los mocks. */
function espiar(ruta) {
  const pedidos = [];
  server.use(
    http.get(ruta, ({ request }) => {
      pedidos.push(new URL(request.url));
    })
  );
  return pedidos;
}

describe('useColectivos', () => {
  test('pide la página con los parámetros del backend y usa la clave del listado', async () => {
    const pedidos = espiar('/api/colectivos');
    const { result, client } = renderHookConQuery(() =>
      useColectivos({ pagina: 1, limite: 2, q: '   ' })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // El texto vacío no se manda: el backend responde 400 a un `q` vacío
    expect(Object.fromEntries(pedidos[0].searchParams)).toEqual({ pagina: '1', limite: '2' });
    expect(result.current.data).toMatchObject({
      pagina: 1,
      limite: 2,
      total: db.colectivos.length,
    });
    expect(result.current.data.resultados).toHaveLength(2);
    expect(client.getQueryData(claves.colectivos.listado({ pagina: 1, limite: 2 }))).toBeDefined();
  });
});

describe('useCrearHabilidad', () => {
  test('con sesión de administración crea la habilidad y vuelve a pedir la lista', async () => {
    entrarComo('admin');
    const { result } = renderHookConQuery(() => ({
      lista: useHabilidades(),
      crear: useCrearHabilidad(),
    }));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = result.current.lista.data.length;

    let creada;
    await act(async () => {
      creada = await result.current.crear.mutateAsync({
        titulo: 'Testing E2E con Cypress',
        descripcion: 'Pruebas de punta a punta',
      });
    });

    expect(creada).toMatchObject({
      titulo: 'Testing E2E con Cypress',
      codigo: 'testing_e2e_con_cypress',
    });
    await waitFor(() => expect(result.current.lista.data).toHaveLength(antes + 1));
  });

  test('un título repetido rechaza con el 409 HABILIDAD_DUPLICADA', async () => {
    entrarComo('admin');
    const { result } = renderHookConQuery(() => useCrearHabilidad());

    let error;
    await act(async () => {
      error = await result.current
        .mutateAsync({ titulo: 'desarrollo web con REACT', descripcion: 'Otra vez' })
        .catch((e) => e);
    });

    expect(error).toBeInstanceOf(ErrorDeApi);
    expect(error).toMatchObject({ status: 409, codigo: 'HABILIDAD_DUPLICADA' });
  });

  test('sin rol de administración rechaza con 403', async () => {
    entrarComo('colectivo');
    const { result } = renderHookConQuery(() => useCrearHabilidad());

    let error;
    await act(async () => {
      error = await result.current
        .mutateAsync({ titulo: 'Rust', descripcion: 'Rust' })
        .catch((e) => e);
    });

    expect(error.status).toBe(403);
  });
});
