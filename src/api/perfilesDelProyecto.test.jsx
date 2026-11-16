import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from './cliente.js';
import { ID, entrarComo, escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import {
  useActualizarPerfil,
  useAgregarPerfil,
  useProyecto,
  useQuitarPerfil,
} from './proyectos.js';

const ID_PROYECTO = ID.proyecto.turnos;
const RUTA = '/api/proyectos/:id/perfiles';
const RUTA_DE_UNO = '/api/proyectos/:id/perfiles/:perfilId';

const PERFIL_NUEVO = {
  descripcion: 'Testing',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 3 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [ID.habilidad.react],
  habilidadesOpcionalesIds: [],
  cupo: 2,
};

/** Guarda la ruta cruda y el cuerpo de cada pedido de escritura y cuenta cada GET del detalle. */
function espiar() {
  const escrituras = [];
  const detalles = [];
  const anotar = async ({ request }) => {
    const texto = await request.clone().text();
    escrituras.push({
      metodo: request.method,
      ruta: new URL(request.url).pathname,
      cuerpo: texto ? JSON.parse(texto) : null,
    });
  };
  server.use(
    http.post(RUTA, anotar),
    http.patch(RUTA_DE_UNO, anotar),
    http.delete(RUTA_DE_UNO, anotar),
    http.get('/api/proyectos/:id', ({ request }) => {
      detalles.push(request.url);
    })
  );
  return { escrituras, detalles };
}

describe('useAgregarPerfil', () => {
  test('manda el perfil a POST /proyectos/:id/perfiles y devuelve el perfil creado', async () => {
    entrarComo('colectivo');
    const { escrituras } = espiar();
    const { result } = renderHookConQuery(() => useAgregarPerfil(ID_PROYECTO));

    let creado;
    await act(async () => {
      creado = await result.current.mutateAsync(PERFIL_NUEVO);
    });

    expect(escrituras).toEqual([
      { metodo: 'POST', ruta: `/api/proyectos/${ID_PROYECTO}/perfiles`, cuerpo: PERFIL_NUEVO },
    ]);
    expect(creado).toMatchObject({ descripcion: 'Testing', cupo: 2 });
    expect(creado.id).toBeTruthy();
  });

  test('un proyecto finalizado responde 409 y llega como ErrorDeApi', async () => {
    entrarComo('colectivo');
    server.use(escenarios.conCodigo(RUTA, 'PROYECTO_FINALIZADO', { metodo: 'post' }));
    const { result } = renderHookConQuery(() => useAgregarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync(PERFIL_NUEVO).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error).toMatchObject({ status: 409, codigo: 'PROYECTO_FINALIZADO' });
  });
});

describe('useActualizarPerfil', () => {
  test('manda solo los cambios a PATCH /proyectos/:id/perfiles/:perfilId', async () => {
    entrarComo('colectivo');
    const { escrituras } = espiar();
    const { result } = renderHookConQuery(() => useActualizarPerfil(ID_PROYECTO));

    let cambiado;
    await act(async () => {
      cambiado = await result.current.mutateAsync({
        perfilId: ID.perfil.turnosDiseno,
        cambios: { cupo: 4 },
      });
    });

    expect(escrituras).toEqual([
      {
        metodo: 'PATCH',
        ruta: `/api/proyectos/${ID_PROYECTO}/perfiles/${ID.perfil.turnosDiseno}`,
        cuerpo: { cupo: 4 },
      },
    ]);
    expect(cambiado).toMatchObject({ id: ID.perfil.turnosDiseno, cupo: 4 });
  });

  test('un cupo en null quita el límite', async () => {
    entrarComo('colectivo');
    const { result } = renderHookConQuery(() => useActualizarPerfil(ID_PROYECTO));

    let cambiado;
    await act(async () => {
      cambiado = await result.current.mutateAsync({
        perfilId: ID.perfil.turnosDiseno,
        cambios: { cupo: null },
      });
    });

    expect(cambiado.cupo).toBeNull();
  });

  test('el id del perfil va codificado en la ruta: no se puede salir de /perfiles/', async () => {
    entrarComo('colectivo');
    const { escrituras } = espiar();
    const { result } = renderHookConQuery(() => useActualizarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current
        .mutateAsync({ perfilId: '../logros', cambios: { cupo: 1 } })
        .catch(() => {});
    });

    expect(escrituras[0].ruta).toBe(`/api/proyectos/${ID_PROYECTO}/perfiles/..%2Flogros`);
  });

  test.each([
    ['CUPO_MENOR_QUE_ACEPTADAS', 409],
    ['PROYECTO_FINALIZADO', 409],
    ['PROYECTO_MODIFICADO', 409],
    ['SIN_PERMISO', 403],
    ['NO_ENCONTRADO', 404],
  ])('un %s llega como ErrorDeApi con su estado', async (codigo, status) => {
    entrarComo('colectivo');
    server.use(escenarios.conCodigo(RUTA_DE_UNO, codigo, { metodo: 'patch' }));
    const { result } = renderHookConQuery(() => useActualizarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current
        .mutateAsync({ perfilId: ID.perfil.turnosDiseno, cambios: { cupo: 1 } })
        .catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status, codigo });
  });
});

