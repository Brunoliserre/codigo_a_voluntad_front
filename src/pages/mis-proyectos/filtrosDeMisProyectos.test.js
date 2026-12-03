import { describe, expect, test } from 'vitest';
import { ORDENES_DE_PROYECTOS } from '../../lib/enums.js';
import {
  LIMITE,
  P,
  conCambios,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  sinFiltros,
} from './filtrosDeMisProyectos.js';

const url = (consulta = '') => new URLSearchParams(consulta);

describe('leerFiltros', () => {
  test('sin nada en la URL: sin estado, el orden de siempre y la página 1', () => {
    expect(leerFiltros(url())).toEqual({
      estado: null,
      orden: ORDENES_DE_PROYECTOS.RECIENTES,
      pagina: 1,
    });
  });

  test('lee el estado, el orden y la página', () => {
    expect(leerFiltros(url('estado=FINALIZADO&orden=avance&pagina=3'))).toEqual({
      estado: 'FINALIZADO',
      orden: 'avance',
      pagina: 3,
    });
  });

  test.each(['titulo', 'avance', 'cierre', 'antiguos'])('acepta el orden «%s»', (orden) => {
    expect(leerFiltros(url(`orden=${orden}`)).orden).toBe(orden);
  });

  test('un estado o un orden desconocidos se ignoran: nunca llegan al backend', () => {
    expect(leerFiltros(url('estado=ENCENDIDO&orden=al_azar'))).toMatchObject({
      estado: null,
      orden: 'recientes',
    });
  });

  test('una página que no es un número cuenta como la primera', () => {
    expect(leerFiltros(url('pagina=abc')).pagina).toBe(1);
  });
});

describe('filtrosParaLaApi', () => {
  test('manda el estado, la página y el límite; el orden de siempre no se manda', () => {
    expect(filtrosParaLaApi(leerFiltros(url('estado=ACTIVO&pagina=2')))).toEqual({
      estado: 'ACTIVO',
      orden: undefined,
      pagina: 2,
      limite: LIMITE,
    });
  });

  test('manda el orden cuando no es recientes', () => {
    expect(filtrosParaLaApi(leerFiltros(url('orden=cierre'))).orden).toBe('cierre');
  });
});

describe('hayFiltros y sinFiltros', () => {
  test('solo el estado cuenta como filtro: el orden no deja nada afuera', () => {
    expect(hayFiltros(leerFiltros(url('orden=titulo')))).toBe(false);
    expect(hayFiltros(leerFiltros(url('estado=ACTIVO')))).toBe(true);
  });

  test('sinFiltros quita el estado y la página, y conserva el orden', () => {
    const siguientes = sinFiltros(url('estado=ACTIVO&orden=avance&pagina=2'));

    expect(siguientes.has('estado')).toBe(false);
    expect(siguientes.has('pagina')).toBe(false);
    expect(siguientes.get('orden')).toBe('avance');
  });
});

describe('conCambios', () => {
  test('cambiar un filtro vuelve a la página 1', () => {
    expect(conCambios(url('pagina=3'), { [P.ESTADO]: 'ACTIVO' }).toString()).toBe('estado=ACTIVO');
  });

  test('cambiar la página la conserva', () => {
    expect(conCambios(url('estado=ACTIVO'), { [P.PAGINA]: 2 }).toString()).toBe(
      'estado=ACTIVO&pagina=2'
    );
  });
});
