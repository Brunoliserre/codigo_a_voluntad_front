import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from './cliente.js';
import { ID, entrarComo, escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { useActualizarProyecto, useProyecto } from './proyectos.js';

const ID_PROYECTO = ID.proyecto.turnos;
const API = '/api/proyectos/:id';

/** Guarda el cuerpo y la ruta cruda de cada PATCH y de cada GET del detalle; responde con los handlers de base. */
function espiar() {
  const patches = [];
  const rutas = [];
  const detalles = [];
  server.use(
    http.patch(API, async ({ request }) => {
      patches.push(await request.clone().json());
      rutas.push(new URL(request.url).pathname);
    }),
    http.get(API, ({ request }) => {
      detalles.push(request.url);
    })
  );
  return { patches, rutas, detalles };
}

describe('useActualizarProyecto', () => {
  test('manda solo los cambios a PATCH /proyectos/:id y devuelve el proyecto ya cambiado', async () => {
    entrarComo('colectivo');
    const { patches, rutas } = espiar();
    const { result } = renderHookConQuery(() => useActualizarProyecto(ID_PROYECTO));

    let cambiado;
    await act(async () => {
      cambiado = await result.current.mutateAsync({ titulo: 'Agenda del comedor' });
    });

    expect(patches).toEqual([{ titulo: 'Agenda del comedor' }]);
    expect(rutas).toEqual([`/api/proyectos/${ID_PROYECTO}`]);
    expect(cambiado).toMatchObject({ id: ID_PROYECTO, titulo: 'Agenda del comedor' });
  });

  test('un enlace en null se manda tal cual y se borra', async () => {
    entrarComo('colectivo');
    const { patches } = espiar();
    const { result } = renderHookConQuery(() => useActualizarProyecto(ID_PROYECTO));

    let cambiado;
    await act(async () => {
      cambiado = await result.current.mutateAsync({ enlaceCodigoFuente: null });
    });

    expect(patches).toEqual([{ enlaceCodigoFuente: null }]);
    expect(cambiado.enlaceCodigoFuente).toBeNull();
  });

  test('el id va codificado en la ruta: no se puede salir de /proyectos/', async () => {
    entrarComo('colectivo');
    const { rutas } = espiar();
    const { result } = renderHookConQuery(() => useActualizarProyecto('../habilidades'));

    await act(async () => {
      await result.current.mutateAsync({ titulo: 'x' }).catch(() => {});
    });

    expect(rutas.every((ruta) => ruta.startsWith('/api/proyectos/'))).toBe(true);
    expect(rutas[0]).toBe('/api/proyectos/..%2Fhabilidades');
  });

  test('después de guardar, el detalle se vuelve a pedir y ya trae lo nuevo', async () => {
    const usuario = entrarComo('colectivo');
    const { detalles } = espiar();
    const { result } = renderHookConQuery(
      () => ({ detalle: useProyecto(ID_PROYECTO), guardar: useActualizarProyecto(ID_PROYECTO) }),
      { usuario }
    );
    await waitFor(() => expect(result.current.detalle.isSuccess).toBe(true));
    expect(detalles).toHaveLength(1);

    await act(async () => {
      await result.current.guardar.mutateAsync({ titulo: 'Turnos 2' });
    });

    // El pedido termina cuando el detalle ya se volvió a pedir
    expect(detalles).toHaveLength(2);
    await waitFor(() => expect(result.current.detalle.data.titulo).toBe('Turnos 2'));
  });

  test.each([
    ['PROYECTO_FINALIZADO', 409],
    ['PROYECTO_MODIFICADO', 409],
    ['SIN_PERMISO', 403],
    ['NO_ENCONTRADO', 404],
  ])('un %s llega como ErrorDeApi con su estado', async (codigo, status) => {
    entrarComo('colectivo');
    server.use(escenarios.conCodigo(API, codigo, { metodo: 'patch' }));
    const { result } = renderHookConQuery(() => useActualizarProyecto(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync({ titulo: 'x' }).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error).toMatchObject({ status, codigo });
  });

  test('si se corta la conexión al enviar, rechaza con sinRespuesta y no reintenta', async () => {
    entrarComo('colectivo');
    const { patches } = espiar();
    server.use(escenarios.errorDeRed(API, { metodo: 'patch' }));
    const { result } = renderHookConQuery(() => useActualizarProyecto(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync({ titulo: 'x' }).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ sinRespuesta: true });
    expect(patches).toHaveLength(0);
  });

  test('sin la sesión de un colectivo, el 401 llega como error', async () => {
    const { result } = renderHookConQuery(() => useActualizarProyecto(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync({ titulo: 'x' }).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 401, codigo: 'NO_AUTENTICADO' });
  });
});