describe('useQuitarPerfil', () => {
  test('quita un perfil con DELETE /proyectos/:id/perfiles/:perfilId', async () => {
    entrarComo('colectivo');
    const { escrituras } = espiar();
    const { result } = renderHookConQuery(() => ({
      agregar: useAgregarPerfil(ID_PROYECTO),
      quitar: useQuitarPerfil(ID_PROYECTO),
    }));
    let creado;
    await act(async () => {
      creado = await result.current.agregar.mutateAsync(PERFIL_NUEVO);
    });

    await act(async () => {
      await result.current.quitar.mutateAsync(creado.id);
    });

    expect(escrituras.at(-1)).toEqual({
      metodo: 'DELETE',
      ruta: `/api/proyectos/${ID_PROYECTO}/perfiles/${creado.id}`,
      cuerpo: null,
    });
    await waitFor(() => expect(result.current.quitar.isSuccess).toBe(true));
  });

  test('un perfil con colaboraciones responde 409 PERFIL_CON_COLABORACIONES', async () => {
    entrarComo('colectivo');
    const { result } = renderHookConQuery(() => useQuitarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync(ID.perfil.turnosBackend).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({
      status: 409,
      codigo: 'PERFIL_CON_COLABORACIONES',
    });
  });
});

describe('los tres cambios de perfiles', () => {
  test('después de agregar, el detalle del proyecto se vuelve a pedir y ya trae el perfil', async () => {
    const usuario = entrarComo('colectivo');
    const { detalles } = espiar();
    const { result } = renderHookConQuery(
      () => ({ detalle: useProyecto(ID_PROYECTO), agregar: useAgregarPerfil(ID_PROYECTO) }),
      { usuario }
    );
    await waitFor(() => expect(result.current.detalle.isSuccess).toBe(true));
    const antes = result.current.detalle.data.perfiles.length;
    expect(detalles).toHaveLength(1);

    await act(async () => {
      await result.current.agregar.mutateAsync(PERFIL_NUEVO);
    });

    // El pedido termina cuando el detalle ya se volvió a pedir
    expect(detalles).toHaveLength(2);
    await waitFor(() => expect(result.current.detalle.data.perfiles).toHaveLength(antes + 1));
  });

  test('si se corta la conexión al enviar, rechaza con sinRespuesta y no reintenta', async () => {
    entrarComo('colectivo');
    const { escrituras } = espiar();
    server.use(escenarios.errorDeRed(RUTA_DE_UNO, { metodo: 'patch' }));
    const { result } = renderHookConQuery(() => useActualizarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current
        .mutateAsync({ perfilId: ID.perfil.turnosDiseno, cambios: { cupo: 1 } })
        .catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ sinRespuesta: true });
    expect(escrituras).toHaveLength(0);
  });

  test('sin la sesión de un colectivo, el 401 llega como error', async () => {
    const { result } = renderHookConQuery(() => useAgregarPerfil(ID_PROYECTO));

    await act(async () => {
      await result.current.mutateAsync(PERFIL_NUEVO).catch(() => {});
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 401, codigo: 'NO_AUTENTICADO' });
  });
});
