import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { entrarComo, escenarios } from '../mocks';
import { ID } from '../mocks/fixtures/ids.js';
import { db } from '../mocks/estado.js';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { useActualizarHabilidad, useColectivos, useCrearHabilidad } from './admin.js';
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

describe('useActualizarHabilidad', () => {
  test('manda solo el título, pone la habilidad en la lista y vence las consultas que traen títulos', async () => {
    entrarComo('admin');
    const pedidos = [];
    server.use(
      http.patch('/api/habilidades/:id', async ({ request, params }) => {
        pedidos.push({ id: params.id, cuerpo: await request.clone().json() });
      })
    );
    const { result, client } = renderHookConQuery(() => ({
      lista: useHabilidades(),
      actualizar: useActualizarHabilidad(),
    }));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    // Consultas que traen títulos de habilidades dentro (perfiles, personas, postulaciones), sin nadie mirándolas
    const conTitulos = [
      claves.proyectos.listado({}),
      claves.colaboradoras.detalle(ID.colaboradora.ana),
      claves.postulaciones.delProyecto(ID.proyecto.mapaHuertas),
    ];
    for (const clave of conTitulos) client.setQueryData(clave, { cualquiera: true });

    let actualizada;
    await act(async () => {
      actualizada = await result.current.actualizar.mutateAsync({
        id: ID.habilidad.react,
        titulo: 'React para la web',
      });
    });

    expect(pedidos).toEqual([{ id: ID.habilidad.react, cuerpo: { titulo: 'React para la web' } }]);
    expect(actualizada).toMatchObject({
      id: ID.habilidad.react,
      titulo: 'React para la web',
      codigo: 'desarrollo_web_con_react',
    });
    expect(result.current.lista.data.find((h) => h.id === ID.habilidad.react).titulo).toBe(
      'React para la web'
    );
    for (const clave of conTitulos) expect(client.getQueryState(clave).isInvalidated).toBe(true);
  });

  test('el título de otra habilidad rechaza con el 409 HABILIDAD_DUPLICADA y no toca la lista', async () => {
    entrarComo('admin');
    const { result } = renderHookConQuery(() => ({
      lista: useHabilidades(),
      actualizar: useActualizarHabilidad(),
    }));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));

    let error;
    await act(async () => {
      error = await result.current.actualizar
        .mutateAsync({ id: ID.habilidad.react, titulo: 'TESTING automatizado' })
        .catch((e) => e);
    });

    expect(error).toBeInstanceOf(ErrorDeApi);
    expect(error).toMatchObject({ status: 409, codigo: 'HABILIDAD_DUPLICADA' });
    expect(result.current.lista.data.find((h) => h.id === ID.habilidad.react).titulo).toBe(
      'Desarrollo web con React'
    );
  });

  test('con un corte de red rechaza con sinRespuesta y vuelve a pedir la lista (el cambio pudo guardarse)', async () => {
    entrarComo('admin');
    const pedidos = espiar('/api/habilidades');
    server.use(escenarios.errorDeRed('/api/habilidades/:id', { metodo: 'patch' }));
    const { result } = renderHookConQuery(() => ({
      lista: useHabilidades(),
      actualizar: useActualizarHabilidad(),
    }));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = pedidos.length;

    let error;
    await act(async () => {
      error = await result.current.actualizar
        .mutateAsync({ id: ID.habilidad.react, titulo: 'React para la web' })
        .catch((e) => e);
    });

    expect(error).toMatchObject({ sinRespuesta: true });
    await waitFor(() => expect(pedidos.length).toBe(antes + 1));
  });

  test('con otro error que sí respondió no vuelve a pedir la lista', async () => {
    entrarComo('admin');
    const pedidos = espiar('/api/habilidades');
    server.use(escenarios.errorDelServidor('/api/habilidades/:id', { metodo: 'patch' }));
    const { result, client } = renderHookConQuery(() => ({
      lista: useHabilidades(),
      actualizar: useActualizarHabilidad(),
    }));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = pedidos.length;

    await act(async () => {
      await result.current.actualizar
        .mutateAsync({ id: ID.habilidad.react, titulo: 'React para la web' })
        .catch(() => {});
    });

    expect(client.getQueryState(claves.catalogos.habilidades()).isInvalidated).toBe(false);
    expect(pedidos).toHaveLength(antes);
  });

  test('sin rol de administración rechaza con 403', async () => {
    entrarComo('colectivo');
    const { result } = renderHookConQuery(() => useActualizarHabilidad());

    let error;
    await act(async () => {
      error = await result.current
        .mutateAsync({ id: ID.habilidad.react, titulo: 'Otra' })
        .catch((e) => e);
    });

    expect(error.status).toBe(403);
  });
});
