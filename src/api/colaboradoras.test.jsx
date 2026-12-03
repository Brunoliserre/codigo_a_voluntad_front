import { waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { ID } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { claves } from './claves.js';
import { ErrorDeApi } from './cliente.js';
import { useColaboradora, useColaboradoras } from './colaboradoras.js';

/** Guarda la URL de cada pedido a `ruta` sin responder: sigue el handler de base de los mocks. */
function espiar(ruta) {
  const pedidos = [];
  server.use(
    http.get(ruta, ({ request }) => {
      pedidos.push(new URL(request.url));
    })
  );
  return pedidos;
}

describe('useColaboradoras', () => {
  test('manda la búsqueda y las habilidades como las espera el backend', async () => {
    const pedidos = espiar('/api/colaboradoras');
    const { result } = renderHookConQuery(() =>
      useColaboradoras({
        q: ' react ',
        habilidades: ['desarrollo_web_con_react', 'accesibilidad_web'],
        pagina: 1,
        limite: 10,
      })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = pedidos[0].searchParams;
    expect(query.get('q')).toBe('react');
    // Lista como array JSON en texto, no `habilidades[]=…`
    expect(query.get('habilidades')).toBe('["desarrollo_web_con_react","accesibilidad_web"]');
    expect(query.get('limite')).toBe('10');
  });

  test.each([
    [true, 'true'],
    [false, 'false'],
  ])(
    'manda aceptaMensajes %s como %s, el texto que acepta el backend',
    async (valor, enLaQuery) => {
      const pedidos = espiar('/api/colaboradoras');
      const { result } = renderHookConQuery(() => useColaboradoras({ aceptaMensajes: valor }));
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(pedidos[0].searchParams.get('aceptaMensajes')).toBe(enLaQuery);
      expect(result.current.data.resultados.every((c) => c.aceptaMensajesInternos === valor)).toBe(
        true
      );
    }
  );

  test('sin aceptaMensajes (null) no lo manda: no se filtra', async () => {
    const pedidos = espiar('/api/colaboradoras');
    const { result } = renderHookConQuery(() => useColaboradoras({ aceptaMensajes: null }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(pedidos[0].searchParams.has('aceptaMensajes')).toBe(false);
  });

  test('no manda los filtros vacíos: el backend responde 400 a un texto o una lista vacíos', async () => {
    const pedidos = espiar('/api/colaboradoras');
    const { result } = renderHookConQuery(() => useColaboradoras({ q: '   ', habilidades: [] }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect([...pedidos[0].searchParams.keys()]).toEqual([]);
  });

  test('devuelve el sobre paginado, con las personas sin el valor de sus medios de contacto', async () => {
    const { result } = renderHookConQuery(() => useColaboradoras({ limite: 2 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const sobre = result.current.data;
    expect(sobre).toMatchObject({ pagina: 1, limite: 2 });
    expect(sobre.resultados).toHaveLength(2);
    expect(sobre.total).toBeGreaterThan(2);
    for (const persona of sobre.resultados) {
      for (const medio of persona.mediosDeContacto) expect(medio).not.toHaveProperty('valor');
    }
  });

  test('trae a las personas con alguna de las habilidades pedidas, no con todas', async () => {
    const { result } = renderHookConQuery(() =>
      useColaboradoras({ habilidades: ['desarrollo_web_con_react', 'bases_de_datos'] })
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const codigos = (persona) => persona.habilidades.map((h) => h.codigo);
    const personas = result.current.data.resultados;
    expect(personas.length).toBeGreaterThan(0);
    for (const persona of personas) {
      expect(
        codigos(persona).some((c) => ['desarrollo_web_con_react', 'bases_de_datos'].includes(c))
      ).toBe(true);
    }
  });

  test('la clave lleva la consulta normalizada: el mismo filtro con espacios es la misma clave', async () => {
    const { result, client } = renderHookConQuery(() => useColaboradoras({ q: ' ana ' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(client.getQueryData(claves.colaboradoras.listado({ q: 'ana' }))).toBeDefined();
  });
});

describe('useColaboradora', () => {
  test('trae el perfil público de la persona', async () => {
    const { result } = renderHookConQuery(() => useColaboradora(ID.colaboradora.ana));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toMatchObject({ id: ID.colaboradora.ana, nombreVisible: 'anadev' });
  });

  test('sin id no pide nada', () => {
    const pedidos = espiar('/api/colaboradoras/:id');
    const { result } = renderHookConQuery(() => useColaboradora(undefined));

    expect(result.current.fetchStatus).toBe('idle');
    expect(pedidos).toHaveLength(0);
  });

  test('una persona que no existe es un ErrorDeApi 404', async () => {
    const { result } = renderHookConQuery(() => useColaboradora(ID.inexistente));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(ErrorDeApi);
    expect(result.current.error.status).toBe(404);
  });
});
