import { describe, expect, test } from 'vitest';
import {
  conCambios,
  depurarFiltros,
  esperaElCatalogo,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  LIMITE,
  MAX_BUSQUEDA,
  sinFiltros,
} from './filtrosDeBuscarPersonas.js';

const REACT = 'desarrollo_web_con_react';
const NODE = 'desarrollo_backend_con_node';
const leer = (query) => leerFiltros(new URLSearchParams(query));

describe('leerFiltros', () => {
  test('sin parámetros: sin búsqueda, sin habilidades y en la página 1', () => {
    expect(leer('')).toEqual({ q: '', habilidades: [], pagina: 1 });
  });

  test('lee la búsqueda, una habilidad por parámetro y la página', () => {
    expect(leer(`q=ana&habilidad=${REACT}&habilidad=${NODE}&pagina=2`)).toEqual({
      q: 'ana',
      habilidades: [REACT, NODE],
      pagina: 2,
    });
  });

  test('descarta habilidades repetidas o vacías', () => {
    expect(leer(`habilidad=${REACT}&habilidad=&habilidad=${REACT}`).habilidades).toEqual([REACT]);
  });

  test('corta la búsqueda en el máximo del backend', () => {
    expect(leer(`q=${'a'.repeat(150)}`).q).toHaveLength(MAX_BUSQUEDA);
  });
});

describe('depurarFiltros y filtrosParaLaApi', () => {
  test('un código que no está en el catálogo no cuenta ni viaja a la API', () => {
    const filtros = leer(`habilidad=${REACT}&habilidad=no_existe`);
    expect(depurarFiltros(filtros, [REACT, NODE]).habilidades).toEqual([REACT]);
    expect(filtrosParaLaApi(filtros, [REACT, NODE])).toEqual({
      q: '',
      habilidades: [REACT],
      pagina: 1,
      limite: LIMITE,
    });
  });

  test('sin catálogo no queda ninguna habilidad', () => {
    expect(depurarFiltros(leer(`habilidad=${REACT}`), undefined).habilidades).toEqual([]);
  });

  test('la lista espera al catálogo solo si la URL trae habilidades y el catálogo está cargando', () => {
    expect(esperaElCatalogo(leer(`habilidad=${REACT}`), { isPending: true })).toBe(true);
    expect(esperaElCatalogo(leer(`habilidad=${REACT}`), { isPending: false })).toBe(false);
    expect(esperaElCatalogo(leer(''), { isPending: true })).toBe(false);
  });
});

describe('hayFiltros', () => {
  test('cuenta la búsqueda y las habilidades, pero no la página ni un texto en blanco', () => {
    expect(hayFiltros(leer('pagina=3'))).toBe(false);
    expect(hayFiltros(leer('q=%20%20'))).toBe(false);
    expect(hayFiltros(leer('q=ana'))).toBe(true);
    expect(hayFiltros(leer(`habilidad=${REACT}`))).toBe(true);
  });
});

describe('conCambios y sinFiltros', () => {
  test('cambiar las habilidades reescribe la lista y vuelve a la página 1', () => {
    const antes = new URLSearchParams(`q=ana&habilidad=${REACT}&pagina=3`);
    const despues = conCambios(antes, { habilidad: [NODE] });
    expect(despues.getAll('habilidad')).toEqual([NODE]);
    expect(despues.get('q')).toBe('ana');
    expect(despues.has('pagina')).toBe(false);
  });

  test('cambiar la página la conserva', () => {
    expect(conCambios(new URLSearchParams('q=ana'), { pagina: 2 }).get('pagina')).toBe('2');
  });

  test('un valor vacío borra el parámetro', () => {
    const despues = conCambios(new URLSearchParams('q=ana'), { q: '' });
    expect(despues.has('q')).toBe(false);
  });

  test('sinFiltros quita la búsqueda, las habilidades y la página', () => {
    const despues = sinFiltros(new URLSearchParams(`q=ana&habilidad=${REACT}&pagina=2`));
    expect(despues.toString()).toBe('');
  });
});
