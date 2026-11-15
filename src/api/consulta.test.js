import { describe, expect, test } from 'vitest';
import { claves } from './claves.js';
import { ErrorDeApi } from './cliente.js';
import { armarConsulta } from './consulta.js';
import { crearQueryClient, reintentarSoloLaRed, STALE_TIME } from './queryClient.js';

const error = (datos) =>
  new ErrorDeApi({
    status: null,
    codigo: null,
    frase: 'x',
    sinRespuesta: false,
    cuerpo: null,
    ...datos,
  });

describe('armarConsulta', () => {
  test('descarta lo vacío, pasa listas a JSON y booleanos a texto, y solo deja las permitidas', () => {
    expect(
      armarConsulta(
        {
          q: '  turnos ',
          habilidades: ['a', 'b'],
          estado: undefined,
          provincia: null,
          aceptaPostulaciones: false,
          pagina: 2,
          otra: 'no va',
        },
        ['q', 'habilidades', 'estado', 'provincia', 'aceptaPostulaciones', 'pagina']
      )
    ).toEqual({ q: 'turnos', habilidades: '["a","b"]', aceptaPostulaciones: 'false', pagina: 2 });
    expect(armarConsulta({ q: '', habilidades: [] }, ['q', 'habilidades'])).toEqual({});
  });
});

describe('claves', () => {
  test('el prefijo de la persona cubre la lista y el contador; el de listados, cualquier filtro', () => {
    const prefijo = claves.mensajes.deColaboradora('c1');
    for (const clave of [
      claves.mensajes.listado('c1', { leido: 'false' }),
      claves.mensajes.noLeidos('c1'),
    ]) {
      expect(clave.slice(0, prefijo.length)).toEqual(prefijo);
    }
    const listados = claves.proyectos.listados();
    expect(claves.proyectos.listado({ q: 'x' }).slice(0, listados.length)).toEqual(listados);
    expect(claves.proyectos.detalle('p1').slice(0, 2)).not.toEqual(listados);
  });
});

describe('queryClient', () => {
  test('reintenta una vez solo si no hubo respuesta', () => {
    expect(reintentarSoloLaRed(0, error({ sinRespuesta: true }))).toBe(true);
    expect(reintentarSoloLaRed(1, error({ sinRespuesta: true }))).toBe(false);
    expect(reintentarSoloLaRed(0, error({ status: 404 }))).toBe(false);
    expect(reintentarSoloLaRed(0, error({ status: 500 }))).toBe(false);
  });

  test('valores por defecto: staleTime corto y mutaciones sin reintento', () => {
    const opciones = crearQueryClient().getDefaultOptions();
    expect(opciones.queries.staleTime).toBe(STALE_TIME);
    expect(opciones.queries.retry).toBe(reintentarSoloLaRed);
    expect(opciones.mutations.retry).toBe(false);
  });
});
