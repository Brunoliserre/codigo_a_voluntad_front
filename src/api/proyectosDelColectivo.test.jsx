import { waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { EstadoProyecto, ORDENES_DE_PROYECTOS } from '../lib/enums.js';
import { FRASES_POR_CODIGO } from '../lib/errores.js';
import { entrarComo, escenarios, ID } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { claves } from './claves.js';
import { ErrorDeApi } from './cliente.js';
import { useProyectosDelColectivo } from './proyectos.js';

/** Guarda la ruta y la query de cada pedido a `ruta` sin responder: sigue el handler de base de los mocks. */
function espiar(ruta) {
  const pedidos = [];
  server.use(
    http.get(ruta, ({ request }) => {
      pedidos.push(new URL(request.url));
    })
  );
  return pedidos;
}

describe('useProyectosDelColectivo', () => {
  test('pide los proyectos del colectivo con los filtros y el orden como los espera el backend', async () => {
    entrarComo('colectivo');
    const pedidos = espiar('/api/colectivos/:id/proyectos');
    const { result } = renderHookConQuery(() =>
      useProyectosDelColectivo(ID.colectivo.comedor, {
        q: '  ',
        estado: EstadoProyecto.ACTIVO,
        orden: ORDENES_DE_PROYECTOS.AVANCE,
        pagina: 1,
        limite: 5,
      })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(pedidos[0].pathname).toBe(`/api/colectivos/${ID.colectivo.comedor}/proyectos`);
    expect(pedidos[0].searchParams.get('estado')).toBe('ACTIVO');
    expect(pedidos[0].searchParams.get('orden')).toBe('avance');
    expect(pedidos[0].searchParams.get('limite')).toBe('5');
    expect(pedidos[0].searchParams.has('q')).toBe(false); // un texto vacío no se manda: el backend lo rechaza
  });

  test('devuelve el sobre y, para el dueño, el campo pendientes', async () => {
    entrarComo('colectivo');
    const { result } = renderHookConQuery(() => useProyectosDelColectivo(ID.colectivo.comedor));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(Object.keys(result.current.data).sort()).toEqual(
      ['limite', 'pagina', 'resultados', 'total', 'totalPaginas'].sort()
    );
    expect(result.current.data.resultados[0]).toMatchObject({
      id: ID.proyecto.turnos,
      pendientes: 2,
    });
  });

  test('sin sesión del colectivo dueño, los proyectos no traen pendientes', async () => {
    entrarComo('otroColectivo');
    const { result } = renderHookConQuery(() => useProyectosDelColectivo(ID.colectivo.comedor));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data.resultados[0]).not.toHaveProperty('pendientes');
  });

  test('sin colectivoId (sin sesión o con otro rol) no pide nada', () => {
    const pedidos = espiar('/api/colectivos/:id/proyectos');
    const { result } = renderHookConQuery(() => useProyectosDelColectivo(null));

    expect(result.current.fetchStatus).toBe('idle');
    expect(pedidos).toHaveLength(0);
  });

  test('un colectivo que no existe llega como ErrorDeApi con la frase de no encontrado', async () => {
    server.use(escenarios.noEncontrado('/api/colectivos/:id/proyectos'));
    const { result } = renderHookConQuery(() => useProyectosDelColectivo(ID.inexistente));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error.frase).toBe(FRASES_POR_CODIGO.NO_ENCONTRADO);
  });

  test('queda en la caché bajo la clave del colectivo y la consulta, y claves.proyectos.todo() lo vuelve a pedir', async () => {
    entrarComo('colectivo');
    const pedidos = espiar('/api/colectivos/:id/proyectos');
    const { result, client } = renderHookConQuery(() =>
      useProyectosDelColectivo(ID.colectivo.comedor, { estado: EstadoProyecto.ACTIVO })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const clave = claves.proyectos.deColectivo(ID.colectivo.comedor, { estado: 'ACTIVO' });
    expect(client.getQueryData(clave)).toBeDefined();
    expect(pedidos).toHaveLength(1);

    // Crear, editar o finalizar un proyecto invalida todo lo de proyectos: la lista se vuelve a pedir
    await client.invalidateQueries({ queryKey: claves.proyectos.todo() });
    expect(pedidos).toHaveLength(2);
  });
});
