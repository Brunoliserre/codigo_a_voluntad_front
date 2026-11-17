import { act, render, screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { EstadoColaboracion, EstadoProyecto, ORDENES } from '../lib/enums.js';
import { FRASES, FRASES_POR_CODIGO } from '../lib/errores.js';
import { entrarComo, escenarios, fixtures, ID } from '../mocks';
import { db } from '../mocks/estado.js';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { claves } from './claves.js';
import { ErrorDeApi } from './cliente.js';
import { useColaboradoras } from './colaboradoras.js';
import ProveedorDeConsultas from './ProveedorDeConsultas.jsx';
import { useMarcarLeido, useMensajes, useMensajesNoLeidos } from './mensajes.js';
import {
  useDarseDeBaja,
  usePostulacionesPropias,
  usePostular,
  useRetirarPostulacion,
} from './postulaciones.js';
import { useProyecto, useProyectos } from './proyectos.js';

/** Guarda la query de cada pedido a `ruta` sin responder: sigue el handler de base de los mocks. */
function espiar(ruta, metodo = 'get') {
  const pedidos = [];
  server.use(
    http[metodo](ruta, ({ request }) => {
      pedidos.push(new URL(request.url));
    })
  );
  return pedidos;
}

const ID_MALICIOSO = '../habilidades';
const ID_CODIFICADO = '..%2Fhabilidades';

/** Rutas (pathname crudo) de cada pedido a `ruta` sin responder: sirve para ver cómo viaja el id. */
function espiarRutas(ruta, metodo = 'get') {
  const rutas = [];
  server.use(
    http[metodo](ruta, ({ request }) => {
      rutas.push(new URL(request.url).pathname);
    })
  );
  return rutas;
}

const CODIGO_REACT = fixtures.habilidades.find((h) => h.id === ID.habilidad.react).codigo;

describe('proyectos', () => {
  test('el listado manda los filtros como los espera el backend y devuelve el sobre tal cual', async () => {
    const pedidos = espiar('/api/proyectos');
    const { result } = renderHookConQuery(() =>
      useProyectos({
        q: '  ',
        habilidades: [CODIGO_REACT],
        estado: EstadoProyecto.ACTIVO,
        aceptaPostulaciones: true,
        orden: ORDENES.ANTIGUOS,
        pagina: 1,
        limite: 2,
      })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = pedidos[0].searchParams;
    expect(query.get('habilidades')).toBe(JSON.stringify([CODIGO_REACT]));
    expect(query.has('habilidades[]')).toBe(false);
    expect(query.has('q')).toBe(false); // un texto vacío no se manda: el backend lo rechaza
    expect(query.get('aceptaPostulaciones')).toBe('true');
    expect(query.get('orden')).toBe('antiguos');

    expect(Object.keys(result.current.data).sort()).toEqual(
      ['limite', 'pagina', 'resultados', 'total', 'totalPaginas'].sort()
    );
    expect(result.current.data).toMatchObject({ pagina: 1, limite: 2 });
    expect(result.current.data.resultados.length).toBeLessThanOrEqual(2);
    expect(result.current.data.total).toBeGreaterThan(0);
    for (const proyecto of result.current.data.resultados) {
      expect(proyecto.estado).toBe(EstadoProyecto.ACTIVO);
      expect(proyecto.aceptaPostulaciones).toBe(true);
    }
  });

  test('una lista vacía de habilidades no se manda', async () => {
    const pedidos = espiar('/api/proyectos');
    const { result } = renderHookConQuery(() => useProyectos({ habilidades: [] }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect([...pedidos[0].searchParams.keys()]).toEqual([]);
  });

  test('un error llega como ErrorDeApi con la frase lista', async () => {
    server.use(escenarios.noEncontrado('/api/proyectos/:id'));
    const { result } = renderHookConQuery(() => useProyecto(ID.inexistente));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error.frase).toBe(FRASES_POR_CODIGO.NO_ENCONTRADO);
  });

  test('sin red, la frase de la red (y sin reintentar en los tests)', async () => {
    server.use(escenarios.errorDeRed('/api/proyectos'));
    const { result } = renderHookConQuery(() => useProyectos());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error.frase).toBe(FRASES.RED);
  });

  test('sin id el detalle no pide nada', () => {
    const pedidos = espiar('/api/proyectos/:id');
    const { result } = renderHookConQuery(() => useProyecto(undefined));
    expect(result.current.fetchStatus).toBe('idle');
    expect(pedidos).toHaveLength(0);
  });
});

describe('postulaciones de la persona', () => {
  test('sin sesión la lista queda deshabilitada y la mutación rechaza sin pedir', async () => {
    const pedidos = espiar('/api/proyectos/:id/postulaciones', 'post');
    const { result } = renderHookConQuery(() => ({
      lista: usePostulacionesPropias(),
      postular: usePostular(),
    }));
    expect(result.current.lista.fetchStatus).toBe('idle');
    await act(async () => {
      await expect(
        result.current.postular.mutateAsync({
          proyectoId: ID.proyecto.feriaVendimia,
          perfilId: ID.perfil.feriaFrontend,
        })
      ).rejects.toMatchObject({ status: 401, frase: FRASES_POR_CODIGO.NO_AUTENTICADO });
    });
    expect(pedidos).toHaveLength(0);
  });

  test('postular suma la postulación a la lista y vuelve a pedir el proyecto y los listados', async () => {
    const usuario = entrarComo('colaboradora');
    const detalles = espiar('/api/proyectos/:id');
    const listados = espiar('/api/proyectos');
    const { result, client } = renderHookConQuery(
      () => ({
        lista: usePostulacionesPropias({ limite: 50 }),
        proyecto: useProyecto(ID.proyecto.feriaVendimia),
        proyectos: useProyectos(),
        postular: usePostular(),
      }),
      { usuario }
    );
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.proyecto.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.proyectos.isSuccess).toBe(true));
    const antes = result.current.lista.data.total;

    await act(() =>
      result.current.postular.mutateAsync({
        proyectoId: ID.proyecto.feriaVendimia,
        perfilId: ID.perfil.feriaFrontend,
        anonima: true,
      })
    );

    // La mutación termina con las consultas ya vueltas a pedir: en la caché ya está el dato nuevo
    const claveDeLaLista = claves.postulaciones.listado(ID.colaboradora.ana, { limite: 50 });
    expect(client.getQueryData(claveDeLaLista).total).toBe(antes + 1);
    expect(detalles).toHaveLength(2);
    expect(listados).toHaveLength(2);

    await waitFor(() => expect(result.current.lista.data.total).toBe(antes + 1));
    expect(result.current.lista.data.resultados).toContainEqual(
      expect.objectContaining({
        estado: EstadoColaboracion.PENDIENTE,
        anonima: true,
        proyecto: expect.objectContaining({ id: ID.proyecto.feriaVendimia }),
      })
    );
  });

  test('darse de baja libera el cupo del perfil en el detalle del proyecto', async () => {
    const usuario = entrarComo('colaboradora');
    const ocupantes = (proyecto) =>
      proyecto.colaboraciones.filter(
        (c) => c.perfilId === ID.perfil.turnosFrontend && c.estado === EstadoColaboracion.ACEPTADA
      ).length;
    const { result } = renderHookConQuery(
      () => ({ proyecto: useProyecto(ID.proyecto.turnos), baja: useDarseDeBaja() }),
      { usuario }
    );
    await waitFor(() => expect(result.current.proyecto.isSuccess).toBe(true));
    expect(ocupantes(result.current.proyecto.data)).toBe(1);

    await act(() =>
      result.current.baja.mutateAsync({
        postulacionId: ID.colaboracion.anaTurnosFrontend,
        motivo: 'No me da el tiempo',
      })
    );

    // Sin proyectoId en las variables, sale de la respuesta (colaboracion.proyecto.id)
    await waitFor(() => expect(ocupantes(result.current.proyecto.data)).toBe(0));
  });

  test('retirar una pendiente la deja CANCELADA; un 409 también vuelve a pedir la lista', async () => {
    const usuario = entrarComo('colaboradora');
    const pedidos = espiar('/api/colaboradoras/:id/postulaciones');
    const { result } = renderHookConQuery(
      () => ({ lista: usePostulacionesPropias({ limite: 50 }), retirar: useRetirarPostulacion() }),
      { usuario }
    );
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));

    await act(() =>
      result.current.retirar.mutateAsync({
        postulacionId: ID.colaboracion.anaMapaDatos,
        proyectoId: ID.proyecto.mapaHuertas,
      })
    );
    expect(pedidos).toHaveLength(2);
    await waitFor(() =>
      expect(
        result.current.lista.data.resultados.find((p) => p.id === ID.colaboracion.anaMapaDatos)
          .estado
      ).toBe(EstadoColaboracion.CANCELADA)
    );

    // Ya no está PENDIENTE: el backend responde 409 y la lista se vuelve a pedir igual
    await act(async () => {
      await expect(
        result.current.retirar.mutateAsync({ postulacionId: ID.colaboracion.anaMapaDatos })
      ).rejects.toMatchObject({
        frase: FRASES_POR_CODIGO.ESTADO_COLABORACION_INVALIDO,
      });
    });
    expect(pedidos).toHaveLength(3);
  });
});

