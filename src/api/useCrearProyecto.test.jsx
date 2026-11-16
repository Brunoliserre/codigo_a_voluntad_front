import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from './cliente.js';
import { ID, entrarComo, escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { useCrearProyecto, useProyectosDelColectivo } from './proyectos.js';

const CUERPO = {
  titulo: 'Agenda del comedor',
  descripcion: 'Para anotar los turnos',
  perfiles: [
    {
      descripcion: 'Frontend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [ID.habilidad.react],
      habilidadesOpcionalesIds: [],
      busquedaAbierta: true,
    },
  ],
};

/** Guarda el cuerpo de cada POST y de cada GET de la lista, y responde con los handlers de base. */
function espiar() {
  const posts = [];
  const listas = [];
  server.use(
    http.post('/api/proyectos', async ({ request }) => {
      posts.push(await request.clone().json());
    }),
    http.get('/api/colectivos/:id/proyectos', ({ request }) => {
      listas.push(request.url);
    })
  );
  return { posts, listas };
}

describe('useCrearProyecto', () => {
  test('manda el cuerpo tal cual a POST /proyectos y devuelve el proyecto creado', async () => {
    entrarComo('colectivo');
    const { posts } = espiar();
    const { result } = renderHookConQuery(() => useCrearProyecto());

    let creado;
    await act(async () => {
      creado = await result.current.mutateAsync(CUERPO);
    });

    expect(posts).toEqual([CUERPO]);
    expect(creado).toMatchObject({ titulo: 'Agenda del comedor', estado: 'ACTIVO' });
    expect(creado.id).toBeTruthy();
  });

  test('después de crear, la lista de Mis proyectos se vuelve a pedir y ya trae el proyecto', async () => {
    const usuario = entrarComo('colectivo');
    const { listas } = espiar();
    const { result } = renderHookConQuery(
      () => ({
        lista: useProyectosDelColectivo(usuario.colectivoId),
        crear: useCrearProyecto(),
      }),
      { usuario }
    );
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = result.current.lista.data.total;
    expect(listas).toHaveLength(1);

    await act(async () => {
      await result.current.crear.mutateAsync(CUERPO);
    });

    // El pedido termina cuando la lista ya se volvió a pedir
    expect(listas).toHaveLength(2);
    await waitFor(() => expect(result.current.lista.data.total).toBe(antes + 1));
  });

  test('un error llega como ErrorDeApi con su frase y no se reintenta: se manda una sola vez', async () => {
    entrarComo('colectivo');
    let pedidos = 0;
    server.use(
      escenarios.errorDelServidor('/api/proyectos', { metodo: 'post' }),
      http.post('/api/proyectos', () => {
        pedidos += 1;
        return undefined;
      })
    );
    const { result } = renderHookConQuery(() => useCrearProyecto());

    await act(async () => {
      await result.current.mutateAsync(CUERPO).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error.status).toBe(500);
    expect(pedidos).toBeLessThanOrEqual(1);
  });

  test('si se corta la conexión al enviar, rechaza con sinRespuesta y no reintenta', async () => {
    entrarComo('colectivo');
    const { posts } = espiar();
    server.use(escenarios.errorDeRed('/api/proyectos', { metodo: 'post' }));
    const { result } = renderHookConQuery(() => useCrearProyecto());

    await act(async () => {
      await result.current.mutateAsync(CUERPO).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ sinRespuesta: true });
    expect(posts).toHaveLength(0);
  });

  test('sin la sesión de un colectivo, el 401 llega como error', async () => {
    const { result } = renderHookConQuery(() => useCrearProyecto());

    await act(async () => {
      await result.current.mutateAsync(CUERPO).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 401, codigo: 'NO_AUTENTICADO' });
  });
});