describe('mensajes de la persona', () => {
  const noLeidosDeAna = () =>
    fixtures.mensajes.filter((m) => m.colaboradoraId === ID.colaboradora.ana && !m.leido).length;

  test('marcar leído baja el contador y actualiza la lista filtrada', async () => {
    const usuario = entrarComo('colaboradora');
    const pedidos = espiar('/api/colaboradoras/:id/mensajes/no-leidos');
    const { result } = renderHookConQuery(
      () => ({
        noLeidos: useMensajesNoLeidos(),
        lista: useMensajes({ leido: false }),
        marcar: useMarcarLeido(),
      }),
      { usuario }
    );
    await waitFor(() => expect(result.current.noLeidos.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = noLeidosDeAna();
    expect(antes).toBeGreaterThan(0);
    expect(result.current.noLeidos.data).toBe(antes);
    expect(result.current.lista.data.total).toBe(antes);

    // El contador es su propio endpoint (X-11), sin parámetros: el backend responde 400 si se manda alguno
    expect(pedidos.length).toBeGreaterThan(0);
    expect(pedidos[0].pathname).toBe(
      `/api/colaboradoras/${ID.colaboradora.ana}/mensajes/no-leidos`
    );
    expect(pedidos[0].search).toBe('');

    await act(() =>
      result.current.marcar.mutateAsync({ mensajeId: ID.mensaje.anaDeComedorSinLeer })
    );

    await waitFor(() => expect(result.current.noLeidos.data).toBe(antes - 1));
    expect(result.current.lista.data.total).toBe(antes - 1);
  });

  test('sin sesión no pide nada', () => {
    const pedidos = espiar('/api/colaboradoras/:id/mensajes');
    const { result } = renderHookConQuery(() => useMensajesNoLeidos());
    expect(result.current.fetchStatus).toBe('idle');
    expect(pedidos).toHaveLength(0);
  });

  test('un colectivo no tiene contador: no pide nada (X-11 es solo de la colaboradora)', () => {
    const usuario = entrarComo('colectivo');
    const pedidos = espiar('/api/colaboradoras/:id/mensajes/no-leidos');
    const { result } = renderHookConQuery(() => useMensajesNoLeidos(), { usuario });
    expect(result.current.fetchStatus).toBe('idle');
    expect(pedidos).toHaveLength(0);
  });

  test('marcar como no leído sube el contador (N-207)', async () => {
    const usuario = entrarComo('colaboradora');
    const { result } = renderHookConQuery(
      () => ({ noLeidos: useMensajesNoLeidos(), marcar: useMarcarLeido() }),
      { usuario }
    );
    await waitFor(() => expect(result.current.noLeidos.isSuccess).toBe(true));
    const antes = result.current.noLeidos.data;

    const mensaje = await act(() =>
      result.current.marcar.mutateAsync({
        mensajeId: ID.mensaje.anaDeComedorLeido,
        leido: false,
      })
    );

    expect(mensaje.leido).toBe(false);
    await waitFor(() => expect(result.current.noLeidos.data).toBe(antes + 1));
  });

  test('al volver a la pestaña el contador se vuelve a pedir, y la lista no (decisión 87)', async () => {
    const usuario = entrarComo('colaboradora');
    const contador = espiar('/api/colaboradoras/:id/mensajes/no-leidos');
    const lista = espiar('/api/colaboradoras/:id/mensajes');
    const { result } = renderHookConQuery(
      () => ({ noLeidos: useMensajesNoLeidos(), lista: useMensajes() }),
      { usuario }
    );
    await waitFor(() => expect(result.current.noLeidos.isSuccess).toBe(true));
    await waitFor(() => expect(result.current.lista.isSuccess).toBe(true));
    const antes = result.current.noLeidos.data;
    const pedidosDeLista = lista.length;
    // Llegó un mensaje nuevo mientras la pestaña estaba en segundo plano (la marca de otra pestaña, por ejemplo)
    db.mensajes.find((m) => m.id === ID.mensaje.anaDeComedorLeido).leido = false;

    act(() => {
      window.dispatchEvent(new Event('visibilitychange'));
    });

    await waitFor(() => expect(result.current.noLeidos.data).toBe(antes + 1));
    expect(contador.length).toBeGreaterThan(1);
    expect(lista).toHaveLength(pedidosDeLista);
  });

  test('un 403 llega con la frase del permiso', async () => {
    const usuario = entrarComo('colaboradora');
    server.use(escenarios.sinPermiso('/api/colaboradoras/:id/mensajes'));
    const { result } = renderHookConQuery(() => useMensajes(), { usuario });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error.frase).toBe(FRASES.SIN_PERMISO);
  });
});

describe('ProveedorDeConsultas', () => {
  function Cifra() {
    const { data } = useColaboradoras({ limite: 1 });
    return <p>{data === undefined ? 'Cargando' : `${data.total} personas`}</p>;
  }

  test('sin client arma uno propio: una muestra de /catalogo con hooks anda sin preparar nada', async () => {
    render(
      <ProveedorDeConsultas>
        <Cifra />
      </ProveedorDeConsultas>
    );
    expect(
      await screen.findByText(`${fixtures.colaboradoras.length} personas`)
    ).toBeInTheDocument();
  });
});

describe('ids en la ruta', () => {
  test('el detalle del proyecto codifica el id: "../habilidades" no pide /api/habilidades', async () => {
    const proyectos = espiarRutas('/api/proyectos/:id');
    const habilidades = espiarRutas('/api/habilidades');
    const { result } = renderHookConQuery(() => useProyecto(ID_MALICIOSO));
    await waitFor(() => expect(proyectos).toHaveLength(1));
    expect(proyectos[0]).toBe(`/api/proyectos/${ID_CODIFICADO}`);
    expect(habilidades).toHaveLength(0);
    expect(result.current.data).toBeUndefined();
  });

  test('postular codifica el id del proyecto', async () => {
    const usuario = entrarComo('colaboradora');
    const postulaciones = espiarRutas('/api/proyectos/:id/postulaciones', 'post');
    const habilidades = espiarRutas('/api/habilidades', 'post');
    const { result } = renderHookConQuery(() => usePostular(), { usuario });
    await act(async () => {
      await result.current
        .mutateAsync({ proyectoId: ID_MALICIOSO, perfilId: ID.perfil.feriaFrontend })
        .catch(() => undefined);
    });
    expect(postulaciones).toEqual([`/api/proyectos/${ID_CODIFICADO}/postulaciones`]);
    expect(habilidades).toHaveLength(0);
  });

  test('retirarse y darse de baja codifican el id de la postulación', async () => {
    const usuario = entrarComo('colaboradora');
    const rutas = espiarRutas('/api/colaboradoras/:id/postulaciones/:postulacionId', 'patch');
    const { result } = renderHookConQuery(
      () => ({ retirar: useRetirarPostulacion(), baja: useDarseDeBaja() }),
      { usuario }
    );
    await act(async () => {
      await result.current.retirar
        .mutateAsync({ postulacionId: ID_MALICIOSO })
        .catch(() => undefined);
      await result.current.baja.mutateAsync({ postulacionId: ID_MALICIOSO }).catch(() => undefined);
    });
    expect(rutas).toHaveLength(2);
    for (const ruta of rutas) expect(ruta.endsWith(`/postulaciones/${ID_CODIFICADO}`)).toBe(true);
  });

  test('marcar leído codifica el id del mensaje', async () => {
    const usuario = entrarComo('colaboradora');
    const rutas = espiarRutas('/api/colaboradoras/:id/mensajes/:mensajeId', 'patch');
    const { result } = renderHookConQuery(() => useMarcarLeido(), { usuario });
    await act(async () => {
      await result.current.mutateAsync({ mensajeId: ID_MALICIOSO }).catch(() => undefined);
    });
    expect(rutas).toHaveLength(1);
    expect(rutas[0].endsWith(`/mensajes/${ID_CODIFICADO}`)).toBe(true);
  });
});
